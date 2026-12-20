import { useEffect, useMemo, useRef, useState } from 'react'
import { kanaToRomaji, lookup, meaningOf, writing, type Entry } from '../lib/dict'
import { IDEAS } from '../data/vorschlaege'
import { KANJI_BY_CHAR, meaning } from '../data/kanji'
import { errorText, suggestFor, type Suggestions } from '../lib/ai'
import { isJapanese, kanjiIn, normalizeJa, romajiToHiragana } from '../lib/japanese'
import { addWord, deleteWord, findWord, parseWordList, useStore, type Word } from '../lib/store'
import { Banner, Dots, Jp, Picture, SpeakBtn } from './common'
import { BILD } from '../bilder'

/** Passende Ergänzungen aus dem eingebauten Grundwortschatz */
function localSuggestions(w: Word, words: Word[]) {
  const have = new Set(words.map((x) => normalizeJa(x.kana)))
  const core = IDEAS.find((c) => !c.satz && (c.jp === w.jp || normalizeJa(c.kana) === normalizeJa(w.kana))) ?? (w.topic ? { t: w.topic } : undefined)
  // gleiches Thema, wichtigste zuerst, schon bekannte nicht
  const sameTopic = core
    ? IDEAS.filter((c) => c.t === core.t && !c.satz && !have.has(normalizeJa(c.kana))).sort((a, b) => a.p - b.p)
    : []
  const sentences = IDEAS.filter((s) => s.satz && (s.jp.includes(w.jp) || normalizeJa(s.kana).includes(normalizeJa(w.kana)))).slice(0, 4)
  const kanji = kanjiIn(w.jp).map((k) => KANJI_BY_CHAR.get(k)).filter(Boolean)
  return { topic: core?.t, sameTopic: sameTopic.slice(0, 5), sentences, kanji }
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

function Candidates({ list, onPick }: { list: Entry[]; onPick: (e: Entry) => void }) {
  if (!list.length) return null
  return (
    <div className="cands">
      <small className="muted">Treffer im Wörterbuch – antippen zum Übernehmen:</small>
      {list.map((e, i) => (
        <button type="button" key={i} className="cand" onClick={() => onPick(e)}>
          <span className="jp">
            <span>{writing(e)}</span>
            {writing(e) !== e.kana[0] && <small className="reading">{e.kana[0]}</small>}
          </span>
          <span className="cand-de">
            <small className="muted">{kanaToRomaji(e.kana[0])}</small>
            <br />
            {meaningOf(e)}
            {!e.de && <small className="muted"> (engl.)</small>}
          </span>
        </button>
      ))}
    </div>
  )
}

type Field = 'romaji' | 'kana' | 'kanji' | 'de' | 'usual'

function AddForm({ onAdded }: { onAdded: (w: Word) => void }) {
  const empty = { romaji: '', kana: '', kanji: '', de: '', usual: '' }
  const [f, setF] = useState<Record<Field, string>>(empty)
  const [usualTouched, setUsualTouched] = useState(false)
  const [cands, setCands] = useState<Entry[]>([])
  const [msg, setMsg] = useState('')
  const timer = useRef<number>(0)

  const search = (q: string) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => setCands(q.trim().length >= 2 || isJapanese(q) ? await lookup(q) : []), 250)
  }

  const change = (field: Field, v: string) => {
    const next = { ...f, [field]: v }
    if (field === 'romaji') next.kana = v ? romajiToHiragana(v.toLowerCase()).replace(/[a-z']/g, '') : ''
    if (field === 'kana') {
      const k = isJapanese(v) ? v : romajiToHiragana(v)
      next.kana = k
      next.romaji = kanaToRomaji(k)
    }
    if (field === 'usual') setUsualTouched(true)
    else if (!usualTouched) next.usual = next.kanji || next.kana
    setF(next)
    setMsg('')
    if (field !== 'usual') search(v)
  }

  const pick = (e: Entry) => {
    setF({ romaji: kanaToRomaji(e.kana[0]), kana: e.kana[0], kanji: e.kanji[0] ?? '', de: meaningOf(e), usual: writing(e) })
    setUsualTouched(false)
    setCands([])
  }

  const input = (field: Field, label: string, ph: string) => (
    <label>
      {label}
      <input
        value={f[field]}
        onChange={(e) => change(field, e.target.value)}
        placeholder={ph}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
      />
    </label>
  )

  return (
    <form
      className="panel addform"
      onSubmit={(e) => {
        e.preventDefault()
        const kana = f.kana.trim()
        if (!kana) return setMsg('Bitte mindestens Romaji oder Kana angeben.')
        if (!f.de.trim()) return setMsg('Bitte eine deutsche Bedeutung angeben (oder oben einen Treffer antippen).')
        const kanji = f.kanji.trim()
        const jp = f.usual.trim() || kanji || kana
        const w = addWord({ jp, kana, kanji: kanji || undefined, de: f.de })
        if (!w) return setMsg('Das Wort ist schon in deiner Liste.')
        setF(empty)
        setUsualTouched(false)
        setCands([])
        onAdded(w)
      }}
    >
      <p className="small muted">Tippe in irgendein Feld – den Rest fülle ich aus dem Wörterbuch aus.</p>
      <div className="grid2">
        {input('romaji', 'Romaji', 'z. B. sumimasen')}
        {input('kana', 'Hiragana / Katakana', 'z. B. すみません')}
        {input('kanji', 'Kanji', 'z. B. 駅')}
        {input('de', 'Deutsch', 'z. B. Bahnhof')}
      </div>
      <Candidates list={cands} onPick={pick} />
      <div className="full">{input('usual', 'Im Alltag geschrieben', 'z. B. すみません oder 駅')}</div>
      <p className="small muted">„Im Alltag geschrieben“ ist die Form, die Japaner normalerweise benutzen – manche Wörter haben Kanji, werden aber meist in Kana geschrieben (z. B. すみません statt 済みません). So zeigt die App das Wort beim Lernen an.</p>
      {msg && <p className="error">{msg}</p>}
      <button className="primary">Hinzufügen</button>
    </form>
  )
}

function PasteForm({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const parsed = parseWordList(text)
  return (
    <div className="panel">
      <p className="small">
        Eine Zeile pro Wort. Es reicht ein einzelnes Wort in Romaji, Kana, Kanji oder auf Deutsch, den Rest ergänze ich aus dem
        Wörterbuch. Du kannst auch alles selbst angeben: <code>駅 ; えき ; Bahnhof</code>
      </p>
      <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder={'sumimasen\nトイレ\n駅 ; えき ; Bahnhof\nKatze'} />
      <p className="muted small">{parsed.length} Zeilen erkannt</p>
      {result && <p>{result}</p>}
      <div className="row">
        <button onClick={onClose}>Schließen</button>
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            let n = 0
            const missing: string[] = []
            for (const p of parsed) {
              if (p.de) {
                const jp = isJapanese(p.jp) ? p.jp : romajiToHiragana(p.jp)
                const kana = isJapanese(p.kana) ? p.kana : romajiToHiragana(p.kana)
                if (addWord({ jp, kana, de: p.de })) n++
                continue
              }
              const [e] = await lookup(p.jp, 1)
              if (!e) {
                missing.push(p.jp)
                continue
              }
              if (addWord({ jp: writing(e), kana: e.kana[0], kanji: e.kanji[0], de: meaningOf(e) })) n++
            }
            setResult(`${n} Wörter hinzugefügt.${missing.length ? ` Nicht gefunden: ${missing.join(', ')}` : ''}`)
            setText(missing.join('\n'))
            setBusy(false)
          }}
        >
          {busy ? 'Suche…' : 'Übernehmen'}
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

  const strong = s.words.filter((w) => (s.srs[`w:${w.id}:m`]?.box ?? 0) >= 3).length
  return (
    <div>
      <Banner img={BILD.woerter} title="Dein Wortschatz">
        <b>{s.words.length}</b> Wörter · <b>{strong}</b> sitzen schon
      </Banner>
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
        <p className="muted center empty">
          <Picture img={BILD.leer} size={150} />
          <br />
          Noch keine Wörter. Trag oben eins ein, füge eine Liste ein oder hol dir welche unter „Tipps“.
        </p>
      )}
      <div className="wordlist">
        {list.map((w) => (
          <div key={w.id} className="wordrow" onClick={() => setSuggest(w)}>
            <Jp w={w} />
            <span className="de">
              {w.de}
              <br />
              <small className="muted">{kanaToRomaji(w.kana)}</small>
            </span>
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
