// Wortvorschläge für „Wörter des Tages“.
// p = Wichtigkeit: 1 = unverzichtbar im Alltag / auf Reisen, 2 = sehr nützlich, 3 = gut zu wissen.
// Zusammen mit dem Grundwortschatz (core.json) ergibt das den Vorschlags-Pool.
import { CORE } from './core'

export interface Idea {
  jp: string
  kana: string
  de: string
  t: string // Thema
  p: 1 | 2 | 3
  satz?: boolean
}

type Row = [jp: string, kana: string, de: string, p: 1 | 2 | 3]

const LISTS: Record<string, Row[]> = {
  Floskeln: [
    ['どうぞ', 'どうぞ', 'bitte schön (beim Anbieten)', 1],
    ['どうも', 'どうも', 'danke (kurz) / hallo', 1],
    ['そうですね', 'そう です ね', 'stimmt / tja …', 1],
    ['結構です', 'けっこう です', 'nein danke (höflich ablehnen)', 1],
    ['いらっしゃいませ', 'いらっしゃいませ', 'Willkommen! (hört man in jedem Laden)', 1],
    ['ちょっと待ってください', 'ちょっと まって ください', 'einen Moment bitte', 1],
    ['いりません', 'いりません', 'brauche ich nicht', 2],
    ['失礼します', 'しつれい します', 'Entschuldigung (beim Eintreten / Gehen)', 2],
    ['お疲れ様です', 'おつかれさま です', 'danke für die Mühe / gute Arbeit', 2],
    ['いいですね', 'いい です ね', 'das ist schön! / gute Idee!', 2],
    ['本当', 'ほんとう', 'wirklich', 2],
    ['じゃあね', 'じゃあ ね', 'tschüss (locker)', 2],
    ['また明日', 'また あした', 'bis morgen', 2],
    ['少々お待ちください', 'しょうしょう おまち ください', 'einen Moment bitte (Personal, sehr höflich)', 2],
    ['温めますか', 'あたためます か', 'Soll ich es aufwärmen? (im Konbini)', 2],
    ['かしこまりました', 'かしこまりました', 'sehr wohl / verstanden (Personal)', 3],
    ['気をつけて', 'き を つけて', 'pass auf dich auf', 3],
    ['おめでとう', 'おめでとう', 'Glückwunsch', 3],
    ['お先に', 'おさきに', 'nach Ihnen / ich gehe schon mal', 3],
  ],
  Unterwegs: [
    ['出口', 'でぐち', 'Ausgang', 1],
    ['入口', 'いりぐち', 'Eingang', 1],
    ['乗り換え', 'のりかえ', 'Umsteigen', 1],
    ['新幹線', 'しんかんせん', 'Shinkansen (Schnellzug)', 1],
    ['乗る', 'のる', 'einsteigen / fahren mit', 1],
    ['降りる', 'おりる', 'aussteigen', 1],
    ['次', 'つぎ', 'nächste/r', 1],
    ['改札', 'かいさつ', 'Ticketschranke', 2],
    ['ホーム', 'ホーム', 'Bahnsteig', 2],
    ['何番線', 'なんばんせん', 'welches Gleis?', 2],
    ['地図', 'ちず', 'Karte / Stadtplan', 2],
    ['ICカード', 'アイシーカード', 'IC-Karte (Suica, Pasmo)', 2],
    ['歩く', 'あるく', 'zu Fuß gehen', 2],
    ['飛行機', 'ひこうき', 'Flugzeug', 2],
    ['終電', 'しゅうでん', 'letzter Zug', 3],
    ['時刻表', 'じこくひょう', 'Fahrplan', 3],
    ['片道', 'かたみち', 'einfache Fahrt', 3],
    ['往復', 'おうふく', 'hin und zurück', 3],
    ['指定席', 'していせき', 'reservierter Sitzplatz', 3],
    ['自由席', 'じゆうせき', 'nicht reservierter Platz', 3],
    ['自転車', 'じてんしゃ', 'Fahrrad', 3],
    ['コインロッカー', 'コインロッカー', 'Schließfach', 3],
  ],
  Orte: [
    ['前', 'まえ', 'vor / vorne', 1],
    ['コンビニ', 'コンビニ', 'Konbini (24-h-Laden)', 1],
    ['後ろ', 'うしろ', 'hinten / hinter', 2],
    ['上', 'うえ', 'oben / auf', 2],
    ['下', 'した', 'unten / unter', 2],
    ['中', 'なか', 'drinnen / in', 2],
    ['外', 'そと', 'draußen', 2],
    ['隣', 'となり', 'nebenan / neben', 2],
    ['〜階', '〜かい', '… Stock (Etage)', 2],
    ['エレベーター', 'エレベーター', 'Aufzug', 2],
    ['寺', 'てら', 'Tempel', 2],
    ['神社', 'じんじゃ', 'Schrein', 2],
    ['公園', 'こうえん', 'Park', 2],
    ['銀行', 'ぎんこう', 'Bank', 2],
    ['山', 'やま', 'Berg', 2],
    ['海', 'うみ', 'Meer', 2],
    ['東京', 'とうきょう', 'Tokio', 2],
    ['角', 'かど', 'Ecke', 3],
    ['信号', 'しんごう', 'Ampel', 3],
    ['階段', 'かいだん', 'Treppe', 3],
    ['川', 'かわ', 'Fluss', 3],
    ['城', 'しろ', 'Burg', 3],
    ['町', 'まち', 'Stadt / Viertel', 3],
    ['博物館', 'はくぶつかん', 'Museum', 3],
    ['郵便局', 'ゆうびんきょく', 'Post', 3],
    ['京都', 'きょうと', 'Kyoto', 3],
    ['大阪', 'おおさか', 'Osaka', 3],
    ['観光', 'かんこう', 'Sightseeing', 3],
    ['入場料', 'にゅうじょうりょう', 'Eintritt (Preis)', 3],
  ],
  Essen: [
    ['乾杯', 'かんぱい', 'Prost!', 1],
    ['二人', 'ふたり', 'zwei Personen', 1],
    ['一人', 'ひとり', 'eine Person / allein', 1],
    ['おすすめ', 'おすすめ', 'Empfehlung', 1],
    ['席', 'せき', 'Platz / Sitz', 2],
    ['注文', 'ちゅうもん', 'Bestellung', 2],
    ['持ち帰り', 'もちかえり', 'zum Mitnehmen', 2],
    ['店内', 'てんない', 'hier essen (im Laden)', 2],
    ['箸', 'はし', 'Essstäbchen', 2],
    ['辛い', 'からい', 'scharf', 2],
    ['甘い', 'あまい', 'süß', 2],
    ['朝ご飯', 'あさごはん', 'Frühstück', 2],
    ['昼ご飯', 'ひるごはん', 'Mittagessen', 2],
    ['晩ご飯', 'ばんごはん', 'Abendessen', 2],
    ['鶏肉', 'とりにく', 'Hähnchen', 2],
    ['豚肉', 'ぶたにく', 'Schweinefleisch', 2],
    ['牛肉', 'ぎゅうにく', 'Rindfleisch', 2],
    ['卵', 'たまご', 'Ei', 2],
    ['お酒', 'おさけ', 'Alkohol / Sake', 2],
    ['お弁当', 'おべんとう', 'Bento (Lunchbox)', 2],
    ['定食', 'ていしょく', 'Set-Menü', 2],
    ['おにぎり', 'おにぎり', 'Reisbällchen', 2],
    ['ベジタリアン', 'ベジタリアン', 'Vegetarier/in', 2],
    ['お湯', 'おゆ', 'heißes Wasser', 3],
    ['牛乳', 'ぎゅうにゅう', 'Milch', 3],
    ['果物', 'くだもの', 'Obst', 3],
    ['醤油', 'しょうゆ', 'Sojasoße', 3],
    ['塩', 'しお', 'Salz', 3],
    ['抹茶', 'まっちゃ', 'Matcha (Grüntee-Pulver)', 3],
    ['天ぷら', 'てんぷら', 'Tempura', 3],
    ['焼き鳥', 'やきとり', 'Hähnchenspieße', 3],
    ['うどん', 'うどん', 'Udon (dicke Nudeln)', 3],
    ['そば', 'そば', 'Soba (Buchweizennudeln)', 3],
    ['大盛り', 'おおもり', 'große Portion', 3],
    ['おかわり', 'おかわり', 'Nachschlag', 3],
  ],
  Einkaufen: [
    ['お土産', 'おみやげ', 'Mitbringsel / Souvenir', 1],
    ['現金', 'げんきん', 'Bargeld', 1],
    ['万', 'まん', 'zehntausend (z. B. 1万円)', 1],
    ['一つ', 'ひとつ', 'eins (Stück)', 1],
    ['二つ', 'ふたつ', 'zwei (Stück)', 1],
    ['三つ', 'みっつ', 'drei (Stück)', 2],
    ['サイズ', 'サイズ', 'Größe', 2],
    ['免税', 'めんぜい', 'steuerfrei (Tax-free)', 2],
    ['両替', 'りょうがえ', 'Geld wechseln', 2],
    ['領収書', 'りょうしゅうしょ', 'Quittung', 2],
    ['払う', 'はらう', 'bezahlen', 2],
    ['全部', 'ぜんぶ', 'alles', 2],
    ['無料', 'むりょう', 'kostenlos', 2],
    ['試着', 'しちゃく', 'Anprobe', 3],
    ['半分', 'はんぶん', 'Hälfte', 3],
  ],
  Hotel: [
    ['予約', 'よやく', 'Reservierung', 1],
    ['部屋', 'へや', 'Zimmer', 1],
    ['チェックイン', 'チェックイン', 'Check-in', 1],
    ['チェックアウト', 'チェックアウト', 'Check-out', 1],
    ['荷物', 'にもつ', 'Gepäck', 1],
    ['パスポート', 'パスポート', 'Reisepass', 1],
    ['ワイファイ', 'ワイファイ', 'WLAN (Wi-Fi)', 1],
    ['鍵', 'かぎ', 'Schlüssel', 2],
    ['泊まる', 'とまる', 'übernachten', 2],
    ['充電', 'じゅうでん', 'Akku laden', 2],
    ['温泉', 'おんせん', 'heiße Quelle (Onsen)', 2],
    ['旅館', 'りょかん', 'traditionelles Gasthaus', 2],
    ['朝食付き', 'ちょうしょくつき', 'mit Frühstück', 3],
  ],
  Notfall: [
    ['助けて', 'たすけて', 'Hilfe!', 1],
    ['病院', 'びょういん', 'Krankenhaus', 1],
    ['薬', 'くすり', 'Medikament', 1],
    ['痛い', 'いたい', 'es tut weh', 1],
    ['アレルギー', 'アレルギー', 'Allergie', 1],
    ['警察', 'けいさつ', 'Polizei', 2],
    ['薬局', 'やっきょく', 'Apotheke', 2],
    ['救急車', 'きゅうきゅうしゃ', 'Krankenwagen', 2],
    ['交番', 'こうばん', 'kleine Polizeiwache (Kōban)', 2],
    ['危ない', 'あぶない', 'gefährlich / Vorsicht!', 2],
    ['お手洗い', 'おてあらい', 'Toilette (höflich)', 2],
  ],
  'Zeit & Wetter': [
    ['何時', 'なんじ', 'wie viel Uhr?', 1],
    ['後で', 'あとで', 'später', 2],
    ['すぐ', 'すぐ', 'sofort / gleich', 2],
    ['〜分', '〜ふん', '… Minute(n)', 2],
    ['午前', 'ごぜん', 'vormittags', 2],
    ['午後', 'ごご', 'nachmittags', 2],
    ['今晩', 'こんばん', 'heute Abend', 2],
    ['来週', 'らいしゅう', 'nächste Woche', 2],
    ['天気', 'てんき', 'Wetter', 2],
    ['雨', 'あめ', 'Regen', 2],
    ['傘', 'かさ', 'Regenschirm', 2],
    ['早い', 'はやい', 'früh / schnell', 2],
    ['遅い', 'おそい', 'spät / langsam', 2],
    ['先週', 'せんしゅう', 'letzte Woche', 3],
    ['雪', 'ゆき', 'Schnee', 3],
    ['晴れ', 'はれ', 'sonnig', 3],
  ],
  Verben: [
    ['できる', 'できる', 'können / möglich sein', 1],
    ['使う', 'つかう', 'benutzen', 2],
    ['探す', 'さがす', 'suchen', 2],
    ['着く', 'つく', 'ankommen', 2],
    ['出る', 'でる', 'hinausgehen / abfahren', 2],
    ['入る', 'はいる', 'hineingehen', 2],
    ['会う', 'あう', 'treffen', 2],
    ['教える', 'おしえる', 'zeigen / beibringen / sagen', 2],
    ['思う', 'おもう', 'denken / meinen', 2],
    ['言う', 'いう', 'sagen', 2],
    ['持つ', 'もつ', 'halten / haben', 2],
    ['撮る', 'とる', '(Foto) machen', 2],
    ['知っています', 'しって います', 'ich weiß / kenne', 2],
    ['頼む', 'たのむ', 'bestellen / bitten', 3],
    ['選ぶ', 'えらぶ', 'auswählen', 3],
    ['手伝う', 'てつだう', 'helfen', 3],
    ['開ける', 'あける', 'öffnen', 3],
    ['閉める', 'しめる', 'schließen', 3],
    ['休む', 'やすむ', 'sich ausruhen', 3],
    ['遊ぶ', 'あそぶ', 'spielen / Spaß haben', 3],
    ['書く', 'かく', 'schreiben', 3],
    ['読む', 'よむ', 'lesen', 3],
  ],
  Adjektive: [
    ['元気', 'げんき', 'munter / gesund', 1],
    ['多い', 'おおい', 'viele', 2],
    ['熱い', 'あつい', 'heiß (Essen, Getränk)', 2],
    ['冷たい', 'つめたい', 'kalt (Getränk, Gegenstand)', 2],
    ['有名', 'ゆうめい', 'berühmt', 2],
    ['便利', 'べんり', 'praktisch', 2],
    ['かわいい', 'かわいい', 'süß / niedlich', 2],
    ['面白い', 'おもしろい', 'interessant / witzig', 2],
    ['疲れた', 'つかれた', 'müde (erschöpft)', 2],
    ['少ない', 'すくない', 'wenige', 3],
    ['静か', 'しずか', 'ruhig', 3],
    ['賑やか', 'にぎやか', 'belebt / lebhaft', 3],
    ['眠い', 'ねむい', 'schläfrig', 3],
    ['忙しい', 'いそがしい', 'beschäftigt', 3],
    ['混んでいる', 'こんで いる', 'überfüllt', 3],
  ],
  Alltag: [
    ['旅行', 'りょこう', 'Reise', 1],
    ['写真', 'しゃしん', 'Foto', 1],
    ['休み', 'やすみ', 'Urlaub / Pause / Ruhetag', 2],
    ['携帯', 'けいたい', 'Handy', 2],
    ['電話', 'でんわ', 'Telefon', 2],
    ['仕事', 'しごと', 'Arbeit', 2],
    ['趣味', 'しゅみ', 'Hobby', 2],
    ['家', 'いえ', 'Haus / Zuhause', 2],
    ['外国人', 'がいこくじん', 'Ausländer/in', 2],
    ['言葉', 'ことば', 'Wort / Sprache', 2],
    ['意味', 'いみ', 'Bedeutung', 2],
    ['学生', 'がくせい', 'Student/in / Schüler/in', 3],
    ['誕生日', 'たんじょうび', 'Geburtstag', 3],
    ['猫', 'ねこ', 'Katze', 3],
    ['犬', 'いぬ', 'Hund', 3],
    ['本', 'ほん', 'Buch', 3],
    ['映画', 'えいが', 'Film', 3],
    ['音楽', 'おんがく', 'Musik', 3],
  ],
  Sätze: [
    ['これをお願いします。', 'これ を おねがい します。', 'Das hier, bitte.', 1],
    ['二人です。', 'ふたり です。', 'Wir sind zu zweit.', 1],
    ['カードは使えますか。', 'カード は つかえます か。', 'Kann ich mit Karte zahlen?', 1],
    ['英語のメニューはありますか。', 'えいご の メニュー は あります か。', 'Gibt es eine englische Speisekarte?', 1],
    ['助けてください。', 'たすけて ください。', 'Bitte helfen Sie mir!', 1],
    ['写真を撮ってもいいですか。', 'しゃしん を とって も いい です か。', 'Darf ich ein Foto machen?', 2],
    ['駅までお願いします。', 'えき まで おねがい します。', 'Zum Bahnhof, bitte. (im Taxi)', 2],
    ['袋はいりません。', 'ふくろ は いりません。', 'Ich brauche keine Tüte.', 2],
    ['道に迷いました。', 'みち に まよいました。', 'Ich habe mich verlaufen.', 2],
    ['予約しています。', 'よやく して います。', 'Ich habe reserviert.', 2],
    ['これはどういう意味ですか。', 'これ は どういう いみ です か。', 'Was bedeutet das?', 2],
    ['お腹が空きました。', 'おなか が すきました。', 'Ich habe Hunger.', 3],
  ],
}

// Grundwortschatz: Reise-relevante Themen zählen als „unverzichtbar“
const CORE_P: Record<string, 1 | 2> = {
  Höflichkeit: 1, Fragewörter: 1, Unterwegs: 1, Essen: 1, Einkaufen: 1, Sprache: 1,
  Zahlen: 2, Zeit: 2, Leute: 2, Verben: 2, Adjektive: 2,
}

export const IDEAS: Idea[] = (() => {
  const list: Idea[] = [
    ...CORE.words.map((w) => ({ ...w, p: CORE_P[w.t] ?? 2 })),
    ...CORE.sentences.map((w) => ({ ...w, t: 'Sätze', p: 2 as const, satz: true })),
    ...Object.entries(LISTS).flatMap(([t, rows]) =>
      rows.map(([jp, kana, de, p]) => ({ jp, kana, de, t, p, satz: t === 'Sätze' || undefined })),
    ),
  ]
  const seen = new Set<string>()
  return list.filter((w) => {
    const k = w.jp + '|' + w.kana.replace(/\s/g, '')
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
})()

export const ideaKey = (w: Pick<Idea, 'jp' | 'kana'>) => w.jp + '|' + w.kana.replace(/\s/g, '')

export const PRIO_LABEL: Record<Idea['p'], string> = {
  1: 'Reise-Basis',
  2: 'sehr nützlich',
  3: 'gut zu wissen',
}

/** Einfacher, stabiler Hash (0..1) – damit die Auswahl einen ganzen Tag gleich bleibt */
function rand(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

/**
 * Wörter des Tages: wichtige zuerst (Priorität + täglicher Zufall), höchstens 2 pro Thema.
 * Bekannte und ausgeblendete fallen raus – dadurch rückt automatisch der nächste Vorschlag nach.
 */
export function dailyIdeas(seed: string, skip: (w: Idea) => boolean, n = 8): Idea[] {
  const pool = IDEAS.filter((w) => !skip(w))
    .map((w) => ({ w, s: w.p + rand(seed + w.jp) * 1.6 }))
    .sort((a, b) => a.s - b.s)
  const out: Idea[] = []
  const perTopic = new Map<string, number>()
  for (const { w } of pool) {
    const c = perTopic.get(w.t) ?? 0
    if (c >= 2) continue
    perTopic.set(w.t, c + 1)
    out.push(w)
    if (out.length >= n) return out
  }
  // falls kaum noch Themen übrig sind: auffüllen
  for (const { w } of pool) if (!out.includes(w) && out.length < n) out.push(w)
  return out
}
