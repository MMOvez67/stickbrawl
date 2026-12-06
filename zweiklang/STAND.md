# Zweiklang – Stand

**06.12.2026 · 0.1.0 spielbar.** Koop-Kartenspiel für zwei auf einer Couch (ein Bildschirm, zwei Controller oder eine Tastatur, Maus geht auch).

- Spielen: `zweiklang/index.html` im Browser öffnen, oder die eine Datei `zweiklang/dist/zweiklang.html` (nach `node zweiklang/build.cjs`).
- Kern rein und testbar: `src/kern.js` (kein DOM, Zufall nur über den Spielstand). Regelwerte nur in `src/regeln.js`, Änderungen in `PATCHNOTES.md`.
- Oberfläche: `src/app.js`, Klänge: `src/ton.js` (Web Audio, keine Dateien). Speicherstand `localStorage` „zweiklang.v1“ (Namen, Sterne, Freischaltungen, Album).
- Tests: `node zweiklang/tests/kern.test.cjs` · `node zweiklang/tests/balance.cjs [läufe]` · `NODE_PATH=$(npm root -g) node zweiklang/tests/seite.test.cjs [dist/zweiklang.html]`

## Steuerung
- Links: A D bewegen · W wählen · S tauschen · Leertaste bereit · Q Auswahl leeren
- Rechts: ← → bewegen · ↑ wählen · ↓ tauschen · Enter bereit · Rücktaste leeren
- Controller: Steuerkreuz/Stick · A wählen · X tauschen · Y oder Start bereit · B leeren. Der erste Controller, der gedrückt wird, gehört Links.
- H Regeln · M Ton · Esc schließt

## Offen / Ideen
- Spaßtest mit zwei echten Menschen: Ziele und Glücksbringer danach nachstellen.
- Mögliche Erweiterungen: Karten verändern (Farbe wechseln, Wert +1), mehr Gewitter, Bestenliste pro Paar, Handy als Controller.
