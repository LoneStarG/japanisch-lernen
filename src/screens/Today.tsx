import type { Screen } from '../App'
import { currentStreak, dayKey, dueItems, level, todayXp, useStore } from '../lib/store'

export default function Today({ go }: { go: (s: Screen) => void }) {
  const s = useStore()
  const lv = level(s.xp)
  const tx = todayXp(s)
  const due = dueItems(s)
  const talkMin = Math.floor((s.talkSeconds[dayKey()] ?? 0) / 60)
  const strong = s.words.filter((w) => (s.srs[`w:${w.id}:m`]?.box ?? 0) >= 3).length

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
          <span>{lv.toNext} XP bis Lv {lv.lvl + 1}</span>
        </div>
        <div className="stat">
          <span className="big">
            {tx}/{s.dailyGoal}
          </span>
          <div className="bar goal">
            <div style={{ width: `${Math.min(1, tx / s.dailyGoal) * 100}%` }} />
          </div>
          <span>{tx >= s.dailyGoal ? 'Ziel geschafft 🎉' : 'XP heute'}</span>
        </div>
      </section>

      <button className="hero" onClick={() => go('review')}>
        <span className="icon">🔁</span>
        <span>
          <b>Täglich wiederholen</b>
          <small>
            {due.length
              ? `${due.length} Karten fällig – Falsches kommt öfter, Richtiges später`
              : s.words.length
                ? 'Alles erledigt ✓ – Extra-Runde möglich'
                : 'Füge zuerst ein paar Wörter hinzu'}
          </small>
        </span>
      </button>

      <section className="tiles">
        <button className="tile" onClick={() => go('words')}>
          <span className="icon">📒</span>
          <b>Wortschatz</b>
          <small>
            {s.words.length} Wörter · {strong} sitzen
          </small>
        </button>
        <button className="tile" onClick={() => go('kanji')}>
          <span className="icon">漢</span>
          <b>Kanji</b>
          <small>{s.learnKanji.length} auf deiner Liste</small>
        </button>
        <button className="tile" onClick={() => go('talk')}>
          <span className="icon">💬</span>
          <b>Sprechen</b>
          <small>Heute {talkMin} von 5 Min.</small>
        </button>
        <button className="tile" onClick={() => go('tips')}>
          <span className="icon">💡</span>
          <b>Empfehlungen</b>
          <small>Wichtige Wörter & Kanji</small>
        </button>
      </section>
    </div>
  )
}
