// Gates G2–G4 (Seite): NODE_PATH=$(npm root -g) node gierturm/tests/seite.test.cjs
// Lädt die Seite in Chromium (390 × 844 und 1280 × 800), lässt Bots durch die Oberfläche spielen,
// prüft BANK und Bust gegen result(run), misst die Bildzeit mit 25 Teilen und speichert Bildschirmfotos nach tests/shots/.
const path=require('path'),fs=require('fs');
const SHOTS=path.resolve(__dirname,'shots');fs.mkdirSync(SHOTS,{recursive:true});
const URL='file://'+path.resolve(__dirname,'../index.html');
const GT_fmt=n=>String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch();
  for(const vp of [{width:390,height:844,tag:'390'},{width:1280,height:800,tag:'1280'}]){
    const page=await browser.newPage({viewport:{width:vp.width,height:vp.height}});
    const errors=[],foreign=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))foreign.push(r.url());});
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
    const sv1=await page.evaluate(()=>GT.test.save());
    ok(sv1.vault===s.amount&&sv1.best===s.amount&&sv1.runs===1,`${vp.tag}: G2b Tresor steigt nach BANK um genau den Pot (${sv1.vault}), Bestwert ${sv1.best}`);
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
    // Menschlicher Bust (ohne Bot): Tresor bleibt gleich
    const sv2=await page.evaluate(()=>GT.test.humanBust(GT.kern.dailySeed(5)));
    ok(sv2.bust&&sv2.save.vault===sv1.vault&&sv2.save.runs===2,`${vp.tag}: G2b Tresor bleibt nach Bust gleich (${sv2.save.vault}), Partien ${sv2.save.runs}`);
    await page.reload();await page.waitForFunction(()=>window.GT&&GT.test&&GT.test.run);
    const sv3=await page.evaluate(()=>({save:GT.test.save(),shown:document.getElementById('vault').textContent}));
    ok(sv3.save.vault===sv1.vault&&sv3.save.best===sv1.best&&sv3.shown===GT_fmt(sv1.vault),`${vp.tag}: G2b Neuladen behält Tresor und Bestwert (Anzeige ${sv3.shown})`);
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
    // G2b: keine Emojis, Kontrast, Schrift lokal
    const emo=await page.evaluate(()=>{const t=document.body.innerText+[...document.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')||'').join(' ');return(t.match(/\p{Extended_Pictographic}/gu)||[]).join('');});
    ok(emo==='',`${vp.tag}: G2b kein Emoji im sichtbaren Text${emo?': '+emo:''}`);
    const font=await page.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('800 20px "Barlow Condensed"')&&[...document.fonts].some(f=>f.family.includes('Barlow')&&f.status==='loaded');});
    ok(font&&foreign.length===0,`${vp.tag}: G2b Schrift aus lokaler Datei geladen, keine fremden Anfragen${foreign.length?': '+foreign.slice(0,2).join(' '):''}`);
    ok(errors.length===0,`${vp.tag}: keine JS-Fehler${errors.length?': '+errors.slice(0,3).join(' | '):''}`);
    await page.close();
  }
  {
    const page=await browser.newPage();await page.goto(URL);await page.waitForFunction(()=>window.GT&&GT.test);
    const c=await page.evaluate(()=>{const cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue('--'+n).trim();
      const lum=h=>{const n=parseInt(h.slice(1),16),c=[n>>16,(n>>8)&255,n&255].map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
      const cr=(a,b)=>{const A=lum(a),B=lum(b);return(Math.max(A,B)+.05)/(Math.min(A,B)+.05);};
      const pairs=[['ink','paper'],['ink2','paper'],['ink2','card'],['ink','gold'],['paper','ink'],['card','safe'],['ink','risky'],['card','crazy'],['good','card'],['crazy','card'],['ink','card']];
      return pairs.map(([f,b])=>({p:f+'/'+b,r:cr(v(f),v(b))}));});
    const low=c.filter(x=>x.r<4.5);
    ok(low.length===0,`G2b Kontrast Text/Grund ≥ 4,5:1 (min ${Math.min(...c.map(x=>x.r)).toFixed(2)}${low.length?'; zu niedrig: '+low.map(x=>x.p+' '+x.r.toFixed(2)).join(', '):''})`);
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
