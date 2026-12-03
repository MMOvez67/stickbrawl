// Gate G0 (Physik-Grundlage): node gierturm/tests/physik.test.cjs
// Prüft, dass Stapeln mit planck.js stabil, wiederholbar und schnell genug ist.
// Referenzmessung vom 04.12.2026 (Node 22, planck 1.5.1) steht in PLAN.md Abschnitt 3.
const pl=require('../vendor/planck.min.js');
const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const PX=50; // Pixel pro Meter
function run(seed,n,off){
  const r=mul(seed),w=new pl.World({gravity:pl.Vec2(0,-10),allowSleep:true});
  w.createBody().createFixture(pl.Box(2.6,0.25),{friction:0.8}); // Plattform 5,2 m breit
  const bodies=[];let top=0.25,ticks=0;
  const step=()=>{w.step(1/60,8,3);ticks++;};
  for(let i=0;i<n;i++){
    const kind=Math.floor(r()*3),hx=[1.2,0.7,2.0][kind],hy=[0.4,0.7,0.24][kind];
    const b=w.createBody({type:'dynamic',position:pl.Vec2((r()-.5)*2*off,top+hy+1.5)});
    b.createFixture(pl.Box(hx,hy),{density:1,friction:0.7,restitution:0.05});bodies.push(b);
    let calm=0;const t0=ticks;
    while(calm<30&&ticks-t0<600){step();const v=Math.max(...bodies.map(b=>b.getLinearVelocity().length()+Math.abs(b.getAngularVelocity())));calm=v<0.05?calm+1:0;}
    if(bodies.some(b=>b.getPosition().y<-1))return{bust:i+1,ticks,hash:'bust'+(i+1)};
    top=Math.max(...bodies.map(b=>b.getPosition().y+0.8));
  }
  const before=bodies.map(b=>[b.getPosition().x,b.getPosition().y]);
  for(let i=0;i<600;i++)step();
  const drift=Math.max(...bodies.map((b,i)=>Math.hypot(b.getPosition().x-before[i][0],b.getPosition().y-before[i][1])))*PX;
  return{bust:0,ticks,drift,hash:bodies.map(b=>b.getPosition().x.toFixed(9)+','+b.getPosition().y.toFixed(9)+','+b.getAngle().toFixed(9)).join('|')};
}
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
const batch=off=>{let busts=0,drift=0,det=true,ticks=0;const t0=Date.now();
  for(let s=1;s<=40;s++){const a=run(s,14,off),b=run(s,14,off);ticks+=a.ticks*2;if(a.hash!==b.hash)det=false;if(a.bust)busts++;else drift=Math.max(drift,a.drift);}
  return{busts,drift,det,speed:ticks/Math.max(1,Date.now()-t0)};};
const careful=batch(0.3),sloppy=batch(1.4);
ok(careful.det&&sloppy.det,'gleiche Eingaben ergeben zweimal denselben Endzustand (40 Seeds, zwei Abwurf-Streuungen)');
ok(careful.busts===0,`sorgfältig gestapelt (±0,3 m): ${careful.busts}/40 Türme fallen vor 14 Teilen (Soll 0)`);
ok(careful.drift<10,`stehender Turm wandert in 10 s höchstens ${careful.drift.toFixed(2)} px (Soll < 10)`);
ok(sloppy.busts>=36,`schlampig gestapelt (±1,4 m): ${sloppy.busts}/40 Türme fallen vor 14 Teilen (Soll ≥ 36)`);
ok(careful.speed>=10,`Tempo ${careful.speed.toFixed(0)} Ticks pro Millisekunde (Soll ≥ 10)`);
console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
