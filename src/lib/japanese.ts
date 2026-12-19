// Romaji → Hiragana und Hilfsfunktionen zum Vergleichen

const TABLE: Record<string, string> = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  sa: 'さ', shi: 'し', si: 'し', su: 'す', se: 'せ', so: 'そ',
  ta: 'た', chi: 'ち', ti: 'ち', tsu: 'つ', tu: 'つ', te: 'て', to: 'と',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', fu: 'ふ', hu: 'ふ', he: 'へ', ho: 'ほ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wo: 'を', "n'": 'ん',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  za: 'ざ', ji: 'じ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', she: 'しぇ',
  sya: 'しゃ', syu: 'しゅ', syo: 'しょ', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ',
  tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
  '-': 'ー', '.': '。', ',': '、', '?': '？', '!': '！', ' ': ' ',
}

/** Wandelt Romaji in Hiragana um. Bereits japanische Zeichen bleiben erhalten. */
export function romajiToHiragana(input: string): string {
  const s = input.toLowerCase()
  let out = ''
  let i = 0
  while (i < s.length) {
    const c = s[i]
    // Doppelkonsonant → っ
    if (i + 1 < s.length && c === s[i + 1] && /[bcdfghjklmpqrstvwxyz]/.test(c) && c !== 'n') {
      out += 'っ'
      i++
      continue
    }
    let matched = false
    for (const len of [3, 2, 1]) {
      const part = s.slice(i, i + len)
      if (part.length === len && TABLE[part]) {
        out += TABLE[part]
        i += len
        matched = true
        break
      }
    }
    if (matched) continue
    if (c === 'n') {
      const next = s[i + 1]
      if (!next || !/[aiueoy]/.test(next)) {
        out += 'ん'
        i++
        continue
      }
    }
    out += c
    i++
  }
  return out
}

export function katakanaToHiragana(s: string): string {
  return s.replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
}

export function hiraganaToKatakana(s: string): string {
  return s.replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
}

/** Für Vergleiche: Romaji → Kana, Katakana → Hiragana, Satzzeichen/Leerzeichen weg */
export function normalizeJa(s: string): string {
  return katakanaToHiragana(romajiToHiragana(s.trim()))
    .replace(/[\s。、．，！？!?.,・〜~]/g, '')
}

export function hasKanji(s: string): boolean {
  return /[\u4e00-\u9faf\u3400-\u4dbf]/.test(s)
}

export function kanjiIn(s: string): string[] {
  return [...new Set(s.match(/[\u4e00-\u9faf\u3400-\u4dbf]/g) ?? [])]
}

export function isJapanese(s: string): boolean {
  return /[\u3040-\u30ff\u4e00-\u9faf]/.test(s)
}

/** Lockerer Vergleich: は/わ, を/お, へ/え gelten als gleich (Partikel) */
export function sameJa(a: string, b: string): boolean {
  const loose = (x: string) => normalizeJa(x).replace(/は/g, 'わ').replace(/を/g, 'お').replace(/へ/g, 'え').replace(/ー/g, '')
  return normalizeJa(a) === normalizeJa(b) || loose(a) === loose(b)
}
