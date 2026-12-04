# Gierturm – Patch Notes

Jede Änderung an `src/regeln.js` steht hier. Neueste oben.

## 0.1.1 – 04.12.2026 (B1, Einstellrunde 2 von höchstens 3)
**Angebots-Tabelle verschoben**, damit die Balance-Ziele aus G1 passen.

| Zug | vorher (PLAN v1) | jetzt |
|---|---|---|
| 1–4 | 1–3 sicher / riskant | **sicher / sicher** (Aufwärmen) |
| 5–9 | 4–8 sicher / riskant 70 % · verrückt 30 % | **sicher / riskant** |
| 10–14 | 9–14 riskant / verrückt | **sicher / riskant 70 % · verrückt 30 %** |
| 15–19 | ab 15 verrückt / verrückt | **riskant / verrückt** |
| ab 20 | – | **verrückt / verrückt** |

Grund (Messung `node gierturm/tests/balance.cjs 100` mit PLAN-v1-Tabelle): sorgfaeltig Median 11, gierig Median 4 (Soll 12–20 und 6–12). Drei riskante Teile hintereinander bringen fast jeden Turm zu Fall (Keil-Spitze, L-Balken), deshalb kommen sie später.
Ausprobiert und verworfen, weil fast ohne Wirkung (Median sorgfaeltig/gierig je 11/4): Abwurfhöhe 0,5–3 m, Reibung 0,9–1,0, Drehdämpfung 1–3, Rückprall 0.
Danach (200 Seeds): siehe STAND.md.

## 0.1.0 – 04.12.2026 (B1, Einstellrunde 1)
- **L und T ohne überlappende Kästen.** Gleicher Umriss wie im Plan (L 2,0 × 1,4, T 2,4 × 1,3), aber die Teil-Kästen überlappen nicht mehr: planck zählt die Masse überlappender Kästen doppelt, der Schwerpunkt lag dadurch falsch.
- Neu in regeln.js (Werte, die PLAN v1 offen ließ): `pot.start = 1000`, `world.dropGap = 3` (Abstand Turmspitze → Unterkante des Teils beim Abwurf), `world.xStep = 0,001` (Abwurf-x im Protokoll auf mm gerundet), Plattform 0,5 m dick, Dämpfung 0.
