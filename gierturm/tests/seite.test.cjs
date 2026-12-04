// Gates G2–G4 (Seite): NODE_PATH=$(npm root -g) node gierturm/tests/seite.test.cjs
// Lädt die Seite in Chromium (390 × 844 und 1280 × 800), lässt Bots durch die Oberfläche spielen,
// prüft BANK und Bust gegen result(run), misst die Bildzeit mit 25 Teilen und speichert Bildschirmfotos nach tests/shots/.
const path=require('path'),fs=require('fs');
const SHOTS=path.resolve(__dirname,'shots');fs.mkdirSync(SHOTS,{recursive:true});
const URL='file://'+path.resolve(__dirname,'../index.html');
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch();
  for(const vp of [{width:390,height:844,tag:'390'},{width:1280,height:800,tag:'1280'}]){
    const page=await browser.newPage({viewport:{width:vp.width,height:vp.height}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto(URL);await page.waitForFunction(()=>window.GT&&GT.test&&GT.test.run);
    await page.waitForTimeout(400);
    await page.screenshot({path:path.join(SHOTS,`${vp.tag}-1-angebot.png`)});
    const scroll=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    ok(!scroll,`${vp.tag}: kein waagerechtes Scrollen`);
    // Zielen
    await page.click('#card1');await page.waitForTimeout(300);
    ok((await page.evaluate(()=>GT.test.state().panel))==='p-aim',`${vp.tag}: Karte wählen öffnet das Zielen`);
    await page.screenshot({path:path.join(SHOTS,`${vp.tag}-2-zielen.png`)});
    // BANK nach 3 Teilen (sorgfaeltig-Bot spielt durch die Oberfläche, BANK klickt der Test)
    await page.evaluate(()=>GT.test.playBot('sorgfaeltig',GT.kern.dailySeed(2),{speed:8,delay:3,maxPieces:3}));
    await page.waitForFunction(()=>!GT.test.botActive&&GT.test.state().state==='offer',null,{timeout:60000});
    await page.waitForTimeout(300);
    await page.screenshot({path:path.join(SHOTS,`${vp.tag}-3-turm.png`)});
    await page.click('#bank');
    await page.waitForFunction(()=>GT.test.state().panel==='p-res',null,{timeout:10000});
    let s=await page.evaluate(()=>({st:GT.test.state(),amount:+document.getElementById('resTitle').dataset.amount,pieces:+document.getElementById('resMsg').dataset.pieces,title:document.getElementById('resTitle').textContent}));
    ok(s.st.state==='banked'&&s.amount===s.st.result.banked&&s.pieces===s.st.result.pieces&&s.pieces===3,`${vp.tag}: BANK durch die Oberfläche – Feld „${s.title}“, ${s.pieces} Teile = result(run)`);
    await page.waitForTimeout(600);
    await page.screenshot({path:path.join(SHOTS,`${vp.tag}-4-bank.png`)});
    // Bust (schlampig-Bot)
    await page.evaluate(()=>GT.test.playBot('schlampig',GT.kern.dailySeed(5),{speed:8,delay:3}));
    await page.waitForFunction(()=>GT.test.state().state==='bust',null,{timeout:60000});
    await page.waitForTimeout(150);
    await page.screenshot({path:path.join(SHOTS,`${vp.tag}-5-bust-moment.png`)});
    await page.waitForFunction(()=>GT.test.state().panel==='p-res',null,{timeout:10000});
    s=await page.evaluate(()=>({st:GT.test.state(),amount:+document.getElementById('resTitle').dataset.amount,pieces:+document.getElementById('resMsg').dataset.pieces,title:document.getElementById('resTitle').textContent}));
    ok(s.st.state==='bust'&&s.amount===s.st.result.lost&&s.pieces===s.st.result.pieces,`${vp.tag}: Bust durch die Oberfläche – Feld „${s.title}“, ${s.pieces} Teile = result(run)`);
    await page.waitForTimeout(800);
    await page.screenshot({path:path.join(SHOTS,`${vp.tag}-6-bust.png`)});
    // Bildzeit mit 25 Teilen
    if(vp.tag==='1280'){
      const n=await page.evaluate(()=>GT.test.stress(25));
      await page.waitForTimeout(500);await page.evaluate(()=>GT.test.resetStats());await page.waitForTimeout(3000);
      const f=await page.evaluate(()=>GT.test.frameStats());
      ok(n===25&&f.frames>60&&f.meanMs<8,`Bildzeit mit ${n} Teilen: Mittel ${f.meanMs.toFixed(2)} ms, max ${f.maxMs.toFixed(1)} ms über ${f.frames} Bilder (Soll Mittel < 8 ms)`);
      await page.screenshot({path:path.join(SHOTS,`${vp.tag}-7-25teile.png`)});
    }
    ok(errors.length===0,`${vp.tag}: keine JS-Fehler${errors.length?': '+errors.slice(0,3).join(' | '):''}`);
    await page.close();
  }
  // Einzeldatei aus build.cjs (falls gebaut): lädt allein und spielt eine Bot-Partie
  const DIST=path.resolve(__dirname,'../dist/greed-tower.html');
  if(fs.existsSync(DIST)){
    const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('file://'+DIST);await page.waitForFunction(()=>window.GT&&GT.test&&GT.test.run);
    await page.evaluate(()=>GT.test.playBot('schlampig',GT.kern.dailySeed(5),{speed:8,delay:3}));
    await page.waitForFunction(()=>GT.test.state().panel==='p-res',null,{timeout:60000});
    ok(errors.length===0,'dist/greed-tower.html läuft allein: Bot-Partie bis zum Ergebnis ohne JS-Fehler');
    await page.close();
  }else console.log('info dist/greed-tower.html fehlt (node gierturm/build.cjs)');
  await browser.close();
  console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
