// Gierturm – Oberfläche: Schleife mit festen 60 Ticks, Eingaben (Maus, Tastatur, Touch), Karten, BANK, DROP,
// Bust- und Bank-Moment, Ergebnis-Feld, Tagespartie (B3), Teilen, Clip. Zufall nur für neue Übungs-Seeds.
(function(root){
'use strict';
const {kern:K,regeln:R,ansicht:A,ton:T,bot:B,clip:CL}=root.GT;
const $=id=>document.getElementById(id);
const cv=$('gc'),ctx=cv.getContext('2d');
const TICK=1/R.world.hz,SLOW=0.35,SLOW_SECS=1.5;

let run=null,view=null,ui=null,acc=0,lastT=0,slow=0,resTimer=0,bot=null,impact=0;
let mode='practice',day=0,savedHash=null,restoredHash=null,clipBusy=false,shopOpen=false;
// Uhr: Tests können sie über window.GT_NOW stellen (G3: nächster Tag, Serie)
const now=()=>typeof root.GT_NOW==='function'?root.GT_NOW():Date.now();

// ── Speicherstand (PLAN B2b-1): Tresor, Bestwert, Partien ─────────────────
const SAVE_KEY='greedTower.v1';
// B3-1: dazu Partien mit Bust, Serie, letzter Tag; daily = laufende oder beendete Tagespartie {day, log, tick, done, endTick}
const save={vault:0,best:0,runs:0,busts:0,streak:0,lastDay:0,intro:0,daily:null,
  owned:{sets:['standard'],bgs:['day'],gold:false},look:{set:'standard',bg:'day',gold:false}};   // B3b: Shop
const LK=R.looks,setIds=LK.sets.map(x=>x.id),bgIds=LK.backgrounds.map(x=>x.id);
const validDaily=d=>d&&Number.isInteger(d.day)&&Array.isArray(d.log)&&Number.isInteger(d.tick)&&d.log.every(e=>e&&Number.isInteger(e.tick)&&typeof e.type==='string');
try{const d=JSON.parse(root.localStorage.getItem(SAVE_KEY)||'{}');for(const k of Object.keys(save))if(k!=='daily'&&Number.isFinite(d[k])&&d[k]>=0)save[k]=Math.floor(d[k]);if(validDaily(d.daily))save.daily=d.daily;
  const o=d.owned||{},l=d.look||{};
  if(Array.isArray(o.sets))save.owned.sets=[...new Set(['standard',...o.sets.filter(x=>setIds.includes(x))])];
  if(Array.isArray(o.bgs))save.owned.bgs=[...new Set(['day',...o.bgs.filter(x=>bgIds.includes(x))])];
  save.owned.gold=o.gold===true;
  if(save.owned.sets.includes(l.set))save.look.set=l.set;if(save.owned.bgs.includes(l.bg))save.look.bg=l.bg;save.look.gold=save.owned.gold&&l.gold===true;
}catch(e){}
const persist=()=>{try{root.localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}};
let shownVault=save.vault,vaultFrom=save.vault,vaultT=1;
const showStats=()=>{$('vault').textContent=K.fmt(shownVault);$('best').textContent=save.best>0?K.fmt(save.best):'—';};
const stats={frames:0,sum:0,max:0};

const randomSeed=()=>{try{return root.crypto.getRandomValues(new Uint32Array(1))[0];}catch(e){return(Date.now()*2654435761)>>>0;}};
const clampX=x=>Math.max(R.world.aimMin,Math.min(R.world.aimMax,x));

function setRun(r,m){
  run=r;mode=m;
  view=A.createView();
  ui={aimX:K.topCenter(run),aimRot:run.current?B.flattest(run.current):0,wobble:0,banner:null,peak:K.towerTop(run),shownPot:null,best:save.best,look:save.look};shopOpen=false;
  acc=0;slow=0;resTimer=0;impact=0;
  run.world.on('post-solve',(c,imp)=>{const n=imp.normalImpulses;for(let i=0;i<n.length;i++)if(n[i]>impact)impact=n[i];});
  $('mode').textContent=mode==='daily'?`DAILY #${day}`:'PRACTICE';
  $('clipDl').hidden=true;$('clip').disabled=!CL.supported();$('clip').textContent='SAVE CLIP 9:16';
  for(let i=0;i<120;i++)A.update(view,run,ui,1/60);
  render();
}
// Üben: beliebig viele Partien, Seed zufällig oder aus ?p=
function newRun(seed){setRun(K.createRun(seed==null?randomSeed():seed),'practice');}
// Täglich (B3-1/B3-2): dieselben Karten für alle; eine laufende Partie wird aus dem Protokoll wiederhergestellt,
// eine beendete nur angezeigt (keine zweite zählende Partie)
function startDaily(){
  day=K.dayNumber(now());const seed=K.dailySeed(day),d=save.daily;
  if(d&&d.day===day&&d.log.length){
    let r;
    try{r=K.replay(seed,d.log,d.done&&d.endTick!=null?d.endTick:d.tick,{daily:true});}catch(e){r=null;}
    if(r){restoredHash=K.hash(r);setRun(r,'daily');if(r.state==='bust'||r.state==='banked'){resTimer=0;render();}return;}
  }
  save.daily={day,log:[],tick:0,done:false,endTick:null};persist();
  restoredHash=null;setRun(K.createRun(seed,{daily:true}),'daily');
}
const dailyDone=()=>!!(save.daily&&save.daily.day===K.dayNumber(now())&&save.daily.done);
function saveDaily(){
  if(mode!=='daily'||bot||!save.daily||save.daily.day!==day)return;
  const d=save.daily;d.log=run.log.map(e=>({...e}));d.tick=run.tick;
  if(run.state==='bust'||run.state==='banked'){d.done=true;d.endTick=run.endTick;}
  savedHash=K.hash(run);persist();
}

// ── Eingaben ───────────────────────────────────────────────────────────────
function pick(i){if(K.input(run,{type:'pick',i})){saveDaily();T.card();ui.aimRot=B.flattest(run.current);ui.aimX=clampX(K.topCenter(run));render();}}
function drop(){if(K.input(run,{type:'drop',x:clampX(ui.aimX),rot:ui.aimRot})){saveDaily();T.drop();render();}}
function bank(){if(K.input(run,{type:'bank'}))onEnd();}
function nudge(d){if(run.state==='aim'){ui.aimX=clampX(ui.aimX+d);T.move();}}
function rotate(){if(run.state==='aim'){ui.aimRot=(ui.aimRot+1)%4;T.move();}}

const human=fn=>(...a)=>{T.unlock();if(!bot)fn(...a);};
$('card0').onclick=human(()=>pick(0));$('card1').onclick=human(()=>pick(1));
$('bank').onclick=human(bank);$('drop').onclick=human(drop);$('rot').onclick=human(rotate);
$('left').onclick=human(()=>nudge(-0.1));$('right').onclick=human(()=>nudge(0.1));
$('newRun').onclick=()=>{T.unlock();bot=null;newRun();};
$('toDaily').onclick=()=>{T.unlock();bot=null;startDaily();};
$('mode').onclick=()=>{T.unlock();bot=null;if(mode==='daily')newRun();else startDaily();};
const label=()=>mode==='daily'?`#${day}`:`practice ${run.seed}`;
const shareText=()=>K.shareText(label(),K.result(run));
$('share').onclick=async()=>{
  const t=shareText(),b=$('share');
  try{await root.navigator.clipboard.writeText(t);b.textContent='COPIED';}catch(e){root.prompt('Copy your result:',t);}
  setTimeout(()=>{b.textContent='SHARE RESULT';},1500);
};
function makeClip(){
  if(clipBusy||!CL.supported())return Promise.resolve(null);
  T.unlock();clipBusy=true;const b=$('clip');b.disabled=true;b.textContent='RECORDING…';$('clipDl').hidden=true;
  const r=run,lab=label();
  return CL.record({seed:r.seed,log:r.log,endTick:r.endTick,look:{...save.look},sub:mode==='daily'?`Daily #${day} · stack or bank`:'Practice · stack or bank'}).then(out=>{
    clipBusy=false;b.disabled=false;b.textContent='SAVE CLIP 9:16';
    if(!out.blob||run!==r)return null;
    const a=$('clipDl');if(a.href&&a.href.startsWith('blob:'))URL.revokeObjectURL(a.href);
    a.href=URL.createObjectURL(out.blob);a.download=`greed-tower-${lab.replace(/\W+/g,'-')}.webm`;a.hidden=false;
    return{url:a.href,size:out.blob.size,frames:out.frames,seconds:out.seconds,mime:out.mime};
  });
}
$('clip').onclick=()=>{makeClip();};

// ── Shop (B3b): Tresor kauft Aussehen (für immer) und Hilfen (pro Partie, nur Üben) ──
const priceOf=(kind,id)=>kind==='set'?LK.sets.find(x=>x.id===id).price:kind==='bg'?LK.backgrounds.find(x=>x.id===id).price:LK.gold.price;
const owns=(kind,id)=>kind==='set'?save.owned.sets.includes(id):kind==='bg'?save.owned.bgs.includes(id):save.owned.gold;
const pay=n=>{if(!(n>=0)||save.vault<n)return false;save.vault-=n;shownVault=save.vault;vaultT=1;showStats();return true;};
function selectLook(kind,id){
  if(!owns(kind,id))return false;
  if(kind==='set')save.look.set=id;else if(kind==='bg')save.look.bg=id;else save.look.gold=!save.look.gold;
  persist();renderShop();return true;
}
function buyLook(kind,id){
  if(owns(kind,id))return selectLook(kind,id);
  if(!pay(priceOf(kind,id)))return false;
  if(kind==='set')save.owned.sets.push(id);else if(kind==='bg')save.owned.bgs.push(id);else save.owned.gold=true;
  T.bank();persist();selectLook(kind,id);
  if(kind==='gold'&&!save.look.gold)selectLook('gold');
  return true;
}
// Hilfe: neue Übungspartie, die Hilfe ist die erste Eingabe in Tick 0
function startWithHelper(id){
  const h=R.helpers[id];if(!h||bot)return false;
  if(save.vault<h.price)return false;
  pay(h.price);persist();
  newRun();
  if(!K.input(run,{type:'helper',id})){save.vault+=h.price;persist();showStats();return false;}
  T.card();render();return true;
}
const shopRow=(label,sub,btn,act,dis,cls='')=>`<div class="shoprow"><div><b>${label}</b>${sub?`<span>${sub}</span>`:''}</div><button class="${cls}" data-act="${act}"${dis?' disabled':''}>${btn}</button></div>`;
function lookRow(kind,x){
  const own=owns(kind,x.id),inUse=kind==='set'?save.look.set===x.id:kind==='bg'?save.look.bg===x.id:save.look.gold;
  if(own)return shopRow(x.name,'',kind==='gold'?(inUse?'ON':'OFF'):(inUse?'IN USE':'USE'),`look:${kind}:${x.id}`,kind!=='gold'&&inUse,inUse?'on':'');
  const miss=x.price-save.vault;
  return shopRow(x.name,miss>0?`need ${K.fmt(miss)} more`:'',`BUY ${K.fmt(x.price)}`,`buy:${kind}:${x.id}`,miss>0,'gold');
}
function renderShop(){
  if(!shopOpen)return;
  $('shopVault').textContent=K.fmt(save.vault);
  $('shopLooks').innerHTML='<h3>Pieces</h3>'+LK.sets.map(x=>lookRow('set',x)).join('')+'<h3>Background</h3>'+LK.backgrounds.map(x=>lookRow('bg',x)).join('')+'<h3>Platform</h3>'+lookRow('gold',{id:'gold',...LK.gold});
  $('shopHelpers').innerHTML='<h3>Helpers · practice only · one per run</h3>'+Object.entries(R.helpers).map(([id,h])=>{
    const miss=h.price-save.vault;return shopRow(h.name,miss>0?`${h.text} Need ${K.fmt(miss)} more.`:h.text,`PLAY WITH IT ${K.fmt(h.price)}`,`helper:${id}`,miss>0||!!bot,'gold');}).join('');
}
function openShop(){shopOpen=true;renderShop();show('p-shop');}
$('shopBtn').onclick=()=>{T.unlock();openShop();};$('shopBtn2').onclick=()=>{T.unlock();openShop();};
$('shopBack').onclick=()=>{shopOpen=false;render();};
$('p-shop').addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;T.unlock();
  const [a,k,id]=b.dataset.act.split(':');
  if(a==='look')selectLook(k,id);else if(a==='buy')buyLook(k,id);else if(a==='helper')startWithHelper(k);
});
$('reroll').onclick=human(()=>{if(K.input(run,{type:'reroll'})){T.card();render();}});
const setMuteIcon=()=>{$('mute').innerHTML=T.muted?A.ICON.soundOff:A.ICON.soundOn;};
$('mute').onclick=()=>{T.setMuted(!T.muted);setMuteIcon();};
setMuteIcon();$('left').innerHTML=A.ICON.left;$('right').innerHTML=A.ICON.right;$('rot').innerHTML=A.ICON.rotate+'<span>ROTATE</span>';

let dragging=false;
const aimFromPointer=e=>{const r=cv.getBoundingClientRect();ui.aimX=clampX(A.toWorldX(view,(e.clientX-r.left)/r.width*A.W));};
cv.addEventListener('pointerdown',e=>{T.unlock();if(bot||run.state!=='aim')return;dragging=true;cv.setPointerCapture(e.pointerId);aimFromPointer(e);});
cv.addEventListener('pointermove',e=>{if(bot||run.state!=='aim')return;if(e.pointerType==='mouse'||dragging)aimFromPointer(e);});
cv.addEventListener('pointerup',()=>{dragging=false;});cv.addEventListener('pointercancel',()=>{dragging=false;});

root.addEventListener('keydown',e=>{
  if(!$('intro').hidden)return;
  if(bot||e.repeat&&!['ArrowLeft','ArrowRight'].includes(e.key))return;
  const k=e.key;T.unlock();
  if(k==='ArrowLeft'){nudge(e.shiftKey?-0.5:-0.1);e.preventDefault();}
  else if(k==='ArrowRight'){nudge(e.shiftKey?0.5:0.1);e.preventDefault();}
  else if(k==='r'||k==='R'||k==='ArrowUp'){rotate();e.preventDefault();}
  else if(k===' '||k==='Enter'){if(run.state==='aim'){drop();e.preventDefault();}else if(run.state==='bust'||run.state==='banked'){if(!$('p-res').hidden&&e.target===document.body){newRun();e.preventDefault();}}}
  else if(k==='b'||k==='B')bank();
  else if(k==='1')pick(0);else if(k==='2')pick(1);
});

// ── Oberfläche ─────────────────────────────────────────────────────────────
function cardHTML(id){
  const p=K.PIECE[id];
  return `<span class="band">${R.tiers[p.tier]}</span>${A.svgIcon(id)}<span class="nm">${p.name}</span><span class="fx">×${p.factor.toFixed(2)}</span><span class="to">pot becomes ${K.fmt(K.grow(run.pot,id))}</span>`;
}
function show(panel){for(const p of ['p-offer','p-aim','p-fall','p-res','p-shop'])$(p).hidden=p!==panel;}
function render(){
  const s=run.state;
  if(shopOpen){renderShop();show('p-shop');return;}
  if(s==='offer'){
    show('p-offer');
    run.offer.forEach((id,i)=>{const b=$('card'+i);b.className='card '+K.PIECE[id].tier;b.innerHTML=cardHTML(id);b.dataset.piece=id;});
    const b=$('bank'),hot=run.turn>1&&save.best>0&&run.pot>save.best;b.disabled=run.turn<=1;b.classList.toggle('hot',hot);
    b.textContent=run.turn<=1?'BANK (after the first piece)':(hot?'NEW BEST – BANK ':'BANK ')+K.fmt(run.pot);
    $('shopBtn').hidden=!(run.turn===1&&!run.helper);
    $('reroll').hidden=!(run.helper==='reroll'&&!run.rerolled);
    const hl=$('helperTag');hl.hidden=!run.helper;if(run.helper)hl.textContent='HELPER: '+R.helpers[run.helper].name+(run.helper==='glue'&&run.welds?' · USED':'');
  }else if(s==='aim')show('p-aim');
  else if(s==='fall'){$('fallMsg').textContent='Falling…';$('fallHint').hidden=false;show('p-fall');}
  else if(resTimer<=0)showResult();
  else{$('fallMsg').textContent=s==='bust'?'BUST':'BANKED';$('fallHint').hidden=true;show('p-fall');}
}
function showResult(){
  const r=K.result(run);
  $('resTitle').textContent=r.bust?`BUST · lost ${K.fmt(r.lost)}`:`BANKED ${K.fmt(r.banked)}`;
  $('resTitle').style.color=r.bust?'var(--crazy)':'var(--good)';
  $('resMsg').textContent=`${r.pieces} piece${r.pieces===1?'':'s'} stacked`;
  $('resMsg').dataset.pieces=r.pieces;$('resTitle').dataset.amount=r.bust?r.lost:r.banked;
  $('resVault').textContent=r.bust?`Vault is safe: ${K.fmt(save.vault)}`:`Vault +${K.fmt(r.banked)} = ${K.fmt(save.vault)}`;
  const rate=save.runs?Math.round(save.busts/save.runs*100):0;
  $('resStats').textContent=`Streak ${save.streak} · ${save.runs} run${save.runs===1?'':'s'} · ${rate}% bust`;
  $('newRun').textContent=mode==='daily'?'PRACTICE RUN':'NEW RUN';
  const td=$('toDaily');td.hidden=mode==='daily';
  if(mode!=='daily'){const n=K.dayNumber(now());td.textContent=dailyDone()?`TODAY #${n}: RESULT`:`PLAY TODAY #${n}`;}
  show('p-res');
}
function onEnd(){
  const r=K.result(run);
  if(!bot){
    save.runs++;if(r.bust)save.busts++;
    if(!r.bust){vaultFrom=shownVault;save.vault+=r.banked;vaultT=0;if(r.banked>save.best)save.best=r.banked;}
    if(mode==='daily'&&save.daily&&save.daily.day===day){
      // Serie: Tage in Folge mit beendeter Tagespartie
      save.streak=save.lastDay===day-1?save.streak+1:save.lastDay===day?save.streak:1;save.lastDay=day;
      saveDaily();
    }
    persist();showStats();
  }
  if(r.bust){slow=SLOW_SECS;resTimer=SLOW_SECS+0.3;ui.banner={big:'BUST',small:'lost '+K.fmt(r.lost),col:A.COL.crazy};T.bust();view.shake=1;}
  else{resTimer=0.6;ui.banner={big:'BANKED',small:K.fmt(r.banked),col:A.COL.good};A.confetti(view);T.bank();}
  render();
}

// ── Bot durch die Oberfläche (Test-Schnittstelle) ──────────────────────────
function botAct(){
  if(!bot||bot.wait-->0)return;
  if(run.state==='offer'&&run.settled>=bot.maxPieces){bot=null;return;}
  const ev=B.decide(run,bot.name);if(!ev)return;
  if(ev.type==='pick')pick(ev.i);else{ui.aimX=ev.x;ui.aimRot=ev.rot;drop();}
  bot.wait=bot.delay;
}

// ── Schleife ───────────────────────────────────────────────────────────────
function tick(){
  botAct();
  const before=run.state;
  impact=0;K.step(run);
  let w=0;for(const pc of run.pieces){const b=pc.body;w=Math.max(w,b.getLinearVelocity().length()+Math.abs(b.getAngularVelocity())*R.calm.angW);}
  ui.wobble=run.state==='fall'?w:ui.wobble*0.95;
  ui.peak=Math.max(ui.peak,K.towerTop(run));
  if(impact>2)T.impact(Math.min(1,impact/25));
  if(impact>4&&run.state==='fall'&&run.pieces.length){const pc=run.pieces[run.pieces.length-1],p=pc.body.getPosition();A.puff(view,p.x,p.y-K.bbox(pc.id,pc.rot).h/2,Math.min(1,impact/40));}
  if(impact>40)view.shake=Math.min(1,view.shake+0.4);
  if(before!==run.state){
    if(run.state==='offer'&&before==='fall'){T.settle();saveDaily();}
    if(run.state==='bust')onEnd();else render();
  }
}
function frame(t){
  const t0=performance.now();
  const dt=Math.min(0.1,lastT?(t-lastT)/1000:0);lastT=t;
  const speed=bot?bot.speed:1;
  acc+=dt*(slow>0?SLOW:1)*speed;
  if(slow>0)slow-=dt;
  let n=0;while(acc>=TICK&&n<240){tick();acc-=TICK;n++;}
  if(resTimer>0){resTimer-=dt;if(resTimer<=0)render();}
  if(vaultT<1){vaultT=Math.min(1,vaultT+dt/1.2);shownVault=Math.round(vaultFrom+(save.vault-vaultFrom)*(1-Math.pow(1-vaultT,3)));showStats();}
  // Pot zählt hoch (B4-2)
  if(ui.shownPot==null||ui.shownPot>run.pot)ui.shownPot=run.pot;
  else if(ui.shownPot<run.pot)ui.shownPot=Math.min(run.pot,Math.ceil(ui.shownPot+Math.max(1,(run.pot-ui.shownPot)*Math.min(1,dt*7))));
  A.update(view,run,ui,dt);A.draw(ctx,run,view,ui);
  const ms=performance.now()-t0;stats.frames++;stats.sum+=ms;stats.max=Math.max(stats.max,ms);
  requestAnimationFrame(frame);
}

root.GT.test={
  get run(){return run;},
  newRun,
  playBot(name,seed,{speed=6,delay=10,maxPieces=R.bot.maxPieces}={}){newRun(seed);bot={name,speed,delay,wait:delay,maxPieces};},
  startDaily,newRun,makeClip,shareText,
  get mode(){return mode;},get day(){return day;},
  hashes(){return{saved:savedHash,restored:restoredHash,now:K.hash(run)};},
  // Entscheidungen eines Bots, aber als Mensch gezählt; bis maxPieces Teile stehen, dann BANK (bank:true) oder weiter
  humanPlay(name,{maxPieces=99,doBank=true}={}){
    bot=null;let n=0;
    while(run.state!=='bust'&&run.state!=='banked'&&n++<40000){
      if(run.state==='offer'&&run.settled>=maxPieces){if(doBank&&run.turn>1){bank();break;}return K.result(run);}
      if(run.state==='offer'||run.state==='aim'){const ev=B.decide(run,name);if(ev&&ev.type==='pick')pick(ev.i);else if(ev&&ev.type==='drop'){ui.aimX=ev.x;ui.aimRot=ev.rot;drop();}else if(ev&&ev.type==='bank')bank();else tick();}
      else tick();
    }
    return{state:run.state,result:K.result(run),save:JSON.parse(JSON.stringify(save))};
  },
  get botActive(){return!!bot;},
  save(){return JSON.parse(JSON.stringify(save));},
  // Partie mit den Entscheidungen des schlampig-Bots, aber als Mensch gezählt (für den Tresor-Test)
  humanBust(seed){
    bot=null;newRun(seed);let n=0;
    while(run.state!=='bust'&&run.state!=='banked'&&n++<20000){
      if(run.state==='offer'||run.state==='aim'){const ev=B.decide(run,'schlampig');if(ev&&ev.type==='pick')pick(ev.i);else if(ev&&ev.type==='drop'){ui.aimX=ev.x;ui.aimRot=ev.rot;drop();}else if(ev&&ev.type==='bank')bank();else tick();}
      else tick();
    }
    return{bust:run.state==='bust',save:{...save}};
  },
  state(){return{state:run.state,settled:run.settled,pot:run.pot,turn:run.turn,helper:run.helper,platformW:run.platformW,result:K.result(run),panel:['p-offer','p-aim','p-fall','p-res','p-shop'].find(p=>!$(p).hidden)};},
  buyLook,selectLook,startWithHelper,openShop,
  addVault(n){save.vault+=n;shownVault=save.vault;persist();showStats();renderShop();},
  setLook(l){Object.assign(save.look,l);},
  dustCount(){return view.fx.filter(q=>q.dust).length;},shownPot(){return ui.shownPot;},
  dismissIntro(){save.intro=1;persist();$('intro').hidden=true;},
  // Turm aus n Ziegeln direkt im Kern bauen (für die Bildzeit-Messung)
  stress(n,seed=1){
    newRun(seed);
    while(run.pieces.length<n&&run.state!=='bust'){
      if(run.state==='offer'){run.offer=['brick','plank'];K.input(run,{type:'pick',i:0});}
      else if(run.state==='aim')K.input(run,{type:'drop',x:K.topCenter(run),rot:0});
      else K.step(run);
    }
    while(run.state==='fall')K.step(run);
    render();return run.pieces.length;
  },
  resetStats(){stats.frames=0;stats.sum=0;stats.max=0;},
  frameStats(){return{frames:stats.frames,meanMs:stats.frames?stats.sum/stats.frames:0,maxMs:stats.max};},
};

showStats();
// Einführung beim ersten Start (B4-3)
if(!save.intro)$('intro').hidden=false;
$('introGo').onclick=()=>{T.unlock();save.intro=1;persist();$('intro').hidden=true;};
$('obLink').href=R.ONE_BULLET_URL;
// Start: ?p=<Seed> öffnet eine Übungspartie mit diesen Karten, sonst die Tagespartie
const pParam=(()=>{try{return new URLSearchParams(root.location.search).get('p');}catch(e){return null;}})();
if(pParam&&/^\d{1,10}$/.test(pParam)&&+pParam<2**32)newRun(+pParam);else startDaily();
requestAnimationFrame(frame);
})(window);
