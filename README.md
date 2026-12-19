# Japanisch lernen

Eigene Lern-App: Vokabeln, Kanji und kurze KI-Gespräche. Live: https://lonestarg.github.io/japanisch-lernen/

## Bereiche
- **Heute** – tägliche Wiederholung (Leitner-System: Falsches kommt morgen wieder, Richtiges nach 1–32 Tagen)
- **Wörter** – eigener Wortschatz (Romaji, Kana, Kanji oder Deutsch eintippen, Rest kommt aus dem Wörterbuch), einzeln oder als Liste einfügen, mit passenden Ergänzungen
- **Kanji** – Rangliste der häufigsten Kanji (Durchschnitt aus 5 Quellen), Strichfolge und Nachzeichnen
- **Tipps** – Grundwortschatz nach Themen und die nächsten wichtigen Kanji
- **Reden** – 5-Minuten-Gespräch oder Satz-Training mit Claude (eigener API-Schlüssel)

## Wörter von außen hinzufügen
`public/meine-woerter.json` wird beim Start einmalig übernommen:
```json
[{ "jp": "駅", "kana": "えき", "de": "Bahnhof" }]
```

## Datenquellen
- Kanji-Häufigkeit: scriptin/kanji-frequency (News, Aozora, Wikipedia 2023; Twitter 2015), KANJIDIC über davidluzgouveia/kanji-data (MIT)
- Strichfolgen: KanjiVG (CC BY-SA 3.0), zur Laufzeit über jsDelivr
- Wörterbuch (public/woerterbuch.json): ~22.700 häufige Einträge aus JMdict (EDRDG, CC BY-SA 4.0) über scriptin/jmdict-simplified, deutsche Bedeutungen wo vorhanden

## Am PC starten
```
npm install
npm run dev
```
