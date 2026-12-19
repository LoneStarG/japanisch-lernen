# Japanisch-Lernapp – Plan (Entwurf)

Stand: 19.12.2026 · Projektordner: `F:\Programme\Japanisch-lernen`

## 1. Grundidee
Eine eigene Web-App (PWA), die im Browser läuft und sich auf dem Handy wie eine
normale App auf den Startbildschirm legen lässt. Funktioniert auch offline.
Lernfortschritt wird auf dem Gerät gespeichert. Jede neue Funktion ist ein
eigenes "Modul", sodass wir die App Stück für Stück erweitern können.

**Technik:** HTML/TypeScript mit Vite + React (Node ist auf deinem PC schon da),
Sprachausgabe über die eingebaute japanische Stimme des Browsers/Handys,
Git für die Versionsverwaltung.

## 2. Wie kommt die App aufs Handy? (deine Wahl)
| Option | So funktioniert es | Vorteil | Nachteil |
|---|---|---|---|
| **A – GitHub Pages (Empfehlung)** | App liegt kostenlos online, du öffnest einen Link und installierst sie aufs Handy | überall nutzbar, kostenlos, kein PC nötig | GitHub-Konto nötig; Fortschritt pro Gerät getrennt |
| B – Nur im Heim-WLAN | PC startet die App, Handy öffnet `http://<PC-IP>:5173` | nichts online | PC muss laufen, nur zu Hause |
| C – Online mit Konto & Sync | wie A, plus Login (z. B. Supabase) | Fortschritt auf Handy und PC gleich | mehr Aufwand, später nachrüstbar |

A lässt sich später ohne Neuanfang zu C erweitern.

## 3. Phase 1 – Hiragana & Katakana mit Spaß
**Lernen**
- Kana-Tabelle zum Antippen: Zeichen, Aussprache (Audio), Eselsbrücke (z. B. き = "Key")
- Schrittweise freischalten: erst あ-Reihe, dann か-Reihe … statt alles auf einmal
- Wiederholung nach Lernkurve (Spaced Repetition): Zeichen, die du oft falsch hast, kommen öfter

**Spiele & Übungen (statt stumpfem Auswendiglernen)**
1. **Kana-Regen** – Zeichen fallen herunter, tippe die Lesung bevor sie unten ankommen
2. **Memory** – Paare aus Kana und Romaji (oder Hiragana ↔ Katakana) aufdecken
3. **Hör-Quiz** – du hörst einen Laut und wählst das richtige Zeichen
4. **Nachzeichnen** – Zeichen mit dem Finger malen, mit Strichreihenfolge-Hilfe
5. **Erste echte Wörter lesen** – sobald du genug Kana kannst: ねこ (Katze), すし, カメラ …
6. **Verwechsler-Duell** – シ vs. ツ, ソ vs. ン, ぬ vs. め im Schnelltest
7. **Zeit-Challenge** – 60 Sekunden, so viele richtige wie möglich, mit Highscore

**Motivation**
- Erfahrungspunkte, Level, Tages-Serie (Streak), Fortschrittsbalken pro Reihe
- Tagesziel (z. B. 10 Minuten oder 30 Karten)

## 4. Phase 2 – Eigener Wortschatz mit klugen Ergänzungen
- Wort hinzufügen: Japanisch (Kana/Romaji), Deutsch, optional Notiz
- Die App schlägt passende Ergänzungen vor, z. B. bei **すみません (sumimasen)**:
  - Wörter: トイレ (Toilette), どこ (wo), えき (Bahnhof), ください (bitte geben Sie)
  - Satzbausteine: すみません、トイレはどこですか？ (Entschuldigung, wo ist die Toilette?)
  - Ähnliche Ausdrücke: ごめんなさい, ありがとう
- Satzbau-Spiel: Wortbausteine in die richtige Reihenfolge ziehen
- Deine Wörter laufen automatisch in die Wiederholung und Spiele mit ein

**Woher kommen die Vorschläge?** (Entscheidung erst in Phase 2)
- eingebaute Themen-Wortlisten (kostenlos, offline, aber begrenzt) **oder**
- KI-Vorschläge über die Claude-API (sehr flexibel, braucht API-Schlüssel, wenige Cent pro Monat)

## 5. Phase 3 – Kanji (später)
Kanji nach Häufigkeit, mit Bestandteilen (Radikale) als Eselsbrücke und
Verknüpfung zu Wörtern aus deinem eigenen Wortschatz.

## 6. Reihenfolge der Umsetzung
1. Grundgerüst der App + Installation aufs Handy
2. Kana-Daten, Tabelle mit Audio, Karteikarten mit Wiederholung
3. Erste Spiele (Kana-Regen, Hör-Quiz, Memory) + Punkte/Serie
4. Weitere Spiele (Nachzeichnen, Verwechsler, erste Wörter)
5. Phase 2: eigener Wortschatz + Vorschläge
6. Phase 3: Kanji
