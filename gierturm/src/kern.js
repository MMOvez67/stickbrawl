// Gierturm – reiner Kern ohne DOM: Zufall, Tagesnummer, Angebote, Partie, Schritt, Eingaben,
// Wiederholung, Zustands-Hash. Läuft im Browser (window.GT.kern) und in Node (module.exports).
// Zufall nur über mulberry32 mit Seed. Alle Zahlen stehen in regeln.js.
(function(root){
'use strict';
const NODE=typeof module!=='undefined'&&module.exports;
const pl=NODE?require('../vendor/planck.min.js'):root.planck;
const R=NODE?require('./regeln.js'):root.GT.regeln;
const W=R.world,C=R.calm;

// ── Zufall und Tage ────────────────────────────────────────────────────────
const mulberry32=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hashStr=str=>{let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const dayNumber=(now=Date.now())=>{const d=new Date(now);return Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-R.EPOCH)/864e5)+1;};
const dailySeed=n=>hashStr(R.DAILY_PREFIX+n);
const rngFor=(seed,...tags)=>mulberry32(hashStr([seed>>>0,...tags].join('/')));

// ── Teile und Formen ───────────────────────────────────────────────────────
const PIECE={};for(const p of R.pieces)PIECE[p.id]=p;
const BY_TIER={};for(const p of R.pieces)(BY_TIER[p.tier]=BY_TIER[p.tier]||[]).push(p.id);
const H=Math.SQRT1_2;
const rect=(w,h,x=0,y=0)=>[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
// Formen um die Mitte der Umrandung: [{poly:[[x,y]...]} | {circle:r}]
const shapes=id=>{
  const s=PIECE[id].shape;
  switch(s.type){
    case 'box':return[{poly:rect(s.w,s.h)}];
    case 'boxes':return s.parts.map(p=>({poly:rect(p.w,p.h,p.x,p.y)}));
    case 'tri':return[{poly:[[-s.b/2,-s.h/2],[s.b/2,-s.h/2],[s.apex??0,s.h/2]]}];
    case 'trapez':return[{poly:[[-s.bottom/2,-s.h/2],[s.bottom/2,-s.h/2],[s.top/2,s.h/2],[-s.top/2,s.h/2]]}];
    case 'ellipse8':{const a=s.w/2,b=s.h/2;return[{poly:[[a,0],[a*H,b*H],[0,b],[-a*H,b*H],[-a,0],[-a*H,-b*H],[0,-b],[a*H,-b*H]]}];}
    case 'circle':return[{circle:s.r}];
  }
  throw new Error('unbekannte Form '+s.type);
};
// Drehung in 90°-Schritten exakt (ohne sin/cos)
const rotPt=([x,y],rot)=>rot===1?[-y,x]:rot===2?[-x,-y]:rot===3?[y,-x]:[x,y];
const rotPts=(id,rot)=>{const out=[];for(const s of shapes(id)){if(s.poly)for(const p of s.poly)out.push(rotPt(p,rot));else{const r=s.circle;out.push([-r,-r],[r,r]);}}return out;};
const bbox=(id,rot=0)=>{const ps=rotPts(id,rot);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[x,y]of ps){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}return{w:x1-x0,h:y1-y0,x0,x1,y0,y1};};
// Breite der Auflagefläche unten (Kreis: 0)
const footprint=(id,rot=0)=>{if(PIECE[id].shape.type==='circle')return 0;const ps=rotPts(id,rot),y0=Math.min(...ps.map(p=>p[1]));const xs=ps.filter(p=>p[1]<y0+1e-6).map(p=>p[0]);return Math.max(...xs)-Math.min(...xs);};

// Weltkoordinaten der Umrisse eines Körpers
const worldShapes=(body,id)=>{const p=body.getPosition(),a=body.getAngle(),c=Math.cos(a),s=Math.sin(a);
  return shapes(id).map(sh=>sh.poly?{poly:sh.poly.map(([x,y])=>[p.x+c*x-s*y,p.y+s*x+c*y])}:{circle:sh.circle,x:p.x,y:p.y});};
const pieceTop=pc=>{let t=-1e9;for(const sh of worldShapes(pc.body,pc.id)){if(sh.poly)for(const v of sh.poly)t=Math.max(t,v[1]);else t=Math.max(t,sh.y+sh.circle);}return t;};
const towerTop=run=>run.pieces.reduce((t,pc)=>Math.max(t,pieceTop(pc)),0);
// Mitte der obersten tragenden Fläche (x): Punkte des höchsten Teils bis 5 cm unter seiner Spitze,
// davon die Mitte der x-Ausdehnung. Leerer Turm: Plattformmitte.
const topCenter=run=>{
  if(!run.pieces.length)return 0;
  let best=null,bt=-1e9;for(const pc of run.pieces){const t=pieceTop(pc);if(t>bt){bt=t;best=pc;}}
  let x0=1e9,x1=-1e9;
  for(const sh of worldShapes(best.body,best.id)){if(sh.poly){for(const[x,y]of sh.poly)if(y>bt-0.05){x0=Math.min(x0,x);x1=Math.max(x1,x);}}else if(sh.y+sh.circle>bt-0.05){x0=Math.min(x0,sh.x);x1=Math.max(x1,sh.x);}}
  return(x0+x1)/2;
};

// ── Angebote ───────────────────────────────────────────────────────────────
const tierRow=turn=>{let row=R.offerTable[0];for(const r of R.offerTable)if(turn>=r.from)row=r;return row;};
const pickTier=(spec,r)=>{if(typeof spec==='string')return spec;let u=r(),acc=0;for(const[t,p]of spec){acc+=p;if(u<acc)return t;}return spec[spec.length-1][0];};
const offers=(seed,turn,branch='offer')=>{
  const r=rngFor(seed,branch,turn),row=tierRow(turn);
  const ta=pickTier(row.a,r),tb=pickTier(row.b,r);
  const listA=BY_TIER[ta],a=listA[Math.floor(r()*listA.length)];
  const listB=BY_TIER[tb].filter(id=>id!==a),b=listB[Math.floor(r()*listB.length)];
  return[a,b];
};

// ── Partie ─────────────────────────────────────────────────────────────────
const TERMINAL={bust:1,banked:1};
// opts.daily: Tagespartie (Hilfen verboten). Gehört zur Partie, nicht ins Protokoll.
const createRun=(seed,opts={})=>{
  seed=seed>>>0;
  const world=new pl.World({gravity:pl.Vec2(0,W.gravity),allowSleep:true});
  const platform=world.createBody({position:pl.Vec2(0,-W.platformH/2)});
  platform.createFixture(pl.Box(W.platformW/2,W.platformH/2),{friction:W.platformFriction});
  return{seed,world,platform,platformW:W.platformW,daily:!!opts.daily,helper:null,glue:0,rerolled:false,welds:0,
    tick:0,state:'offer',turn:1,pot:R.pot.start,pieces:[],settled:0,log:[],
    offer:offers(seed,1),current:null,fall:null,endTick:null,maxFall:0,bustPiece:null,lost:0};
};
// Kleber (B3b): das gerade ruhende Teil wird mit dem höchsten Teil verschweißt, das es berührt und das tiefer liegt.
// Liegt es nur auf der Plattform, bleibt der Kleber für das nächste Teil.
const tryGlue=(run,pc)=>{
  const me=pc.body,my=me.getPosition().y;let best=null,by=-1e9;
  for(let ce=me.getContactList();ce;ce=ce.next){
    if(!ce.contact.isTouching())continue;
    const o=ce.other;const op=run.pieces.find(q=>q.body===o);if(!op)continue;
    const oy=o.getPosition().y;if(oy<my&&oy>by){best=o;by=oy;}
  }
  if(!best)return false;
  const a=me.getPosition(),b=best.getPosition();
  run.world.createJoint(pl.WeldJoint({frequencyHz:0,dampingRatio:0},me,best,pl.Vec2((a.x+b.x)/2,(a.y+b.y)/2)));
  run.welds++;return true;
};
const addBody=(run,id,x,y,rot)=>{
  const def=PIECE[id],D=R.defaults;
  const body=run.world.createBody({type:'dynamic',position:pl.Vec2(x,y),angle:rot*Math.PI/2,linearDamping:D.linearDamping,angularDamping:D.angularDamping});
  const fd={density:def.density??D.density,friction:def.friction??D.friction,restitution:def.restitution??D.restitution};
  for(const sh of shapes(id))body.createFixture(sh.poly?pl.Polygon(sh.poly.map(([a,b])=>pl.Vec2(a,b))):pl.Circle(sh.circle),fd);
  const pc={id,rot,body};run.pieces.push(pc);return pc;
};
const spawnY=(run,id,rot)=>towerTop(run)+W.dropGap+bbox(id,rot).h/2;
const pctOf=id=>Math.round(PIECE[id].factor*100);
const grow=(pot,id)=>Math.floor(pot*pctOf(id)/100);
const isCalm=run=>run.pieces.every(pc=>pc.body.getLinearVelocity().length()+Math.abs(pc.body.getAngularVelocity())*C.angW<C.eps);

const step=run=>{
  run.world.step(1/W.hz,W.velIter,W.posIter);run.tick++;
  if(TERMINAL[run.state])return run;
  if(run.pieces.some(pc=>pc.body.getPosition().y<W.bustY)){
    run.bustPiece=run.state==='fall'?run.current:null;
    run.state='bust';run.lost=run.pot;run.endTick=run.tick;return run;
  }
  if(run.state==='fall'){
    const f=run.fall;f.ticks++;f.calm=isCalm(run)?f.calm+1:0;
    if((f.ticks>=C.minTicks&&f.calm>=C.need)||f.ticks>=C.maxTicks){
      run.maxFall=Math.max(run.maxFall,f.ticks);
      if(run.glue>0&&tryGlue(run,run.pieces[run.pieces.length-1]))run.glue--;
      run.pot=grow(run.pot,run.current);run.settled++;run.turn++;
      run.state='offer';run.offer=offers(run.seed,run.turn);run.current=null;run.fall=null;
    }
  }
  return run;
};

// Eingaben: {type:'pick',i} · {type:'drop',x,rot} · {type:'bank'} · {type:'helper',id} (nur Tick 0, nur Üben) · {type:'reroll'}.
// Ungültig -> false, nichts protokolliert.
const input=(run,ev)=>{
  if(!ev||TERMINAL[run.state])return false;
  if(ev.tick!=null&&ev.tick!==run.tick)return false;
  let e=null;
  if(ev.type==='pick'&&run.state==='offer'&&(ev.i===0||ev.i===1)){
    run.current=run.offer[ev.i];run.state='aim';e={tick:run.tick,type:'pick',i:ev.i};
  }else if(ev.type==='drop'&&run.state==='aim'&&Number.isFinite(ev.x)&&Number.isInteger(ev.rot)&&ev.rot>=0&&ev.rot<=3){
    const xr=+(Math.round(ev.x/W.xStep)*W.xStep).toFixed(6);
    if(xr<W.aimMin||xr>W.aimMax)return false;
    addBody(run,run.current,xr,spawnY(run,run.current,ev.rot),ev.rot);
    run.state='fall';run.fall={ticks:0,calm:0,dropTick:run.tick};e={tick:run.tick,type:'drop',x:xr,rot:ev.rot};
  }else if(ev.type==='helper'&&!run.daily&&run.tick===0&&run.turn===1&&run.state==='offer'&&!run.helper&&R.helpers[ev.id]){
    run.helper=ev.id;
    if(ev.id==='glue')run.glue=R.helpers.glue.uses;
    if(ev.id==='wide'){
      run.platformW=W.platformW+R.helpers.wide.extra;
      run.platform.destroyFixture(run.platform.getFixtureList());
      run.platform.createFixture(pl.Box(run.platformW/2,W.platformH/2),{friction:W.platformFriction});
    }
    e={tick:run.tick,type:'helper',id:ev.id};
  }else if(ev.type==='reroll'&&run.helper==='reroll'&&!run.rerolled&&run.state==='offer'){
    run.rerolled=true;run.offer=offers(run.seed,run.turn,'reroll');e={tick:run.tick,type:'reroll'};
  }else if(ev.type==='bank'&&run.state==='offer'&&run.turn>1){
    run.state='banked';run.endTick=run.tick;e={tick:run.tick,type:'bank'};
  }
  if(!e)return false;
  run.log.push(e);return true;
};

// Wiederholung. Ohne bisTick: alle Eingaben, danach bis das fallende Teil ruht oder Bust.
// Mit bisTick: Zustand nach bisTick Ticks (Eingaben mit tick <= bisTick angewandt).
const replay=(seed,log,bisTick,opts)=>{
  const run=createRun(seed,opts);
  for(const e of log){
    if(bisTick!=null&&e.tick>bisTick)break;
    if(e.tick<run.tick)throw new Error('replay: Protokoll nicht geordnet bei Tick '+e.tick);
    while(run.tick<e.tick&&!TERMINAL[run.state])step(run);
    if(!input(run,e))throw new Error('replay: Eingabe abgelehnt bei Tick '+e.tick+' ('+e.type+')');
  }
  if(bisTick!=null)while(run.tick<bisTick)step(run);
  else while(run.state==='fall')step(run);
  return run;
};

const hash=run=>run.pieces.map(pc=>{const p=pc.body.getPosition();return p.x.toFixed(9)+','+p.y.toFixed(9)+','+pc.body.getAngle().toFixed(9);}).join('|')
  +`#pot${run.pot}#turn${run.turn}#${run.state}#t${run.tick}#h${run.helper||''}${run.welds}`;
const result=run=>({banked:run.state==='banked'?run.pot:0,pieces:run.settled,bust:run.state==='bust',lost:run.state==='bust'?run.lost:0});
const fmt=n=>String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const shareText=(label,res)=>{
  const S=R.share,bricks=S.brick.repeat(res.pieces),lines=[`${R.GAME_NAME} ${label}`];
  if(res.bust){lines.push(`${bricks} ${S.bust}`.trim(),`Bust at piece ${res.pieces+1}. Lost ${fmt(res.lost)}.`);}
  else{lines.push(`${bricks} ${S.bank}`.trim(),`Banked ${fmt(res.banked)} with ${res.pieces} piece${res.pieces===1?'':'s'}`,S.tagline);}
  if(R.SHARE_URL)lines.push(R.SHARE_URL);
  return lines.join('\n');
};

const K={mulberry32,hashStr,rngFor,dayNumber,dailySeed,PIECE,BY_TIER,shapes,rotPt,bbox,footprint,worldShapes,pieceTop,towerTop,topCenter,
  tierRow,offers,createRun,step,input,replay,hash,result,shareText,fmt,grow,pctOf,spawnY,isCalm};
if(NODE)module.exports=K;else(root.GT=root.GT||{}).kern=K;
})(typeof window!=='undefined'?window:globalThis);
