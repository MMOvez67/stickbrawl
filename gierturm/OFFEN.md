# Gierturm – Offene Punkte

Was zweimal gleich gescheitert ist oder eine Entscheidung von Mashl braucht. Neueste oben.

_Zurzeit nichts offen._

Hinweise für spätere Batches (kein Fehler):
- `replay(seed, log)` ohne `bisTick` läuft nach der letzten Eingabe nur, bis das fallende Teil ruht. Ein Bust, der erst später im Angebot passiert (Turm kippt nach den 480 Ticks), braucht `replay(seed, log, endTick)`. Für das Wiederherstellen der Tagespartie (B3-2) deshalb neben dem Protokoll auch den letzten Tick speichern. ✅ erledigt in B3 (`daily.tick`, `daily.endTick`).
