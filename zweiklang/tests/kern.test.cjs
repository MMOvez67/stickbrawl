// Kern-Tests: node zweiklang/tests/kern.test.cjs
const K=require('../src/kern.js'),R=K.R;
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
const C=(s,r,p=0)=>({id:'xyz'[0]+s+'-'+r+'-'+p+Math.random(),s,r,p});
const kat=cs=>K.kategorie(cs).id;
ok(kat([C(0,7),C(1,7)])==='paar','Paar');
ok(kat([C(0,7),C(1,7),C(2,9),C(3,9)])==='zweipaar','Zwei Paare');
ok(kat([C(0,7),C(1,7),C(2,7)])==='drilling','Drilling');
ok(kat([C(0,3),C(1,4),C(2,5),C(3,6),C(0,7)])==='reihe','Reihe');
ok(kat([C(0,10),C(1,11),C(2,12),C(3,13),C(0,1)])==='reihe','Reihe 10–13–1');
ok(kat([C(2,1),C(2,4),C(2,8),C(2,9),C(2,12)])==='farbe','Farbe');
ok(kat([C(0,5),C(1,5),C(2,5),C(3,9),C(0,9)])==='vollhaus','Volles Haus');
ok(kat([C(0,5),C(1,5),C(2,5),C(3,5)])==='vierling','Vierling');
ok(kat([C(3,4),C(3,5),C(3,6),C(3,7),C(3,8)])==='farbreihe','Farbreihe');
ok(kat([C(0,2),C(1,9),C(2,4)])==='einzel'&&K.kategorie([C(0,2),C(1,9),C(2,4)]).wert[0].r===9,'Einzelton = höchste Karte');
// Rechnen: Paar 7+7 von beiden Personen, ohne Glücksbringer: (10+14)×2×2 = 96
const st=K.neuerLauf(42);
let r=K.rechne(st,K.kategorie([C(0,7,0),C(1,7,1)]),{beitrag:[1,1]});
ok(r.total===96&&r.gk,`Paar mit Gleichklang = 96 (ist ${r.total})`);
r=K.rechne(st,K.kategorie([C(0,7,0),C(1,7,0)]),{beitrag:[2,0]});
ok(r.total===48&&!r.gk,`Paar nur von einer Person = 48 (ist ${r.total})`);
// Glücksbringer
st.gb=[['rueckenwind'],['haendchen']];
r=K.rechne(st,K.kategorie([C(0,7,0),C(1,7,1)]),{beitrag:[1,1]});
ok(r.total===(10+14)*(2+2)*3,`Rückenwind (+2 Mult für Karte des Gegenübers) und Händchenhalten ×3 = ${(10+14)*4*3} (ist ${r.total})`);
st.gb=[['ruhepol'],[]];
r=K.rechne(st,K.kategorie([C(0,7,1),C(1,7,1)]),{beitrag:[0,2]});
ok(r.total===(10+14)*(2+15),`Ruhepol: +15 Mult, wenn P1 nichts legt (ist ${r.total})`);
st.gb=[[],[]];st.gewitter=R.gewitter.find(g=>g.stumm==='mond');
r=K.rechne(st,K.kategorie([C(1,7,0),C(0,7,1)]),{beitrag:[1,1]});
ok(r.total===(10+7)*2*2,`Stille Nacht: Mond-Karte zählt nichts (ist ${r.total})`);
st.gewitter=null;
// Lauf, Wahl, Tausch, Zug
const a=K.neuerLauf(7),b=K.neuerLauf(7);
ok(JSON.stringify(a.hands)===JSON.stringify(b.hands),'Gleicher Seed, gleiche Hände');
ok(a.hands[0].length===R.handGroesse&&a.hands[1].length===R.handGroesse,'Beide haben 6 Karten');
ok(a.hands[0].every(c=>c.p===0)&&a.hands[1].every(c=>c.p===1),'Karten kennen ihre Person');
for(let i=0;i<R.maxWahl;i++)K.waehle(a,0,a.hands[0][i].id);
ok(!K.waehle(a,0,a.hands[0][R.maxWahl].id),'Höchstens 3 Karten pro Person');
const vorher=a.hands[0].map(c=>c.id).join();
ok(K.tausche(a,0)&&a.tausch[0]===R.tausch-1&&a.hands[0].length===R.handGroesse&&a.hands[0].map(c=>c.id).join()!==vorher,'Tauschen ersetzt Karten und kostet einen Tausch');
K.waehle(a,0,a.hands[0][0].id);K.waehle(a,1,a.hands[1][0].id);
const pv=K.bewerte(a),p0=a.punkte;const res=K.spiele(a);
ok(res&&res.total===pv.total&&a.punkte===p0+res.total,'Vorschau = Wertung, Punkte steigen');
ok(a.zuegeLeft===R.zuege-1&&a.hands[0].length===R.handGroesse,'Zug verbraucht, nachgezogen');
// Laden
const s=K.neuerLauf(9);s.punkte=s.ziel-1;K.waehle(s,0,s.hands[0][5].id);K.waehle(s,1,s.hands[1][5].id);K.spiele(s);
ok(s.phase==='geschafft'&&s.belohnung.summe>0,'Ziel erreicht: Abend geschafft, Gold gibt es');
ok(K.zumLaden(s)&&s.angebot.length===R.angebotGB+R.angebotLied,'Laden hat Angebot');
s.gold=50;const i=s.angebot.findIndex(x=>x.art==='gb');const id=s.angebot[i].id;
ok(K.kaufe(s,1,i).ok&&s.gb[1][0]===id,'Kaufen legt Glücksbringer in die eigenen Plätze');
ok(!K.kaufe(s,0,i).ok,'Gekauftes ist weg');
const g0=s.gold;ok(K.verkaufe(s,1,0)&&s.gold===g0+K.verkaufsPreis(id)&&!s.gb[1].length,'Verkaufen gibt halben Preis');
const li=s.angebot.findIndex(x=>x.art==='lied');const kid=s.angebot[li].id;K.kaufe(s,0,li);
ok(s.stufen[kid]===2,'Lied hebt Kombi auf Stufe 2');
ok(K.weiter(s)&&s.abend===1&&s.phase==='spiel'&&s.ziel===K.ziel(s),'Weiter zum nächsten Abend');
// Bot-Lauf deterministisch und ohne Fehler
const b1=K.botLauf(123,2),b2=K.botLauf(123,2);
ok(b1.punkte===b2.punkte&&b1.kapitel===b2.kapitel&&b1.stats.summe===b2.stats.summe,'Bot-Lauf ist deterministisch');
// Unser Weg
const w=K.neuerLauf(5);w.stats.abende=4;w.stats.stationen=[0];
let t=K.sterneFuerLauf(w,[]);ok(t.summe===4*R.sterne.abend+R.sterne.neueStation&&t.neu.join()==='0','Sterne: Abende + neue Station');
t=K.sterneFuerLauf(w,[0]);ok(t.summe===4*R.sterne.abend,'Schon erreichte Station gibt keine Extra-Sterne');
ok(!K.gbPool(w).some(x=>x.id==='haendchen'),'Seltene Glücksbringer sind anfangs gesperrt');
const meta={sterne:20,frei:[]};
ok(K.kaufeHimmel(meta,'schatz').ok&&meta.sterne===20-R.himmel.find(h=>h.id==='schatz').preis,'Freischaltung kostet Sterne');
ok(!K.kaufeHimmel(meta,'schatz').ok,'Nicht doppelt kaufbar');
meta.frei.push('beutel','atem','vierhaendig','mitgift','lieblingslied');
const m=K.neuerLauf(5,meta);
ok(m.gold===R.startGold+3&&m.tausch[0]===R.tausch+1&&m.zuegeLeft===R.zuege+1&&m.gb[0].length===1&&m.gb[1].length===1&&m.stufen.paar===2,'Freischaltungen wirken im neuen Lauf');
ok(K.gbPool(m).some(x=>x.id==='haendchen'),'Schatzkiste öffnet seltene Glücksbringer');
const v=K.neuerLauf(3);v.punkte=v.ziel;v.abend=2;K.waehle(v,0,v.hands[0][0].id);v.ziel=0;K.spiele(v);
ok(v.stats.stationen.join()==='0'&&v.stats.abende===1,'Gewitter geschafft = Station erreicht');
// 0.2.0: große Zahlen kurz, Ziele steigen
ok(K.kurz(12345)==='12.345'&&K.kurz(123456)==='123 Tsd.'&&K.kurz(1234567)==='1,23 Mio.'&&K.kurz(12345678)==='12,3 Mio.'&&K.kurz(1.5e9)==='1,5 Mrd.'&&K.kurz(2e12)==='2 Bio.','Große Zahlen werden kurz geschrieben');
ok(R.kapitelZiel.every((z,i)=>!i||z>R.kapitelZiel[i-1]),'Stationsziele steigen streng');
console.log(fail?`${fail} FEHLER`:'alles grün');process.exit(fail?1:0);
