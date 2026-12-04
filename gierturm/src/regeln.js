// Gierturm / GREED TOWER – ALLE Regelwerte. Nur hier ändern, jede Änderung in PATCHNOTES.md.
// Läuft im Browser (window.GT.regeln) und in Node (module.exports).
(function(root){
'use strict';
const R={
  GAME_NAME:'GREED TOWER',
  SHARE_URL:'',                       // leer, bis Mashl die Adresse nennt
  ONE_BULLET_URL:'https://mmovez.itch.io/onebullet',   // Link im Ergebnis-Feld (B4-4), live seit 04.12.2026
  EPOCH:Date.UTC(2026,11,1),          // Tag 1 = 01.12.2026 UTC (wie One Bullet)
  DAILY_PREFIX:'greed-tower-daily-',

  world:{
    gravity:-10,                      // m/s², y nach oben
    hz:60, velIter:8, posIter:3,      // world.step(1/60, 8, 3)
    platformW:5.2, platformH:0.5, platformFriction:0.8,  // Oberkante bei y = 0
    bustY:-1.5,                       // Mittelpunkt eines Teils darunter = Bust
    aimMin:-4.6, aimMax:4.6,          // erlaubter Zielbereich (x, Meter)
    dropGap:3,                        // Abstand Turmspitze -> Unterkante des Teils beim Abwurf (m)
    xStep:0.001,                      // Abwurf-x wird auf mm gerundet (Protokoll)
  },

  calm:{
    eps:0.05,                         // |v| + |ω|·angW < eps
    angW:0.5,
    need:30,                          // so viele ruhige Ticks in Folge
    minTicks:45,                      // frühestens nach so vielen Ticks
    maxTicks:480,                     // danach gilt der Turm als stehend
  },

  pot:{start:1000},

  defaults:{density:1, friction:0.7, restitution:0.05, linearDamping:0, angularDamping:0},

  // Formen in Metern, um die Mitte der Umrandung (Zielposition) gelegt.
  // box: w×h · boxes: Teil-Kästen {w,h,x,y}, ohne Überlappung (sonst zählt die Masse doppelt) · tri: Grundseite b, Höhe h · trapez: oben, unten, h
  // ellipse8: Achteck, Breite w, Höhe h · circle: Radius r
  pieces:[
    {id:'brick', name:'BRICK', tier:'safe',  factor:1.15, shape:{type:'box',w:2.4,h:0.8}},
    {id:'block', name:'BLOCK', tier:'safe',  factor:1.15, shape:{type:'box',w:2.0,h:1.2}},
    {id:'crate', name:'CRATE', tier:'safe',  factor:1.20, shape:{type:'box',w:1.4,h:1.4}},
    {id:'plank', name:'PLANK', tier:'safe',  factor:1.25, shape:{type:'box',w:4.0,h:0.48}},
    {id:'ell',   name:'ELL',   tier:'risky', factor:1.5,  shape:{type:'boxes',parts:[{w:2.0,h:0.7,x:0,y:-0.35},{w:0.7,h:0.7,x:-0.65,y:0.35}]}},
    {id:'tee',   name:'TEE',   tier:'risky', factor:1.5,  shape:{type:'boxes',parts:[{w:2.4,h:0.7,x:0,y:0.3},{w:0.7,h:0.6,x:0,y:-0.35}]}},
    {id:'wedge', name:'WEDGE', tier:'risky', factor:1.6,  shape:{type:'tri',b:2.4,h:1.2}},
    {id:'ice',   name:'ICE',   tier:'risky', factor:1.6,  shape:{type:'box',w:2.4,h:0.8}, friction:0.05},
    {id:'pole',  name:'POLE',  tier:'risky', factor:1.7,  shape:{type:'box',w:6.0,h:0.3}},
    {id:'anvil', name:'ANVIL', tier:'crazy', factor:2.0,  shape:{type:'trapez',top:2.2,bottom:1.0,h:1.2}, density:4},
    {id:'egg',   name:'EGG',   tier:'crazy', factor:2.2,  shape:{type:'ellipse8',w:1.0,h:1.4}},
    {id:'ball',  name:'BALL',  tier:'crazy', factor:2.5,  shape:{type:'circle',r:0.7}},
  ],

  tiers:{safe:'SAFE', risky:'RISKY', crazy:'CRAZY'},

  // Angebote: ab Zug `from` gelten diese Stufen. Karte B kann eine Mischung sein.
  // Patch 0.1.1: Aufwärmen mit sicher/sicher, Stufen später (Balance-Ziele G1, siehe PATCHNOTES.md).
  offerTable:[
    {from:1,  a:'safe',  b:'safe'},
    {from:5,  a:'safe',  b:'risky'},
    {from:10, a:'safe',  b:[['risky',0.7],['crazy',0.3]]},
    {from:15, a:'risky', b:'crazy'},
    {from:20, a:'crazy', b:'crazy'},
  ],

  bot:{maxPieces:25, sloppySpread:1.5},

  // Shop (B3b). Bezahlt aus dem Tresor, kein echtes Geld. Preise aus Messung, siehe PATCHNOTES.md 0.2.0.
  // Hilfen: nur im Üben, höchstens eine pro Partie, vor dem Start gewählt, Preis pro Benutzung.
  helpers:{
    glue:  {name:'GLUE',  text:'The next piece that lands on another piece is welded to it.', uses:1, price:4000},
    reroll:{name:'REROLL',text:'Once per run: draw new cards for this turn.', price:4000},
    wide:  {name:'WIDE BASE', text:'Platform 0.6 m wider.', extra:0.6, price:4000},
  },
  // Aussehen: in allen Modi, ändert nur die Zeichnung. Preis 0 = von Anfang an da.
  looks:{
    sets:[{id:'standard',name:'STANDARD',price:0},{id:'wood',name:'WOOD',price:12000},{id:'stone',name:'STONE',price:16000},{id:'glass',name:'GLASS',price:24000}],
    backgrounds:[{id:'day',name:'DAY',price:0},{id:'dusk',name:'DUSK',price:12000},{id:'site',name:'BUILDING SITE',price:16000}],
    gold:{name:'GOLD PLATFORM',price:40000},
  },

  share:{brick:'🧱', bank:'💰', bust:'💥', tagline:'One tower a day. How greedy are you?'},
};
if(typeof module!=='undefined'&&module.exports)module.exports=R;
else (root.GT=root.GT||{}).regeln=R;
})(typeof window!=='undefined'?window:globalThis);
