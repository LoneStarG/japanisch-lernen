# Japanisch lernen

Eigene Lern-App für Hiragana & Katakana (später Wortschatz und Kanji).
Plan: siehe `PLAN.md`.

## Am PC starten
```
npm install
npm run dev
```
Dann im Browser `http://localhost:5173` öffnen. Im selben WLAN geht es auch
auf dem Handy über die angezeigte „Network“-Adresse.

## Aufs Handy (GitHub Pages)
Bei jedem Push auf `main` baut GitHub die App automatisch und veröffentlicht sie
unter `https://<benutzername>.github.io/<repo-name>/`. Auf dem Handy den Link
öffnen und „Zum Startbildschirm hinzufügen“ wählen.

## Aufbau
- `src/data/kana.ts` – alle Zeichen mit Lesung und Eselsbrücke
- `src/lib/store.ts` – Fortschritt, XP, Tages-Serie, Wiederholung (Leitner-System)
- `src/lib/speech.ts` – japanische Sprachausgabe
- `src/screens/` – Startseite, Tabelle, Karteikarten und Spiele
