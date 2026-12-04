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
    await page.evaluate(()=>GT.test.dismissIntro());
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
  // ── G3: Täglich, Teilen, Clip (eigener Browser-Kontext, gestellte Uhr über localStorage gtTestNow) ──
  {
    const DAY=n=>Date.UTC(2026,11,n,12);   // Tag n im Dezember 2026 = Tagesnummer n
    const ctx=await browser.newContext({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write']});
    await ctx.addInitScript(()=>{window.GT_NOW=()=>+(localStorage.getItem('gtTestNow')||Date.now());});
    const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.on('dialog',d=>{errors.push('Dialog: '+d.message());d.dismiss();});
    const ready=()=>page.waitForFunction(()=>window.GT&&GT.test&&GT.test.run);
    const load=async t=>{await page.evaluate(t=>localStorage.setItem('gtTestNow',String(t)),t);await page.reload();await ready();};
    const info=()=>page.evaluate(()=>({mode:GT.test.mode,day:GT.test.day,seed:GT.test.run.seed,offers:[1,2,3,4,5,6,7,8].map(t=>GT.kern.offers(GT.test.run.seed,t).join('+')).join(' '),st:GT.test.state(),save:GT.test.save(),h:GT.test.hashes()}));
    await page.goto(URL);await ready();await page.evaluate(()=>GT.test.dismissIntro());
    await load(DAY(10));const a=await info();
    await load(DAY(10)+5*3600e3);const b=await info();
    ok(a.mode==='daily'&&a.day===10&&b.day===10&&a.seed===b.seed&&a.offers===b.offers,`G3 zwei Aufrufe am selben Tag: dieselben Karten (Tag ${a.day}, Seed ${a.seed})`);
    await load(DAY(11));const c=await info();
    ok(c.day===11&&c.seed!==a.seed&&c.offers!==a.offers,`G3 gestellte Uhr auf den nächsten Tag: andere Karten (Tag ${c.day}, Seed ${c.seed})`);
    // Tag 10: zwei Teile, dann Neuladen mitten in der Partie
    await load(DAY(10));
    await page.evaluate(()=>GT.test.humanPlay('sorgfaeltig',{maxPieces:2,doBank:false}));
    const m1=await info();
    await load(DAY(10));const m2=await info();
    ok(m1.st.settled===2&&m2.mode==='daily'&&m2.st.turn===m1.st.turn&&m2.st.pot===m1.st.pot&&m2.h.restored===m1.h.saved,`G3 Neuladen nach 2 Teilen stellt Zug ${m2.st.turn}, Pot ${m2.st.pot} und Turm wieder her (Hash gleich)`);
    // Neuladen mitten im Fall
    await page.click('#card0');await page.waitForTimeout(100);await page.click('#drop');
    const f1=await info();await load(DAY(10));const f2=await info();
    ok(f1.st.state==='fall'||f1.st.settled===3,'G3 Abwurf vor dem Neuladen ausgeführt');
    ok(f2.h.restored===f1.h.saved&&f2.mode==='daily'&&f2.st.settled<=3,`G3 Neuladen mitten im Fall: Zustand beim Abwurf wiederhergestellt (Hash gleich)`);
    // Tag 10 beenden (BANK nach 3 Teilen)
    const end10=await page.evaluate(()=>GT.test.humanPlay('sorgfaeltig',{maxPieces:3,doBank:true}));
    ok(end10.state==='banked'&&end10.save.daily.done&&end10.save.streak===1&&end10.save.lastDay===10,`G3 Tagespartie 10 beendet: BANKED ${end10.result.banked}, Serie ${end10.save.streak}`);
    await page.waitForFunction(()=>GT.test.state().panel==='p-res',null,{timeout:10000});
    await page.waitForTimeout(700);await page.screenshot({path:path.join(SHOTS,'390-8-tag-ergebnis.png')});
    // keine zweite zählende Partie heute
    await load(DAY(10)+3600e3);let d=await info();
    await page.evaluate(()=>GT.test.startDaily());const d2=await info();
    ok(d.mode==='daily'&&d.st.state==='banked'&&d2.st.state==='banked'&&d2.save.runs===end10.save.runs&&d.st.result.banked===end10.result.banked,`G3 nach beendeter Tagespartie keine zweite zählende Partie (Neuladen zeigt BANKED ${d.st.result.banked}, Partien ${d2.save.runs})`);
    await page.waitForFunction(()=>GT.test.state().panel==='p-res',null,{timeout:10000});
    // Teilen
    await page.click('#share');await page.waitForTimeout(200);
    const share=await page.evaluate(()=>navigator.clipboard.readText());
    const pieces=(share.match(/🧱/gu)||[]).length;
    ok(share.startsWith('GREED TOWER #10')&&pieces===end10.result.pieces&&share.includes(`Banked ${GT_fmt(end10.result.banked)} with ${end10.result.pieces} pieces`),`G3 Teilen-Text mit Tagesnummer, ${pieces} Teilen und Betrag: ${JSON.stringify(share)}`);
    // Clip
    const clip=await page.evaluate(()=>GT.test.makeClip());
    const dl=await page.evaluate(()=>{const a=document.getElementById('clipDl');return{hidden:a.hidden,href:a.href,name:a.download};});
    ok(clip&&clip.url.startsWith('blob:')&&clip.size>10000&&!dl.hidden&&dl.href===clip.url,`G3 Clip-Knopf liefert blob:-Datei (${clip?Math.round(clip.size/1024)+' KB, '+clip.frames+' Bilder, '+clip.seconds.toFixed(1)+' s, '+clip.mime:'keine'})`);
    if(clip){const b64=await page.evaluate(async u=>{const buf=new Uint8Array(await (await fetch(u)).arrayBuffer());let s='';for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode.apply(null,buf.subarray(i,i+32768));return btoa(s);},clip.url);fs.writeFileSync(path.join(SHOTS,'clip-tag10.webm'),Buffer.from(b64,'base64'));}
    // Serie: Tag 11 -> 2, Tag 13 (Tag 12 ausgelassen) -> 1
    await load(DAY(11));const e11=await page.evaluate(()=>GT.test.humanPlay('sorgfaeltig',{maxPieces:2,doBank:true}));
    await load(DAY(13));const e13=await page.evaluate(()=>GT.test.humanPlay('schlampig',{maxPieces:2,doBank:true}));
    ok(e11.save.streak===2&&e13.save.streak===1&&e13.save.lastDay===13,`G3 Serie: Tag 11 → ${e11.save.streak}, Tag 13 nach ausgelassenem Tag 12 → ${e13.save.streak}`);
    ok(e13.save.runs===3&&e13.save.busts===(e13.state==='bust'?1:0),`G3 Statistik: ${e13.save.runs} Partien, ${e13.save.busts} mit Bust`);
    // Üben über ?p=
    await page.goto(URL+'?p=12345');await ready();const p=await info();
    ok(p.mode==='practice'&&p.seed===12345&&p.save.daily.day===13,`G3 ?p=12345 öffnet eine Übungspartie mit Seed ${p.seed}, Tagespartie bleibt gespeichert`);
    await page.screenshot({path:path.join(SHOTS,'390-9-ueben.png')});
    ok(errors.length===0,`G3 keine JS-Fehler${errors.length?': '+errors.slice(0,3).join(' | '):''}`);
    await ctx.close();
  }
  // ── G3b: Shop ──
  {
    const ctx=await browser.newContext({viewport:{width:390,height:844}});
    const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    const ready=()=>page.waitForFunction(()=>window.GT&&GT.test&&GT.test.run);
    await page.goto(URL);await ready();await page.evaluate(()=>GT.test.dismissIntro());
    const R=await page.evaluate(()=>({looks:GT.regeln.looks,helpers:GT.regeln.helpers}));
    const wood=R.looks.sets.find(x=>x.id==='wood').price,dusk=R.looks.backgrounds.find(x=>x.id==='dusk').price,hw=R.helpers.wide.price;
    const rej=await page.evaluate(()=>({ok:GT.test.buyLook('set','wood'),save:GT.test.save()}));
    ok(!rej.ok&&rej.save.vault===0&&!rej.save.owned.sets.includes('wood'),'G3b Kauf über dem Tresor abgelehnt');
    await page.evaluate(()=>GT.test.addVault(30000));
    const b1=await page.evaluate(()=>({ok:GT.test.buyLook('set','wood'),save:GT.test.save()}));
    ok(b1.ok&&b1.save.vault===30000-wood&&b1.save.look.set==='wood',`G3b Kauf WOOD senkt den Tresor um genau ${wood} (${b1.save.vault})`);
    // Kauf über die Oberfläche
    await page.evaluate(()=>GT.test.startDaily());await page.waitForTimeout(200);
    await page.click('#shopBtn');await page.waitForTimeout(200);
    await page.screenshot({path:path.join(SHOTS,'390-10-shop.png'),fullPage:true});
    await page.click('button[data-act="buy:bg:dusk"]');await page.waitForTimeout(150);
    const b2=await page.evaluate(()=>GT.test.save());
    ok(b2.vault===b1.save.vault-dusk&&b2.look.bg==='dusk'&&b2.owned.bgs.includes('dusk'),`G3b Kauf DUSK über den Shop-Knopf: Tresor ${b2.vault}`);
    await page.reload();await ready();
    const b3=await page.evaluate(()=>GT.test.save());
    ok(b3.vault===b2.vault&&b3.owned.sets.includes('wood')&&b3.owned.bgs.includes('dusk')&&b3.look.set==='wood'&&b3.look.bg==='dusk',`G3b Besitz und Auswahl überstehen Neuladen`);
    const day=await page.evaluate(()=>({mode:GT.test.mode,offer:GT.test.run.offer.join(),expect:GT.kern.offers(GT.kern.dailySeed(GT.test.day),1).join(),helper:GT.kern.input(GT.test.run,{type:'helper',id:'glue'})}));
    ok(day.mode==='daily'&&day.offer===day.expect&&!day.helper,'G3b Tagespartie: Karten unverändert, Hilfe abgelehnt');
    // Hilfe über die Oberfläche
    await page.click('#shopBtn');await page.waitForTimeout(150);
    await page.click('button[data-act="helper:wide"]');await page.waitForTimeout(200);
    const h=await page.evaluate(()=>({st:GT.test.state(),save:GT.test.save(),mode:GT.test.mode,log:GT.test.run.log}));
    ok(h.mode==='practice'&&h.st.helper==='wide'&&Math.abs(h.st.platformW-5.8)<1e-9&&h.save.vault===b2.vault-hw&&h.log[0].type==='helper'&&h.log[0].tick===0,`G3b WIDE BASE über den Shop: Übungspartie, Plattform ${h.st.platformW.toFixed(1)} m, Tresor −${hw}, Eingabe in Tick 0`);
    await page.screenshot({path:path.join(SHOTS,'390-11-hilfe-wide.png')});
    // alle Teile-Sätze und Hintergründe zeichnen, Bildzeit mit 25 Teilen
    let worst=0,ok25=true;
    for(const set of ['standard','wood','stone','glass'])for(const bg of ['day','dusk','site']){
      const gold=set==='glass';
      const n=await page.evaluate(l=>{GT.test.setLook(l);return GT.test.stress(25);},{set,bg,gold});
      await page.waitForTimeout(250);await page.evaluate(()=>GT.test.resetStats());await page.waitForTimeout(700);
      const f=await page.evaluate(()=>GT.test.frameStats());worst=Math.max(worst,f.meanMs);if(n!==25||f.frames<20)ok25=false;
      if(bg==='site'||set==='wood'&&bg==='dusk')await page.screenshot({path:path.join(SHOTS,`390-12-look-${set}-${bg}.png`)});
    }
    ok(ok25&&worst<8,`G3b 4 Teile-Sätze × 3 Hintergründe zeichnen, Bildzeit-Mittel mit 25 Teilen höchstens ${worst.toFixed(2)} ms (Soll < 8 ms)`);
    ok(errors.length===0,`G3b keine JS-Fehler${errors.length?': '+errors.slice(0,3).join(' | '):''}`);
    await ctx.close();
  }
  // ── G4 / B4: Einführung, Link, Saft; Bildschirmfotos für die itch-Seite ──
  {
    const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
    const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    const ready=()=>page.waitForFunction(()=>window.GT&&GT.test&&GT.test.run);
    await page.goto(URL);await ready();
    const i1=await page.evaluate(()=>!document.getElementById('intro').hidden);
    await page.keyboard.press('1');await page.waitForTimeout(100);
    const st1=await page.evaluate(()=>GT.test.state().state);
    await page.screenshot({path:path.join(SHOTS,'390-13-einfuehrung.png')});
    await page.click('#introGo');await page.waitForTimeout(100);
    const i2=await page.evaluate(()=>!document.getElementById('intro').hidden);
    await page.reload();await ready();
    const i3=await page.evaluate(()=>!document.getElementById('intro').hidden);
    ok(i1&&st1==='offer'&&!i2&&!i3,'G4 Einführung beim ersten Start, Tasten gesperrt solange sie offen ist, nach LET\'S STACK und Neuladen weg');
    const link=await page.evaluate(()=>({href:document.getElementById('obLink').href,url:GT.regeln.ONE_BULLET_URL}));
    ok(link.href===link.url&&link.url.startsWith('https://'),`G4 Link zu One Bullet im Ergebnis-Feld: ${link.href}`);
    // Saft: Staub beim Aufprall, Pot zählt hoch
    await page.evaluate(()=>GT.test.newRun(GT.kern.dailySeed(2)));
    await page.click('#card0');await page.waitForTimeout(150);await page.click('#drop');
    const dust=await page.evaluate(()=>new Promise(res=>{const t0=performance.now();const f=()=>{const n=GT.test.dustCount();if(n>0||performance.now()-t0>3000)res(n);else requestAnimationFrame(f);};f();}));
    ok(dust>0,`G4 Staub beim Aufprall (${dust} Teilchen)`);
    const pots=await page.evaluate(()=>new Promise(res=>{let lag=0,n=0;const f=()=>{const st=GT.test.state();if(st.state==='offer'){n++;if(GT.test.shownPot()<st.pot)lag++;}if(n<40)requestAnimationFrame(f);else res({lag,shown:GT.test.shownPot(),pot:st.pot});};f();}));
    ok(pots.lag>0&&pots.shown===pots.pot,`G4 Pot zählt nach dem Aufsetzen hoch (${pots.lag} Bilder unter dem Pot, dann ${pots.shown} = Pot)`);
    // Bildschirmfotos für itch: Zielen, hoher Turm, Ergebnis
    await page.evaluate(()=>GT.test.playBot('sorgfaeltig',GT.kern.dailySeed(7),{speed:8,delay:3,maxPieces:6}));
    await page.waitForFunction(()=>!GT.test.botActive&&GT.test.state().state==='offer',null,{timeout:60000});
    await page.click('#card0');await page.waitForTimeout(500);
    await page.screenshot({path:path.join(SHOTS,'itch-1-zielen.png')});
    await page.evaluate(()=>{GT.test.setLook({set:'wood',bg:'dusk',gold:false});return GT.test.stress(16,7);});
    await page.waitForTimeout(800);
    await page.screenshot({path:path.join(SHOTS,'itch-2-turm.png')});
    await page.click('#bank');await page.waitForFunction(()=>GT.test.state().panel==='p-res',null,{timeout:10000});await page.waitForTimeout(900);
    await page.screenshot({path:path.join(SHOTS,'itch-3-bank.png')});
    ok(errors.length===0,`G4 keine JS-Fehler${errors.length?': '+errors.slice(0,3).join(' | '):''}`);
    await ctx.close();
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
  const ZIP=path.resolve(__dirname,'../dist/greed-tower-itch.zip');
  if(fs.existsSync(ZIP)){
    const {execSync}=require('child_process');
    const list=execSync(`unzip -Z1 "${ZIP}"`).toString().trim().split('\n');
    const html=execSync(`unzip -p "${ZIP}" index.html`).toString();
    ok(list.length===1&&list[0]==='index.html'&&html===fs.readFileSync(DIST,'utf8'),`G4 Zip enthält genau index.html (= dist/greed-tower.html), ${list.join(', ')}`);
    ok(/planck\.js 1\.5\.1 \(MIT\)/.test(html)&&/Permission is hereby granted/.test(html)&&/SIL Open Font License/.test(html),'G4 Lizenztexte von planck.js und Barlow Condensed stehen in der gebauten Datei');
  }else{ok(false,'G4 dist/greed-tower-itch.zip fehlt (node gierturm/build.cjs)');}
  await browser.close();
  console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
