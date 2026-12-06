# Zweiklang – Patch Notes

Alle Regelwerte stehen in `src/regeln.js`. Jede Änderung dort steht hier.

## 0.1.0 (06.12.2026) – erste spielbare Fassung
- 52 Karten (Sonne, Mond, Blatt, Funke; Werte 1–13), 6 Karten pro Person, je bis zu 3 legen, 4 Züge und 3 Tausch pro Person und Abend.
- Neun Kombis von Einzelton bis Farbreihe. Gleichklang ×2, wenn Karten beider Personen in der gewerteten Kombi stecken.
- 8 Stationen („Unser Weg“) × 3 Abende (Kerzenlicht ×1, Laternenfest ×1,5, Gewitter ×2 mit Erschwernis).
- Kapitelziele 300 / 800 / 1.800 / 3.500 / 6.000 / 10.000 / 16.000 / 25.000. Gemessen mit `tests/balance.cjs`: der Bot (sucht die beste Kombi über beide Hände, kauft einfach ein) gewinnt rund die Hälfte der Läufe; die ersten zwei Stationen schafft er fast immer. Erste Ziele (120 …) waren zu leicht (Bot 89 % Siege).
- 22 Glücksbringer, 4 davon (Funkenflug, Händchenhalten, Treue, Letzter Tanz) erst nach der Freischaltung „Schatzkiste“.
- Sterne nach jedem Lauf: 1 je geschafftem Abend, 2 je neu erreichter Station, 5 fürs Ziel. Sternenhimmel: 8 bleibende Freischaltungen, zusammen 86 Sterne.
