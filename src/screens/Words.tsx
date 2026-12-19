import { useEffect, useMemo, useRef, useState } from 'react'
import { CORE } from '../data/core'
import { KANJI_BY_CHAR, meaning } from '../data/kanji'
import { errorText, suggestFor, type Suggestions } from '../lib/ai'
import { hasKanji, isJapanese, kanjiIn, normalizeJa, romajiToHiragana } from '../lib/japanese'
import { addWord, deleteWord, findWord, parseWordList, useStore, type Word } from '../lib/store'
import { Dots, Jp, SpeakBtn } from './common'

/** Passende Ergänzungen aus dem eingebauten Grundwortschatz */
function localSuggestions(w: Word, words: Word[]) {
  const have = new Set(words.map((x) => normalizeJa(x.kana)))
  const core = CORE.words.find((c) => c.jp === w.jp || normalizeJa(c.kana) === normalizeJa(w.kana))
  const sameTopic = core ? CORE.words.filter((c) => c.t === core.t && !have.has(normalizeJa(c.kana))) : []
  const sentences = CORE.sentences.filter((s) => s.jp.includes(w.jp) || normalizeJa(s.kana).includes(normalizeJa(w.kana)))
  const kanji = kanjiIn(w.jp).map((k) => KANJI_BY_CHAR.get(k)).filter(Boolean)
  return { topic: core?.t, sameTopic: sameTopic.slice(0, 6), sentences, kanji }
}

function SuggestPanel({ word, onClose }: { word: Word; onClose: () => void }) {
  const s = useStore()
  const local = useMemo(() => localSuggestions(word, s.words), [word, s.words])
  const [ai, setAi] = useState<Suggestions | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [word.id])

  const AddBtn = ({ jp, kana, de }: { jp: string; kana: string; de: string }) =>
    findWord(jp, kana) ? (
      <span className="ok-mark">✓</span>
    ) : (
      <button className="add" onClick={() => addWord({ jp, kana, de })}>
        +
      </button>
    )

  return (
    <div className="panel suggest" ref={box}>
      <div className="panel-head">
        <b>Passt zu „{word.jp}“</b>
        <button onClick={onClose}>✕</button>
      </div>
      {local.sameTopic.length > 0 && (
        <>
          <p className="muted small">Weitere Wörter zum Thema {local.topic}:</p>
          {local.sameTopic.map((c) => (
            <div className="line" key={c.jp}>
              <Jp w={c} /> <span>{c.de}</span> <SpeakBtn text={c.kana} small /> <AddBtn {...c} />
            </div>
          ))}
        </>
      )}
      {local.sentences.length > 0 && (
        <>
          <p className="muted small">Damit kannst du schon diese Sätze bilden:</p>
          {local.sentences.map((c) => (
            <div className="line" key={c.jp}>
              <span className="jp">{c.jp}</span> <span className="muted small">{c.de}</span> <SpeakBtn text={c.kana} small />
              <AddBtn {...c} />
            </div>
          ))}
        </>
      )}
      {local.kanji.length > 0 && (
        <p className="small">
          Kanji darin (auf deiner Kanji-Liste):{' '}
          {local.kanji.map((k) => (
            <span key={k!.k} className="kchip">
              {k!.k} = {meaning(k!)}
            </span>
          ))}
        </p>
      )}

      {s.apiKey ? (
        !ai && (
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setErr('')
              try {
                setAi(await suggestFor(word, s.words))
              } catch (e) {
                setErr(errorText(e))
              }
              setBusy(false)
            }}
          >
            {busy ? 'KI überlegt…' : '✨ KI-Vorschläge holen'}
          </button>
        )
      ) : (
        <p className="muted small">Mit einem KI-Schlüssel (Einstellungen) bekommst du hier noch passendere Vorschläge.</p>
      )}
      {err && <p className="error">{err}</p>}
      {ai && (
        <>
          <p className="muted small">KI-Vorschläge:</p>
          {ai.words.map((c) => (
            <div className="line" key={c.jp + c.kana}>
              <Jp w={c} /> <span>{c.de}</span>
              <small className="muted"> {c.why}</small> <SpeakBtn text={c.kana} small /> <AddBtn {...c} />
            </div>
          ))}
          {ai.sentences.map((c) => (
            <div className="line" key={c.jp}>
              <span className="jp">{c.jp}</span> <span className="muted small">{c.kana} · {c.de}</span>{' '}
              <SpeakBtn text={c.kana} small /> <AddBtn {...c} />
            </div>
          ))}
        </>
      )}
    </div>
  )
}

function AddForm({ onAdded }: { onAdded: (w: Word) => void }) {
  const [jp, setJp] = useState('')
  const [kana, setKana] = useState('')
  const [de, setDe] = useState('')
  const [msg, setMsg] = useState('')
  // Romaji werden automatisch in Hiragana umgewandelt
  const jpVal = isJapanese(jp) || !jp ? jp : romajiToHiragana(jp)
  const kanaVal = kana ? (isJapanese(kana) ? kana : romajiToHiragana(kana)) : hasKanji(jpVal) ? '' : jpVal

  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        if (hasKanji(jpVal) && !kanaVal) return setMsg('Bitte die Lesung in Kana oder Romaji angeben.')
        const w = addWord({ jp: jpVal, kana: kanaVal, de })
        if (!w) return setMsg('Das Wort ist schon in deiner Liste (oder ein Feld ist leer).')
        setJp('')
        setKana('')
        setDe('')
        setMsg('')
        onAdded(w)
      }}
    >
      <label>
        Japanisch <small className="muted">(Kanji, Kana oder Romaji)</small>
        <input value={jp} onChange={(e) => setJp(e.target.value)} placeholder="z. B. sumimasen, すみません, 駅" autoCapitalize="off" autoCorrect="off" />
        {jp && jpVal !== jp && <span className="preview">→ {jpVal}</span>}
      </label>
      {hasKanji(jpVal) && (
        <label>
          Lesung <small className="muted">(Kana oder Romaji)</small>
          <input value={kana} onChange={(e) => setKana(e.target.value)} placeholder="z. B. eki" autoCapitalize="off" autoCorrect="off" />
          {kana && kanaVal !== kana && <span className="preview">→ {kanaVal}</span>}
        </label>
      )}
      <label>
        Deutsch
        <input value={de} onChange={(e) => setDe(e.target.value)} placeholder="z. B. Entschuldigung" />
      </label>
      {msg && <p className="error">{msg}</p>}
      <button className="primary">Hinzufügen</button>
    </form>
  )
}

function PasteForm({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const parsed = parseWordList(text)
  return (
    <div className="panel">
      <p className="small">
        Eine Zeile pro Wort: <code>Japanisch ; Lesung ; Deutsch</code> oder <code>Japanisch ; Deutsch</code>. Romaji werden
        automatisch zu Hiragana.
      </p>
      <textarea
        rows={7}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={'すみません ; Entschuldigung\n駅 ; えき ; Bahnhof\ntoire ; Toilette'}
      />
      <p className="muted small">{parsed.length} Wörter erkannt</p>
      {result && <p>{result}</p>}
      <div className="row">
        <button onClick={onClose}>Schließen</button>
        <button
          className="primary"
          onClick={() => {
            let n = 0
            for (const p of parsed) {
              const jp = isJapanese(p.jp) ? p.jp : romajiToHiragana(p.jp)
              const kana = isJapanese(p.kana) ? p.kana : romajiToHiragana(p.kana)
              if (addWord({ jp, kana, de: p.de })) n++
            }
            setResult(`${n} Wörter hinzugefügt, ${parsed.length - n} waren schon da.`)
            setText('')
          }}
        >
          Übernehmen
        </button>
      </div>
    </div>
  )
}

export default function Words() {
  const s = useStore()
  const [mode, setMode] = useState<'none' | 'add' | 'paste'>(s.words.length ? 'none' : 'add')
  const [suggest, setSuggest] = useState<Word | null>(null)
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'neu' | 'schwach' | 'abc'>('neu')

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    let l = s.words.filter((w) => !t || w.jp.includes(t) || w.kana.includes(t) || w.de.toLowerCase().includes(t) || w.kana.includes(romajiToHiragana(t)))
    if (sort === 'schwach') l = [...l].sort((a, b) => (s.srs[`w:${a.id}:m`]?.box ?? 0) - (s.srs[`w:${b.id}:m`]?.box ?? 0))
    if (sort === 'abc') l = [...l].sort((a, b) => a.kana.localeCompare(b.kana, 'ja'))
    return l
  }, [s.words, s.srs, q, sort])

  return (
    <div>
      <div className="toggle">
        <button className={mode === 'add' ? 'on' : ''} onClick={() => setMode(mode === 'add' ? 'none' : 'add')}>
          ＋ Wort
        </button>
        <button className={mode === 'paste' ? 'on' : ''} onClick={() => setMode(mode === 'paste' ? 'none' : 'paste')}>
          📋 Liste einfügen
        </button>
      </div>
      {mode === 'add' && <AddForm onAdded={(w) => setSuggest(w)} />}
      {mode === 'paste' && <PasteForm onClose={() => setMode('none')} />}
      {suggest && <SuggestPanel word={suggest} onClose={() => setSuggest(null)} />}

      <div className="searchrow">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Suchen in ${s.words.length} Wörtern…`} />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="neu">Neueste</option>
          <option value="schwach">Schwächste</option>
          <option value="abc">あいうえお</option>
        </select>
      </div>

      {!s.words.length && (
        <p className="muted center">
          Noch keine Wörter. Trag oben eins ein, füge eine Liste ein oder hol dir welche unter „Tipps“.
        </p>
      )}
      <div className="wordlist">
        {list.map((w) => (
          <div key={w.id} className="wordrow" onClick={() => setSuggest(w)}>
            <Jp w={w} />
            <span className="de">{w.de}</span>
            <Dots n={s.srs[`w:${w.id}:m`]?.box ?? 0} />
            <SpeakBtn text={w.kana} small />
            <button
              className="del"
              onClick={(e) => {
                e.stopPropagation()
                if (confirm(`„${w.jp}“ wirklich löschen?`)) deleteWord(w.id)
              }}
              aria-label="Löschen"
            >
              🗑
            </button>
          </div>
        ))}
      </div>
      {s.words.length > 0 && <p className="muted small center">Tippe auf ein Wort für passende Ergänzungen.</p>}
    </div>
  )
}
