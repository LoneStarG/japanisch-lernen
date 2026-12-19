import { setScript, useStore } from '../lib/store'

export default function ScriptToggle() {
  const s = useStore()
  return (
    <div className="toggle">
      <button className={s.script === 'hiragana' ? 'on' : ''} onClick={() => setScript('hiragana')}>
        あ Hiragana
      </button>
      <button className={s.script === 'katakana' ? 'on' : ''} onClick={() => setScript('katakana')}>
        ア Katakana
      </button>
    </div>
  )
}
