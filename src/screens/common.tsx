import type { ReactNode } from 'react'
import { speak } from '../lib/speech'
import type { Word } from '../lib/store'
import { hasKanji } from '../lib/japanese'

export function SpeakBtn({ text, small }: { text: string; small?: boolean }) {
  return (
    <button
      className={`speak ${small ? 'sm' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        speak(text)
      }}
      aria-label="Anhören"
    >
      🔊
    </button>
  )
}

/** Japanisches Wort mit Lesung darunter, wenn Kanji enthalten sind */
export function Jp({ w, big }: { w: Pick<Word, 'jp' | 'kana'>; big?: boolean }) {
  return (
    <span className={`jp ${big ? 'big-jp' : ''}`}>
      <span>{w.jp}</span>
      {hasKanji(w.jp) && w.kana !== w.jp && <small className="reading">{w.kana}</small>}
    </span>
  )
}

/** Kopfbereich mit Illustration */
export function Banner({ img, title, children }: { img: string; title: string; children?: ReactNode }) {
  return (
    <section className="banner">
      <div>
        <b>{title}</b>
        {children && <p>{children}</p>}
      </div>
      <img src={img} alt="" />
    </section>
  )
}

/** Große Illustration für leere Zustände und Erfolge */
export function Picture({ img, size = 180 }: { img: string; size?: number }) {
  return <img className="picture" src={img} alt="" width={size} height={size} />
}

export function Dots({ n, max = 6 }: { n: number; max?: number }) {
  return (
    <span className="dots" title={`Stufe ${n}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < n ? 'on' : ''} />
      ))}
    </span>
  )
}
