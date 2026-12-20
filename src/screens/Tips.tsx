import { useState } from 'react'
import { CORE, TOPICS } from '../data/core'
import { KANJI, meaning, type KanjiInfo } from '../data/kanji'
import { normalizeJa } from '../lib/japanese'
import { kanaToRomaji } from '../lib/dict'
import { addWord, findWord, toggleLearnKanji, useStore } from '../lib/store'
import { Jp, SpeakBtn } from './common'
import { KanjiDetail } from './Kanji'

export default function Tips() {
  const s = useStore()
  const [topic, setTopic] = useState(TOPICS[0])
  const [sel, setSel] = useState<KanjiInfo | null>(null)
  const have = new Set(s.words.map((w) => normalizeJa(w.kana)))
  const nextKanji = KANJI.filter((k) => !s.learnKanji.includes(k.k)).slice(0, 10)
  const words = CORE.words.filter((w) => w.t === topic)
  const missing = words.filter((w) => !have.has(normalizeJa(w.kana)))
  const sentences = CORE.sentences.filter((x) => x.t === topic)

  return (
    <div>
      <section className="panel">
        <b>Nächste wichtige Kanji für dich</b>
        <p className="muted small">Die häufigsten Kanji, die noch nicht auf deiner Liste stehen.</p>
        <div className="kgrid">
          {nextKanji.map((k) => (
            <button key={k.k} className="kcell" onClick={() => setSel(k)}>
              <span className="kc">{k.k}</span>
              <small>{meaning(k).split(',')[0]}</small>
              <i>{k.r}</i>
            </button>
          ))}
        </div>
        <button onClick={() => nextKanji.slice(0, 5).forEach((k) => toggleLearnKanji(k.k))}>＋ Die ersten 5 zum Lernen hinzufügen</button>
      </section>
      {sel && <KanjiDetail k={sel} onClose={() => setSel(null)} />}

      <section className="panel">
        <b>Grundwortschatz für den Alltag</b>
        <div className="chips">
          {TOPICS.map((t) => (
            <button key={t} className={t === topic ? 'on' : ''} onClick={() => setTopic(t)}>
              {t}
            </button>
          ))}
        </div>
        {words.map((w) => (
          <div className="line" key={w.jp}>
            <Jp w={w} /> <small className="muted">{kanaToRomaji(w.kana)}</small> <span>{w.de}</span> <SpeakBtn text={w.kana} small />
            {have.has(normalizeJa(w.kana)) || findWord(w.jp, w.kana) ? (
              <span className="ok-mark">✓</span>
            ) : (
              <button className="add" onClick={() => addWord({ jp: w.jp, kana: w.kana, de: w.de, topic: w.t })}>
                +
              </button>
            )}
          </div>
        ))}
        {missing.length > 1 && (
          <button className="primary" onClick={() => missing.forEach((w) => addWord({ jp: w.jp, kana: w.kana, de: w.de, topic: w.t }))}>
            Alle {missing.length} fehlenden Wörter hinzufügen
          </button>
        )}
        {sentences.length > 0 && (
          <>
            <p className="muted small">Nützliche Sätze:</p>
            {sentences.map((x) => (
              <div className="line" key={x.jp}>
                <span className="jp">{x.jp}</span>
                <span className="muted small">{kanaToRomaji(x.kana)} · {x.de}</span>
                <SpeakBtn text={x.kana} small />
                {findWord(x.jp, x.kana) ? (
                  <span className="ok-mark">✓</span>
                ) : (
                  <button className="add" onClick={() => addWord({ jp: x.jp, kana: x.kana, de: x.de, topic: x.t })}>
                    +
                  </button>
                )}
              </div>
            ))}
          </>
        )}
      </section>
    </div>
  )
}
