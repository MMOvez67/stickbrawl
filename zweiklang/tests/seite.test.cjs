// Seiten-Test: NODE_PATH=$(npm root -g) node zweiklang/tests/seite.test.cjs [datei.html]
// Lädt das Spiel in Chromium, spielt mit Tastatur und Bot einen Lauf bis zum Markt und zum Ende, prüft auf Fehler, macht Bildschirmfotos.
const path=require('path'),fs=require('fs');
const SHOTS=path.resolve(__dirname,'shots');fs.mkdirSync(SHOTS,{recursive:true});
const URL='file://'+path.resolve(__dirname,'..',process.argv[2]||'index.html');
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
(async()=>{
  const {chromium}=require('playwright');
  const browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const errors=[],foreign=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))foreign.push(r.url());});
  await page.goto(URL+'?seed=4242');await page.waitForFunction(()=>window.ZKT);
  await page.evaluate(()=>document.fonts.ready);
  ok(await page.evaluate(()=>document.fonts.check('800 20px Fraunces')),'Schrift Fraunces geladen');
  await page.screenshot({path:path.join(SHOTS,'1-weg.png')});
  // Papiertheater: Bühne, zwei Figuren, Vorhang
  let th=await page.evaluate(()=>({t:ZKT.theater(),figs:document.querySelectorAll('#theater .fig svg').length,lagen:document.querySelectorAll('#szene .lage').length}));
  ok(th.t.station===0&&th.figs===2&&th.lagen>=2,'Papiertheater mit Szene, zwei Figuren und Lagen');
  // Tempo-Taste T und Ton-Modi M (bleiben gespeichert)
  await page.keyboard.press('KeyT');await page.keyboard.press('KeyT');
  let tv=await page.evaluate(()=>({t:ZKT.view.tempo,s:ZKT.save.tempo,chip:document.querySelector('#tempoB').textContent}));
  ok(tv.t===.25&&tv.s===.25&&/4×/.test(tv.chip),'T schaltet das Tempo (1× → 2× → 4×)');
  await page.keyboard.press('KeyT');
  await page.keyboard.press('KeyM');let tm=await page.evaluate(()=>ZKT.theater().ton+'/'+ZKT.save.ton);
  await page.keyboard.press('KeyM');tm+=' '+await page.evaluate(()=>ZKT.theater().ton);
  await page.keyboard.press('KeyM');tm+=' '+await page.evaluate(()=>ZKT.theater().ton);
  ok(tm==='effekte/effekte aus alles','M schaltet Ton: nur Effekte, aus, alles ('+tm+')');
  // Start: beide Bereit (Leertaste + Enter)
  await page.keyboard.press('Space');await page.keyboard.press('Enter');
  ok(await page.evaluate(()=>ZKT.view.modus==='spiel'&&ZKT.state().hands[0].length===6),'Beide Bereit startet den Lauf');
  await page.evaluate(()=>ZKT.tempo(.15));
  // Tastatur: Links wählt Karte 1 (W), Rechts bewegt und wählt (→ ↑)
  await page.keyboard.press('KeyW');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');
  let s=await page.evaluate(()=>({w:ZKT.state().wahl.map(x=>x.length)}));
  ok(s.w[0]===1&&s.w[1]===1,'W wählt bei Links, ↑ wählt bei Rechts');
  await page.keyboard.press('KeyS');
  ok(await page.evaluate(()=>ZKT.state().tausch[0]===2&&ZKT.state().wahl[0].length===0),'S tauscht bei Links');
  // Bot-Wahl anzeigen
  await page.evaluate(()=>ZKT.botWahl());await page.waitForTimeout(150);
  await page.screenshot({path:path.join(SHOTS,'2-auswahl.png')});
  const vorher=await page.evaluate(()=>({p:ZKT.state().punkte,pv:ZK.bewerte(ZKT.state()).total}));
  await page.evaluate(()=>ZKT.tempo(1));
  await page.keyboard.press('Space');await page.keyboard.press('Enter');
  await page.waitForTimeout(3300);
  await page.screenshot({path:path.join(SHOTS,'3-wertung.png')});
  ok(await page.evaluate(()=>document.querySelector('#theater').classList.contains('gk')&&document.querySelector('#fig0').classList.contains('hand')),'Gleichklang: Faden gespannt, Figuren reichen sich die Hand');
  await page.waitForFunction(()=>!ZKT.view.busy,null,{timeout:20000});
  const nach=await page.evaluate(()=>ZKT.state().punkte);
  ok(nach===vorher.p+vorher.pv,`Zug zählt genau die Vorschau (${vorher.pv})`);
  await page.evaluate(()=>ZKT.tempo(.05));
  // Weiterspielen mit Bot, bis Markt
  for(let i=0;i<10;i++){
    const m=await page.evaluate(()=>ZKT.view.modus);if(m!=='spiel')break;
    await page.evaluate(()=>ZKT.botWahl());await page.keyboard.press('Space');await page.keyboard.press('Enter');
    await page.waitForFunction(()=>!ZKT.view.busy,null,{timeout:20000});
  }
  let m=await page.evaluate(()=>ZKT.view.modus);
  ok(m==='geschafft','Abend geschafft');
  await page.screenshot({path:path.join(SHOTS,'4-geschafft.png')});
  await page.keyboard.press('Space');await page.keyboard.press('Enter');
  ok(await page.evaluate(()=>ZKT.view.modus==='laden'),'Beide Bereit öffnet den Markt');
  await page.evaluate(()=>{ZKT.state().gold=30;ZKT.render();});
  await page.keyboard.press('KeyW');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');
  s=await page.evaluate(()=>ZKT.state().gb.map(x=>x.length));
  ok(s[0]===1&&s[1]===1,'Im Markt kauft jede Person für sich');
  await page.waitForTimeout(700);
  ok(await page.evaluate(()=>document.querySelector('#theater').classList.contains('pause')),'Im Markt ist der Vorhang zu');
  await page.screenshot({path:path.join(SHOTS,'5-markt.png')});
  await page.keyboard.press('Space');await page.keyboard.press('Enter');
  ok(await page.evaluate(()=>ZKT.view.modus==='spiel'&&ZKT.state().abend===1),'Weiter zum Laternenfest');
  // Bis zum Ende spielen (Bot), mit Einkauf
  for(let i=0;i<400;i++){
    m=await page.evaluate(()=>ZKT.view.modus);
    if(m==='ende')break;
    if(m==='spiel'){await page.evaluate(()=>ZKT.botWahl());await page.keyboard.press('Space');await page.keyboard.press('Enter');await page.waitForFunction(()=>!ZKT.view.busy,null,{timeout:20000});}
    else if(m==='geschafft'||m==='gewonnen'){await page.keyboard.press('Space');await page.keyboard.press('Enter');}
    else if(m==='laden'){await page.evaluate(()=>{const st=ZKT.state();ZK.botLaden(st);ZKT.render();});await page.keyboard.press('Space');await page.keyboard.press('Enter');}
    if(i===40)await page.screenshot({path:path.join(SHOTS,'6-spaeter.png')});
  }
  m=await page.evaluate(()=>({m:ZKT.view.modus,sv:ZKT.save}));
  ok(m.m==='ende'&&m.sv.sterne>0&&m.sv.laeufe===1,`Lauf endet, Sterne gutgeschrieben (${m.sv.sterne}), Stationen ${m.sv.album.length}`);
  await page.waitForTimeout(900);
  th=await page.evaluate(()=>({t:ZKT.theater(),k:ZKT.state().kapitel,soll:ZK_BUEHNE.szenenNr(ZKT.state().kapitel)}));
  ok(th.t.station===th.soll&&!th.t.zu,`Bühnenbild folgt der Station (${th.k+1})`);
  await page.screenshot({path:path.join(SHOTS,'7-ende.png')});
  await page.keyboard.press('Space');await page.keyboard.press('Enter');
  ok(await page.evaluate(()=>ZKT.view.modus==='weg'),'Zurück zu „Unser Weg“');
  await page.keyboard.press('KeyW');
  ok(await page.evaluate(()=>ZKT.save.frei.includes('beutel')),'Stern kaufen schaltet frei');
  await page.screenshot({path:path.join(SHOTS,'8-weg-danach.png')});
  await page.reload();await page.waitForFunction(()=>window.ZKT);
  ok(await page.evaluate(()=>ZKT.save.frei.includes('beutel')&&ZKT.save.laeufe===1),'Fortschritt bleibt nach Neuladen');
  // Kleines Fenster: Bühne skaliert
  await page.setViewportSize({width:900,height:600});await page.waitForTimeout(100);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Kein Scrollen bei kleinem Fenster');
  // Zwei Controller (Gamepad API vorgetäuscht)
  const pg=await browser.newPage({viewport:{width:1280,height:720}});pg.on('pageerror',e=>errors.push(e.message));
  await pg.addInitScript(()=>{const mk=i=>({index:i,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
    window.__pads=[mk(0),mk(1)];navigator.getGamepads=()=>window.__pads;});
  await pg.goto(URL+'?seed=77');await pg.waitForFunction(()=>window.ZKT);
  const druck=async(i,b)=>{await pg.evaluate(([i,b])=>{__pads[i].buttons[b].pressed=true;},[i,b]);await pg.waitForTimeout(60);await pg.evaluate(([i,b])=>{__pads[i].buttons[b].pressed=false;},[i,b]);await pg.waitForTimeout(60);};
  await druck(1,0);await druck(0,0); // Pad 1 meldet sich zuerst -> Links
  await druck(1,3);await druck(0,3); // beide Y = bereit
  ok(await pg.evaluate(()=>ZKT.view.modus==='spiel'),'Controller: beide Y starten den Lauf');
  await druck(1,15);await druck(1,0);await druck(0,0);
  const w=await pg.evaluate(()=>ZKT.state().wahl.map(x=>x.length));
  ok(w[0]===1&&w[1]===1,'Controller: der zuerst gedrückte gehört Links, A wählt');
  await pg.close();
  ok(!errors.length,'Keine JS-Fehler'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
  ok(!foreign.length,'Keine Netzabrufe'+(foreign.length?': '+foreign[0]:''));
  await browser.close();
  console.log(fail?`${fail} FEHLER`:'alles grün');process.exit(fail?1:0);
})();
