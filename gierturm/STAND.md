# Gierturm – Stand

Neueste Einträge oben. Zahlen nur aus Testausgaben.

## 04.12.2026 – B4 fertig (Gate G4 grün)
**Erledigt:** B4-1 bis B4-5.
- B4-1: Rückmeldung aus Abnahme 1 war schon in B2b; Regelwerte seit B3b unverändert, daher kein neuer Balance-Bericht (Medianwerte wie B3b: 17 / 7 / 2 Züge).
- B4-2 Saft: Staubwolke beim Aufprall (ab Impuls 4), Bildwackeln bei schweren Treffern, Pot zählt nach dem Aufsetzen hoch, Karten zeigen „pot becomes …“.
- B4-3 Einführung beim ersten Start (drei Zeilen, Knopf LET'S STACK), Tasten gesperrt solange sie offen ist; `save.intro` merkt sie.
- B4-4 Link zu One Bullet im Ergebnis-Feld (`R.ONE_BULLET_URL`); in `einschuss.html` versteckter Link zu Gierturm, erscheint, sobald `GREED_TOWER_URL` gesetzt ist.
- B4-5 `build.cjs` schreibt zusätzlich `dist/greed-tower-itch.zip` (nur `index.html`, ohne neue Abhängigkeit); `--copy` legt HTML und Zip nach `/mnt/project-files/spiele/gierturm/`. Dazu `itch-seite.md` und drei itch-Bildschirmfotos (`b4/`).

**Gate G4:** `seite.test.cjs` ALL OK: Einführung nur beim ersten Start; Link https://mmovez.itch.io/onebullet; Staub 6 Teilchen; Pot zählt 27 Bilder hoch bis 1150 = Pot; Zip enthält genau `index.html` = `dist/greed-tower.html`; Lizenztexte planck.js und Barlow Condensed in der Datei; G2–G3b weiter grün, keine JS-Fehler. `kern`, `physik`, `physik-chromium`, `einschuss`, `smoke` grün. Einzeldatei 429 KB, Zip 430 KB.

**Nächster Schritt:** Abnahme 2 (Mashl lädt hoch, nennt die Adresse; danach `SHARE_URL` und `GREED_TOWER_URL` setzen).

## 04.12.2026 – B3b fertig (Gate G3b grün)
**Erledigt:** B3b-1 bis B3b-5.
- Kern: Eingaben `{type:'helper',id}` (nur Tick 0, nur Üben, eine pro Partie) und `{type:'reroll'}` (einmal, nur mit REROLL). GLUE = Schweißgelenk zum höchsten berührten Teil darunter; WIDE BASE tauscht die Plattform-Form; `createRun(seed,{daily:true})` lehnt Hilfen ab. Hash enthält Hilfe und Schweißstellen.
- Shop-Feld (Knopf SHOP im Angebot vor dem ersten Zug und im Ergebnis): Teile-Sätze STANDARD/WOOD/STONE/GLASS, Hintergründe DAY/DUSK/BUILDING SITE, GOLD PLATFORM; Hilfen starten eine Übungspartie. Zu teuer = Knopf aus mit „need … more“. Clip übernimmt das Aussehen.
- Preise aus Messung (PATCHNOTES 0.2.0): M = 3.932,5; Hilfen 4.000, Aussehen 12.000–40.000.

**Gate G3b:** `kern.test.cjs`: Wiederholung mit je 30 Bot-Partien pro Hilfe gleich (hash, result); Hilfen im Tagesmodus abgelehnt, Tageskarten gleich; nur Tick 0, eine pro Partie, REROLL einmal, WIDE 5,8 m, GLUE 1 Schweißstelle. `seite.test.cjs`: Kauf über Tresor abgelehnt, WOOD −12.000, DUSK über den Knopf −12.000, Besitz übersteht Neuladen, WIDE über den Shop −4.000 mit Eingabe in Tick 0; 4 Sätze × 3 Hintergründe ohne Fehler, Bildzeit 25 Teile höchstens 0,39 ms. `balance.cjs 200`: Wirkung der Hilfen auf den Median der Züge sorgfaeltig 17 → 17 (+0 %), gierig 7 → 7, schlampig 2 → 2.
**Befund:** Die Bots zielen immer auf die Turmmitte; ihre Busts kommen von verrückten Teilen ab Zug 15. Dagegen helfen die Hilfen messbar nicht (Versuch: Kleber für alle Teile 17 → 15, WIDE +2 m ohne Wirkung). Ob sie Menschen beim Fummeln helfen, zeigt erst Abnahme 2.

**Nächster Schritt:** B4.

## 04.12.2026 – B3 fertig (Gate G3 grün)
**Erledigt:** B3-1 bis B3-5.
- Start ohne Parameter = Tagespartie (`DAILY #n` in der Kopfzeile, antippen wechselt zu PRACTICE); `?p=<Seed>` öffnet eine Übungspartie. Tresor zählt in beiden Modi, Bot-Partien nie.
- Speicherstand `greedTower.v1` erweitert: `busts`, `streak`, `lastDay`, `daily {day, log, tick, done, endTick}`. Gespeichert wird nach jeder Eingabe und wenn ein Teil ruht.
- Neuladen stellt die Tagespartie aus Protokoll und Tick wieder her (`replay(seed, log, tick)`), auch mitten im Fall; eine beendete Tagespartie wird nur angezeigt.
- Ergebnis-Feld: Serie, Partien, Bust-Quote; SHARE RESULT (Zwischenablage, Rückfall `prompt`); SAVE CLIP 9:16 mit Download-Link; PRACTICE RUN bzw. PLAY TODAY.
- `src/clip.js`: spielt das Finale aus Seed und Protokoll neu ab (vorgespult bis kurz vor die vorletzte Wahl, Denkpausen übersprungen), 1080 × 1920 webm mit Ton, oben Name und Tag, unten Pot bzw. Ergebnis und „How greedy are you?“, 2 s Standbild.
- Uhr für Tests über `window.GT_NOW` stellbar.

**Gate G3:** `seite.test.cjs` grün (390 × 844, eigener Kontext, gestellte Uhr): Tag 10 zweimal geladen = gleiche Karten, Tag 11 andere; Neuladen nach 2 Teilen und mitten im Fall: Hash gleich; nach beendeter Tagespartie keine zweite (Partien bleiben 1); Teilen-Text „GREED TOWER #10 / 🧱🧱🧱 💰 / Banked 1,796 with 3 pieces / …“; Clip blob: 1.203 KB, 5,4 s, vp9 + opus, 1080 × 1920 (ffprobe); Serie Tag 11 → 2, Tag 13 → 1; `?p=12345` → Übung Seed 12345. G2/G2b weiter grün, Bildzeit 25 Teile Mittel 0,44 ms. `physik`, `kern`, `physik-chromium`, `einschuss`, `smoke` grün. Einzeldatei 413 KB.

**Nächster Schritt:** B3b (Shop).

## 04.12.2026 – B2b fertig (Gate G2b grün)
**Erledigt:** B2b-1 bis B2b-5.
- Tresor (`greedTower.v1`: vault, best, runs), VAULT und BEST in der Kopfzeile, Tresor zählt nach BANK hoch, Ergebnis-Feld zeigt „Vault +… = …“ bzw. „Vault is safe“. Bot-Partien zählen nicht.
- BANK-Knopf pulsiert über dem Bestwert („NEW BEST – BANK …“), im Feld Marke NEW BEST.
- Auftreffpunkt: gestrichelte Klammer und Pfeil auf der höchsten Stelle unter der Teilbreite; daneben MISS in Rot.
- Stil nach §2b: Papier/Tinte/Signalgelb, Stufen Schiefer #56695f, Bernstein, Ziegel; Schrift Barlow Condensed 700/800 lokal (OFL, `LIZENZEN.md`, in der Einzeldatei als data-URI); eigene SVG-Ikonen; Karten mit Stufenband; Knöpfe mit Kante; Teile mit Muster je Stufe; Plattform mit Warnstreifen.

**Gate G2b:** `seite.test.cjs` grün in 390 × 844 und 1280 × 800: Tresor nach BANK +1.796 (= Pot), nach Bust gleich, Neuladen behält Tresor und Bestwert; kein Emoji im sichtbaren Text; Schrift lokal geladen, keine fremden Anfragen; Kontrast Text/Grund min. 4,5:1 erfüllt (11 Paare). G2 weiter grün, Bildzeit 25 Teile Mittel 0,46 ms. `physik`, `kern`, `physik-chromium`, `einschuss`, `smoke` grün. Einzeldatei 401 KB.

**Nächster Schritt:** B3 (Täglich, Teilen, Clip).

## 04.12.2026 – Abnahme 1 bestanden, Plan v1.1
Mashl: Frage 1 „ja, auf jeden Fall“. BANK wird ignoriert (kein Tresor, nichts zu kaufen), Design wirkt zu standardmäßig. Folgen in PLAN §2b, neuer Batch **B2b** (Tresor, BANK-Hinweis, Auftreffpunkt, eigener Stil) vor B3. Handy-App im Parkplatz. Mashl wählt „Shop vor dem Upload“: neuer Batch **B3b** (PLAN §2b Shop, Gate G3b). Reihenfolge B2b, B3, B3b, B4.

**Nächster Schritt:** B2b.

## 04.12.2026 – B2 fertig (Gate G2 grün), wartet auf Abnahme 1
**Erledigt:** B2-1 bis B2-7.
- `index.html` (hell, Feld 540 × 960, ab 820 px Bedienfeld rechts), `src/ansicht.js` (Kamera, Höhenmarken, Bust-Linie, Geisterbild, Kopfzeile POT/PIECE/WOBBLE, Konfetti), `src/app.js` (feste 60 Ticks, Maus/Tastatur/Touch, Karten, BANK, ROTATE, DROP, Zeitlupe 0,35× bei Bust), `src/ton.js` (WebAudio-Synth), `build.cjs` (Einzeldatei mit planck-Lizenz).
- Test-Schnittstelle `GT.test` (playBot, stress, frameStats) und `tests/seite.test.cjs`.

**Gate G2:** `seite.test.cjs` grün in 390 × 844 und 1280 × 800: kein waagrechtes Scrollen, Karte → Zielen, sorgfaeltig-Bot 3 Teile dann BANK über den Knopf („BANKED 1,796“, stimmt mit Kern), schlampig-Bot Bust („BUST · lost 1,380“, 2 Teile, stimmt mit Kern), keine JS-Fehler. Bildzeit mit 25 Teilen: Mittel 0,41 ms, max 1,2 ms über 180 Bilder (Soll Mittel < 8 ms). `dist/greed-tower.html` (328 KB) läuft allein bis zum Ergebnis. Bildschirmfotos geprüft (Text lesbar, Kopfzeile verdeckt den Turm nicht). Handprobe Maus/Tastatur/Touch: Taste 1, Maus zielt, R dreht, → und Leertaste werfen, Antippen Karte/DROP, B bankt.
G0/G1 unverändert grün (`physik`, `kern`, `physik-chromium`), Kern nicht geändert. `tests/einschuss.cjs` und `tests/smoke.cjs` grün.

**Nächster Schritt:** Abnahme 1 – Mashl spielt `/mnt/project-files/spiele/gierturm/greed-tower.html` 10 Minuten (5 Fragen in PLAN §8). Danach B3.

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
