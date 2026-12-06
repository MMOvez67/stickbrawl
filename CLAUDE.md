# StickBrawl — Claude Code Guide

## TL;DR für schnelle Edits
- Neue Waffe → `src/weapons.js` (WPN registry) + `src/projectiles.js` (Bullet subtype) + `src/player.js` (`_doAttack`)
- Neue Map → nur `src/maps.js` (MAPS array)
- Physics tweaken → nur `src/constants.js` oder `src/player.js` (tick())
- Balance (damage/ammo) → nur `src/constants.js` oder `src/weapons.js`
- Visuelles (partikel/effects) → nur `src/particles.js`
- UI/HUD → nur `src/game.js` (drawHUD)
- Sound → nur `src/audio.js`

## Projekt-Übersicht
**Ab v6.0 (03.12.2026): Stick Arena – „Who wins?"** (`index.html` + `src/arena.js`). KI-Strichmännchen kämpfen automatisch, der Spieler wählt das Duell und wettet Münzen. Quoten aus 12 simulierten Testkämpfen, Seed pro Runde (gleicher Seed = gleicher Kampf), Clip-Aufnahme 9:16/16:9 (webm), Münzen schalten Waffen/Maps/Mutatoren frei, Speicherstand in localStorage (`stickArena.v1`).
Das alte 4-Spieler-Spiel liegt unverändert spielbar in `classic.html` (lädt `src/game.js`, `src/input.js` …).
Keine Dependencies, kein Build-Step — reines Vanilla JS, alles läuft im Browser per Doppelklick.

**One Bullet / „Ein Schuss“ (04.12.2026):** eigenes kleines Spiel in `einschuss.html` + `src/einschuss.js` (hängt an keiner anderen Datei). Jeden Tag ein Level für alle (Seed aus Tagesnummer, UTC), ein Schuss, 10 Abpraller, Fässer mit Kettenreaktion. Regelwerte stehen oben in `src/einschuss.js`; `genLevel`, `simulate`, `bestShot` sind rein und deterministisch. Speicherstand `oneBullet.v1`. Test: `node tests/einschuss.cjs`.

**Gierturm / „GREED TOWER“ (ab 04.12.2026, im Bau):** eigener Ordner `gierturm/`, Vertrag `gierturm/PLAN.md` (Batches B0–B4, Gates G0–G4), Stand oben in `gierturm/STAND.md`, Offenes in `gierturm/OFFEN.md`. Physik: planck.js 1.5.1 in `gierturm/vendor/` (einzige Abhängigkeit). **Regelwerte nur in `gierturm/src/regeln.js`**, jede Änderung in `gierturm/PATCHNOTES.md`; der Kern `src/kern.js` ist rein und in Node testbar. Tests: `node gierturm/tests/physik.test.cjs`, `node gierturm/tests/kern.test.cjs`, `node gierturm/tests/balance.cjs`, `NODE_PATH=$(npm root -g) node gierturm/tests/physik-chromium.test.cjs`.

**Zweiklang (ab 06.12.2026, v0.2.0 Papiertheater):** Koop-Kartenspiel für zwei auf einer Couch, eigener Ordner `zweiklang/` (hängt an keiner anderen Datei). Stand und Steuerung in `zweiklang/STAND.md`. **Regelwerte nur in `zweiklang/src/regeln.js`**, jede Änderung in `zweiklang/PATCHNOTES.md`; der Kern `src/kern.js` ist rein. Tests: `node zweiklang/tests/kern.test.cjs`, `node zweiklang/tests/balance.cjs`, `NODE_PATH=$(npm root -g) node zweiklang/tests/seite.test.cjs`. Eine Datei bauen: `node zweiklang/build.cjs`.

## Datei-Struktur
```
stickbrawl/
├── index.html          ← Stick Arena (Menüs hell, lädt Engine + src/arena.js)
├── classic.html        ← altes StickBrawl (4 Spieler lokal)
├── tests/smoke.cjs     ← Playwright: alle Duelle × 3 Seeds, deterministisch, keine JS-Fehler
├── CLAUDE.md           ← Du bist hier
├── src/
│   ├── constants.js    ← Alle Magic Numbers (GRAV, JUMP_V, PW, PH, COLS, SPAWNS, FRIC...)
│   ├── audio.js        ← Web Audio API synth, sound() function, initAudio()
│   ├── maps.js         ← MAPS[] array + drawMap() + sawAngles state
│   ├── particles.js    ← pts[], dusts[], shells[], muzzles[], dNums[], kFeed[]
│   │                      addPts, addFire, addBlood, addImpactSparks
│   │                      addDustCloud, addMuzzle, addShell, addDmgNum, addKill
│   │                      tickPts/Dusts/Shells/Muzzles/Dnums + all draw functions
│   ├── weapons.js      ← WPN registry object + WPN_KEYS + WpnItem class
│   ├── projectiles.js  ← Bullet, Grenade, BlinkStrike, StickyBomb, Explosion, ThrownWpn
│   ├── player.js       ← Player class (constructor, tick, draw, combat helpers)
│   ├── combat.js       ← doCombat() function (reads global players[], explosions[] etc.)
│   ├── arena.js        ← Stick Arena: Fighter-KI, Seeds, Duelle (PRESETS), Shop, Wetten, Clip-Rekorder, UI
│   └── game.js         ← (nur classic.html) Game state, round system, startGame, startRound,
│                          checkWin, drawHUD, drawRoundOverlay, drawGO, main loop
├── README.md
└── .gitignore
```

## Globale Variablen (definiert in game.js, gelesen von allen)
- `canvas`, `ctx`, `W`, `H` — Canvas setup
- `players[]`, `wpns[]`, `wTimers[]` — Player + weapon state
- `thrownWpns[]`, `explosions[]`, `grenades[]`, `blinkStrikes[]`, `stickyBombs[]` — Projektile
- `map` — Aktuell aktive Map (Objekt aus MAPS[])
- `frame` — Frame counter (für Animationen)
- `gameState`, `roundState`, `roundNum`, `roundWins[]` — Spielzustand

## Coding-Konventionen
- Vanilla JS, kein TypeScript, kein Build-Step
- `const`/`let` überall, kein `var`
- Kurze Funktionsnamen für Hot-Path Code (tickPts statt tickParticles)
- Canvas-State immer mit ctx.save()/ctx.restore() wrappen
- Alle Koordinaten: x=rechts+, y=unten+, (0,0) = oben links
- Spieler-Koordinaten: `p.y` = Fußpunkt, Kopf = `p.y - PH - 11`
- shadowBlur immer nach Benutzung auf 0 zurücksetzen (Performance)

## Git Workflow
```bash
# Nach jeder Änderung:
git add -A
git commit -m "kurze beschreibung was geändert wurde"
git push
# GitHub Pages updated sich automatisch in ~30sec
```

## Häufige Aufgaben

### Neue Waffe hinzufügen
1. `src/weapons.js` — Eintrag in WPN{} hinzufügen: `{name, col, ammo}`
2. `src/projectiles.js` — Falls neue Bullet-Art: neuer type in Bullet constructor + tick/draw
3. `src/player.js` — In `_doAttack()`: neuer `else if(this.weapon==='...')` Block
4. `src/weapons.js` — In `WpnItem.draw()`: visuelles Icon
5. `src/player.js` — In `_drawHandWpn()`: Waffe in der Hand

### Neue Map hinzufügen
`src/maps.js` — Neues Objekt in MAPS[] eintragen:
```js
{
  name:'MAP NAME',
  bg1:'#hex', bg2:'#hex',   // Himmel-Gradient
  style:'city|castle|abyss|neon|custom', // Für drawMap() switch
  plats:[...],              // {x,y,w,h,solid:bool, optional neon:'#hex'}
  wspawns:[...],            // {x,y} Waffen-Spawn-Punkte
  sawblades:[],             // [] oder [{x,y,r,speed}]
}
```
Dann in `drawMap()` einen neuen `else if(map.style==='custom')` Case hinzufügen.

### Physics anpassen
`src/constants.js`:
- `GRAV` — Schwerkraft (aktuell .62)
- `JUMP_V` — Sprungkraft (aktuell -14.2, negativer = höher)
- `MAX_VX` — Max horizontale Speed (7)
- `FRIC` — Boden-Reibung (.80), `FRIC_AIR` — Luft-Reibung (.96)

## Bekannte Bugs / TODO

### Auto-Update Regel
Nach JEDEM commit der einen Bug fixt oder ein Feature hinzufügt:
1. TODO-Liste in CLAUDE.md aktualisieren (erledigte abhaken ✅, neue hinzufügen)
2. Aktuellen Versionsstand oben in CLAUDE.md eintragen

### Stick Arena (v6.0)
- Auto-Kampf + Wetten + Quoten ✅
- 10 Duelle, ausbalanciert (die meisten 25–75 %; Minigun vs 10 Fäuste ~15 % = Außenseiter) ✅
- Seeds deterministisch (Math.random nur in `withSim` geseedet, Audio-Rauschen eigenes RNG) ✅
- Clip-Aufnahme 9:16/16:9 ✅
- Sieger bleibt nach dem K.o. im Bild (unverwundbar, fällt nicht mehr raus, Clip zoomt auf ganze Arena) ✅ (v6.1)
- Test: `node tests/smoke.cjs` (braucht Playwright + Chromium)

### Aktueller Stand Classic (v5.6+)
- Delta Time ✅ (v5.5)
- Respawn & Win Screen ✅ (v5.6)
- Kill Cam Slowmo ✅ (v5.6)
- Schwarzer Screen nach Spielstart ✅ (v5.6)
- Canvas nicht responsive ✅ (v5.6)
- Weapon Crash bei Pickup ✅ (v5.6+)
- Code Quality Gate (Autonomous) ✅ (v5.6+) — 0 Bugs found
- Mouse Aiming ✅ (v5.6++)
- First Shot Bug (atkCD float comparison) ✅ (v5.6++)
- Canvas Ghost Trail (missing clear) ✅ (v5.6++)
- Canvas Fullscreen Responsive ✅ (v5.6++)
- HP System 100→0 🟠 (offen)

### Roadmap (Priorität)
1. [ ] Online Multiplayer — WebSockets via Partykit
2. [ ] Moving Platforms — für neue Maps
3. [ ] Lava Rising — als Map Hazard
4. [ ] Waffen-Disarm — Waffe aus Hand schlagen möglich machen
5. [ ] Charakterauswahl mit Skins
6. [ ] Map Editor (Drag-and-Drop)
7. [ ] Electron Build → Steam

## Performance-Tipps
- `ctx.shadowBlur` ist die teuerste Canvas-Op — nur setzen wenn wirklich nötig
- HUD nur alle 3 Frames rebuilden (aktuell frame%3===0)
- Particles array per frame mit filter() cleanen (nicht splice in loop)
- Bei >200 aktiven particles beginnt spürbarer FPS-Einbruch
