import type { Screen } from '../App'
import {
  currentStreak,
  dueKana,
  level,
  mastery,
  resetProgress,
  setDailyGoal,
  todayXp,
  unlockedKana,
  useStore,
} from '../lib/store'
import ScriptToggle from './ScriptToggle'

export default function Home({ go }: { go: (s: Screen) => void }) {
  const s = useStore()
  const lv = level(s.xp)
  const tx = todayXp(s)
  const due = dueKana(s).length
  const unlocked = unlockedKana(s).length
  const m = mastery(s)

  return (
    <div className="home">
      <section className="stats">
        <div className="stat">
          <span className="big">🔥 {currentStreak(s)}</span>
          <span>Tage am Stück</span>
        </div>
        <div className="stat">
          <span className="big">Lv {lv.lvl}</span>
          <div className="bar">
            <div style={{ width: `${lv.progress * 100}%` }} />
          </div>
          <span>{lv.toNext} XP bis Level {lv.lvl + 1}</span>
        </div>
        <div className="stat">
          <span className="big">
            {tx}/{s.dailyGoal}
          </span>
          <div className="bar goal">
            <div style={{ width: `${Math.min(1, tx / s.dailyGoal) * 100}%` }} />
          </div>
          <span>{tx >= s.dailyGoal ? 'Tagesziel geschafft! 🎉' : 'XP heute'}</span>
        </div>
      </section>

      <ScriptToggle />
      <p className="muted center">
        {unlocked} Zeichen freigeschaltet · {Math.round(m * 100)} % sitzen schon
      </p>

      <section className="tiles">
        <button className="tile" onClick={() => go('cards')}>
          <span className="icon">🃏</span>
          <b>Karteikarten</b>
          <small>{due ? `${due} fällig` : 'Alles wiederholt ✓'}</small>
        </button>
        <button className="tile" onClick={() => go('table')}>
          <span className="icon">あ</span>
          <b>Kana-Tabelle</b>
          <small>Anhören & neue Reihen</small>
        </button>
        <button className="tile" onClick={() => go('rain')}>
          <span className="icon">🌧️</span>
          <b>Kana-Regen</b>
          <small>Rekord: {s.highscores[`rain-${s.script}`] ?? 0}</small>
        </button>
        <button className="tile" onClick={() => go('listen')}>
          <span className="icon">👂</span>
          <b>Hör-Quiz</b>
          <small>Rekord: {s.highscores[`listen-${s.script}`] ?? 0}/10</small>
        </button>
        <button className="tile" onClick={() => go('memory')}>
          <span className="icon">🧠</span>
          <b>Memory</b>
          <small>Paare finden</small>
        </button>
      </section>

      <details className="settings">
        <summary>Einstellungen</summary>
        <label>
          Tagesziel (XP):{' '}
          <select value={s.dailyGoal} onChange={(e) => setDailyGoal(Number(e.target.value))}>
            {[20, 50, 100, 200].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <button
          className="danger"
          onClick={() => {
            if (confirm('Wirklich den gesamten Fortschritt löschen?')) resetProgress()
          }}
        >
          Fortschritt zurücksetzen
        </button>
      </details>
    </div>
  )
}
