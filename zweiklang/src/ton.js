// Zweiklang – Klänge und Musik mit Web Audio (keine Dateien).
// Jede gewertete Karte und jeder Glücksbringer spielt einen Ton, der mit jedem Schritt steigt; Gleichklang spielt einen Akkord.
// Musik: pro Station eine eigene kleine Stimmung (Grundton, Tonleiter, Tempo), live erzeugt. Mehr Gleichklänge am Abend = mehr Stimmen.
// Zufall hier nur für Klang (Math.random), nie für das Spiel.
(function(g){
let ctx=null,effekte=true,musikAn=true,master=null,mbus=null;
const PENTA=[0,2,4,7,9];
function init(){if(ctx)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination);
  mbus=ctx.createGain();mbus.gain.value=musikAn?1:0;mbus.connect(master);}catch(e){ctx=null;}}
function ton(freq,dur,typ,vol,delay,ziel,attack){
  if(!ctx)return;if(ctx.state==='suspended')ctx.resume();
  const t=ctx.currentTime+(delay||0),o=ctx.createOscillator(),gn=ctx.createGain();
  o.type=typ||'triangle';o.frequency.value=freq;
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(vol||.12,t+(attack||.012));gn.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(gn);gn.connect(ziel||master);o.start(t);o.stop(t+dur+.05);
}
const fx=(...a)=>{if(effekte)ton(...a);};
const stufe=i=>261.63*Math.pow(2,(Math.floor(i/5)*12+PENTA[((i%5)+5)%5])/12);

// ---------- Musik ----------
// r: Grundton (Hz), s: Tonleiter (Halbtöne), bpm, folge: Akkordgrundtöne pro Takt (Halbtöne), moll: kleine Terz im Flächenklang
const STIL=[
  {r:220.00,s:[0,2,4,7,9],      bpm:86, folge:[0,9,5,7], moll:false}, // Erstes Treffen: Café am Abend
  {r:246.94,s:[0,2,4,7,9],      bpm:104,folge:[0,5,7,5], moll:false}, // Ausflug: Zug, Hügel
  {r:196.00,s:[0,2,4,5,7,9,11], bpm:80, folge:[0,4,9,5], moll:false}, // Erste Wohnung
  {r:174.61,s:[0,2,3,5,7,8,10], bpm:92, folge:[0,8,3,10],moll:true},  // Erster Streit: Gewitter
  {r:233.08,s:[0,2,4,7,9],      bpm:98, folge:[0,7,9,5], moll:false}, // Große Reise: Meer
  {r:261.63,s:[0,2,4,5,7,9,11], bpm:82, folge:[0,5,9,7], moll:false}, // Eigenes Zuhause
  {r:293.66,s:[0,2,4,7,9],      bpm:90, folge:[0,9,5,7], moll:false}, // Garten
  {r:207.65,s:[0,2,4,7,11],     bpm:70, folge:[0,5,9,4], moll:false}, // Für immer: Sternennacht
];
const M={on:false,k:-1,timer:null,next:0,schritt:0,stimmen:0,mel:4};
const hz=(r,halb)=>r*Math.pow(2,halb/12);
function planeAchtel(t,sc){
  const S=STIL[M.k],takt=Math.floor(sc/8)%S.folge.length,a=sc%8,root=S.folge[takt],achtel=60/S.bpm/2;
  // Bass auf 1 und 3, sanft
  if(a===0||a===4)ton(hz(S.r/2,root+(a===4?7:0)),achtel*3.4,'sine',.07,t-ctx.currentTime,mbus,.02);
  // Fläche ab dem ersten Gleichklang des Abends
  if(M.stimmen>=1&&a===0)[0,S.moll?3:4,7].forEach(x=>ton(hz(S.r,root+x),achtel*7.6,'sine',.018,t-ctx.currentTime,mbus,.5));
  // Melodie: kleiner Zufallsweg durch die Tonleiter, manchmal Pause
  if(Math.random()<(a%2?.38:.62)){
    M.mel=Math.max(0,Math.min(S.s.length*2-1,M.mel+[-2,-1,-1,0,1,1,2][Math.floor(Math.random()*7)]));
    const st=S.s[M.mel%S.s.length]+12*Math.floor(M.mel/S.s.length);
    ton(hz(S.r,st),achtel*1.7,'triangle',.032,t-ctx.currentTime,mbus,.015);}
  // Glitzern ab drei Gleichklängen
  if(M.stimmen>=3&&Math.random()<.3){const st=S.s[Math.floor(Math.random()*S.s.length)]+24;ton(hz(S.r,st),.25,'sine',.016,t-ctx.currentTime+achtel/2*(Math.random()<.5?1:0),mbus);}
}
function takt(){
  if(!ctx||!M.on)return;
  const S=STIL[M.k],achtel=60/S.bpm/2;
  while(M.next<ctx.currentTime+.35){planeAchtel(M.next,M.schritt++);M.next+=achtel;}
}
const musik={
  start(k){if(!ctx)return;const i=((k%STIL.length)+STIL.length)%STIL.length;
    if(M.on&&M.k===i)return;M.k=i;M.mel=4;
    if(!M.on){M.on=true;M.schritt=0;M.next=ctx.currentTime+.15;clearInterval(M.timer);M.timer=setInterval(takt,90);}},
  stop(){M.on=false;clearInterval(M.timer);M.timer=null;M.k=-1;},
  stimmen(n){M.stimmen=n||0;},
  laeuft:()=>M.on,
};

// ---------- Modus: alles → nur Effekte → aus ----------
const MODI=['alles','effekte','aus'];
let modus='alles';
function setzeModus(m){modus=MODI.includes(m)?m:'alles';effekte=modus!=='aus';musikAn=modus==='alles';
  if(mbus&&ctx)mbus.gain.setTargetAtTime(musikAn?1:0,ctx.currentTime,.15);return modus;}

g.ZK_TON={
  init,
  modus:()=>modus,
  setzeModus,
  weiter(){return setzeModus(MODI[(MODI.indexOf(modus)+1)%MODI.length]);},
  an:()=>effekte,
  musik,
  tick(){fx(990,.04,'square',.025);},
  wahl(p){fx(p?392:523.25,.14,'triangle',.11);fx(p?784:1046.5,.08,'sine',.04);},
  ab(){fx(330,.08,'triangle',.06);},
  // i = laufender Schritt der Wertung: jeder Ton liegt höher als der davor
  note(i){fx(stufe(i+3),.38,'triangle',.14);fx(stufe(i+3)*2,.22,'sine',.045);},
  gb(i){const f=stufe((i||0)+5);fx(f*2,.16,'sine',.08);fx(f*2*1.26,.22,'sine',.06,.05);fx(f,.3,'triangle',.05);},
  mal(){fx(130.8,.5,'sine',.16);fx(261.6,.3,'triangle',.07,.02);},
  akkord(){[261.63,329.63,392,523.25,659.25].forEach((x,i)=>fx(x,1.1,'triangle',.09,i*.035));},
  stumm(){fx(98,.28,'sawtooth',.05);},
  kasse(){fx(1318.5,.08,'square',.04);fx(1760,.2,'square',.04,.07);},
  misch(){for(let i=0;i<5;i++)fx(180+i*55,.05,'square',.025,i*.03);},
  ziel(){[0,4,7,12].forEach((x,i)=>fx(523.25*Math.pow(2,x/12),.35,'triangle',.09,i*.06));},
  fanfare(){[[0,0],[4,.11],[7,.22],[12,.33],[7,.5],[12,.6]].forEach(([x,d])=>{fx(392*Math.pow(2,x/12),.5,'square',.035,d);fx(392*Math.pow(2,x/12),.6,'triangle',.08,d);});},
  vorhang(){if(!ctx||!effekte)return;for(let i=0;i<14;i++)fx(70+Math.random()*60,.08,'sawtooth',.012,i*.03);},
  sieg(){[0,2,4,5,7,10].forEach((x,i)=>fx(stufe(x+5),.45,'triangle',.11,i*.09));},
  verloren(){[4,2,0,-1].forEach((x,i)=>fx(stufe(x+5),.6,'sine',.1,i*.22));},
  fehler(){fx(140,.14,'square',.04);},
};
})(this);
