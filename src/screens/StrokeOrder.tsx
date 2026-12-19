import { useEffect, useRef, useState } from 'react'

// Strichfolge aus KanjiVG (CC BY-SA 3.0, Ulrich Apel) über das jsDelivr-CDN
const url = (k: string) =>
  `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${k.codePointAt(0)!.toString(16).padStart(5, '0')}.svg`

const cache = new Map<string, string[]>()

async function loadStrokes(k: string): Promise<string[]> {
  if (cache.has(k)) return cache.get(k)!
  const res = await fetch(url(k))
  if (!res.ok) throw new Error('nicht gefunden')
  const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml')
  const paths = [...doc.querySelectorAll('path')].map((p) => p.getAttribute('d') ?? '').filter(Boolean)
  cache.set(k, paths)
  return paths
}

export function useStrokes(kanji: string) {
  const [strokes, setStrokes] = useState<string[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    setStrokes(null)
    setError(false)
    loadStrokes(kanji)
      .then((s) => alive && setStrokes(s))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [kanji])
  return { strokes, error }
}

/** Zeigt die Striche nacheinander animiert, mit Nummern */
export default function StrokeOrder({ kanji, size = 200 }: { kanji: string; size?: number }) {
  const { strokes, error } = useStrokes(kanji)
  const [run, setRun] = useState(0)
  if (error) return <p className="muted small">Strichfolge offline nicht verfügbar.</p>
  if (!strokes) return <p className="muted small">Lade Strichfolge…</p>
  const per = 0.6
  return (
    <div className="strokes" onClick={() => setRun((r) => r + 1)} title="Tippen zum Wiederholen">
      <svg key={run} viewBox="0 0 109 109" width={size} height={size}>
        <g className="grid">
          <line x1="54.5" y1="0" x2="54.5" y2="109" />
          <line x1="0" y1="54.5" x2="109" y2="54.5" />
        </g>
        {strokes.map((d, i) => (
          <path key={'g' + i} d={d} className="ghost" />
        ))}
        {strokes.map((d, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            className="stroke"
            style={{ animationDelay: `${i * per}s`, animationDuration: `${per * 0.9}s` }}
          />
        ))}
      </svg>
      <small className="muted">
        {strokes.length} Striche · tippen zum Wiederholen
      </small>
    </div>
  )
}

/** Nachzeichnen mit dem Finger über einer blassen Vorlage */
export function DrawPad({ kanji, size = 260 }: { kanji: string; size?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [hint, setHint] = useState(true)
  const { strokes } = useStrokes(kanji)

  const ctx = () => canvas.current!.getContext('2d')!
  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * size, ((e.clientY - r.top) / r.height) * size] as const
  }
  const clear = () => ctx().clearRect(0, 0, size, size)

  return (
    <div className="drawpad">
      <div className="pad" style={{ width: size, height: size }}>
        {hint && strokes && (
          <svg viewBox="0 0 109 109" width={size} height={size} className="template">
            {strokes.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </svg>
        )}
        <canvas
          ref={canvas}
          width={size}
          height={size}
          onPointerDown={(e) => {
            drawing.current = true
            canvas.current!.setPointerCapture(e.pointerId)
            const [x, y] = pos(e)
            const c = ctx()
            c.lineWidth = size / 28
            c.lineCap = 'round'
            c.lineJoin = 'round'
            c.strokeStyle = '#d6455d'
            c.beginPath()
            c.moveTo(x, y)
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return
            const [x, y] = pos(e)
            ctx().lineTo(x, y)
            ctx().stroke()
          }}
          onPointerUp={() => (drawing.current = false)}
        />
      </div>
      <div className="row">
        <button onClick={clear}>Löschen</button>
        <button onClick={() => setHint((h) => !h)}>{hint ? 'Vorlage aus' : 'Vorlage an'}</button>
      </div>
    </div>
  )
}
