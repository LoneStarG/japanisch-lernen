import { useRef, useState } from 'react'
import type { Screen } from '../App'
import { speak, voiceInfo } from '../lib/speech'
import { exportBackup, importBackup, resetProgress, setSettings, useStore, type AiModel } from '../lib/store'

const MODELS: { id: AiModel; label: string }[] = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (beste Qualität)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (günstiger)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (am günstigsten, schnell)' },
]

export default function Settings({ go }: { go: (s: Screen) => void }) {
  const s = useStore()
  const [key, setKey] = useState(s.apiKey)
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)

  return (
    <div className="settings-page">
      <section className="panel">
        <b>KI für Gespräche & Vorschläge</b>
        <p className="small muted">
          Du brauchst einen eigenen API-Schlüssel von Anthropic (console.anthropic.com → API Keys). Er wird nur auf diesem Gerät
          gespeichert und direkt an Anthropic geschickt. Kosten entstehen pro Nutzung über dein Anthropic-Konto.
        </p>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="sk-ant-…"
          autoComplete="off"
        />
        <button
          className="primary"
          onClick={() => {
            setSettings({ apiKey: key.trim() })
            setMsg('Schlüssel gespeichert.')
          }}
        >
          Speichern
        </button>
        <label>
          Modell:{' '}
          <select value={s.model} onChange={(e) => setSettings({ model: e.target.value as AiModel })}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="panel">
        <b>Ton-Test</b>
        <p className="small muted">
          {(() => {
            const v = voiceInfo()
            return v.name
              ? `Japanische Stimme: ${v.name}`
              : v.loaded
                ? 'Auf diesem Gerät ist keine japanische Stimme installiert (iPhone: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Japanisch).'
                : 'Stimmen werden noch geladen …'
          })()}
        </p>
        <p className="small muted">Die App versucht, auch im Stumm-Modus abzuspielen. Falls es auf deinem iPhone trotzdem still bleibt, liegt es an der iOS-Version.</p>
        <button onClick={() => speak('こんにちは、すみません')}>🔊 Test: こんにちは</button>
      </section>

      <section className="panel">
        <b>Lernziel</b>
        <label>
          Tagesziel (XP):{' '}
          <select value={s.dailyGoal} onChange={(e) => setSettings({ dailyGoal: Number(e.target.value) })}>
            {[20, 50, 100, 200].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="panel">
        <b>Sicherung</b>
        <p className="small muted">
          Dein Wortschatz liegt auf diesem Gerät. Mit einer Sicherungsdatei kannst du ihn auf ein anderes Gerät übertragen.
        </p>
        <div className="row">
          <button
            onClick={() => {
              const blob = new Blob([exportBackup()], { type: 'application/json' })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(blob)
              a.download = `japanisch-sicherung-${new Date().toISOString().slice(0, 10)}.json`
              a.click()
            }}
          >
            ⬇️ Sicherung speichern
          </button>
          <button onClick={() => file.current?.click()}>⬆️ Sicherung laden</button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            try {
              if (confirm('Aktuellen Stand durch die Sicherung ersetzen?')) {
                importBackup(await f.text())
                setMsg('Sicherung geladen.')
              }
            } catch (err) {
              setMsg(`Fehler: ${(err as Error).message}`)
            }
          }}
        />
      </section>

      <section className="panel">
        <b>Kana-Ecke</b>
        <p className="small muted">Die alten Hiragana/Katakana-Spiele zum Auffrischen.</p>
        <button onClick={() => go('kana')}>Öffnen</button>
      </section>

      {msg && <p className="center">{msg}</p>}

      <button
        className="danger"
        onClick={() => {
          if (confirm('Wirklich ALLE Wörter und den Fortschritt löschen?')) resetProgress()
        }}
      >
        Alles zurücksetzen
      </button>
    </div>
  )
}
