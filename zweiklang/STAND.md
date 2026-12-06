# Zweiklang – Stand

**06.12.2026 · 0.2.0: Papiertheater.** Bühne über den Karten mit acht Bühnenbildern (eins pro Station, ab der Zugabe kommen sie der Reihe nach wieder), Vorhang (zu im Markt und beim Stationswechsel), zwei Papierfiguren ohne Namen. Wertung als Auftritt: Funken von Karten und Glücksbringern in die Kästen, Glücksbringer leuchten nach Seltenheit, Töne steigen mit jedem Schritt, beim Gleichklang reichen sich die Figuren einen Faden, beim Knacken des Ziels Konfetti und Jubel. Musik pro Station (live erzeugt), mehr Stimmen mit jedem Gleichklang am Abend. Ziele steiler (siehe `PATCHNOTES.md`).

**0.1.0 spielbar.** Koop-Kartenspiel für zwei auf einer Couch (ein Bildschirm, zwei Controller oder eine Tastatur, Maus geht auch).

- Spielen: `zweiklang/index.html` im Browser öffnen, oder die eine Datei `zweiklang/dist/zweiklang.html` (nach `node zweiklang/build.cjs`).
- Kern rein und testbar: `src/kern.js` (kein DOM, Zufall nur über den Spielstand). Regelwerte nur in `src/regeln.js`, Änderungen in `PATCHNOTES.md`.
- Oberfläche: `src/app.js`, Bühne (SVG-Bühnenbilder, Rahmen, Figuren, Faden): `src/buehne.js`, Klänge und Musik: `src/ton.js` (Web Audio, keine Dateien). Speicherstand `localStorage` „zweiklang.v1“ (Namen, Sterne, Freischaltungen, Album, Tempo, Ton).
- Tests: `node zweiklang/tests/kern.test.cjs` · `node zweiklang/tests/balance.cjs [läufe]` · `NODE_PATH=$(npm root -g) node zweiklang/tests/seite.test.cjs [dist/zweiklang.html]`

## Steuerung
- Links: A D bewegen · W wählen · S tauschen · Leertaste bereit · Q Auswahl leeren
- Rechts: ← → bewegen · ↑ wählen · ↓ tauschen · Enter bereit · Rücktaste leeren
- Controller: Steuerkreuz/Stick · A wählen · X tauschen · Y oder Start bereit · B leeren. Der erste Controller, der gedrückt wird, gehört Links.
- H Regeln · T Tempo der Wertung (1×, 2×, 4×) · M Ton (alles, nur Effekte, aus) · Esc schließt · jede Taste während der Wertung spult vor

## Offen / Ideen
- Spaßtest mit zwei echten Menschen: Ziele und Glücksbringer danach nachstellen.
- Nach dem gemeinsamen Test (Plan im Doc „Zweiklang 2.0 – Vorschläge“): PR 3 Builds (Seltenheiten, neue Glücksbringer, Verschmelzen, Paar-Glücksbringer), PR 4 Prüfungen, Endlos-Jahrestage, Start-Paare, PR 5 Sternbilder, Meisterschaft, Fotoalbum.
- Mögliche Erweiterungen: Karten verändern (Farbe wechseln, Wert +1), mehr Gewitter, Bestenliste pro Paar, Handy als Controller.
