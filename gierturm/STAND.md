# Gierturm – Stand

Neueste Einträge oben. Zahlen nur aus Testausgaben.

## 04.12.2026 – B0 + B1 fertig (Gate G0 und G1 grün)
**Erledigt:** B0-2, B0-3, B0-4, B1-1 bis B1-7.
- `src/regeln.js` (alle Werte), `src/kern.js` (reiner Kern nach Vertrag §4), `src/bot.js` (sorgfaeltig, gierig, schlampig).
- Tests: `tests/kern.test.cjs`, `tests/balance.cjs`, `tests/physik-chromium.test.cjs`.
- Zwei Einstellrunden (Patch 0.1.0 L/T-Masse, 0.1.1 Angebots-Tabelle), siehe PATCHNOTES.md.

**Gate G0:** `physik.test.cjs` grün (sorgfältig 0/40 gefallen, Wandern max. 5,03 px, schlampig 40/40 gefallen, 39 Ticks/ms). `physik-chromium.test.cjs` grün: 40/40 Läufe zweimal gleich; Kern und Bot laufen auch im Browser (Info: Chromium = Node 40/40).

**Gate G1:** `kern.test.cjs` 30/30 Prüfungen grün – u. a. Wiederholung gleicher Hash in 30/30 Bot-Partien, Abbruch und Fortsetzen 30/30, Pot exakt in 245 geprüften Teilen, längster Fall 480 Ticks.
`balance.cjs` (200 Tages-Seeds je Bot, 17 s):

| Bot | Median Züge | Mittel | Soll |
|---|---|---|---|
| sorgfaeltig | 17 | 17,15 | 12–20 |
| gierig | 7 | 7,74 | 6–12 |
| schlampig | 2 | 2,38 | ≤ 5 |

Höchste Bust-Quote eines Teils beim sorgfaeltig-Bot in Zug 1–5: 0/240 (Soll ≤ 60 %). Gefährlichste Teile beim Abwurf (sorgfaeltig): ell 43/137, ice 38/166, tee 31/149, wedge 31/164.

Die anderen Spiele: `tests/einschuss.cjs` und `tests/smoke.cjs` grün.

**Nächster Schritt:** B2 (spielbar): `index.html`, `ansicht.js`, `app.js`, `ton.js`, `seite.test.cjs`, `build.cjs`; danach Abnahme 1 (Spaßtest) bei Mashl anfragen.
