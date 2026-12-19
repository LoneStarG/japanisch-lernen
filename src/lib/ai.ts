import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { z } from 'zod'
import { getState, type Word } from './store'

function client() {
  const { apiKey } = getState()
  if (!apiKey) throw new Error('Kein API-Schlüssel hinterlegt (Einstellungen).')
  // Der Schlüssel bleibt nur auf deinem Gerät und geht direkt an Anthropic.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
}

export function errorText(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'Der API-Schlüssel ist ungültig.'
  if (e instanceof Anthropic.RateLimitError) return 'Zu viele Anfragen, bitte kurz warten.'
  if (e instanceof Anthropic.APIError) return `Fehler von der KI (${e.status}): ${e.message}`
  if (e instanceof Error) return e.message
  return String(e)
}

function vocabList(words: Word[]): string {
  return words.map((w) => `${w.jp} (${w.kana}) = ${w.de}`).join('\n') || '(noch keine)'
}

async function ask<T extends z.ZodType>(schema: T, system: string, messages: Anthropic.Beta.BetaMessageParam[]) {
  const { model } = getState()
  // Bei Opus/Sonnet springt bei einer Ablehnung automatisch ein anderes Modell ein (Haiku hat das nicht)
  const fallback = model === 'claude-haiku-5-5' ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
  const res = await client().beta.messages.parse({
    model,
    max_tokens: 4000,
    ...fallback,
    output_config: { effort: 'low', format: betaZodOutputFormat(schema) },
    system,
    messages,
  })
  if (res.stop_reason === 'refusal') throw new Error('Die KI hat diese Anfrage abgelehnt.')
  if (!res.parsed_output) throw new Error('Die Antwort der KI war unvollständig.')
  return res.parsed_output as z.infer<T>
}

// ---------- Ergänzungen zu einem Wort ----------

const Suggest = z.object({
  words: z.array(z.object({ jp: z.string(), kana: z.string(), de: z.string(), why: z.string() })),
  sentences: z.array(z.object({ jp: z.string(), kana: z.string(), de: z.string() })),
})
export type Suggestions = z.infer<typeof Suggest>

export async function suggestFor(word: Word, known: Word[]): Promise<Suggestions> {
  return ask(
    Suggest,
    'Du bist Japanisch-Lehrer für einen deutschsprachigen Anfänger, der Hiragana und Katakana kann. ' +
      'Antworte auf Deutsch. Schreibweise "jp" so, wie Japaner es normal schreiben (mit Kanji, wo üblich), "kana" ist die Lesung in Hiragana/Katakana.',
    [
      {
        role: 'user',
        content:
          `Ich habe gerade dieses Wort gelernt: ${word.jp} (${word.kana}) = ${word.de}.\n\n` +
          `Diese Wörter kenne ich schon:\n${vocabList(known.slice(0, 200))}\n\n` +
          'Schlage 5 sehr nützliche Anfängerwörter vor, die ich NOCH NICHT kenne und mit denen ich zusammen mit dem neuen Wort ' +
          'einfache Sätze bilden kann. Begründe jedes in "why" mit einem kurzen deutschen Halbsatz. ' +
          'Gib außerdem 3 kurze, alltagstaugliche Beispielsätze, die das neue Wort benutzen.',
      },
    ],
  )
}

// ---------- Gespräch ----------

const Reply = z.object({
  correction: z.string().describe('Kurze deutsche Korrektur/Lob zur letzten Antwort des Lernenden, leer beim Start'),
  jp: z.string().describe('Deine nächste Äußerung auf Japanisch'),
  kana: z.string().describe('Dieselbe Äußerung komplett in Hiragana/Katakana'),
  de: z.string().describe('Deutsche Übersetzung'),
  hint: z.string().describe('Deutscher Tipp, wie der Lernende antworten könnte, mit Beispielantwort auf Japanisch'),
})
export type TutorReply = z.infer<typeof Reply>

export type TalkMode = 'gespraech' | 'saetze'

export interface Turn {
  role: 'user' | 'assistant'
  text: string // Nutzer: was gesagt/geschrieben wurde; Assistent: JSON der Antwort
}

export async function tutorTurn(mode: TalkMode, history: Turn[], known: Word[]): Promise<TutorReply> {
  const base =
    'Du bist ein freundlicher, geduldiger Japanisch-Gesprächspartner für einen deutschsprachigen Anfänger. ' +
    'Er kann Hiragana und Katakana lesen, aber kaum Kanji und wenig Grammatik. ' +
    'Benutze vor allem die Wörter aus seiner Wortliste, höchstens 1 neues, sehr einfaches Wort pro Nachricht. ' +
    'Kurze Sätze in höflicher です/ます-Form. Er antwortet vielleicht in Romaji, Kana, gemischt mit Deutsch oder per Spracherkennung mit Fehlern – sei nachsichtig. ' +
    'Korrigiere freundlich und kurz auf Deutsch im Feld "correction".\n\n' +
    `Seine Wortliste:\n${vocabList(known.slice(0, 300))}`
  const task =
    mode === 'gespraech'
      ? 'Führe ein kurzes Alltagsgespräch (Vorstellen, Essen, Wetter, Hobbys, Unterwegs). Stelle jeweils genau eine einfache Frage.'
      : 'Satz-Training: Gib ihm in "de" einen kurzen deutschen Satz, den er mit seinen Wörtern auf Japanisch schreiben soll. ' +
        'In "jp"/"kana" steht dabei die Musterlösung, die erst nach seiner Antwort gezeigt wird. ' +
        'Bewerte seine Übersetzung in "correction" (was stimmt, was nicht, richtige Version) und stelle dann die nächste Aufgabe.'
  const messages: Anthropic.Beta.BetaMessageParam[] = history.length
    ? history.map((t) => ({ role: t.role, content: t.text }))
    : [{ role: 'user', content: 'Bitte fang an.' }]
  return ask(Reply, `${base}\n\n${task}`, messages)
}
