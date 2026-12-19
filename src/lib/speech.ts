// Japanische Sprachausgabe über die Stimme des Geräts (Web Speech API).
// iOS-Besonderheiten: cancel() direkt vor speak() verschluckt die Ausgabe,
// Stimmen kommen verzögert, und der Stummschalter schaltet die Ausgabe stumm.

let voice: SpeechSynthesisVoice | null = null
let voicesLoaded = false
let current: SpeechSynthesisUtterance | null = null // Referenz halten, sonst bricht Safari ab

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

function pickVoice() {
  const s = synth()
  if (!s) return
  const voices = s.getVoices()
  if (voices.length) voicesLoaded = true
  const ja = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'))
  // bevorzugt lokale Stimmen (z. B. „Kyoko“ auf dem iPhone)
  voice = ja.find((v) => v.localService) ?? ja[0] ?? null
}
if (synth()) {
  pickVoice()
  synth()!.addEventListener?.('voiceschanged', pickVoice)
}

export function canSpeak(): boolean {
  return !!synth()
}

export function voiceInfo(): { loaded: boolean; name: string | null } {
  pickVoice()
  return { loaded: voicesLoaded, name: voice ? `${voice.name} (${voice.lang})` : null }
}

export function speak(text: string) {
  const s = synth()
  if (!s || !text) return
  if (!voice) pickVoice()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  u.rate = 0.85
  if (voice) u.voice = voice
  current = u
  u.onend = () => {
    if (current === u) current = null
  }
  const go = () => {
    s.resume() // iOS hängt manchmal im Pausen-Zustand
    s.speak(u)
  }
  if (s.speaking || s.pending) {
    s.cancel()
    setTimeout(go, 80)
  } else {
    go()
  }
}
