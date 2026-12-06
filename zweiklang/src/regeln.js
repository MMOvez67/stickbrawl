// Zweiklang – alle Regelwerte. Jede Änderung hier gehört in PATCHNOTES.md.
(function(g){
const R={
  version:'0.2.0',
  farben:[ // 4 Farben, eigene Symbole (SVG in app.js)
    {id:'sonne',name:'Sonne',col:'#d9821c'},
    {id:'mond', name:'Mond', col:'#3b5aa3'},
    {id:'blatt',name:'Blatt',col:'#4d8a3a'},
    {id:'funke',name:'Funke',col:'#c23a68'},
  ],
  raenge:13,            // Werte 1..13, Punktwert = Kartenwert
  handGroesse:6,        // Karten pro Person
  maxWahl:3,            // jede Person legt höchstens 3 Karten dazu
  zuege:4,              // gemeinsame Züge pro Abend
  tausch:3,             // Tauschzüge pro Person und Abend
  maxTausch:3,          // höchstens so viele Karten auf einmal tauschen
  plaetze:3,            // Glücksbringer-Plätze pro Person
  gleichklang:2,        // Mult-Faktor, wenn Karten von beiden werten
  // Kombis: Grundpunkte, Grund-Mult, Zuwachs pro Stufe (Lied)
  kombis:[
    {id:'einzel',     name:'Einzelton',     p:5,  m:1, sp:10,sm:1},
    {id:'paar',       name:'Paar',          p:10, m:2, sp:15,sm:1},
    {id:'zweipaar',   name:'Zwei Paare',    p:20, m:2, sp:20,sm:1},
    {id:'drilling',   name:'Drilling',      p:30, m:3, sp:20,sm:2},
    {id:'reihe',      name:'Reihe',         p:30, m:4, sp:30,sm:3},
    {id:'farbe',      name:'Farbe',         p:35, m:4, sp:15,sm:2},
    {id:'vollhaus',   name:'Volles Haus',   p:40, m:4, sp:25,sm:2},
    {id:'vierling',   name:'Vierling',      p:60, m:7, sp:30,sm:3},
    {id:'farbreihe',  name:'Farbreihe',     p:100,m:8, sp:40,sm:4},
  ],
  // Kapitel: Grundziel; Abende: Faktor und Belohnung
  kapitelZiel:[500,2000,4200,7000,10500,15500,22500,32000], // 0.2.0: steiler, gute Kombis schossen weit übers Ziel
  abende:[
    {id:'kerze',   name:'Kerzenlicht', f:1,   gold:3},
    {id:'laterne', name:'Laternenfest',f:1.5, gold:4},
    {id:'gewitter',name:'Gewitter',    f:2,   gold:5},
  ],
  goldProZug:1,         // je übrigem Zug
  zinsJe:5, zinsMax:5,  // +1 Gold je 5 Gold im Beutel, höchstens 5
  startGold:4,
  // Unser Weg: jedes Kapitel ist eine Station. Wer alle 8 schafft, hat den Lauf gewonnen.
  stationen:['Erstes Treffen','Der erste Ausflug','Die erste Wohnung','Der erste Streit','Die große Reise','Ein eigenes Zuhause','Der Garten','Für immer'],
  // Sterne nach jedem Lauf (bleiben): je geschafftem Abend, je neu erreichter Station, für den Sieg
  sterne:{abend:1,neueStation:2,sieg:5},
  // Sternenhimmel: bleibende Freischaltungen für alle künftigen Läufe
  himmel:[
    {id:'beutel',   name:'Gefüllter Beutel', preis:6, text:'Jeder Lauf startet mit 3 Gold mehr.'},
    {id:'lieblingslied',name:'Unser Lied',   preis:8, text:'Paar startet auf Stufe 2.'},
    {id:'zinsen',   name:'Spardose',         preis:8, text:'Zinsen bis 8 statt 5 Gold.'},
    {id:'atem',     name:'Langer Atem',      preis:10, text:'Jede Person hat 1 Tausch mehr pro Abend.'},
    {id:'markt',    name:'Volle Stände',     preis:10, text:'Der Markt bietet 1 Glücksbringer mehr an.'},
    {id:'mitgift',  name:'Mitgift',          preis:12, text:'Jede Person startet mit einem zufälligen Glücksbringer.'},
    {id:'schatz',   name:'Schatzkiste',      preis:12, text:'Seltene Glücksbringer erscheinen im Markt: Händchenhalten, Treue, Letzter Tanz, Funkenflug.'},
    {id:'vierhaendig',name:'Vierhändig',     preis:20,text:'Jeder Abend hat 5 statt 4 Züge.'},
  ],
  // Gewitter-Abende: eine Erschwernis
  gewitter:[
    {id:'stille',   name:'Stille Nacht', text:'Mond-Karten zählen nichts.', stumm:'mond'},
    {id:'hitze',    name:'Hitzewelle',   text:'Sonne-Karten zählen nichts.', stumm:'sonne'},
    {id:'laub',     name:'Welkes Laub',  text:'Blatt-Karten zählen nichts.', stumm:'blatt'},
    {id:'funkstille',name:'Funkstille',  text:'Funke-Karten zählen nichts.', stumm:'funke'},
    {id:'schulter', name:'Kalte Schulter',text:'Kein Gleichklang an diesem Abend.', keinGK:true},
    {id:'eile',     name:'Knappe Zeit',  text:'Nur 3 Züge.', zuege:3},
    {id:'fest',     name:'Kein Zurück',  text:'Kein Tauschen an diesem Abend.', tausch:0},
    {id:'klein',    name:'Kleine Hände', text:'Jede Person hat eine Karte weniger.', hand:-1},
  ],
  // Laden
  angebotGB:3,          // Glücksbringer im Angebot
  angebotLied:2,        // Lieder (Kombi +1 Stufe)
  liedPreis:3,
  neuMischen:2,         // Preis fürs Neu-Mischen, steigt je Mal um 1 innerhalb eines Ladens
  preis:{1:4,2:6,3:8},  // nach Seltenheit
  seltenGewicht:{1:6,2:3,3:1},
  // Glücksbringer: Werte stehen hier, die Wirkung in kern.js (nach id)
  gb:[
    {id:'sonnenuhr', name:'Sonnenuhr',   s:1, v:15, text:'Jede gewertete Sonne-Karte: +15 Punkte.'},
    {id:'mondsichel',name:'Mondsichel',  s:1, v:3,  text:'Jede gewertete Mond-Karte: +3 Mult.'},
    {id:'blattwerk', name:'Blattwerk',   s:1, v:8, v2:1, text:'Jede gewertete Blatt-Karte: +8 Punkte und +1 Mult.'},
    {id:'funkenflug',gesperrt:1,name:'Funkenflug',  s:2, v:1.25,text:'Jede gewertete Funke-Karte: ×1,25 Mult.'},
    {id:'rueckenwind',name:'Rückenwind', s:1, v:2,  text:'Jede gewertete Karte deines Gegenübers: +2 Mult.'},
    {id:'eigensinn', name:'Eigensinn',   s:1, v:12, text:'Jede gewertete eigene Karte: +12 Punkte.'},
    {id:'paartanz',  name:'Paartanz',    s:1, v:8,  text:'Paar, Zwei Paare oder Volles Haus: +8 Mult.'},
    {id:'dreiklang', name:'Dreiklang',   s:2, v:12, text:'Drilling, Volles Haus oder Vierling: +12 Mult.'},
    {id:'gleichschritt',name:'Gleichschritt',s:2,v:2,text:'Reihe oder Farbreihe: ×2 Mult.'},
    {id:'ganzinfarbe',name:'Ganz in Farbe',s:2,v:2, text:'Farbe oder Farbreihe: ×2 Mult.'},
    {id:'haendchen',gesperrt:1, name:'Händchenhalten',s:3,v:3, text:'Gleichklang gibt ×3 statt ×2.'},
    {id:'treue',gesperrt:1,     name:'Treue',       s:2, v:1,  text:'+1 Mult für jeden Gleichklang in diesem Lauf.'},
    {id:'letztertanz',gesperrt:1,name:'Letzter Tanz',s:2,v:3,  text:'Im letzten Zug eines Abends: ×3 Mult.'},
    {id:'kleinegeste',name:'Kleine Geste',s:1,v:4,  text:'Jede gewertete Karte mit Wert 5 oder weniger: +4 Mult.'},
    {id:'grossebuehne',name:'Große Bühne',s:1,v:20, text:'Jede gewertete Karte mit Wert 10 oder mehr: +20 Punkte.'},
    {id:'ruhepol',   name:'Ruhepol',     s:2, v:15, text:'Legst du in diesem Zug keine Karte dazu: +15 Mult.'},
    {id:'spiegel',   name:'Spiegelbild', s:1, v:6,  text:'Legt ihr beide gleich viele Karten: +6 Mult.'},
    {id:'goldrand',  name:'Goldrand',    s:2, v:3,  text:'+1 Mult je 3 Gold im Beutel.'},
    {id:'sparschwein',name:'Sparschwein',s:1, v:3,  text:'+3 Gold am Ende jedes Abends.'},
    {id:'geschenk',  name:'Geschenk',    s:1, v:1,  text:'Dein Gegenüber hat +1 Tausch pro Abend.'},
    {id:'wunschzettel',name:'Wunschzettel',s:2,v:1, text:'Du hast eine Handkarte mehr.'},
    {id:'grundton',  name:'Grundton',    s:1, v:4,  text:'+4 Mult.'},
  ],
};
if(typeof module!=='undefined'&&module.exports)module.exports=R;else g.ZK_REGELN=R;
})(this);
