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

// ---------- iPhone-Stummschalter umgehen ----------
// 1) Safari 17+: Audio-Sitzung auf „Wiedergabe“ stellen (ignoriert den Stummschalter)
// 2) Älteres iOS: kurz ein stilles <audio> abspielen, das schaltet die Sitzung ebenfalls um
function silentWav(): string {
  const n = 800 // 0,1 s Stille bei 8 kHz
  const buf = new Uint8Array(44 + n)
  const v = new DataView(buf.buffer)
  const str = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true)
  str(36, 'data'); v.setUint32(40, n, true); buf.fill(128, 44)
  let bin = ''
  buf.forEach((b) => (bin += String.fromCharCode(b)))
  return 'data:audio/wav;base64,' + btoa(bin)
}
let unlockAudio: HTMLAudioElement | null = null
function bypassMuteSwitch() {
  const nav = navigator as Navigator & { audioSession?: { type: string } }
  try {
    if (nav.audioSession && nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback'
  } catch {
    /* nicht unterstützt */
  }
  try {
    if (!unlockAudio) {
      unlockAudio = new Audio(silentWav())
      unlockAudio.setAttribute('playsinline', '')
      unlockAudio.loop = false
    }
    unlockAudio.currentTime = 0
    void unlockAudio.play().catch(() => {})
  } catch {
    /* egal */
  }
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
  bypassMuteSwitch()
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
