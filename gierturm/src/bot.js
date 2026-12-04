// Gierturm – Test-Spieler. sorgfaeltig, gierig, schlampig. Bots banken nie.
// Entscheidungen hängen nur vom Partiezustand ab (Zufall aus Seed + Zug), damit
// Abbrechen und Fortsetzen dieselbe Partie ergibt.
(function(root){
'use strict';
const NODE=typeof module!=='undefined'&&module.exports;
const K=NODE?require('./kern.js'):root.GT.kern;
const R=NODE?require('./regeln.js'):root.GT.regeln;
const W=R.world;

// flachste Drehung; bei Gleichstand breiteste Auflage, dann kleinste Nummer
const flattest=id=>{let best=0,bh=1e9,bf=-1;for(let rot=0;rot<4;rot++){const h=K.bbox(id,rot).h,f=K.footprint(id,rot);if(h<bh-1e-9||(Math.abs(h-bh)<1e-9&&f>bf+1e-9)){best=rot;bh=h;bf=f;}}return best;};
const clampX=x=>Math.max(W.aimMin,Math.min(W.aimMax,x));
const factor=id=>K.PIECE[id].factor;

const BOTS={
  sorgfaeltig:{pick:run=>0,drop:run=>({x:clampX(K.topCenter(run)),rot:flattest(run.current)})},
  gierig:{pick:run=>factor(run.offer[1])>=factor(run.offer[0])?1:0,drop:run=>({x:clampX(K.topCenter(run)),rot:flattest(run.current)})},
  schlampig:{
    pick:run=>K.rngFor(run.seed,'bot-pick',run.turn)()<0.5?0:1,
    drop:run=>{const r=K.rngFor(run.seed,'bot-drop',run.turn);const x=K.topCenter(run)+(r()*2-1)*R.bot.sloppySpread;return{x:clampX(x),rot:Math.floor(r()*4)};}
  },
};

// nächste Eingabe des Bots oder null (dann muss ein Tick laufen)
const decide=(run,name)=>{
  const b=BOTS[name];
  // Neu würfeln (Hilfe): sobald Karte A nicht sicher ist
  if(run.state==='offer'&&run.helper==='reroll'&&!run.rerolled&&K.PIECE[run.offer[0]].tier!=='safe')return{type:'reroll'};
  if(run.state==='offer')return{type:'pick',i:b.pick(run)};
  if(run.state==='aim')return{type:'drop',...b.drop(run)};
  return null;
};
const done=(run,maxPieces)=>run.state==='bust'||run.state==='banked'||(run.state==='offer'&&run.settled>=maxPieces);
// spielt weiter bis Bust, maxPieces stehende Teile oder bis maxInputs neue Eingaben gemacht sind
const play=(run,name,{maxPieces=R.bot.maxPieces,maxInputs=Infinity}={})=>{
  let n=0;
  while(!done(run,maxPieces)){
    const ev=n<maxInputs?decide(run,name):null;
    if(ev){if(!K.input(run,ev))throw new Error('Bot-Eingabe abgelehnt: '+JSON.stringify(ev));n++;continue;}
    if(n>=maxInputs&&run.state!=='fall')break;
    K.step(run);
  }
  return run;
};
const playSeed=(name,seed,opts={})=>{const run=K.createRun(seed);if(opts.helper&&!K.input(run,{type:'helper',id:opts.helper}))throw new Error('Hilfe abgelehnt');return play(run,name,opts);};

const B={names:Object.keys(BOTS),flattest,decide,play,playSeed};
if(NODE)module.exports=B;else(root.GT=root.GT||{}).bot=B;
})(typeof window!=='undefined'?window:globalThis);
