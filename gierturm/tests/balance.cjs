// Gate G1 (Balance): node gierturm/tests/balance.cjs [Seeds=200]
// Jeder Bot spielt die Tages-Seeds 1..N bis Bust oder 25 Teile. Druckt den Bericht und prüft die Zielbereiche aus PLAN.md §7.
const K=require('../src/kern.js'),B=require('../src/bot.js'),R=require('../src/regeln.js');
const N=+process.argv[2]||200;
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
const pct=(a,b)=>b?(100*a/b).toFixed(0)+' %':'—';
const t0=Date.now(),rep={};
for(const name of B.names){
  const turns=[],piece={},early={};let busts=0,ticks=0,maxFall=0;
  for(let d=1;d<=N;d++){
    const run=B.playSeed(name,K.dailySeed(d));
    turns.push(run.settled);ticks+=run.tick;maxFall=Math.max(maxFall,run.maxFall);
    if(run.state==='bust')busts++;
    // Teile in Abwurf-Reihenfolge; Bust zählt beim Teil, das gerade fiel
    run.pieces.forEach((pc,i)=>{
      const p=piece[pc.id]=piece[pc.id]||{drops:0,busts:0};p.drops++;
      const last=i===run.pieces.length-1,bustHere=last&&run.state==='bust'&&run.bustPiece===pc.id;
      if(bustHere)p.busts++;
      if(i<5){const q=early[pc.id]=early[pc.id]||{drops:0,busts:0};q.drops++;if(bustHere)q.busts++;}
    });
  }
  const hist={};for(const t of turns){const k=t>=25?'25':String(Math.floor(t/3)*3).padStart(2)+'-'+String(Math.floor(t/3)*3+2).padStart(2);hist[k]=(hist[k]||0)+1;}
  rep[name]={median:median(turns),mean:turns.reduce((a,b)=>a+b,0)/N,bustRate:busts/N,hist,piece,early,ticks,maxFall};
}
const ms=Date.now()-t0;
console.log(`Balance-Bericht Gierturm · ${N} Tages-Seeds je Bot · ${(ms/1000).toFixed(1)} s`);
for(const[name,r]of Object.entries(rep)){
  console.log(`\n${name}: Median ${r.median} überstandene Züge, Mittel ${r.mean.toFixed(2)}, Bust-Quote ${pct(r.bustRate*N,N)}, längster Fall ${r.maxFall} Ticks`);
  console.log('  Verteilung: '+Object.keys(r.hist).sort().map(k=>`${k}: ${r.hist[k]}`).join(' · '));
  console.log('  Bust-Quote pro Teil (Teil fiel selbst): '+R.pieces.filter(p=>r.piece[p.id]).map(p=>`${p.id} ${r.piece[p.id].busts}/${r.piece[p.id].drops}`).join(' · '));
}
let fail=0;const ok=(c,m)=>{if(!c)fail++;console.log(`${c?'ok ':'BAD'} ${m}`);};
console.log('');
const S=rep.sorgfaeltig,G=rep.gierig,L=rep.schlampig;
ok(S.median>=12&&S.median<=20,`sorgfaeltig: Median ${S.median} (Soll 12–20)`);
ok(G.median>=6&&G.median<=12,`gierig: Median ${G.median} (Soll 6–12)`);
ok(L.median<=5,`schlampig: Median ${L.median} (Soll ≤ 5)`);
const worst=Object.entries(S.early).map(([id,q])=>[id,q.busts/q.drops,q]).sort((a,b)=>b[1]-a[1])[0]||['—',0,{busts:0,drops:0}];
ok(worst[1]<=0.6,`sorgfaeltig, Züge 1–5: höchste Bust-Quote eines Teils ${worst[0]} ${worst[2].busts}/${worst[2].drops} = ${pct(worst[2].busts,worst[2].drops)} (Soll ≤ 60 %)`);
ok(Math.max(S.maxFall,G.maxFall,L.maxFall)<=R.calm.maxTicks,`kein Zug braucht mehr als ${R.calm.maxTicks} Ticks bis zur Ruhe (längster: ${Math.max(S.maxFall,G.maxFall,L.maxFall)})`);
// ── Shop (B3b-2): Messwert M für die Preise und Wirkung der Hilfen ──
{
  const t1=Date.now();
  const banks=[];for(let d=1;d<=N;d++){const r=B.playSeed('sorgfaeltig',K.dailySeed(d),{maxPieces:8});banks.push(r.state==='bust'?0:r.pot);}
  const M=median(banks);
  console.log(`\nShop · M = Median-Bank sorgfaeltig nach Zug 8 = ${M} (${banks.filter(b=>!b).length} Busts vor Zug 8)`);
  for(const name of ['sorgfaeltig','gierig','schlampig']){
    const base=rep[name].median;
    for(const h of Object.keys(R.helpers)){
      const t=[];let welds=0,used=0;
      for(let d=1;d<=N;d++){const r=B.playSeed(name,K.dailySeed(d),{helper:h});t.push(r.settled);welds+=r.welds;if(r.rerolled)used++;}
      const m=median(t),gain=(m-base)/base;
      const extra=h==='glue'?`, ${welds} Schweißstellen`:h==='reroll'?`, ${used}× neu gewürfelt`:'';
      console.log(`  ${name} mit ${h}: Median ${m} (ohne ${base}, ${gain>=0?'+':''}${(gain*100).toFixed(0)} %${extra})`);
      if(name==='sorgfaeltig')ok(gain<=0.30,`G3b ${h}: Median der Züge sorgfaeltig +${(gain*100).toFixed(0)} % (Soll ≤ 30 %)`);
    }
  }
  const P=R.helpers,L=R.looks;
  const priced=[...Object.values(P).map(x=>x.price),...L.sets.slice(1).map(x=>x.price),...L.backgrounds.slice(1).map(x=>x.price),L.gold.price];
  ok(priced.every(p=>p>0),'G3b alle Preise gesetzt');
  ok(Object.values(P).every(x=>x.price>=0.5*M&&x.price<=1.5*M),`G3b Hilfen kosten etwa 1 × M (${Object.values(P).map(x=>x.price).join(', ')})`);
  ok([...L.sets.slice(1),...L.backgrounds.slice(1),L.gold].every(x=>x.price>=3*M*0.9&&x.price<=10*M*1.1),`G3b Aussehen kostet 3–10 × M (${[...L.sets.slice(1),...L.backgrounds.slice(1),L.gold].map(x=>x.price).join(', ')})`);
  console.log(`  Shop-Messung ${((Date.now()-t1)/1000).toFixed(1)} s`);
}
console.log(fail?`FAILED (${fail})`:'ALL OK');process.exit(fail?1:0);
