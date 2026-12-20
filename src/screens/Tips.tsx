import { useMemo, useState } from 'react'
import { KANJI, meaning, type KanjiInfo } from '../data/kanji'
import { IDEAS, PRIO_LABEL, dailyIdeas, ideaKey, type Idea } from '../data/vorschlaege'
import { kanaToRomaji } from '../lib/dict'
import {
  addWord,
  hideIdea,
  ideasSeed,
  knowsWord,
  nextIdeasRound,
  restoreIdeas,
  toggleLearnKanji,
  useStore,
  type AppState,
} from '../lib/store'
import { Banner, Jp, SpeakBtn } from './common'
import { KanjiDetail } from './Kanji'
import { BILD } from '../bilder'

const TOPICS = [...new Set(IDEAS.map((w) => w.t))]

const learn = (w: Idea) => addWord({ jp: w.jp, kana: w.kana, de: w.de, topic: w.t })

/** Die Wörter des Tages für den aktuellen Stand (wird auch auf „Heute“ benutzt) */
export function todaysIdeas(s: AppState, n = 8) {
  const hidden = new Set(s.ideasHidden)
  return dailyIdeas(ideasSeed(s), (w) => hidden.has(ideaKey(w)) || knowsWord(w.jp, w.kana, s), n)
}

function IdeaCard({ w }: { w: Idea }) {
  return (
    <div className={`idea p${w.p} ${w.satz ? 'satz' : ''}`}>
      <div className={`idea-jp ${[...w.jp].length > 4 ? 'long' : ''}`}>{w.satz ? <span className="jp satz">{w.jp}</span> : <Jp w={w} />}</div>
      <div className="idea-de">
        <span>{w.de}</span>
        <small className="muted">{kanaToRomaji(w.kana)}</small>
        <span className="tags">
          <span className={`tag prio p${w.p}`}>{PRIO_LABEL[w.p]}</span>
          <span className="tag">{w.t}</span>
        </span>
      </div>
      <div className="idea-act">
        <button className="learn" onClick={() => learn(w)} aria-label="Lernen" title="Zu meinen Wörtern">
          ＋
        </button>
        <span>
          <SpeakBtn text={w.kana} small />
          <button className="hide" onClick={() => hideIdea(ideaKey(w))} aria-label="Nicht vorschlagen" title="Nicht mehr vorschlagen">
            ✕
          </button>
        </span>
      </div>
    </div>
  )
}

function DailyIdeas() {
  const s = useStore()
  const ideas = useMemo(() => todaysIdeas(s), [s])
  const basics = IDEAS.filter((w) => w.p === 1)
  const basicsKnown = basics.filter((w) => knowsWord(w.jp, w.kana, s)).length
  const today = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section className="panel ideas">
      <div className="panel-head">
        <span>
          <b>Wörter des Tages</b>
          <br />
          <small className="muted">{today}</small>
        </span>
        <button onClick={nextIdeasRound} title="Andere Vorschläge">
          🔄 Andere
        </button>
      </div>
      <div className="basis">
        <small>
          Reise-Basis: <b>{basicsKnown}</b> von {basics.length} Wörtern gelernt
        </small>
        <div className="bar goal">
          <div style={{ width: `${(basicsKnown / basics.length) * 100}%` }} />
        </div>
      </div>
      {ideas.length ? (
        <div className="idea-list">
          {ideas.map((w) => (
            <IdeaCard key={ideaKey(w)} w={w} />
          ))}
        </div>
      ) : (
        <p className="muted center">Du kennst schon alle Vorschläge – stark! 🎉</p>
      )}
      {ideas.length > 1 && (
        <button className="primary" onClick={() => ideas.forEach(learn)}>
          Alle {ideas.length} lernen
        </button>
      )}
      <p className="muted small center">
        Wichtige Alltags- und Reisewörter kommen zuerst. Was du lernst oder mit ✕ ausblendest, wird sofort ersetzt – und
        jeden Morgen gibt es eine neue Auswahl.
        {s.ideasHidden.length > 0 && (
          <>
            {' '}
            <button className="linkish" onClick={restoreIdeas}>
              {s.ideasHidden.length} ausgeblendete zurückholen
            </button>
          </>
        )}
      </p>
    </section>
  )
}

function TopicBrowser() {
  const s = useStore()
  const [topic, setTopic] = useState(TOPICS[0])
  const [showKnown, setShowKnown] = useState(false)
  const all = IDEAS.filter((w) => w.t === topic).sort((a, b) => a.p - b.p)
  const open = all.filter((w) => !knowsWord(w.jp, w.kana, s))
  const shown = showKnown ? all : open
  const known = all.length - open.length

  return (
    <section className="panel">
      <b>Nach Thema stöbern</b>
      <div className="chips scroll">
        {TOPICS.map((t) => {
          const left = IDEAS.filter((w) => w.t === t && !knowsWord(w.jp, w.kana, s)).length
          return (
            <button key={t} className={t === topic ? 'on' : ''} onClick={() => setTopic(t)}>
              {t} {left > 0 ? <small className="count">{left}</small> : '✓'}
            </button>
          )
        })}
      </div>
      <div className="topic-list">
        {shown.map((w) => {
          const have = knowsWord(w.jp, w.kana, s)
          return (
            <div className={`line ${have ? 'known' : ''}`} key={ideaKey(w)}>
              {w.satz ? <span className="jp satz">{w.jp}</span> : <Jp w={w} />}
              <span>
                {w.p === 1 && !have && <span className="star" title="Reise-Basis">★ </span>}
                {w.de}
                <br />
                <small className="muted">{kanaToRomaji(w.kana)}</small>
              </span>
              <SpeakBtn text={w.kana} small />
              {have ? (
                <span className="ok-mark">✓</span>
              ) : (
                <button className="add" onClick={() => learn(w)}>
                  +
                </button>
              )}
            </div>
          )
        })}
        {!shown.length && <p className="muted center small">Alle Wörter zu „{topic}“ sind schon in deiner Liste ✓</p>}
      </div>
      <div className="row">
        {known > 0 && <button onClick={() => setShowKnown(!showKnown)}>{showKnown ? 'Gelernte ausblenden' : `Gelernte zeigen (${known})`}</button>}
        {open.length > 1 && (
          <button className="primary" onClick={() => open.forEach(learn)}>
            Alle {open.length} lernen
          </button>
        )}
      </div>
    </section>
  )
}

export default function Tips() {
  const s = useStore()
  const [sel, setSel] = useState<KanjiInfo | null>(null)
  const nextKanji = KANJI.filter((k) => !s.learnKanji.includes(k.k)).slice(0, 10)

  return (
    <div>
      <Banner img={BILD.tipps} title="Neue Wörter entdecken">
        Jeden Tag frische Vorschläge – die nützlichsten für Alltag und Reise zuerst.
      </Banner>
      <DailyIdeas />
      <TopicBrowser />

      <section className="panel">
        <b>Nächste wichtige Kanji</b>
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
    </div>
  )
}
