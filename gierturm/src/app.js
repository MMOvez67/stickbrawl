// Gierturm – Oberfläche: Schleife mit festen 60 Ticks, Eingaben (Maus, Tastatur, Touch), Karten, BANK, DROP,
// Bust- und Bank-Moment, Ergebnis-Feld. Zufall nur für neue Übungs-Seeds.
(function(root){
'use strict';
const {kern:K,regeln:R,ansicht:A,ton:T,bot:B}=root.GT;
const $=id=>document.getElementById(id);
const cv=$('gc'),ctx=cv.getContext('2d');
const TICK=1/R.world.hz,SLOW=0.35,SLOW_SECS=1.5;

let run=null,view=null,ui=null,acc=0,lastT=0,slow=0,resTimer=0,bot=null,impact=0;

// ── Speicherstand (PLAN B2b-1): Tresor, Bestwert, Partien ─────────────────
const SAVE_KEY='greedTower.v1';
const save={vault:0,best:0,runs:0};
try{const d=JSON.parse(root.localStorage.getItem(SAVE_KEY)||'{}');for(const k of Object.keys(save))if(Number.isFinite(d[k])&&d[k]>=0)save[k]=Math.floor(d[k]);}catch(e){}
const persist=()=>{try{root.localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}};
let shownVault=save.vault,vaultFrom=save.vault,vaultT=1;
const showStats=()=>{$('vault').textContent=K.fmt(shownVault);$('best').textContent=save.best>0?K.fmt(save.best):'—';};
const stats={frames:0,sum:0,max:0};

const randomSeed=()=>{try{return root.crypto.getRandomValues(new Uint32Array(1))[0];}catch(e){return(Date.now()*2654435761)>>>0;}};
const clampX=x=>Math.max(R.world.aimMin,Math.min(R.world.aimMax,x));

function newRun(seed){
  run=K.createRun(seed==null?randomSeed():seed);
  view=A.createView();
  ui={aimX:0,aimRot:0,wobble:0,banner:null,peak:0,shownPot:null,best:save.best};
  acc=0;slow=0;resTimer=0;impact=0;
  run.world.on('post-solve',(c,imp)=>{const n=imp.normalImpulses;for(let i=0;i<n.length;i++)if(n[i]>impact)impact=n[i];});
  $('mode').textContent='PRACTICE';
  render();
}

// ── Eingaben ───────────────────────────────────────────────────────────────
function pick(i){if(K.input(run,{type:'pick',i})){T.card();ui.aimRot=B.flattest(run.current);ui.aimX=clampX(K.topCenter(run));render();}}
function drop(){if(K.input(run,{type:'drop',x:clampX(ui.aimX),rot:ui.aimRot})){T.drop();render();}}
function bank(){if(K.input(run,{type:'bank'}))onEnd();}
function nudge(d){if(run.state==='aim'){ui.aimX=clampX(ui.aimX+d);T.move();}}
function rotate(){if(run.state==='aim'){ui.aimRot=(ui.aimRot+1)%4;T.move();}}

const human=fn=>(...a)=>{T.unlock();if(!bot)fn(...a);};
$('card0').onclick=human(()=>pick(0));$('card1').onclick=human(()=>pick(1));
$('bank').onclick=human(bank);$('drop').onclick=human(drop);$('rot').onclick=human(rotate);
$('left').onclick=human(()=>nudge(-0.1));$('right').onclick=human(()=>nudge(0.1));
$('newRun').onclick=()=>{T.unlock();bot=null;newRun();};
const setMuteIcon=()=>{$('mute').innerHTML=T.muted?A.ICON.soundOff:A.ICON.soundOn;};
$('mute').onclick=()=>{T.setMuted(!T.muted);setMuteIcon();};
setMuteIcon();$('left').innerHTML=A.ICON.left;$('right').innerHTML=A.ICON.right;$('rot').innerHTML=A.ICON.rotate+'<span>ROTATE</span>';

let dragging=false;
const aimFromPointer=e=>{const r=cv.getBoundingClientRect();ui.aimX=clampX(A.toWorldX(view,(e.clientX-r.left)/r.width*A.W));};
cv.addEventListener('pointerdown',e=>{T.unlock();if(bot||run.state!=='aim')return;dragging=true;cv.setPointerCapture(e.pointerId);aimFromPointer(e);});
cv.addEventListener('pointermove',e=>{if(bot||run.state!=='aim')return;if(e.pointerType==='mouse'||dragging)aimFromPointer(e);});
cv.addEventListener('pointerup',()=>{dragging=false;});cv.addEventListener('pointercancel',()=>{dragging=false;});

root.addEventListener('keydown',e=>{
  if(bot||e.repeat&&!['ArrowLeft','ArrowRight'].includes(e.key))return;
  const k=e.key;T.unlock();
  if(k==='ArrowLeft'){nudge(e.shiftKey?-0.5:-0.1);e.preventDefault();}
  else if(k==='ArrowRight'){nudge(e.shiftKey?0.5:0.1);e.preventDefault();}
  else if(k==='r'||k==='R'||k==='ArrowUp'){rotate();e.preventDefault();}
  else if(k===' '||k==='Enter'){if(run.state==='aim'){drop();e.preventDefault();}else if(run.state==='bust'||run.state==='banked'){if(!$('p-res').hidden){newRun();e.preventDefault();}}}
  else if(k==='b'||k==='B')bank();
  else if(k==='1')pick(0);else if(k==='2')pick(1);
});

// ── Oberfläche ─────────────────────────────────────────────────────────────
function cardHTML(id){
  const p=K.PIECE[id];
  return `<span class="band">${R.tiers[p.tier]}</span>${A.svgIcon(id)}<span class="nm">${p.name}</span><span class="fx">×${p.factor.toFixed(2)}</span><span class="to">pot becomes ${K.fmt(K.grow(run.pot,id))}</span>`;
}
function show(panel){for(const p of ['p-offer','p-aim','p-fall','p-res'])$(p).hidden=p!==panel;}
function render(){
  const s=run.state;
  if(s==='offer'){
    show('p-offer');
    run.offer.forEach((id,i)=>{const b=$('card'+i);b.className='card '+K.PIECE[id].tier;b.innerHTML=cardHTML(id);b.dataset.piece=id;});
    const b=$('bank'),hot=run.turn>1&&save.best>0&&run.pot>save.best;b.disabled=run.turn<=1;b.classList.toggle('hot',hot);
    b.textContent=run.turn<=1?'BANK (after the first piece)':(hot?'NEW BEST – BANK ':'BANK ')+K.fmt(run.pot);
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
  show('p-res');
}
function onEnd(){
  const r=K.result(run);
  if(!bot){
    save.runs++;
    if(!r.bust){vaultFrom=shownVault;save.vault+=r.banked;vaultT=0;if(r.banked>save.best)save.best=r.banked;}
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
  if(impact>40)view.shake=Math.min(1,view.shake+0.4);
  if(before!==run.state){
    if(run.state==='offer'&&before==='fall')T.settle();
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
  A.update(view,run,ui,dt);A.draw(ctx,run,view,ui);
  const ms=performance.now()-t0;stats.frames++;stats.sum+=ms;stats.max=Math.max(stats.max,ms);
  requestAnimationFrame(frame);
}

root.GT.test={
  get run(){return run;},
  newRun,
  playBot(name,seed,{speed=6,delay=10,maxPieces=R.bot.maxPieces}={}){newRun(seed);bot={name,speed,delay,wait:delay,maxPieces};},
  get botActive(){return!!bot;},
  save(){return{...save};},
  // Partie mit den Entscheidungen des schlampig-Bots, aber als Mensch gezählt (für den Tresor-Test)
  humanBust(seed){
    bot=null;newRun(seed);let n=0;
    while(run.state!=='bust'&&run.state!=='banked'&&n++<20000){
      if(run.state==='offer'||run.state==='aim'){const ev=B.decide(run,'schlampig');if(ev&&ev.type==='pick')pick(ev.i);else if(ev&&ev.type==='drop'){ui.aimX=ev.x;ui.aimRot=ev.rot;drop();}else if(ev&&ev.type==='bank')bank();else tick();}
      else tick();
    }
    return{bust:run.state==='bust',save:{...save}};
  },
  state(){return{state:run.state,settled:run.settled,pot:run.pot,turn:run.turn,result:K.result(run),panel:['p-offer','p-aim','p-fall','p-res'].find(p=>!$(p).hidden)};},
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
newRun();
requestAnimationFrame(frame);
})(window);
