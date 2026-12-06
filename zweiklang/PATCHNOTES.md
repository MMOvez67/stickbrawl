# Zweiklang – Patch Notes

Alle Regelwerte stehen in `src/regeln.js`. Jede Änderung dort steht hier.

## 0.2.0 (06.12.2026) – Papiertheater und Wertung als Auftritt
- **Kapitelziele steiler:** 500 / 2.000 / 4.200 / 7.000 / 10.500 / 15.500 / 22.500 / 32.000 (vorher 300 … 25.000). Grund (mashl nach dem ersten Spielen): mit guten Kombis schoss man weit übers Ziel. Gemessen mit dem Bot: vorher waren Station 1–3 im Schnitt nach 1,1–1,3 Zügen geschafft, mit 1,8- bis 2,6-fachem Überschuss; jetzt 1,4 / 1,7 / 2,1 Züge. Bot-Siege 34 % (vorher 48 %), `tests/balance.cjs` mit 200 Läufen.
- Sonst keine Regeländerung. Neu ist nur die Darstellung: Bühne mit acht Bühnenbildern, Figuren, Vorhang, Funken, Faden beim Gleichklang, Konfetti beim Knacken des Ziels, Musik pro Station, kurze Zahlen (ab 100.000 „Tsd.“, „Mio.“, „Mrd.“, „Bio.“).

## 0.1.0 (06.12.2026) – erste spielbare Fassung
- 52 Karten (Sonne, Mond, Blatt, Funke; Werte 1–13), 6 Karten pro Person, je bis zu 3 legen, 4 Züge und 3 Tausch pro Person und Abend.
- Neun Kombis von Einzelton bis Farbreihe. Gleichklang ×2, wenn Karten beider Personen in der gewerteten Kombi stecken.
- 8 Stationen („Unser Weg“) × 3 Abende (Kerzenlicht ×1, Laternenfest ×1,5, Gewitter ×2 mit Erschwernis).
- Kapitelziele 300 / 800 / 1.800 / 3.500 / 6.000 / 10.000 / 16.000 / 25.000. Gemessen mit `tests/balance.cjs`: der Bot (sucht die beste Kombi über beide Hände, kauft einfach ein) gewinnt rund die Hälfte der Läufe; die ersten zwei Stationen schafft er fast immer. Erste Ziele (120 …) waren zu leicht (Bot 89 % Siege).
- 22 Glücksbringer, 4 davon (Funkenflug, Händchenhalten, Treue, Letzter Tanz) erst nach der Freischaltung „Schatzkiste“.
- Sterne nach jedem Lauf: 1 je geschafftem Abend, 2 je neu erreichter Station, 5 fürs Ziel. Sternenhimmel: 8 bleibende Freischaltungen, zusammen 86 Sterne.
