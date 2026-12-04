// Gate G1 (Kern): node gierturm/tests/kern.test.cjs
// Angebote, Pot, Bank, Bust, Eingaben, Wiederholung, Abbruch und Fortsetzen, Teilen-Text.
const K=require('../src/kern.js'),B=require('../src/bot.js'),R=require('../src/regeln.js');
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
const tierOf=id=>K.PIECE[id].tier;

// 1. Tage und Seeds
ok(K.dayNumber(Date.UTC(2026,11,1,12))===1&&K.dayNumber(Date.UTC(2026,11,4,0,5))===4&&K.dayNumber(Date.UTC(2026,11,3,23,59))===3,'Tagesnummer zählt ab 01.12.2026 UTC (wie One Bullet)');
ok(K.dailySeed(12)===K.hashStr('greed-tower-daily-12')&&K.dailySeed(1)!==K.dailySeed(2),'Tages-Seed = hashStr("greed-tower-daily-" + Tag)');

// 2. Angebote
{let same=true,distinct=true,tiers=true,mix={risky:0,crazy:0};
 for(let s=1;s<=300;s++)for(let t=1;t<=30;t++){
   const a=K.offers(s,t),b=K.offers(s,t);if(a[0]!==b[0]||a[1]!==b[1])same=false;if(a[0]===a[1])distinct=false;
   const row=K.tierRow(t),ta=tierOf(a[0]),tb=tierOf(a[1]);
   if(ta!==row.a)tiers=false;
   if(typeof row.b==='string'){if(tb!==row.b)tiers=false;}else{if(!row.b.some(([x])=>x===tb))tiers=false;if(t>=10&&t<15)mix[tb]++;}
 }
 ok(same,'gleicher Seed und Zug ergeben dieselben Karten (300 Seeds × 30 Züge)');
 ok(distinct,'nie zweimal dasselbe Teil in einem Angebot');
 ok(tiers,'Stufen laut Angebots-Tabelle in regeln.js');
 const q=mix.crazy/(mix.risky+mix.crazy);
 ok(q>0.25&&q<0.35,`Mischkarte: Anteil verrückt ${(q*100).toFixed(1)} % (Tabelle 30 %)`);
 // Angebote hängen nicht von den Entscheidungen ab
 const r1=B.playSeed('sorgfaeltig',77,{maxPieces:6}),r2=B.playSeed('gierig',77,{maxPieces:6});
 ok(r1.offer.join()===K.offers(77,r1.turn).join()&&r2.offer.join()===K.offers(77,r2.turn).join(),'Angebot hängt nur von Seed und Zug ab, nicht von früheren Wahlen');
}

// 3. Pot, Bank, ungültige Eingaben
{const run=K.createRun(5);
 ok(run.pot===R.pot.start&&run.state==='offer'&&run.turn===1,`Partie startet im Angebot mit Pot ${R.pot.start}`);
 ok(!K.input(run,{type:'bank'})&&run.log.length===0,'BANK im ersten Angebot wird abgelehnt und nicht protokolliert');
 ok(!K.input(run,{type:'drop',x:0,rot:0})&&!K.input(run,{type:'pick',i:2})&&run.log.length===0,'Abwurf im Angebot und Karte 3 werden abgelehnt');
 K.input(run,{type:'pick',i:0});
 ok(!K.input(run,{type:'drop',x:4.7,rot:0})&&!K.input(run,{type:'drop',x:0,rot:4})&&!K.input(run,{type:'drop',x:NaN,rot:0})&&!K.input(run,{type:'pick',i:1})&&run.log.length===1,'x außerhalb ±4,6, Drehung 4, NaN und zweite Wahl werden abgelehnt');
 ok(K.input(run,{type:'drop',x:4.6,rot:0})===true,'x = 4,6 (Rand) wird angenommen');
}
{let exact=true,n=0;
 for(const name of ['sorgfaeltig','gierig'])for(let s=1;s<=10;s++){
   const run=K.createRun(K.dailySeed(s));let prev=run.pot,cur=null;
   while(run.state!=='bust'&&run.settled<25){
     const ev=B.decide(run,name);if(ev){if(ev.type==='pick')cur=run.offer[ev.i];K.input(run,ev);continue;}
     const before=run.settled;K.step(run);
     if(run.settled>before){n++;const want=Number(BigInt(prev)*BigInt(Math.round(K.PIECE[cur].factor*100))/100n);if(run.pot!==want)exact=false;prev=run.pot;}
   }}
 ok(exact&&n>100,`Pot nach jedem stehenden Teil exakt floor(Pot × Faktor) (${n} Teile geprüft)`);
}
{const run=B.playSeed('sorgfaeltig',3,{maxPieces:4});const pot=run.pot;
 ok(K.input(run,{type:'bank'})&&run.state==='banked','BANK im Angebot nach dem ersten Teil beendet die Partie');
 const res=K.result(run);
 ok(res.banked===pot&&res.pieces===4&&!res.bust&&res.lost===0,`BANK liefert den Pot (${K.fmt(pot)}, 4 Teile)`);
 const n=run.log.length;
 ok(!K.input(run,{type:'pick',i:0})&&!K.input(run,{type:'bank'})&&!K.input(run,{type:'drop',x:0,rot:0})&&run.log.length===n,'nach BANK werden alle Eingaben abgelehnt');
}

// 4. Bust in jeder Phase
{const run=K.createRun(9);K.input(run,{type:'pick',i:0});K.input(run,{type:'drop',x:4.5,rot:0});
 while(run.state==='fall')K.step(run);
 ok(run.state==='bust'&&run.settled===0&&run.bustPiece===run.pieces[0].id,'Bust beim Fallen: Teil neben der Plattform');
 const n=run.log.length,pot=run.pot;
 ok(!K.input(run,{type:'pick',i:0})&&!K.input(run,{type:'bank'})&&run.log.length===n&&K.result(run).lost===pot,'nach Bust werden Eingaben abgelehnt, result.lost = Pot');
 const pl=require('../vendor/planck.min.js');
 for(const phase of ['offer','aim']){
   const r=B.playSeed('sorgfaeltig',11,{maxPieces:2});if(phase==='aim')K.input(r,{type:'pick',i:0});
   const st=r.state;r.pieces[0].body.setTransform(pl.Vec2(0,-3),0);K.step(r);
   ok(st===phase&&r.state==='bust','Bust im Zustand '+phase+' erkannt (Teil unter die Absturzlinie versetzt)');
 }
}

// 5. Wiederholung, Abbruch und Fortsetzen
{let same=0,total=0,resumeSame=0,resumes=0,maxFall=0;const bad=[];
 for(const name of B.names)for(let s=1;s<=10;s++){
   const seed=K.dailySeed(100+s),run=B.playSeed(name,seed);maxFall=Math.max(maxFall,run.maxFall);
   const log=JSON.parse(JSON.stringify(run.log));
   const rep=K.replay(seed,log);total++;
   if(K.hash(rep)===K.hash(run)&&JSON.stringify(K.result(rep))===JSON.stringify(K.result(run)))same++;else bad.push(name+' '+s);
   // Abbruch nach der Hälfte der Eingaben, Fortsetzen aus dem gespeicherten Protokoll
   const cut=Math.max(1,run.log.length>>1),part=B.playSeed(name,seed,{maxInputs:cut});
   const saved=JSON.parse(JSON.stringify(part.log)),resumed=B.play(K.replay(seed,saved),name);resumes++;
   if(K.hash(resumed)===K.hash(run))resumeSame++;
 }
 ok(same===total,`replay(seed, log): gleicher Hash und gleiches Ergebnis in ${same}/${total} Bot-Partien${bad.length?' – abweichend: '+bad.join(', '):''}`);
 ok(resumeSame===resumes,`Abbruch mitten in der Partie und Fortsetzen: gleicher Endzustand in ${resumeSame}/${resumes} Partien`);
 ok(maxFall<=R.calm.maxTicks,`jede Partie endet: längster Fall ${maxFall} Ticks (Soll ≤ ${R.calm.maxTicks})`);
}
{const seed=K.dailySeed(3),run=K.createRun(seed);let snap=null,at=0;
 while(run.state!=='bust'&&run.settled<6){const ev=B.decide(run,'gierig');if(ev){K.input(run,ev);continue;}K.step(run);if(run.tick===300){snap=K.hash(run);at=run.tick;}}
 const rep=K.replay(seed,run.log,at);
 ok(snap&&K.hash(rep)===snap&&rep.tick===at,`replay(seed, log, bisTick=${at}) trifft den Zustand bei Tick ${at}`);
}
{const run=K.createRun(1);let thrown=false;try{K.replay(1,[{tick:0,type:'bank'}]);}catch(e){thrown=true;}
 ok(thrown,'replay mit ungültiger Eingabe bricht mit Fehler ab');}

// 6. Ergebnis und Teilen-Text
{const bank=K.shareText('#12',{banked:3480,pieces:7,bust:false,lost:0});
 ok(bank===`${R.GAME_NAME} #12\n${'🧱'.repeat(7)} 💰\nBanked 3,480 with 7 pieces\nOne tower a day. How greedy are you?`+(R.SHARE_URL?'\n'+R.SHARE_URL:''),'Teilen-Text BANK wie im Plan');
 const bust=K.shareText('#12',{banked:0,pieces:9,bust:true,lost:18200});
 ok(bust===`${R.GAME_NAME} #12\n${'🧱'.repeat(9)} 💥\nBust at piece 10. Lost 18,200.`+(R.SHARE_URL?'\n'+R.SHARE_URL:''),'Teilen-Text Bust wie im Plan');
 ok(K.fmt(1234567)==='1,234,567'&&K.fmt(999)==='999','Tausender-Trennzeichen');
}
// 7. Formen: Zielposition = Mitte der Umrandung, Abwurf über der Turmspitze
{let centered=true;for(const p of R.pieces)for(let rot=0;rot<4;rot++){const b=K.bbox(p.id,rot);if(Math.abs(b.x0+b.x1)>1e-9||Math.abs(b.y0+b.y1)>1e-9)centered=false;}
 ok(centered,'alle Teile in allen vier Drehungen um die Mitte ihrer Umrandung gelegt');
 const run=B.playSeed('sorgfaeltig',4,{maxPieces:3});K.input(run,{type:'pick',i:0});const top=K.towerTop(run);K.input(run,{type:'drop',x:0,rot:0});
 const pc=run.pieces.at(-1),bottom=pc.body.getPosition().y-K.bbox(pc.id,0).h/2;
 ok(Math.abs(bottom-top-R.world.dropGap)<1e-9,`Abwurf: Unterkante ${R.world.dropGap} m über der Turmspitze`);
}
// 8. Hilfen (B3b, Gate G3b)
{
  const bots=['sorgfaeltig','gierig','schlampig'];
  for(const h of Object.keys(R.helpers)){
    let same=true,n=0;
    for(let i=0;i<30;i++){
      const run=B.playSeed(bots[i%3],K.dailySeed(100+i),{helper:h,maxPieces:12});n++;
      const rp=K.replay(run.seed,run.log,run.tick);
      if(K.hash(rp)!==K.hash(run)||JSON.stringify(K.result(rp))!==JSON.stringify(K.result(run)))same=false;
    }
    ok(same,`G3b Wiederholung mit ${h}: ${n} Bot-Partien, gleicher hash und result`);
  }
  const d=K.createRun(K.dailySeed(3),{daily:true});
  ok(Object.keys(R.helpers).every(id=>!K.input(d,{type:'helper',id}))&&d.log.length===0&&!K.input(d,{type:'reroll'}),'G3b Hilfen im Tagesmodus abgelehnt');
  const plain=K.createRun(K.dailySeed(3));
  ok(JSON.stringify(d.offer)===JSON.stringify(plain.offer)&&[1,5,12].every(t=>K.offers(d.seed,t).join()===K.offers(plain.seed,t).join()),'G3b Tageskarten gleich, egal ob Hilfen möglich sind');
  const r=K.createRun(7);K.step(r);
  ok(!K.input(r,{type:'helper',id:'wide'}),'G3b Hilfe nur in Tick 0');
  const r2=K.createRun(7);ok(K.input(r2,{type:'helper',id:'glue'})&&!K.input(r2,{type:'helper',id:'wide'}),'G3b höchstens eine Hilfe pro Partie');
  ok(!K.input(r2,{type:'reroll'}),'G3b Neu würfeln nur mit der Hilfe REROLL');
  const r3=K.createRun(7);K.input(r3,{type:'helper',id:'reroll'});const before=r3.offer.join();
  ok(K.input(r3,{type:'reroll'})&&r3.offer.join()===K.offers(7,1,'reroll').join()&&!K.input(r3,{type:'reroll'}),`G3b REROLL einmal pro Partie (${before} -> ${r3.offer.join()})`);
  const r4=K.createRun(7);K.input(r4,{type:'helper',id:'wide'});
  ok(Math.abs(r4.platformW-R.world.platformW-R.helpers.wide.extra)<1e-9,`G3b WIDE BASE: Plattform ${r4.platformW.toFixed(1)} m`);
  const g=B.playSeed('sorgfaeltig',K.dailySeed(9),{helper:'glue',maxPieces:4});
  ok(g.welds===1&&g.glue===0,`G3b GLUE verschweißt genau ein Teil (${g.welds})`);
}
console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
