import { useEffect, useMemo, useRef, useState } from 'react'
import { KANJI, KANJI_BY_CHAR, SOURCES, meaning, type KanjiInfo } from '../data/kanji'
import { addWord, findWord, toggleLearnKanji, useStore } from '../lib/store'
import { Banner, SpeakBtn } from './common'
import { BILD } from '../bilder'
import StrokeOrder, { DrawPad } from './StrokeOrder'

export function KanjiDetail({ k, onClose }: { k: KanjiInfo; onClose: () => void }) {
  const s = useStore()
  const [tab, setTab] = useState<'zeigen' | 'malen'>('zeigen')
  const learning = s.learnKanji.includes(k.k)
  const myWords = s.words.filter((w) => w.jp.includes(k.k))
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [k.k])
  return (
    <div className="panel kdetail" ref={box}>
      <div className="panel-head">
        <b>
          #{k.r} · {k.k} = {meaning(k)}
        </b>
        <button onClick={onClose}>✕</button>
      </div>
      <div className="toggle">
        <button className={tab === 'zeigen' ? 'on' : ''} onClick={() => setTab('zeigen')}>
          Strichfolge
        </button>
        <button className={tab === 'malen' ? 'on' : ''} onClick={() => setTab('malen')}>
          ✍️ Nachzeichnen
        </button>
      </div>
      <div className="center">{tab === 'zeigen' ? <StrokeOrder kanji={k.k} /> : <DrawPad kanji={k.k} />}</div>
      <p className="small">
        <b>On-Lesung:</b> {k.on.join('、') || '–'} · <b>Kun-Lesung:</b> {k.kun.join('、') || '–'}
      </p>
      <p className="small muted">
        {k.s} Striche{k.jlpt ? ` · JLPT N${k.jlpt}` : ''}
        {k.de && ` · engl.: ${k.en}`}
      </p>
      {k.ex && (
        <div className="line">
          <span>
            Beispiel: <b>{k.ex[0]}</b> ({k.ex[1]}) = {k.ex[2]}
          </span>
          <SpeakBtn text={k.ex[1]} small />
          {findWord(k.ex[0], k.ex[1]) ? (
            <span className="ok-mark">✓</span>
          ) : (
            <button className="add" onClick={() => addWord({ jp: k.ex![0], kana: k.ex![1], de: k.ex![2] })}>
              +
            </button>
          )}
        </div>
      )}
      {myWords.length > 0 && (
        <p className="small">Kommt in deinen Wörtern vor: {myWords.map((w) => w.jp).join('、')}</p>
      )}
      <button className={learning ? '' : 'primary'} onClick={() => toggleLearnKanji(k.k)}>
        {learning ? '✓ Auf meiner Lernliste (entfernen)' : '＋ Zum Lernen hinzufügen'}
      </button>
    </div>
  )
}

export default function KanjiScreen() {
  const s = useStore()
  const [filter, setFilter] = useState<'top' | 'mine'>('top')
  const [limit, setLimit] = useState(100)
  const [sel, setSel] = useState<KanjiInfo | null>(null)
  const [q, setQ] = useState('')

  const list = useMemo(() => {
    let l = filter === 'mine' ? (s.learnKanji.map((k) => KANJI_BY_CHAR.get(k)).filter(Boolean) as KanjiInfo[]) : KANJI
    const t = q.trim().toLowerCase()
    if (t) l = l.filter((k) => k.k === t || (k.de ?? '').toLowerCase().includes(t) || k.en.toLowerCase().includes(t))
    return l
  }, [filter, s.learnKanji, q])

  const unknownMine = s.learnKanji.filter((k) => !KANJI_BY_CHAR.has(k))

  return (
    <div>
      <Banner img={BILD.kanji} title="Kanji Schritt für Schritt">
        <b>{s.learnKanji.length}</b> auf deiner Liste · <b>{s.learnKanji.filter((k) => (s.srs[`k:${k}`]?.box ?? 0) >= 3).length}</b> sitzen schon
      </Banner>
      <div className="toggle">
        <button className={filter === 'top' ? 'on' : ''} onClick={() => setFilter('top')}>
          Rangliste
        </button>
        <button className={filter === 'mine' ? 'on' : ''} onClick={() => setFilter('mine')}>
          Meine ({s.learnKanji.length})
        </button>
      </div>
      {sel && <KanjiDetail k={sel} onClose={() => setSel(null)} />}
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kanji oder Bedeutung suchen…" />
      {filter === 'top' && (
        <p className="muted small">
          Die häufigsten Kanji, gemittelt aus {SOURCES.length} Quellen: {SOURCES.join(', ')}. Tippe ein Kanji an.
        </p>
      )}
      <div className="kgrid">
        {list.slice(0, filter === 'top' && !q ? limit : 3000).map((k) => {
          const box = s.srs[`k:${k.k}`]?.box ?? -1
          return (
            <button
              key={k.k}
              className={`kcell ${s.learnKanji.includes(k.k) ? 'mine' : ''} ${box >= 3 ? 'known' : ''}`}
              onClick={() => setSel(k)}
            >
              <span className="kc">{k.k}</span>
              <small>{meaning(k).split(',')[0]}</small>
              {filter === 'top' && <i>{k.r}</i>}
            </button>
          )
        })}
        {filter === 'mine' &&
          unknownMine.map((k) => (
            <button key={k} className="kcell mine" onClick={() => setSel({ r: 0, k, en: '', on: [], kun: [], s: 0, jlpt: null, q: [] })}>
              <span className="kc">{k}</span>
              <small>?</small>
            </button>
          ))}
      </div>
      {filter === 'top' && !q && limit < KANJI.length && (
        <button className="more" onClick={() => setLimit((l) => l + 200)}>
          Mehr anzeigen ({limit} von {KANJI.length})
        </button>
      )}
      {filter === 'mine' && !s.learnKanji.length && (
        <p className="muted center">
          Noch leer. Kanji aus deinen Wörtern kommen automatisch hierher, oder du fügst welche aus der Rangliste hinzu.
        </p>
      )}
      <p className="muted small center">Strichfolgen: KanjiVG (CC BY-SA 3.0)</p>
    </div>
  )
}
