// Tests for One Bullet: node tests/einschuss.cjs  (logic in Node, then the page in Playwright + Chromium)
const path=require('path');
const G=require('../src/einschuss.js');
let fail=0;const ok=(c,msg)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${msg}`);};
// 1. levels: deterministic, solvable, simulation always ends
for(let day=1;day<=30;day++){
  const a=G.genLevel(G.dailySeed(day)),b=G.genLevel(G.dailySeed(day));
  const same=JSON.stringify(a)===JSON.stringify(b);
  const r1=G.simulate(a,a.best.angleIdx,true),r2=G.simulate(a,a.best.angleIdx);
  let maxTicks=0;for(let i=0;i<G.ANGLES;i+=16)maxTicks=Math.max(maxTicks,G.simulate(a,i).ticks);
  const good=same&&r1.score===a.best.score&&r2.score===r1.score&&a.targets.length>=8&&a.best.kills>=5&&maxTicks<4000&&r1.bounces<=G.MAX_BOUNCES&&r1.pos.length===r1.ticks;
  if(!good||day<=5)ok(good,`day ${day}: ${a.targets.length} targets, ${a.barrels.length} barrels, best ${a.best.kills} kills / ${a.best.score} pts, longest shot ${maxTicks} ticks`);
  else if(!good)fail++;
}
ok(G.dayNumber(Date.UTC(2026,11,1,12))===1&&G.dayNumber(Date.UTC(2026,11,4,0,5))===4,'day number counts from 2026-12-01 UTC');
ok(G.stars(100,100)===3&&G.stars(60,100)===2&&G.stars(30,100)===1&&G.stars(10,100)===0,'stars');
ok(G.shareText('#1',{kills:2,total:3,score:300},{score:600}).includes('💀💀🧍'),'share text');
// 2. the page
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:420,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const url='file://'+path.resolve(__dirname,'../einschuss.html');
  await page.goto(url);await page.waitForFunction(()=>window.ONEB&&ONEB.level);
  ok(await page.evaluate(()=>ONEB.state)==='aim','starts in aim state');
  await page.evaluate(()=>ONEB.setAim(ONEB.level.best.angleIdx));
  await page.click('#fire');
  await page.waitForFunction(()=>ONEB.state==='done',null,{timeout:30000});
  const res=await page.evaluate(()=>({t:document.getElementById('resTitle').textContent,m:document.getElementById('resMsg').textContent,score:ONEB.run.score,best:ONEB.level.best.score,streak:ONEB.save.streak}));
  ok(res.score===res.best&&res.m.startsWith('Perfect')&&res.streak===1,`best shot plays through: ${res.t}`);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT});
  await page.click('#clip');await page.waitForSelector('#clipDl:not([hidden])',{timeout:40000});
  ok((await page.getAttribute('#clipDl','href')).startsWith('blob:'),'clip records and offers a download');
  await page.reload();await page.waitForFunction(()=>window.ONEB&&ONEB.state==='done',null,{timeout:30000});
  ok(await page.isHidden('#p-aim'),'daily shot is used up after reload');
  await page.click('#mPractice');
  ok(await page.evaluate(()=>ONEB.state)==='aim'&&await page.isVisible('#fire'),'practice gives a fresh level');
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT.replace('.png','-aim.png')});
  await page.goto(url+'?p=4242');await page.waitForFunction(()=>window.ONEB&&ONEB.level);
  ok(await page.evaluate(()=>ONEB.level.seed)===4242,'?p= opens a shared practice level');
  ok(!errors.length,'no JS errors'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
  await browser.close();
  console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
})();
