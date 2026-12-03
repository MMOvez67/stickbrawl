// Smoke test for Stick Arena: node tests/smoke.cjs  (needs Playwright + Chromium)
const {chromium}=require('playwright');
const path=require('path');
(async()=>{
  const browser=await chromium.launch();
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('file://'+path.resolve(__dirname,'../index.html'));
  await page.waitForFunction(()=>window.ARENA&&ARENA.sim);
  const res=await page.evaluate(()=>{
    const out=[];
    ARENA.PRESETS.forEach((m,i)=>{
      for(const seed of [11,222,3333]){
        const t0=performance.now();const r=ARENA.simulate(m,seed);const r2=ARENA.simulate(m,seed);
        out.push({i,seed,title:ARENA.matchTitle(m),winner:r.winner,ticks:r.ticks,decision:r.decision,same:r.winner===r2.winner&&r.ticks===r2.ticks,ms:Math.round(performance.now()-t0)});
      }
    });
    return out;
  });
  let fail=0;
  for(const r of res){
    const ok=r.same&&r.ticks>0&&r.ticks<=5400;
    if(!ok)fail++;
    console.log(`${ok?'ok ':'BAD'} #${r.i} seed ${r.seed} ${r.title}: winner ${r.winner} in ${(r.ticks/60).toFixed(1)}s${r.decision?' (decision)':''} [${r.ms}ms x2]`);
  }
  if(errors.length){console.log('JS errors:',errors.slice(0,5));fail++;}
  await browser.close();
  console.log(fail?`FAILED (${fail})`:'ALL OK');
  process.exit(fail?1:0);
})();
