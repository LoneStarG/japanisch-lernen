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
let SILENT = ''
function bypassMuteSwitch() {
  const nav = navigator as Navigator & { audioSession?: { type: string } }
  try {
    if (nav.audioSession && nav.audioSession.type !== 'playback') nav.audioSession.type = 'playback'
  } catch {
    /* nicht unterstützt */
  }
  try {
    if (!unlockAudio) {
      SILENT = silentWav()
      unlockAudio = new Audio(SILENT)
      unlockAudio.setAttribute('playsinline', '')
      unlockAudio.loop = false
    }
    unlockAudio.src = SILENT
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

function speakDevice(text: string) {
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

// ---------- Google-Stimme (echte Audiodatei, läuft auch im Stumm-Modus) ----------

const KEY_STORE = 'japanisch-lernen-v1'
function googleKey(): string {
  try {
    return JSON.parse(localStorage.getItem(KEY_STORE) ?? '{}').googleTtsKey ?? ''
  } catch {
    return ''
  }
}
function googleVoice(): string {
  try {
    return JSON.parse(localStorage.getItem(KEY_STORE) ?? '{}').googleVoice || 'ja-JP-Neural2-B'
  } catch {
    return 'ja-JP-Neural2-B'
  }
}

const memCache = new Map<string, string>()
const cacheUrl = (text: string, v: string) => `https://tts.local/${encodeURIComponent(v)}/${encodeURIComponent(text)}`

async function googleAudio(text: string): Promise<string> {
  const v = googleVoice()
  const id = v + '|' + text
  if (memCache.has(id)) return memCache.get(id)!
  // dauerhafter Zwischenspeicher: jedes Wort kostet nur einmal
  let cache: Cache | null = null
  try {
    cache = await caches.open('google-tts')
    const hit = await cache.match(cacheUrl(text, v))
    if (hit) {
      const b64 = await hit.text()
      memCache.set(id, b64)
      return b64
    }
  } catch {
    /* Cache API nicht verfügbar */
  }
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(googleKey())}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'ja-JP', name: v },
      audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9 },
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message ?? `Google-Fehler ${res.status}`)
  }
  const { audioContent } = (await res.json()) as { audioContent: string }
  memCache.set(id, audioContent)
  try {
    await cache?.put(cacheUrl(text, v), new Response(audioContent))
  } catch {
    /* egal */
  }
  return audioContent
}

let lastError = ''
export const googleError = () => lastError

/** Liest japanischen Text vor: mit Google-Schlüssel als Audiodatei, sonst mit der Gerätestimme */
export function speak(text: string): Promise<void> {
  if (!text) return Promise.resolve()
  if (!googleKey()) {
    speakDevice(text)
    return Promise.resolve()
  }
  // Im selben Tipp das Audio-Element „freischalten“, damit iOS später abspielen darf
  bypassMuteSwitch()
  const el = unlockAudio
  if (!el) {
    speakDevice(text)
    return Promise.resolve()
  }
  return googleAudio(text)
    .then((b64) => {
      lastError = ''
      el.loop = false
      el.src = 'data:audio/mp3;base64,' + b64
      el.currentTime = 0
      return el.play()
    })
    .catch((e: Error) => {
      lastError = e.message
      speakDevice(text) // Rückfall auf die Gerätestimme
    })
}
