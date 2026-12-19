import { useEffect, useMemo, useState } from 'react'
import { speak } from '../lib/speech'
import { addXp, sample, shuffle, unlockedKana, useStore } from '../lib/store'

interface Card {
  key: string
  pair: string
  label: string
  isKana: boolean
}

export default function Memory() {
  const s = useStore()
  const [game, setGame] = useState(0)
  const [mode, setMode] = useState<'romaji' | 'other'>('romaji')
  const cards = useMemo(() => {
    const picks = sample(unlockedKana(s), 6)
    const other = s.script === 'hiragana' ? 'katakana' : 'hiragana'
    const otherPool = unlockedKana(s, other)
    return shuffle(
      picks.flatMap((k): Card[] => {
        const partner = otherPool.find((o) => o.romaji === k.romaji)
        const label = mode === 'other' && partner ? partner.char : k.romaji
        return [
          { key: k.id + 'a', pair: k.id, label: k.char, isKana: true },
          { key: k.id + 'b', pair: k.id, label, isKana: mode === 'other' && !!partner },
        ]
      }),
    )
  }, [game, mode, s.script]) // eslint-disable-line react-hooks/exhaustive-deps

  const [open, setOpen] = useState<string[]>([])
  const [found, setFound] = useState<string[]>([])
  const [moves, setMoves] = useState(0)

  useEffect(() => {
    setOpen([])
    setFound([])
    setMoves(0)
  }, [game, mode, s.script])

  useEffect(() => {
    if (open.length !== 2) return
    const [a, b] = open.map((k) => cards.find((c) => c.key === k)!)
    setMoves((m) => m + 1)
    if (a.pair === b.pair) {
      setFound((f) => [...f, a.pair])
      setOpen([])
      addXp(3)
    } else {
      const t = setTimeout(() => setOpen([]), 900)
      return () => clearTimeout(t)
    }
  }, [open, cards])

  const done = found.length > 0 && found.length * 2 === cards.length

  return (
    <div>
      <div className="toggle">
        <button className={mode === 'romaji' ? 'on' : ''} onClick={() => setMode('romaji')}>
          Zeichen ↔ Romaji
        </button>
        <button className={mode === 'other' ? 'on' : ''} onClick={() => setMode('other')}>
          Hiragana ↔ Katakana
        </button>
      </div>
      <p className="muted center small">Züge: {moves}</p>
      <div className="memory">
        {cards.map((c) => {
          const shown = open.includes(c.key) || found.includes(c.pair)
          return (
            <button
              key={c.key}
              className={`mem ${shown ? 'shown' : ''} ${found.includes(c.pair) ? 'found' : ''} ${c.isKana && shown ? 'jp' : ''}`}
              onClick={() => {
                if (shown || open.length >= 2) return
                if (c.isKana) speak(c.label)
                setOpen((o) => [...o, c.key])
              }}
            >
              {shown ? c.label : '?'}
            </button>
          )
        })}
      </div>
      {done && (
        <div className="center-box">
          <p className="big">🎉 Geschafft in {moves} Zügen!</p>
          <button className="primary" onClick={() => setGame((g) => g + 1)}>
            Neues Spiel
          </button>
        </div>
      )}
    </div>
  )
}
