import { useMemo } from 'react'
import type { Screen } from '../App'
import { BILD } from '../bilder'
import { currentStreak, dayKey, dueItems, level, todayXp, useStore } from '../lib/store'
import { todaysIdeas } from './Tips'

function greeting() {
  const h = new Date().getHours()
  if (h < 11) return { jp: 'おはよう', de: 'Guten Morgen' }
  if (h < 18) return { jp: 'こんにちは', de: 'Hallo' }
  return { jp: 'こんばんは', de: 'Guten Abend' }
}

export default function Today({ go }: { go: (s: Screen) => void }) {
  const s = useStore()
  const lv = level(s.xp)
  const tx = todayXp(s)
  const due = dueItems(s)
  const talkMin = Math.floor((s.talkSeconds[dayKey()] ?? 0) / 60)
  const strong = s.words.filter((w) => (s.srs[`w:${w.id}:m`]?.box ?? 0) >= 3).length
  const ideas = useMemo(() => todaysIdeas(s, 3), [s])
  const g = greeting()

  return (
    <div className="home">
      <section className="welcome">
        <div>
          <span className="hello">{g.jp}</span>
          <small>{g.de}! Schön, dass du da bist.</small>
        </div>
        <img src={BILD.heute} alt="" />
      </section>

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
        {due.length > 0 && <span className="badge">{due.length}</span>}
      </button>

      {ideas.length > 0 && (
        <button className="ideas-teaser" onClick={() => go('tips')}>
          <span className="small muted">✨ Wörter des Tages</span>
          <span className="teaser-words">
            {ideas.map((w) => (
              <span key={w.jp}>
                <b>{w.jp}</b> <small>{w.de.split(' (')[0]}</small>
              </span>
            ))}
          </span>
          <span className="small accent">Ansehen und lernen →</span>
        </button>
      )}

      <section className="tiles">
        <button className="tile" onClick={() => go('words')}>
          <img src={BILD.woerter} alt="" />
          <b>Wortschatz</b>
          <small>
            {s.words.length} Wörter · {strong} sitzen
          </small>
        </button>
        <button className="tile" onClick={() => go('kanji')}>
          <img src={BILD.kanji} alt="" />
          <b>Kanji</b>
          <small>{s.learnKanji.length} auf deiner Liste</small>
        </button>
        <button className="tile" onClick={() => go('talk')}>
          <img src={BILD.reden} alt="" />
          <b>Sprechen</b>
          <small>Heute {talkMin} von 5 Min.</small>
        </button>
        <button className="tile" onClick={() => go('tips')}>
          <img src={BILD.tipps} alt="" />
          <b>Empfehlungen</b>
          <small>Neue Wörter & Kanji</small>
        </button>
      </section>
    </div>
  )
}
