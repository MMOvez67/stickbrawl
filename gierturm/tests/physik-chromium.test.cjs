// Gate G0 (Physik in Chromium): NODE_PATH=$(npm root -g) node gierturm/tests/physik-chromium.test.cjs
// Derselbe Stapel-Lauf wie in physik.test.cjs, zweimal in Chromium: gleicher Endzustand?
// Zusätzlich (nur Information, kein Gate): stimmt er mit Node überein? Protokolle werden nie zwischen Geräten verglichen.
const path=require('path');
// gleiche Stapelfunktion wie physik.test.cjs (dort Referenz), als Text, damit sie in Node und im Browser läuft
const SRC=`(pl,seed,n,off)=>{
  const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const r=mul(seed),w=new pl.World({gravity:pl.Vec2(0,-10),allowSleep:true});
  w.createBody().createFixture(pl.Box(2.6,0.25),{friction:0.8});
  const bodies=[];let top=0.25,ticks=0;const step=()=>{w.step(1/60,8,3);ticks++;};
  for(let i=0;i<n;i++){
    const kind=Math.floor(r()*3),hx=[1.2,0.7,2.0][kind],hy=[0.4,0.7,0.24][kind];
    const b=w.createBody({type:'dynamic',position:pl.Vec2((r()-.5)*2*off,top+hy+1.5)});
    b.createFixture(pl.Box(hx,hy),{density:1,friction:0.7,restitution:0.05});bodies.push(b);
    let calm=0;const t0=ticks;
    while(calm<30&&ticks-t0<600){step();const v=Math.max(...bodies.map(b=>b.getLinearVelocity().length()+Math.abs(b.getAngularVelocity())));calm=v<0.05?calm+1:0;}
    if(bodies.some(b=>b.getPosition().y<-1))return 'bust'+(i+1);
    top=Math.max(...bodies.map(b=>b.getPosition().y+0.8));
  }
  for(let i=0;i<600;i++)step();
  return bodies.map(b=>b.getPosition().x.toFixed(9)+','+b.getPosition().y.toFixed(9)+','+b.getAngle().toFixed(9)).join('|');
}`;
const runIn=eval(SRC),pl=require('../vendor/planck.min.js');
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch();const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<!doctype html><title>physik</title>');
  await page.addScriptTag({path:path.resolve(__dirname,'../vendor/planck.min.js')});
  const res=await page.evaluate(src=>{const f=eval(src),out=[];for(let s=1;s<=20;s++)for(const off of [0.3,1.4])out.push([f(planck,s,14,off),f(planck,s,14,off)]);return out;},SRC);
  // Kern und Bot laden im Browser (window.GT) und spielen eine Partie
  for(const f of ['src/regeln.js','src/kern.js','src/bot.js'])await page.addScriptTag({path:path.resolve(__dirname,'..',f)});
  const game=await page.evaluate(()=>{const r=GT.bot.playSeed('sorgfaeltig',GT.kern.dailySeed(1));return{hash:GT.kern.hash(r),settled:r.settled,state:r.state};});
  await browser.close();
  const same=res.filter(([a,b])=>a===b).length,busts=res.filter(([a])=>a.startsWith('bust')).length;
  ok(errors.length===0,'planck.min.js lädt in Chromium ohne Fehler'+(errors.length?': '+errors[0]:''));
  ok(same===res.length,`Chromium: zweimal gleicher Endzustand in ${same}/${res.length} Läufen (20 Seeds × 2 Streuungen)`);
  let node=0;let i=0;for(let s=1;s<=20;s++)for(const off of [0.3,1.4]){if(runIn(pl,s,14,off)===res[i][0])node++;i++;}
  const K=require('../src/kern.js'),B=require('../src/bot.js'),nodeRun=B.playSeed('sorgfaeltig',K.dailySeed(1));
  ok(game.state==='bust'||game.settled===25,`Kern im Browser (window.GT): Bot-Partie Tag 1 endet nach ${game.settled} Teilen (${game.state})`);
  console.log(`info Kern-Partie Chromium = Node: ${game.hash===K.hash(nodeRun)?'ja':'nein'} (kein Gate)`);
  console.log(`info Chromium = Node in ${node}/${res.length} Läufen (kein Gate), Busts in Chromium ${busts}/${res.length}`);
  console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
