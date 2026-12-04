# Gierturm – Bauplan v1.1 (04.12.2026, v1.1 nach Abnahme 1)

Arbeitstitel im Spiel: **GREED TOWER** (Konstante `GAME_NAME`, Namens-Check vor Steam offen). Oberfläche Englisch, Doku Deutsch.
Dieser Plan ist der Vertrag für den Umsetzer. Er ist so geschrieben, dass ein anderes Modell ihn Batch für Batch abarbeitet, sich selbst prüft und Mashl nur zweimal braucht.

**Ein Satz:** Stapel Teile auf einen Turm, jedes Teil vervielfacht deinen Pot, und du steigst aus, bevor etwas herunterfällt.

---

## 0. So arbeitest du (Umsetzer)

1. Zu Beginn jeder Sitzung lesen: diese Datei, `gierturm/STAND.md` (oberster Eintrag), `gierturm/OFFEN.md`.
2. Genau **einen Batch** pro Sitzung (Abschnitt 6). Ein Batch = ein Zweig-Stand, ein Pull Request, Commit-Nachrichten beginnen mit der Aufgaben-ID (`B1-3: Angebote aus Seed`).
3. Ein Batch ist fertig, wenn **sein Gate grün ist** (Abschnitt 7). Dann: PR öffnen, selbst zusammenführen (Projektregel: Tests grün), `STAND.md` oben ergänzen, Mashl in höchstens 80 Wörtern berichten (was spielbar ist, Gate-Zahlen, Link).
4. Nach einem grünen Gate **nicht auf Mashl warten**, sondern beim nächsten Start den nächsten Batch beginnen. Ausnahmen sind nur die zwei Abnahmen in Abschnitt 8.
5. **Stopp-Regeln:**
   - Scheitert derselbe Schritt zweimal gleich: Eintrag in `OFFEN.md` (was, Fehlermeldung, was versucht wurde), Batch anhalten, Mashl berichten.
   - Ein Gate wird nie aufgeweicht. Regelwerte in `src/regeln.js` darfst du einstellen (jede Änderung in `PATCHNOTES.md`), Gate-Schwellen in den Tests nur mit Mashls Ja.
   - Keine neuen Funktionen außerhalb dieses Plans. Ideen kommen in `gierturm/PARKPLATZ.md`.
   - Keine neue Abhängigkeit außer `vendor/planck.min.js`. Kein Build-Schritt zum Spielen (nur `build.cjs` für das Upload-Paket).
   - Andere Spiele im Repo nicht anfassen. Ausnahmen: ein Absatz in der Repo-`CLAUDE.md` (B0) und je ein Link in `einschuss.html` und im Gierturm (B4).
   - Nichts hochladen, nichts kaufen, keine Nachrichten an Menschen. itch.io macht Mashl.
6. **Keine erfundenen Zahlen.** Messwerte in Berichten stammen aus den Testausgaben.
7. Light Mode ist Pflicht (heller Hintergrund). Kein Stil aus anderen Projekten übernehmen. Ab B2b gilt der Stilvertrag in Abschnitt 2b.

## 1. Was wir aus den anderen Spielen mitnehmen

| Lehre | Folge für diesen Plan |
|---|---|
| Baited, Ascendent Tower: großer Umfang, nie spielbar | Erste Version ist ein einziger Bildschirm. Spaßtest vor Feinschliff. |
| One Bullet, Stick Arena: Seed, reine Simulation, Clip-Aufnahme haben in einem Lauf funktioniert | Gleiche Bauweise: reiner Kern, der in Node testbar ist; Clip aus der Wiederholung. |
| Lagebild: billige Hits haben einen Ein-Satz-Regel, einen Clip-Moment, Vergleichbarkeit | Regel siehe oben, Einsturz in Zeitlupe, Tages-Seed für alle gleich. |
| One Bullet: „einmal pro Tag“ | Gleiche Tagesnummer wie One Bullet (Tag 1 = 01.12.2026 UTC). Beide Spiele verlinken sich. |

## 2. Spielregeln der ersten Version

### Ablauf einer Partie
1. Der Pot startet bei `POT_START`. Auf der Plattform liegt nichts.
2. **Angebot:** Zwei Teile werden gezeigt, jedes mit seinem Faktor. Der Spieler wählt eines **oder** drückt BANK.
3. **Zielen:** Das gewählte Teil schwebt über dem Turm. Der Spieler verschiebt es waagerecht und dreht es in 90°-Schritten. DROP lässt es fallen.
4. **Fallen:** Die Physik läuft, bis alles ruhig ist (Abschnitt „Ruhe“).
5. Steht alles: `pot = floor(pot × Faktor)`, weiter bei 2.
6. **Bust:** Rutscht irgendein Teil unter die Absturzlinie, ist der Pot verloren und die Partie vorbei. Das gilt in jeder Phase.
7. **BANK** (nur im Angebot möglich): Der Pot ist das Ergebnis, die Partie ist vorbei.

Im ersten Angebot gibt es kein BANK (es gäbe nichts zu sichern).

### Ruhe
Ruhig heißt: 30 Ticks hintereinander ist bei allen Teilen `Geschwindigkeit + |Drehgeschwindigkeit| × 0,5 < 0,05`, frühestens 45 Ticks nach dem Abwurf. Nach 480 Ticks (8 s) gilt der Turm als stehend, auch wenn er noch wackelt. Fällt später etwas, ist das ein Bust.

### Welt
- Physik in Metern, y nach oben, Schwerkraft −10. 60 Ticks pro Sekunde, `world.step(1/60, 8, 3)`, Schlaf erlaubt.
- Plattform: Oberkante bei y = 0, 5,2 m breit, Reibung 0,8.
- Absturzlinie: Mittelpunkt eines Teils unter y = −1,5.
- Zielen: x zwischen −4,6 und +4,6; Abwurfhöhe = höchster Punkt des Turms + 3 m.
- Die Welt läuft in **jedem** Tick weiter, auch im Angebot und beim Zielen. Nur so ist die Wiederholung aus dem Eingabe-Protokoll exakt.

### Teile (Startwerte, einstellbar)
Maße in Metern. Dichte 1, Reibung 0,7, Rückprall 0,05, wenn nichts anderes steht.

| ID | Stufe | Form | Faktor |
|---|---|---|---|
| brick | sicher | Kasten 2,4 × 0,8 | 1,15 |
| block | sicher | Kasten 2,0 × 1,2 | 1,15 |
| crate | sicher | Kasten 1,4 × 1,4 | 1,20 |
| plank | sicher | Kasten 4,0 × 0,48 | 1,25 |
| ell | riskant | L aus zwei Kästen (2,0 × 0,7 und 0,7 × 1,4) | 1,5 |
| tee | riskant | T aus zwei Kästen (2,4 × 0,7 und 0,7 × 1,3) | 1,5 |
| wedge | riskant | Dreieck, Grundseite 2,4, Höhe 1,2 | 1,6 |
| ice | riskant | Kasten 2,4 × 0,8, Reibung 0,05 | 1,6 |
| pole | riskant | Kasten 6,0 × 0,3 | 1,7 |
| anvil | verrückt | Trapez, oben 2,2 breit, unten 1,0, Höhe 1,2, Dichte 4 | 2,0 |
| egg | verrückt | Achteck-Ellipse 1,0 × 1,4 | 2,2 |
| ball | verrückt | Kreis, Radius 0,7 | 2,5 |

L und T bestehen aus nicht überlappenden Kästen (gleicher Umriss), sonst zählt planck die Masse doppelt (Patch 0.1.0).

### Angebote (aus dem Seed, für alle gleich)
Zwei verschiedene Teile pro Zug, gezogen mit dem Seed-Zufall aus diesen Stufen:

| Zug | Karte A | Karte B |
|---|---|---|
| 1–3 | sicher | riskant |
| 4–8 | sicher | riskant (70 %) oder verrückt (30 %) |
| 9–14 | riskant | verrückt |
| ab 15 | verrückt | verrückt |

> **Stand nach Patch 0.1.1 (B1):** Die Tabelle wurde für die Balance-Ziele verschoben (1–4 sicher/sicher, 5–9 sicher/riskant, 10–14 sicher/Mischung, 15–19 riskant/verrückt, ab 20 verrückt/verrückt). Maßgeblich ist `src/regeln.js`, Begründung in `PATCHNOTES.md`.

Die Angebote hängen nur von Seed und Zugnummer ab, nicht davon, was der Spieler vorher gewählt hat. Deshalb sehen alle am selben Tag dieselben Karten.

### Täglich und Üben
- Tagesnummer und Epoche wie One Bullet: Tag 1 = 01.12.2026 UTC. Seed = `hashStr('greed-tower-daily-' + Tag)`.
- **Täglich:** Die erste Partie des Tages zählt. Das Eingabe-Protokoll wird nach jeder Eingabe gespeichert. Nach einem Neuladen wird die Partie aus dem Protokoll wiederhergestellt (kein zweiter Versuch durch Neuladen).
- **Üben:** beliebig viele Partien mit Zufalls-Seed; `?p=<Seed>` öffnet dieselben Karten für einen Freund.
- Serie (Tage in Folge gespielt), Bestwert, Anzahl Partien, Bust-Quote im Speicherstand `greedTower.v1`.

### Teilen und Clip
- Ergebnis-Text (Beispiel Bank): `GREED TOWER #12` / `🧱🧱🧱🧱🧱🧱🧱 💰` / `Banked 3,480 with 7 pieces` / `One tower a day. How greedy are you?`
- Beispiel Bust: `🧱🧱🧱🧱🧱🧱🧱🧱🧱 💥` / `Bust at piece 10. Lost 18,200.`
- Optionaler Link in der letzten Zeile aus der Konstante `SHARE_URL` (leer, bis Mashl die Adresse nennt).
- **Clip 9:16 (1080 × 1920, webm):** Wiederholung des Finales. Das Protokoll wird ohne Zeichnen bis zum Tick der vorletzten Wahl vorgespult, ab da in Echtzeit gezeichnet und aufgenommen, plus 2 s Standbild. Oben Name und Tagesnummer, unten Pot und am Ende „BANKED …“ oder „BUST. Lost …“ und „How greedy are you?“. Ton wird mit aufgenommen.

### Bedienung
- Maus: Bewegung verschiebt das Teil, Klick auf das Feld setzt die Position. Tasten: ← → fein, R dreht, Leertaste DROP, B BANK, 1 und 2 wählen die Karte.
- Touch: Ziehen auf dem Feld verschiebt. Eigene Knöpfe ROTATE und DROP (kein Abwurf durch Loslassen, damit nichts versehentlich fällt).
- Angebot: zwei große Karten (Form, Name, Faktor, „Pot wird …“) und der BANK-Knopf mit dem aktuellen Pot.

### Darstellung
- Spielfeld 540 × 960 logische Pixel (9:16), 50 Pixel pro Meter. Die Kamera folgt der Turmspitze nach oben, die Plattform bleibt zu Beginn im unteren Fünftel.
- Heller Hintergrund, Teile als flache Formen mit dunkler Kontur, Farbe nach Stufe (sicher blaugrau, riskant orange, verrückt rot). Höhenmarken am Rand.
- Bust: 1,5 s Zeitlupe (0,35-fach), Kamera fährt auf den ganzen Turm, Text „BUST · lost 3,480“. Bank: Konfetti, „BANKED 3,480“.
- Während des Fallens zeigt eine Wackel-Anzeige, wie unruhig der Turm ist.

## 2b. Rückmeldung aus Abnahme 1 (Mashl, 04.12.2026) und Folgen

Antworten: 1 ja, sofort noch eine Partie. 2 Bust fair, aber man vergisst vor Gier das Aussteigen. 3 „Noch ein Teil“ spannend, BANK fast nie gedrückt: es gibt keinen Grund, nichts zeigt, was man gesichert hat, nichts kann man damit kaufen. 4 –. 5 Nervt: bei guten Türmen durch Rumfummeln Millionen verloren, sonst bei Tausenden.
Mashl: „Wirklich gutes Spiel“, Name passt, Design wirkt zu sehr nach Standard (Systemfarben, Systemschrift, Emojis). Handy-App oder fertiges Produkt denkbar.

**Folgen:**
1. **BANK braucht einen Sinn.** Gesicherte Pots wandern in den **Tresor** (Summe über alle Partien, im Speicherstand). Das Angebot zeigt dauerhaft „VAULT“ und den Bestwert. Ein Bust kostet den Pot, nie den Tresor.
2. **Gier sichtbar machen, ohne zu bevormunden.** Ab einem Pot über dem eigenen Bestwert pulsiert der BANK-Knopf und zeigt „NEW BEST – BANK?“. Keine automatische Bank.
3. **Fummeln entschärfen.** Beim Zielen zeigt das Geisterbild unten am Turm, wo das Teil zuerst aufkommt (Auftreffpunkt). Kein Rückgängig.
4. **Eigener Stil** (Stilvertrag unten). Keine Emojis in der Oberfläche (Teilen-Text darf welche haben).
5. **Shop vor dem Upload** (Mashls Wahl, 04.12.2026): Tresor-Geld kauft Aussehen und Hilfen, Batch B3b. Handy-App und Steam: nicht in v1, siehe §9.

### Stilvertrag (ab B2b)
- Eigene Palette als CSS-Variablen und Konstanten in `ansicht.js`, keine reinen Systemfarben. Richtung „Baustelle bei Tag“: warmes Papier-Weiß als Grund, tiefes Tintenblau für Text und Konturen, Signalgelb als Hauptfarbe (Gold/Gier), Teile-Stufen sicher = Schiefergrün-Grau, riskant = Bernstein, verrückt = Ziegelrot. Kontrast Text/Grund mindestens 4,5:1 (im Test berechnet). Umgesetzt in B2b: Barlow Condensed (OFL), Werte in `index.html` (:root) und `ansicht.js` (COL).
- Eine Schrift mit Charakter für Zahlen und Überschriften, lokal eingebettet (OFL, z. B. eine kondensierte Grotesk), Lizenz in `gierturm/LIZENZEN.md`. Fließtext darf Systemschrift bleiben. Keine Schrift von einem CDN.
- Ikonen als eigenes Inline-SVG (Ton an/aus, Drehen, Links/Rechts), keine Emojis.
- Karten wie Spielkarten: Form groß, Faktor groß, Stufe als Band oben. Knöpfe mit kräftiger Kante unten (gedrückt = Kante weg).
- Teile mit leichter Innenschattierung oder Musterstreifen je Stufe (Canvas, kein Bild), damit sie nach Material aussehen.
- Bildschirmfotos nach jeder Stiländerung prüfen: wirkt nicht wie eine Standard-Vorlage, Zahlen sofort lesbar.

### Shop (ab B3b)
- Bezahlt wird aus dem Tresor. Gekauftes bleibt für immer (Speicherstand). Kein echtes Geld, keine Werbung, keine Zufallskisten.
- **Aussehen** (in allen Modi erlaubt, ändert nichts an der Physik): vier Teile-Sätze (Standard, Holz, Stein, Glas), drei Hintergründe (Tag, Abend, Baustelle), Ruhm-Plattform in Gold. Formen und Maße bleiben gleich, nur Zeichnung und Farben.
- **Hilfen** (nur im Üben, nie in der Tageswertung, höchstens eine pro Partie, vor dem Start gewählt, Kosten pro Benutzung):
  - *Glue*: Das nächste Teil, das zur Ruhe kommt, wird mit dem darunter fest verbunden (Schweißgelenk im Kern).
  - *Reroll*: einmal pro Partie das aktuelle Angebot neu ziehen (eigener Seed-Zweig `reroll`).
  - *Wide base*: Plattform um 0,6 m breiter.
- Die Hilfe ist eine Eingabe im Protokoll (`{type:'helper', id}` in Tick 0), damit Wiederholung, Hash und Clip exakt bleiben. Werte der Hilfen nur in `regeln.js`.
- **Preise** stehen in `regeln.js` und werden aus Messungen gesetzt, nicht geschätzt: `balance.cjs` misst den Median-Bank-Betrag des *sorgfaeltig*-Bots, wenn er nach Zug 8 bankt (M). Startpreise: Aussehen 3–10 × M, Hilfen 1 × M pro Benutzung. Ziel: erster Kauf nach etwa 3–5 guten Partien. Begründung und Messwert in `PATCHNOTES.md`.
- Der Shop ist ein eigenes Feld (Knopf SHOP im Angebot vor dem ersten Zug und im Ergebnis-Feld), im Stilvertrag aus §2b.

## 3. Physik-Grundlage (schon geprüft)

Bibliothek: planck.js 1.5.1 (MIT, Box2D-Portierung), liegt als `gierturm/vendor/planck.min.js` im Repo, Lizenz daneben. Im Browser global `planck`, in Node `require('../vendor/planck.min.js')`.

Messung vom 04.12.2026 mit `node gierturm/tests/physik.test.cjs` (40 Seeds, je 14 Kästen):

| Prüfung | Messwert | Soll im Test |
|---|---|---|
| Zwei Läufe mit gleichen Eingaben, gleicher Endzustand | ja | ja |
| Sorgfältig gestapelt (Streuung ±0,3 m), Türme gefallen | 0 von 40 | 0 |
| Stehender Turm wandert in 10 s | höchstens 5,03 px | < 10 px |
| Schlampig gestapelt (±1,4 m), Türme gefallen | 40 von 40 | ≥ 36 |
| Tempo in Node | 37 Ticks pro ms | ≥ 10 |

Grenze: Wiederholungen sind nur auf demselben Gerät und Browser exakt (Sinus und Kosinus dürfen sich zwischen Browsern in der letzten Stelle unterscheiden). Protokolle werden deshalb nie zwischen Geräten verglichen.

## 4. Aufbau

```
gierturm/
  index.html            Seite; lädt vendor/planck.min.js und src/*.js in dieser Reihenfolge
  vendor/               planck.min.js + LICENSE-planck.txt
  src/regeln.js         ALLE Zahlen: Welt, Ruhe, Teile-Tabelle, Angebots-Stufen, Pot, Texte der Karten
  src/kern.js           rein, ohne DOM: Zufall, Tagesnummer, Angebote, Partie, Schritt, Eingaben, Wiederholung, Zustands-Hash
  src/bot.js            Test-Spieler: sorgfaeltig, gierig, schlampig
  src/ansicht.js        Zeichnen, Kamera, Partikel (liest den Kern, verändert ihn nie)
  src/ton.js            kleine Synth-Töne, auch in den Clip gespeist
  src/clip.js           Aufnahme 9:16
  src/app.js            Oberfläche, Eingaben, Speicherstand, Täglich/Üben, Teilen
  tests/physik.test.cjs Gate G0 (vorhanden)
  tests/physik-chromium.test.cjs Gate G0 in Chromium, lädt auch Kern und Bot im Browser
  tests/kern.test.cjs   Gate G1, nur Node
  tests/balance.cjs     Gate G1, druckt den Balance-Bericht und prüft die Zielbereiche
  tests/seite.test.cjs  Gates G2–G4, Playwright + Chromium
  build.cjs             baut dist/greed-tower.html (eine Datei) und dist/greed-tower-itch.zip
  PLAN.md STAND.md OFFEN.md PARKPLATZ.md PATCHNOTES.md
```

Jede `src`-Datei läuft im Browser (hängt sich an `window.GT`) und in Node (`module.exports`), wie `src/einschuss.js` es vormacht. Zufall nur über den Seed-Generator des Kerns; `Math.random` ist nur in `ansicht.js` und `ton.js` erlaubt.

### Vertrag des Kerns (`GT.kern`)
- `dayNumber(now?)`, `dailySeed(tag)`, `offers(seed, zug)` → `[teilId, teilId]`
- `createRun(seed)` → Partie mit `state` (`offer | aim | fall | bust | banked`), `tick`, `turn`, `pot`, `pieces`, `log`
- `step(run)` → ein Tick: Welt weiter, Ruhe und Bust prüfen, Zustand wechseln
- `input(run, ev)` → `{type:'pick', i}`, `{type:'drop', x, rot}`, `{type:'bank'}`; schreibt `{tick, …}` ins `log`; ungültige Eingaben werden abgelehnt und nicht protokolliert
- `replay(seed, log, bisTick?)` → Partie im selben Zustand wie das Original
- `hash(run)` → Text aus Position und Winkel aller Teile (9 Nachkommastellen), Pot, Zug, Zustand
- `result(run)` → `{banked, pieces, bust, lost}`
- `shareText(label, result)`

Test-Schnittstelle der Seite: `window.GT.test = { run, playBot(name, seed, tempo), state() }`, damit Playwright eine ganze Partie durch die echte Oberfläche fahren kann.

## 5. Selbstkontrolle in jedem Batch

Vor jedem „fertig“:
1. `node gierturm/tests/physik.test.cjs`, `node gierturm/tests/kern.test.cjs`, `node gierturm/tests/balance.cjs`, `NODE_PATH=$(npm root -g) node gierturm/tests/physik-chromium.test.cjs` grün.
2. Ab B2: `NODE_PATH=$(npm root -g) node gierturm/tests/seite.test.cjs` grün. Der Test speichert Bildschirmfotos in 390 × 844 und 1280 × 800 nach `gierturm/tests/shots/` (in `.gitignore`).
3. **Bildschirmfotos selbst ansehen** und diese Liste abhaken: Text lesbar und nicht abgeschnitten; nichts überlappt; Teile haben sichtbare Kontur; Pot und Karten verdecken die Turmspitze nicht; kein waagerechtes Scrollen bei 390 px; heller Hintergrund.
4. `node tests/smoke.cjs` und `node tests/einschuss.cjs` (die anderen Spiele) weiter grün.
5. Nach einem Fehlschlag nur den fehlgeschlagenen Test wiederholen, die ganze Reihe erst am Ende.
6. `STAND.md` oben: Datum, Batch, erledigte IDs, Gate-Zahlen aus der Testausgabe, nächster Schritt.

## 6. Batches

### B0 – Fundament (klein, zum Teil erledigt)
- B0-1 ✅ planck 1.5.1 und Lizenz in `vendor/`, `tests/physik.test.cjs` (dieser Commit).
- B0-2 ✅ `STAND.md`, `OFFEN.md`, `PARKPLATZ.md`, `PATCHNOTES.md` anlegen; `tests/shots/` und `gierturm/dist/` in `.gitignore`.
- B0-3 ✅ Derselbe Wiederholbarkeits-Test einmal in Chromium (Playwright lädt `vendor/planck.min.js` und führt die Stapelfunktion zweimal aus): `tests/physik-chromium.test.cjs`.
- B0-4 ✅ Absatz „Gierturm“ in der Repo-`CLAUDE.md` (Ordner, Testbefehle, Regel „Zahlen nur in regeln.js“).
- **Gate G0.** B0 darf zusammen mit B1 in einer Sitzung laufen.

### B1 – Kern ohne Bildschirm
- B1-1 ✅ `regeln.js` mit allen Werten aus Abschnitt 2.
- B1-2 ✅ Formen bauen: Kästen, zusammengesetzte Teile (L, T), Vielecke (Dreieck, Trapez, Achteck), Kreis. Schwerpunkt so legen, dass die Zielposition die Mitte der Umrandung ist.
- B1-3 ✅ Angebote aus Seed und Zugnummer.
- B1-4 ✅ Partie als Zustandsautomat: `createRun`, `step`, `input`, Ruhe, Bust, Pot, Bank.
- B1-5 ✅ Protokoll, `replay`, `hash`, `result`, `shareText`.
- B1-6 ✅ `bot.js`: *sorgfaeltig* (wählt Karte A, legt das Teil mittig über die Mitte der obersten tragenden Fläche, flachste Drehung), *gierig* (wählt den höheren Faktor, legt wie sorgfaeltig), *schlampig* (Zufallskarte, x zufällig ±1,5 m um die Turmmitte). Bots banken nie; sie spielen bis Bust oder Zug 25.
- B1-7 ✅ `balance.cjs`: je Bot 200 Seeds, Bericht mit Median und Verteilung der erreichten Züge sowie Bust-Quote pro Teil; Einstellen der Regelwerte, bis die Zielbereiche passen.
- **Gate G1.**

### B2 – Spielbar
- B2-1 ✅ `index.html` (hell, schmal, Aufbau wie `einschuss.html`), Spielfeld 540 × 960.
- B2-2 ✅ `ansicht.js`: Teile, Plattform, Höhenmarken, Kamera, Geisterbild und Hilfslinie beim Zielen.
- B2-3 ✅ `app.js`: Schleife mit festen 60 Ticks, Eingaben für Maus, Tastatur, Touch; Karten, BANK, ROTATE, DROP.
- B2-4 ✅ Bust- und Bank-Moment (Zeitlupe, Kamerafahrt, Texte), Wackel-Anzeige, Ergebnis-Feld mit NEW RUN.
- B2-5 ✅ `ton.js`: Aufprall, Karte, Bank, Bust.
- B2-6 ✅ `GT.test` und `seite.test.cjs`: Bot spielt eine Partie durch die Oberfläche, Bank und Bust je einmal, keine JS-Fehler, Bildschirmfotos.
- B2-7 ✅ Einzeldatei für Mashls Test nach `/mnt/project-files/spiele/gierturm/greed-tower.html` (per `build.cjs`, das hier schon entsteht).
- **Gate G2**, danach Bericht mit der Bitte um **Abnahme 1 (Spaßtest)**. Nicht warten: weiter mit B3.

### B2b – Rückmeldung Spaßtest: Tresor und eigener Stil (vor B3)
- B2b-1 ✅ Tresor: `vault`, `best`, `runs` im Speicherstand `greedTower.v1` (Grundlage für B3-1); nach BANK zählt der Pot hoch in den Tresor; Angebot und Kopfzeile zeigen VAULT und BEST.
- B2b-2 ✅ BANK-Knopf: zeigt immer den Pot; über dem Bestwert Hinweis „NEW BEST – BANK?“ mit Pulsieren.
- B2b-3 ✅ Auftreffpunkt beim Zielen (Markierung, wo das Teil zuerst den Turm oder die Plattform berührt; reine Geometrie aus `bbox`/Formen, kein Physik-Vorlauf).
- B2b-4 ✅ Stilvertrag aus §2b umsetzen: Palette, Schrift, SVG-Ikonen, Karten, Knöpfe, Teile-Material. Keine Emojis in der Oberfläche.
- B2b-5 ✅ Tests in `seite.test.cjs`: Tresor steigt nach BANK um genau den Pot und bleibt nach Bust gleich; Speicherstand übersteht Neuladen; keine Emojis im sichtbaren Text; Kontrast ≥ 4,5:1 für Text auf Grund; G2-Prüfungen weiter grün.
- **Gate G2b**, danach Bildschirmfotos an Mashl (kein Warten, weiter mit B3).

### B3 – Täglich, Teilen, Clip
- B3-1 ✅ Tagesmodus, Üben, `?p=`, Speicherstand (erweitert den aus B2b-1), Serie, Statistik. Tresor zählt in beiden Modi.
- B3-2 ✅ Wiederherstellen einer laufenden Tagespartie nach dem Neuladen.
- B3-3 ✅ SHARE RESULT (Zwischenablage, Rückfall `prompt`).
- B3-4 ✅ `clip.js`: Finale als 9:16-Clip, Download-Knopf.
- B3-5 ✅ Tests dazu in `seite.test.cjs`.
- **Gate G3.**

### B3b – Shop (vor B4, Mashls Wahl)
- B3b-1 ✅ Kern: Eingabe `helper` (Glue, Reroll, Wide base) mit Prüfungen (nur Tick 0 bzw. Reroll nur im Angebot, einmal; abgelehnt im Tagesmodus). `regeln.js`: Hilfen, Preise, Teile-Sätze.
- B3b-2 ✅ `balance.cjs`: Messung M (Median-Bank nach Zug 8, *sorgfaeltig*) und Wirkung jeder Hilfe auf den Median der Züge (200 Seeds). Preise danach setzen, Eintrag in `PATCHNOTES.md`.
- B3b-3 ✅ Shop-Feld: Kaufen, Auswählen, Tresor sinkt um genau den Preis; zu teuer = Knopf aus mit fehlendem Betrag.
- B3b-4 ✅ Aussehen: Teile-Sätze und Hintergründe in `ansicht.js` (nur Zeichnung).
- B3b-5 ✅ Tests in `kern.test.cjs` und `seite.test.cjs`.
- **Gate G3b.**

### B4 – Feinschliff und Paket (erst nach Abnahme 1)
- B4-1 ✅ Restliche Rückmeldung aus dem Spaßtest (nur Werte und Bedienung) und Balance-Bericht neu. Die großen Punkte sind schon in B2b.
- B4-2 ✅ Saft: Partikel beim Aufprall, leichtes Bildwackeln bei schweren Teilen, Pot zählt hoch, Karten zeigen „Pot wird …“.
- B4-3 ✅ Ein-Bildschirm-Einführung beim ersten Start (drei Zeilen, ein Knopf).
- B4-4 ✅ Links zwischen One Bullet und Gierturm (je eine Zeile im Ergebnis-Feld).
- B4-5 ✅ `build.cjs` fertig: `dist/greed-tower.html`, `dist/greed-tower-itch.zip` (enthält `index.html`); Kopie nach `/mnt/project-files/spiele/gierturm/`, dazu `itch-seite.md` (Titel, Kurztext, Beschreibung auf Englisch, Schlagworte, Einstellungen 540 × 960) und drei Bildschirmfotos.
- **Gate G4**, danach Bericht mit der Bitte um **Abnahme 2 (Upload)**.

## 7. Gates (messbar)

**G0 – Physik:** `physik.test.cjs` grün; Wiederholbarkeit auch in Chromium grün.

**G1 – Kern:**
- Angebote: gleicher Seed ergibt gleiche Karten; nie zweimal dasselbe Teil in einem Angebot; Stufen laut Tabelle.
- Pot: nach jedem stehenden Teil exakt `floor(pot × Faktor)`; BANK liefert den Pot; im ersten Angebot wird BANK abgelehnt.
- Bust wird in jeder Phase erkannt; nach Bust oder Bank werden Eingaben abgelehnt.
- Wiederholung: Für 30 Bot-Partien liefert `replay(seed, log)` denselben `hash` und dasselbe `result`. Abbruch mitten in der Partie und Fortsetzen ergibt denselben Endzustand wie ohne Abbruch.
- Jede Partie endet: kein Zug braucht mehr als 480 Ticks bis zur Ruhe.
- Balance-Ziele (200 Seeds je Bot, Entwurfsziele von Fable; Startwerte dürfen dafür verstellt werden):
  - *sorgfaeltig*: Median der überstandenen Züge zwischen 12 und 20
  - *gierig*: Median zwischen 6 und 12
  - *schlampig*: Median höchstens 5
  - Kein Teil führt beim *sorgfaeltig*-Bot in den Zügen 1–5 in mehr als 60 % der Fälle zum Bust.
- Gelingt das nach drei Einstellrunden nicht: Bericht mit den Zahlen in `OFFEN.md`, Stopp.

**G2 – Spielbar:**
- Seite lädt in 390 × 844 und 1280 × 800 ohne JS-Fehler.
- Bot-Partie durch die Oberfläche endet einmal mit BANK und einmal mit Bust; das Ergebnis-Feld zeigt dieselben Zahlen wie `result(run)`.
- Mit 25 Teilen im Turm: mittlere Zeit pro Bild unter 8 ms (in Chromium gemessen, Wert in `STAND.md`).
- Bildschirmfoto-Liste aus Abschnitt 5 abgehakt.

**G2b – Tresor und Stil:**
- Nach BANK steigt der Tresor um genau den Pot; nach Bust bleibt er gleich; Neuladen behält Tresor und Bestwert.
- Kein Emoji im sichtbaren Text der Seite (Unicode-Prüfung im Test).
- Kontrast Text/Grund ≥ 4,5:1 für alle Textfarben der Palette.
- Schrift kommt aus einer lokalen Datei, Lizenz in `gierturm/LIZENZEN.md`; keine Anfrage an fremde Server (Test zählt Netzwerk-Anfragen).
- Alle G2-Prüfungen weiter grün, Bildzeit-Mittel mit 25 Teilen unter 8 ms.

**G3 – Täglich, Teilen, Clip:**
- Zwei Seitenaufrufe am selben Tag zeigen dieselben Karten; gestellte Uhr auf den nächsten Tag zeigt andere.
- Nach beendeter Tagespartie ist heute keine zweite zählende Partie möglich; Neuladen mitten in der Partie stellt Zug, Pot und Turm wieder her (Hash gleich).
- Serie zählt bei zwei Tagen in Folge auf 2 und fällt nach einem ausgelassenen Tag auf 1.
- Teilen-Text enthält Tagesnummer, Anzahl Teile und Betrag; Clip-Knopf liefert eine `blob:`-Datei.

**G3b – Shop:**
- Wiederholung mit Hilfe: für 30 Bot-Partien je Hilfe gleicher `hash` und `result`.
- Hilfen werden im Tagesmodus abgelehnt; Tageskarten bleiben gleich, egal was gekauft ist.
- Jede Hilfe verbessert den Median der Züge beim *sorgfaeltig*-Bot um höchstens 30 % (sonst ist sie zu stark), Messwerte in `STAND.md`.
- Kauf senkt den Tresor um genau den Preis; Besitz übersteht Neuladen; Kauf über dem Tresor wird abgelehnt.
- Alle Teile-Sätze und Hintergründe zeichnen ohne JS-Fehler, Bildzeit-Mittel mit 25 Teilen unter 8 ms.

**G4 – Paket:**
- Alle Tests grün, auch die der anderen Spiele.
- `dist/greed-tower.html` läuft allein per Doppelklick (Test lädt die Datei über `file://` und spielt eine Bot-Partie).
- Zip enthält genau `index.html`; Lizenztext von planck steht in der gebauten Datei.
- `itch-seite.md` und drei Bildschirmfotos liegen in den Projektdateien.

## 8. Abnahmen durch Mashl (nur diese zwei)

**Abnahme 1 – Spaßtest (nach B2, 10 Minuten spielen).** Fünf Fragen im Bericht:
1. Willst du nach einer Partie sofort noch eine?
2. Hat sich ein Bust fair angefühlt?
3. War die Entscheidung „noch ein Teil oder Bank“ spannend?
4. Klappt die Bedienung am Handy?
5. Was hat genervt?

Antwort „ja“ auf Frage 1 genügt für B4. Bei „nein“: eine Runde Nachbessern (B4-1 vorgezogen), dann erneut fragen. Zweites „nein“: Projekt parken, Zeile „Mitnehmen“ in `/mnt/project-files/ideen/parkplatz.md`.

**Abnahme 2 – Upload (nach B4).** Mashl lädt das Zip bei itch.io hoch und nennt die Adresse; danach wird `SHARE_URL` gesetzt.

## 9. Nicht in dieser Version

Steam-Fassung, Handy-App (Store), Online-Bestenliste, weitere Teile, Wind und andere Störungen, Hilfen in der Tageswertung, echtes Geld, eigene Musik, Übersetzungen. Alles steht in `PARKPLATZ.md`.

## 10. Startprompt für den Umsetzer

```
Du baust das Browserspiel Gierturm im Repo mmovez67/stickbrawl, Ordner gierturm/.
Der Vertrag ist gierturm/PLAN.md. Lies zuerst PLAN.md, dann gierturm/STAND.md und
gierturm/OFFEN.md, falls vorhanden.
Arbeite genau den nächsten offenen Batch aus Abschnitt 6 ab (Reihenfolge B2b, B3, B3b, B4),
halte dich an Abschnitt 0 und prüfe dich nach Abschnitt 5. Fertig ist der Batch erst,
wenn sein Gate aus Abschnitt 7 grün ist. Dann: Pull Request öffnen, bei grünen Tests
selbst zusammenführen, STAND.md ergänzen und Mashl in höchstens 80 Wörtern berichten.
Frag Mashl nur an den zwei Stellen aus Abschnitt 8. Bei zweimal gleichem Scheitern:
OFFEN.md und Stopp. Deutsch, knapp, keine erfundenen Zahlen.
```
