import { useState } from 'react'
import { KANA, ROW_NAMES, type Kana } from '../data/kana'
import { speak } from '../lib/speech'
import { mastery, unlockNextRow, useStore } from '../lib/store'
import ScriptToggle from './ScriptToggle'

export default function Table() {
  const s = useStore()
  const [sel, setSel] = useState<Kana | null>(null)
  const list = KANA[s.script]
  const rows = ROW_NAMES.map((_, r) => list.filter((k) => k.row === r))
  const unlocked = s.unlockedRows[s.script]
  const m = mastery(s)
  const allOpen = unlocked >= rows.length

  return (
    <div>
      <ScriptToggle />
      {sel && (
        <div className="detail" onClick={() => speak(sel.char)}>
          <div className="detail-char">{sel.char}</div>
          <div>
            <div className="detail-romaji">{sel.romaji}</div>
            <div className="muted">💡 {sel.hint}</div>
            {s.cards[sel.id] && (
              <div className="muted small">
                ✓ {s.cards[sel.id].right} · ✗ {s.cards[sel.id].wrong} · Stufe {s.cards[sel.id].box}/5
              </div>
            )}
            <div className="small">🔊 Tippen zum Anhören</div>
          </div>
        </div>
      )}
      <div className="kana-table">
        {rows.map((row, r) => (
          <div key={r} className={`kana-row ${r < unlocked ? '' : 'locked'}`}>
            {row.map((k) => {
              const box = s.cards[k.id]?.box ?? 0
              return (
                <button
                  key={k.id}
                  className={`kana-cell box${box} ${sel?.id === k.id ? 'sel' : ''}`}
                  onClick={() => {
                    setSel(k)
                    speak(k.char)
                  }}
                >
                  <span className="kc">{k.char}</span>
                  <span className="kr">{k.romaji}</span>
                </button>
              )
            })}
          </div>
        ))}
      </div>
      {!allOpen && (
        <div className="unlock">
          <p className="muted">
            {m >= 0.8
              ? 'Super, deine Zeichen sitzen! Bereit für die nächste Reihe.'
              : `Tipp: Erst wenn ca. 80 % sitzen, die nächste Reihe öffnen (gerade ${Math.round(m * 100)} %).`}
          </p>
          <button className="primary" onClick={() => unlockNextRow(s.script)}>
            Nächste Reihe freischalten ({ROW_NAMES[unlocked]}-Reihe)
          </button>
        </div>
      )}
      <p className="muted small center">Farbe = wie gut ein Zeichen sitzt (grau → grün)</p>
    </div>
  )
}
