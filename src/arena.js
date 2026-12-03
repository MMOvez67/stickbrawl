'use strict';
// ── STICK ARENA — "Who wins?" auto battler ────────────────────────────────
// Reuses the StickBrawl engine (player, weapons, projectiles, combat, maps).
// Fighters are AI controlled. Same seed + same matchup = same fight.

// Globals the engine reads
let players=[],wpns=[],wTimers=[],thrownWpns=[],explosions=[],grenades=[],blinkStrikes=[],stickyBombs=[];
let frame=0,slowmo=1;
const KB=[];
while(SPAWNS.length<32){SPAWNS.push({x:600,y:100});COLS.push('#888');NAMES.push('X');}

// ── SEEDED RANDOM ─────────────────────────────────────────────────────────
const mulberry32=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
let simRand=mulberry32(1);
const withSim=fn=>{const o=Math.random;Math.random=simRand;try{return fn();}finally{Math.random=o;}};
const hashStr=str=>{let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};

// ── CONTENT ───────────────────────────────────────────────────────────────
const TEAM_COL=['#e63946','#2f6fd6'];
const TEAM_NAME=['RED','BLUE'];
const WEAPONS={ // null = fists
  FISTS:{label:'FISTS',key:null},PISTOL:{label:'PISTOL',key:'PISTOL'},SWORD:{label:'SWORD',key:'SWORD'},
  SHOTGUN:{label:'SHOTGUN',key:'SHOTGUN'},GRENADE:{label:'GRENADE',key:'GRENADE'},BOUNCER:{label:'BOUNCER',key:'BOUNCER'},
  FLAME_FISTS:{label:'FLAME FISTS',key:'FLAME_FISTS'},ROCKET:{label:'ROCKET',key:'ROCKET'},SNIPER:{label:'SNIPER',key:'SNIPER'},
  THRUSTER:{label:'THRUSTER',key:'THRUSTER'},MINIGUN:{label:'MINIGUN',key:'MINIGUN'},BLINK_DAGGER:{label:'BLINK DAGGER',key:'BLINK_DAGGER'},
};
const MUTATORS={NONE:'NO MUTATOR',LOWGRAV:'LOW GRAVITY',LAVA:'LAVA RISING',KNOCK:'MEGA KNOCKBACK'};
const SHOP=[ // unlock prices in coins
  {id:'w:BOUNCER',price:80},{id:'w:FLAME_FISTS',price:80},{id:'w:ROCKET',price:120},{id:'w:SNIPER',price:120},
  {id:'w:THRUSTER',price:150},{id:'w:MINIGUN',price:200},{id:'w:BLINK_DAGGER',price:200},
  {id:'m:1',price:100},{id:'m:3',price:100},{id:'m:2',price:150},
  {id:'x:LOWGRAV',price:120},{id:'x:KNOCK',price:120},{id:'x:LAVA',price:150},
];
const FREE=['w:FISTS','w:PISTOL','w:SWORD','w:SHOTGUN','w:GRENADE','m:0','x:NONE'];
const PRESETS=[ // tuned with tests/balance: most duels land between 25 % and 75 %
  {a:{w:'SWORD',n:1,hp:10},b:{w:'PISTOL',n:3,hp:1},map:0,mut:'NONE'},
  {a:{w:'MINIGUN',n:1,hp:5},b:{w:'FISTS',n:10,hp:1},map:1,mut:'NONE'},
  {a:{w:'SNIPER',n:2,hp:1},b:{w:'SHOTGUN',n:5,hp:1},map:0,mut:'NONE'},
  {a:{w:'ROCKET',n:1,hp:5},b:{w:'SWORD',n:6,hp:1},map:3,mut:'NONE'},
  {a:{w:'GRENADE',n:5,hp:1},b:{w:'FLAME_FISTS',n:3,hp:1},map:1,mut:'NONE'},
  {a:{w:'BLINK_DAGGER',n:1,hp:5},b:{w:'PISTOL',n:3,hp:1},map:2,mut:'NONE'},
  {a:{w:'SNIPER',n:1,hp:3},b:{w:'FISTS',n:6,hp:1},map:2,mut:'NONE'},
  {a:{w:'FISTS',n:1,hp:7},b:{w:'FISTS',n:12,hp:1},map:0,mut:'NONE'},
  {a:{w:'SHOTGUN',n:4,hp:1},b:{w:'BOUNCER',n:3,hp:1},map:3,mut:'LOWGRAV'},
  {a:{w:'SHOTGUN',n:3,hp:1},b:{w:'SWORD',n:7,hp:1},map:2,mut:'LAVA'},
];
const teamLabel=t=>`${t.n} ${WEAPONS[t.w].label}${t.n>1&&!WEAPONS[t.w].label.endsWith('S')?'S':''}${t.hp>1?` (${t.hp}× HP)`:''}`;
const matchTitle=m=>`${teamLabel(m.a)} vs ${teamLabel(m.b)}`;
const matchKey=m=>JSON.stringify([m.a,m.b,m.map,m.mut]);

// AI tuning per weapon: preferred distance band, melee reach
const PREF={
  FISTS:{melee:true,reach:36,min:20},SWORD:{melee:true,reach:56,min:34},FLAME_FISTS:{melee:true,reach:38,min:22},
  PISTOL:{min:180,max:420},SHOTGUN:{min:60,max:190},ROCKET:{min:260,max:520},BOUNCER:{min:150,max:380},
  SNIPER:{min:340,max:800},MINIGUN:{min:160,max:380},GRENADE:{min:180,max:360,arc:.55},THRUSTER:{min:120,max:300,arc:.5},
  BLINK_DAGGER:{min:110,max:175},
};

// ── WORLD STATE ───────────────────────────────────────────────────────────
const INTRO=75,MAXT=5400,SUDDEN=2400,KO_HOLD=150;
let sim=null;

const groundAt=(x,y,maxDrop=260)=>map.plats.some(p=>x>p.x+2&&x<p.x+p.w-2&&p.y>=y-4&&p.y<=y+maxDrop);
const nearestPlat=f=>{let best=null,bd=1e9;for(const p of map.plats){if(p.y<f.y-40)continue;const cx=clamp(f.x,p.x+20,p.x+p.w-20),d=Math.abs(cx-f.x)+Math.max(0,p.y-f.y)*.3;if(d<bd){bd=d;best={cx};}}return best;};

class Fighter extends Player{
  constructor(id,team,wpn,hpMul){
    super(id,true);
    this.team=team;this.loadout=WEAPONS[wpn].key;this.col=TEAM_COL[team];this.name=TEAM_NAME[team];
    this.maxHp=100*hpMul;this.hp=this.maxHp;this.stocks=1;this.iF=0;this.facing=team===0?1:-1;
    this.weapon=this.loadout;this.ammo=this.loadout?99:0;
    this.scale=hpMul>1?1+Math.log2(hpMul)*.16:1;
    this.ai={t:0,target:null,err:0,jit:0,stuck:0};this._in={L:false,R:false,U:false,A:false,P:false};
  }
  getInput(){return this._in;}
  tick(dt,w,tw,ex){
    if(this.alive){if(this.loadout&&!this.weapon)this.weapon=this.loadout;if(this.loadout)this.ammo=99;this.think();}
    super.tick(dt,w,tw,ex);
    if(this.alive&&this.isVictor()){ // after the K.O. the winner stays on screen for the outro
      if(this.x<24||this.x>W-24){this.x=clamp(this.x,24,W-24);this.vx=0;}
      if(this.y>H-20){const pl=map.plats.reduce((b,q)=>!b||Math.abs(q.x+q.w/2-this.x)<Math.abs(b.x+b.w/2-this.x)?q:b,null);
        if(pl){this.x=clamp(this.x,pl.x+20,pl.x+pl.w-20);this.y=pl.y;this.vy=0;this.vx=0;}}
    }
    if(this.alive&&sim&&sim.mut==='LOWGRAV')this.vy-=GRAV*.55*dt*slowmo;
  }
  isVictor(){return !!(sim&&sim.over&&sim.winner===this.team);}
  takeDmg(a,kx,ky,fl,hs){if(this.isVictor())return 0;const k=(sim&&sim.mut==='KNOCK'?2.3:1)/Math.sqrt(this.maxHp/100); // giants are heavy
    return super.takeDmg(a,kx*k,ky*k,fl,hs);}
  think(){
    const o={L:false,R:false,U:false,A:false,P:false};this._in=o;
    if(this.isVictor()&&!this.onGround){const p=nearestPlat(this);if(p){o.L=p.cx<this.x-6;o.R=p.cx>this.x+6;}return;}
    if(!sim||sim.tick<INTRO||sim.over)return;
    const ai=this.ai;
    if(--ai.t<=0||!ai.target||!ai.target.alive){
      let best=null,bd=1e9;
      for(const p of players){if(!p.alive||p.team===this.team)continue;const d=Math.abs(p.x-this.x)+Math.abs(p.y-this.y)*1.5;if(d<bd){bd=d;best=p;}}
      ai.target=best;ai.t=8+(Math.random()*10|0);ai.err=(Math.random()-.5)*.22;ai.jit=Math.random();
    }
    const tg=ai.target;if(!tg)return;
    const dx=tg.x-this.x,dy=tg.y-this.y,adx=Math.abs(dx),w=this.weapon||'FISTS',pr=PREF[w]||PREF.FISTS;
    let dir=0,jump=false,atk=false;
    if(pr.melee){if(adx>pr.min)dir=Math.sign(dx);if(adx<pr.reach+20)this.facing=Math.sign(dx)||this.facing;}
    else{if(adx<pr.min)dir=-Math.sign(dx);else if(adx>pr.max)dir=Math.sign(dx);else if(ai.jit<.3)dir=Math.sign(dx);}
    if((this.x<70&&dir<0)||(this.x>W-70&&dir>0))dir=0;
    if(dir!==0&&this.onGround&&!groundAt(this.x+dir*30,this.y)){
      if(Math.sign(dx)===dir&&adx>60&&groundAt(this.x+dir*160,this.y-130,420))jump=true;else dir=0;
    }
    if(this.onGround&&dy<-70&&adx<280&&Math.random()<.08)jump=true;
    if(dir!==0&&this.onGround&&Math.abs(this.vx)<.25){if(++ai.stuck>10){jump=true;ai.stuck=0;}}else ai.stuck=0;
    if(!this.onGround&&this.vy>2&&!groundAt(this.x,this.y,700)){const p=nearestPlat(this);if(p){dir=Math.sign(p.cx-this.x)||dir;if(this.jumpsLeft>0&&this.vy>4)jump=true;}}
    if(this.onGround&&Math.random()<.004)jump=true;
    if(pr.melee&&this.onGround&&adx>70&&adx<320&&Math.abs(dy)<60&&Math.random()<.025){this.vx=Math.sign(dx)*9;this.vy=-4.5;addDustCloud(this.x,this.y,this.col,false);} // lunge
    if(pr.melee)atk=adx<pr.reach&&Math.abs(dy)<50;
    else if(w==='BLINK_DAGGER'){this.facing=Math.sign(dx)||this.facing;atk=adx>80&&adx<215&&Math.abs(dy)<30;}
    else atk=adx<pr.max+140&&Math.abs(dy)<(pr.arc?280:170);
    o.L=dir<0;o.R=dir>0;o.U=jump&&!this.pJ;o.A=atk&&(w==='MINIGUN'||!this.pA);
  }
  _getAimVector(speed){
    const tg=this.ai.target;if(!tg)return{vx:this.facing*speed,vy:0};
    const d=dist(this.x,this.y,tg.x,tg.y),lead=Math.min(d/speed,30)*.7;
    let dx=tg.x+tg.vx*lead-this.x,dy=(tg.y-30)-(this.y-36);
    const pr=PREF[this.weapon]||{};if(pr.arc)dy-=Math.abs(dx)*pr.arc;
    const ang=Math.atan2(dy,dx)+this.ai.err;this.facing=dx>=0?1:-1;
    return{vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed};
  }
  _drawHPBar(x,y){
    if(this.hp>=this.maxHp&&this.maxHp===100)return;
    const bw=this.maxHp>100?64:34,pct=clamp(this.hp/this.maxHp,0,1);
    ctx.save();ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x-bw/2-1,y+18,bw+2,6);
    ctx.fillStyle=`hsl(${Math.round(pct*120)},85%,52%)`;ctx.fillRect(x-bw/2,y+19,bw*pct,4);ctx.restore();
  }
  draw(){
    for(const b of this.bullets)b.draw();
    if(!this.alive)return;
    const bs=this.bullets;this.bullets=[];
    ctx.save();
    if(this.scale!==1){ctx.translate(this.x,this.y);ctx.scale(this.scale,this.scale);ctx.translate(-this.x,-this.y);}
    super.draw();ctx.restore();this.bullets=bs;
  }
}

const spawnPoints=(side,n)=>{
  const lo=side===0?40:640,hi=side===0?560:1160,spots=[];
  for(const p of map.plats){const a=Math.max(p.x+14,lo),b=Math.min(p.x+p.w-14,hi);if(b-a>30&&p.y>200)spots.push({a,b,y:p.y,w:b-a});}
  spots.sort((s,t)=>t.y-s.y);
  const out=[];
  for(let i=0;i<n;i++){const s=i<3?spots[i%spots.length]:spots[Math.floor(Math.random()*spots.length)];out.push({x:s.a+Math.random()*(s.b-s.a),y:s.y});}
  return out;
};

const setupWorld=(m,seed)=>{
  simRand=mulberry32(seed);
  sim={m,seed,mut:m.mut,tick:0,over:false,winner:null,koT:0,lavaY:H+80,sudden:false,decision:false};
  withSim(()=>{
    map=MAPS[m.map];sawAngles=map.sawblades.map(()=>0);
    wpns=[];wTimers=[];thrownWpns=[];explosions=[];grenades=[];blinkStrikes=[];stickyBombs=[];
    pts=[];dNums=[];dusts=[];muzzles=[];shells=[];kFeed=[];
    players=[];slowmo=1;frame=0;
    [m.a,m.b].forEach((t,team)=>{
      for(const sp of spawnPoints(team,t.n)){const f=new Fighter(players.length,team,t.w,t.hp);f.x=sp.x;f.y=sp.y;players.push(f);}
    });
  });
};

const aliveCount=team=>players.filter(p=>p.team===team&&p.alive).length;
const teamHealth=team=>players.filter(p=>p.team===team).reduce((s,p)=>s+(p.alive?p.hp/p.maxHp:0),0)/Math.max(1,players.filter(p=>p.team===team).length);

const stepWorld=()=>withSim(()=>{
  if(sim.over&&sim.koT>KO_HOLD)return;
  sim.tick++;frame++;
  for(const ex of explosions)ex.tick(1);
  for(const tw of thrownWpns)tw.tick(1);
  for(const g of grenades)g.tick(1,explosions);
  for(const bs of blinkStrikes)bs.tick(1);
  for(const sb of stickyBombs)sb.tick(1,players,explosions);
  [grenades,blinkStrikes,stickyBombs].forEach(arr=>{for(let i=arr.length-1;i>=0;i--)if(!arr[i].active)arr.splice(i,1);});
  for(const p of players)p.tick(1,wpns,thrownWpns,explosions);
  doCombat();
  explosions=explosions.filter(e=>e.active);thrownWpns=thrownWpns.filter(t=>t.active);
  // Lava: mutator from 10 s, sudden death for everyone from 40 s
  if(!sim.over&&(sim.mut==='LAVA'&&sim.tick>INTRO+60||sim.tick>SUDDEN)){
    if(sim.tick>SUDDEN)sim.sudden=true;
    sim.lavaY=Math.max(330,sim.lavaY-(sim.mut==='LAVA'?.5:.22));
  }
  if(sim.lavaY<H+20)for(const p of players){if(p.alive&&p.y>sim.lavaY+6){p.iF=0;p.takeDmg(1.5,(Math.random()-.5)*4,-10,true);}}
  tickAllParticles(1);
  if(!sim.over){
    const a=aliveCount(0),b=aliveCount(1);
    if(a===0||b===0||sim.tick>=MAXT){
      sim.over=true;sim.endTick=sim.tick;
      if(a>0&&b===0)sim.winner=0;else if(b>0&&a===0)sim.winner=1;
      else if(a===0&&b===0)sim.winner=-1;
      else{sim.decision=true;const ha=teamHealth(0),hb=teamHealth(1);sim.winner=ha>hb?0:hb>ha?1:-1;}
      slowmo=.3;
    }
  }else{sim.koT++;if(sim.koT>60)slowmo=Math.min(1,slowmo+.02);}
});

// Headless run: same code path, no drawing
const simulate=(m,seed)=>{setupWorld(m,seed);let guard=0;while(!(sim.over&&sim.koT>KO_HOLD)&&guard++<MAXT+KO_HOLD+10)stepWorld();return{winner:sim.winner,ticks:sim.endTick,decision:sim.decision};};

// ── DRAWING ───────────────────────────────────────────────────────────────
const drawWorld=()=>{
  ctx.save();
  drawMap();
  explosions.forEach(e=>e.draw());
  thrownWpns.forEach(t=>t.draw());grenades.forEach(g=>g.draw());blinkStrikes.forEach(b=>b.draw());stickyBombs.forEach(s=>s.draw());
  drawShells();players.forEach(p=>p.draw());
  drawPts();drawDusts();drawMuzzles();drawDnums();
  if(sim.lavaY<H+20){
    const y=sim.lavaY+Math.sin(frame*.08)*3,g=ctx.createLinearGradient(0,y,0,H);g.addColorStop(0,'#ffb000');g.addColorStop(.15,'#ff4a00');g.addColorStop(1,'#8a1200');
    ctx.fillStyle=g;ctx.shadowColor='#ff5a00';ctx.shadowBlur=24;ctx.fillRect(0,y,W,H-y);ctx.shadowBlur=0;
  }
  ctx.restore();
  // team counters
  ctx.save();ctx.font='bold 22px Courier New';
  ctx.textAlign='left';ctx.fillStyle=TEAM_COL[0];ctx.fillText(`${TEAM_NAME[0]} ${aliveCount(0)}/${sim.m.a.n}`,16,30);
  ctx.textAlign='right';ctx.fillStyle=TEAM_COL[1];ctx.fillText(`${aliveCount(1)}/${sim.m.b.n} ${TEAM_NAME[1]}`,W-16,30);
  ctx.textAlign='center';ctx.font='bold 13px Courier New';ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillText(`${map.name} · ${MUTATORS[sim.mut]} · SEED ${sim.seed}`,W/2,24);
  if(sim.tick<INTRO){const n=3-Math.floor(sim.tick/25);ctx.font='bold 96px Courier New';ctx.fillStyle='#FF6B00';ctx.shadowColor='#FF6B00';ctx.shadowBlur=24;ctx.fillText(n>0?n:'FIGHT!',W/2,H/2);}
  else if(sim.tick<INTRO+30){ctx.font='bold 96px Courier New';ctx.fillStyle='#FF6B00';ctx.fillText('FIGHT!',W/2,H/2);}
  if(sim.sudden&&!sim.over&&sim.tick<SUDDEN+150){ctx.font='bold 44px Courier New';ctx.fillStyle='#ff4a00';ctx.fillText('SUDDEN DEATH — LAVA RISING',W/2,H/2-80);}
  if(sim.over){
    const a=Math.min(1,sim.koT/20);ctx.globalAlpha=a;ctx.font='bold 84px Courier New';
    ctx.fillStyle=sim.winner>=0?TEAM_COL[sim.winner]:'#ddd';ctx.shadowColor='#000';ctx.shadowBlur=18;
    ctx.fillText(sim.winner>=0?`${TEAM_NAME[sim.winner]} WINS!`:'DRAW!',W/2,H/2-10);
    if(sim.decision){ctx.font='bold 26px Courier New';ctx.fillStyle='#fff';ctx.fillText('TIME — DECIDED BY HEALTH',W/2,H/2+34);}
  }
  ctx.restore();
};

// ── CLIP RECORDER ─────────────────────────────────────────────────────────
const Rec={
  mr:null,chunks:[],c:null,x:null,fmt:'9:16',cam:600,zoom:0,blob:null,
  start(fmt){
    if(typeof MediaRecorder==='undefined'){this.mr=null;return false;}
    this.fmt=fmt;this.blob=null;this.chunks=[];this.cam=600;this.zoom=0;
    this.c=document.createElement('canvas');[this.c.width,this.c.height]=fmt==='9:16'?[1080,1920]:[1920,1080];
    this.x=this.c.getContext('2d');this.frame();
    const st=this.c.captureStream(30);
    try{if(AC){audioTap=AC.createMediaStreamDestination();audioTap.stream.getAudioTracks().forEach(t=>st.addTrack(t));}}catch(e){audioTap=null;}
    const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    this.mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:8e6});
    this.mr.ondataavailable=e=>{if(e.data.size)this.chunks.push(e.data);};
    this.mr.start(250);return true;
  },
  frame(){
    const x=this.x,c=this.c;if(!x)return;
    const title=matchTitle(sim.m).split(' vs ');
    x.fillStyle='#f6f7fb';x.fillRect(0,0,c.width,c.height);x.textAlign='center';
    if(this.fmt==='9:16'){
      x.fillStyle='#FF6B00';x.font='900 120px Arial, sans-serif';x.fillText('WHO WINS?',540,250);
      x.font='bold 64px Arial, sans-serif';x.fillStyle=TEAM_COL[0];x.fillText(title[0],540,390);
      x.fillStyle='#555';x.font='bold 44px Arial, sans-serif';x.fillText('vs',540,455);
      x.fillStyle=TEAM_COL[1];x.font='bold 64px Arial, sans-serif';x.fillText(title[1],540,530);
      // camera follows the action: 900x600 crop -> 1080x720
      // after the K.O. it zooms out to the whole arena so the winner is always in frame
      const al=players.filter(p=>p.alive&&(sim.winner<0||!sim.over||p.team===sim.winner));
      const tx=al.length?al.reduce((s,p)=>s+clamp(p.x,0,1200),0)/al.length:600;
      this.zoom+=((sim.over?1:0)-this.zoom)*.08;
      const w=900+300*this.zoom,dh=1080*600/w,dy=600+(720-dh)/2;
      this.cam+=(clamp(tx,w/2,1200-w/2)-this.cam)*.08;
      const left=clamp(this.cam-w/2,0,1200-w);
      x.fillStyle='#0b1525';x.fillRect(0,600,1080,720);
      x.drawImage(canvas,left,0,w,600,0,dy,1080,dh);
      x.font='bold 56px Arial, sans-serif';
      if(sim.over&&sim.koT>10){x.fillStyle=sim.winner>=0?TEAM_COL[sim.winner]:'#333';x.fillText(sim.winner>=0?`${TEAM_NAME[sim.winner]} WINS!`:'DRAW!',540,1480);
        x.fillStyle='#333';x.font='bold 46px Arial, sans-serif';x.fillText('Did you guess right?',540,1570);x.fillText('Comment your pick!',540,1635);}
      else{x.fillStyle=TEAM_COL[0];x.fillText(`${aliveCount(0)} left`,300,1480);x.fillStyle=TEAM_COL[1];x.fillText(`${aliveCount(1)} left`,780,1480);
        x.fillStyle='#333';x.font='bold 46px Arial, sans-serif';x.fillText('Pause now. Who wins?',540,1600);}
      x.fillStyle='#999';x.font='bold 30px Arial, sans-serif';x.fillText(`Stick Arena · seed ${sim.seed}`,540,1850);
    }else{
      x.drawImage(canvas,0,0,1200,600,0,120,1920,960);
      x.font='900 64px Arial, sans-serif';x.textAlign='left';x.fillStyle='#FF6B00';x.fillText('WHO WINS?',36,82);
      x.textAlign='right';x.font='bold 46px Arial, sans-serif';x.fillStyle='#333';x.fillText(matchTitle(sim.m),1884,80);
    }
  },
  stop(){
    return new Promise(res=>{
      if(!this.mr||this.mr.state==='inactive'){res(this.blob);return;}
      this.mr.onstop=()=>{this.blob=new Blob(this.chunks,{type:'video/webm'});audioTap=null;this.x=null;res(this.blob);};
      this.mr.stop();
    });
  },
};

// ── SAVE GAME ─────────────────────────────────────────────────────────────
const SAVE_KEY='stickArena.v1';
let save={coins:100,owned:[],fights:0,wins:0};
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&typeof s.coins==='number')save=Object.assign(save,s);}catch(e){}
const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}};
const owns=id=>FREE.includes(id)||save.owned.includes(id);

// ── UI / FLOW ─────────────────────────────────────────────────────────────
const $=id=>document.getElementById(id);
let state='demo',speed=1,current=null,odds=null,bet=null,recOn=false,recFmt='9:16',clipUrl=null,demoIdx=0;
const show=id=>{for(const p of document.querySelectorAll('.panel'))p.hidden=p.id!==id;};
const updCoins=()=>{$('coins').textContent=save.coins;};

const startDemo=()=>{state='demo';demoIdx=(demoIdx+1)%PRESETS.length;setupWorld(PRESETS[demoIdx],1000+demoIdx);};

let oddsToken=0;
const computeOdds=(m,done)=>{
  const N=12,base=hashStr(matchKey(m)),tok=++oddsToken;let i=0,wa=0,wb=0;
  const one=()=>{
    if(tok!==oddsToken)return;
    const r=simulate(m,base+i*7919);if(r.winner===0)wa++;else if(r.winner===1)wb++;i++;
    $('oddsProg').textContent=`Simulating ${i}/${N} test fights…`;
    if(i<N)setTimeout(one,0);
    else{const pa=(wa+1)/(N+2),pb=(wb+1)/(N+2),q=p=>Math.round(clamp(.92/p,1.1,9.9)*10)/10;done({pa,pb,qa:q(pa),qb:q(pb),n:N});}
  };
  setTimeout(one,0);
};

const openBet=m=>{
  current=m;state='odds';odds=null;bet={side:null,amt:10};show('p-bet');
  $('betTitle').textContent=matchTitle(m);$('betSub').textContent=`${MAPS[m.map].name} · ${MUTATORS[m.mut]}`;
  $('oddsBox').hidden=true;$('oddsProg').hidden=false;
  computeOdds(m,o=>{
    odds=o;$('oddsProg').hidden=true;$('oddsBox').hidden=false;
    $('sideA').innerHTML=`<b>${teamLabel(m.a)}</b><span>pays ${o.qa}×</span>`;
    $('sideB').innerHTML=`<b>${teamLabel(m.b)}</b><span>pays ${o.qb}×</span>`;
    renderBet();setupWorld(m,1);state='preview';
  });
};
const renderBet=()=>{
  $('sideA').classList.toggle('sel',bet.side===0);$('sideB').classList.toggle('sel',bet.side===1);
  for(const b of document.querySelectorAll('[data-amt]'))b.classList.toggle('sel',String(bet.amt)===b.dataset.amt);
  const amt=bet.amt==='all'?save.coins:bet.amt;
  $('fightBtn').textContent=bet.side===null?'FIGHT (no bet)':`FIGHT — bet ${Math.min(amt,save.coins)} on ${TEAM_NAME[bet.side]}`;
};

const startFight=seed=>{
  if(seed===undefined){const v=parseInt($('seedIn').value,10);seed=Number.isFinite(v)&&v>0?v:1+Math.floor(Math.random()*999999);}
  const amt=bet.side===null?0:Math.min(bet.amt==='all'?save.coins:bet.amt,save.coins);
  bet.placed=amt>0?{side:bet.side,amt,q:bet.side===0?odds.qa:odds.qb}:null;
  if(bet.placed){save.coins-=amt;persist();updCoins();}
  initAudio();setupWorld(current,seed);state='fight';show('p-fight');
  $('fightTitle').textContent=matchTitle(current);
  if(clipUrl){URL.revokeObjectURL(clipUrl);clipUrl=null;}
  recOn=$('recChk').checked;recFmt=document.querySelector('input[name=fmt]:checked').value;
  if(recOn&&!Rec.start(recFmt))recOn=false;
};

const finishFight=async()=>{
  state='result';
  let msg='';
  save.fights++;
  if(bet.placed){
    if(sim.winner===bet.placed.side){const win=Math.round(bet.placed.amt*bet.placed.q);save.coins+=win;save.wins++;msg=`You won ${win} coins!`;}
    else if(sim.winner===-1){save.coins+=bet.placed.amt;msg='Draw — bet returned.';}
    else msg=`You lost ${bet.placed.amt} coins.`;
  }else{save.coins+=5;msg='+5 coins for watching.';}
  if(save.coins<10){save.coins+=40;msg+=' Bailout: +40 coins.';}
  persist();updCoins();
  $('resTitle').textContent=sim.winner>=0?`${TEAM_NAME[sim.winner]} WINS — ${teamLabel(sim.winner===0?current.a:current.b)}`:'DRAW';
  $('resTitle').style.color=sim.winner>=0?TEAM_COL[sim.winner]:'#333';
  $('resMsg').textContent=`${msg} Fight took ${(sim.endTick/60).toFixed(1)} s · seed ${sim.seed}${sim.decision?' · decided by health':''}`;
  $('clipBtn').hidden=true;show('p-result');
  if(recOn){const b=await Rec.stop();recOn=false;if(b&&b.size){window.lastClip=b;clipUrl=URL.createObjectURL(b);const a=$('clipBtn');a.href=clipUrl;a.download=`stick-arena-${matchTitle(current).replace(/[^a-z0-9]+/gi,'-').toLowerCase()}-${sim.seed}.webm`;a.hidden=false;}}
};

// menus
const buildMenus=()=>{
  $('duels').innerHTML=PRESETS.map((m,i)=>`<button class="card" data-p="${i}"><b>${matchTitle(m)}</b><span>${MAPS[m.map].name}${m.mut!=='NONE'?' · '+MUTATORS[m.mut]:''}</span></button>`).join('');
  const wOpts=Object.keys(WEAPONS).map(k=>`<option value="${k}" ${owns('w:'+k)?'':'disabled'}>${WEAPONS[k].label}${owns('w:'+k)?'':' 🔒'}</option>`).join('');
  for(const s of ['cwA','cwB'])$(s).innerHTML=wOpts;
  $('cwA').value='SWORD';$('cwB').value='PISTOL';
  $('cMap').innerHTML=MAPS.map((m,i)=>`<option value="${i}" ${owns('m:'+i)?'':'disabled'}>${m.name}${owns('m:'+i)?'':' 🔒'}</option>`).join('');
  $('cMut').innerHTML=Object.keys(MUTATORS).map(k=>`<option value="${k}" ${owns('x:'+k)?'':'disabled'}>${MUTATORS[k]}${owns('x:'+k)?'':' 🔒'}</option>`).join('');
  $('shop').innerHTML=SHOP.map(s=>{const[t,k]=s.id.split(':');const name=t==='w'?WEAPONS[k].label:t==='m'?'MAP '+MAPS[k].name:MUTATORS[k];
    return `<div class="shopRow"><span>${name}</span>${owns(s.id)?'<em>unlocked</em>':`<button data-buy="${s.id}" ${save.coins<s.price?'disabled':''}>${s.price} coins</button>`}</div>`;}).join('');
};

window.addEventListener('DOMContentLoaded',()=>{
  updCoins();buildMenus();startDemo();show('p-menu');
  document.addEventListener('click',e=>{
    const t=e.target.closest('button,a');if(!t)return;
    if(t.dataset.p!==undefined)openBet(PRESETS[+t.dataset.p]);
    if(t.dataset.tab){for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('sel',b===t);for(const s of document.querySelectorAll('.tabc'))s.hidden=s.id!==t.dataset.tab;}
    if(t.dataset.buy){const s=SHOP.find(x=>x.id===t.dataset.buy);if(s&&save.coins>=s.price&&!owns(s.id)){save.coins-=s.price;save.owned.push(s.id);persist();updCoins();buildMenus();}}
    if(t.dataset.amt){bet.amt=t.dataset.amt==='all'?'all':+t.dataset.amt;renderBet();}
    if(t.dataset.speed){speed=+t.dataset.speed;for(const b of document.querySelectorAll('[data-speed]'))b.classList.toggle('sel',b===t);}
    switch(t.id){
      case 'sideA':case 'sideB':if(odds){const s=t.id==='sideA'?0:1;bet.side=bet.side===s?null:s;renderBet();}break;
      case 'fightBtn':if(odds)startFight();break;
      case 'cGo':openBet({a:{w:$('cwA').value,n:+$('cnA').value,hp:+$('chA').value},b:{w:$('cwB').value,n:+$('cnB').value,hp:+$('chB').value},map:+$('cMap').value,mut:$('cMut').value});break;
      case 'rematch':bet.side=null;openBetKeep(sim.seed);break;
      case 'again':openBet(current);break;
      case 'toMenu':case 'betBack':oddsToken++;buildMenus();startDemo();show('p-menu');break;
    }
  });
  for(const id of ['cnA','cnB'])$(id).addEventListener('input',()=>{$(id+'v').textContent=$(id).value;});
});
const openBetKeep=seed=>{openBet(current);$('seedIn').value=seed;};

// ── MAIN LOOP ─────────────────────────────────────────────────────────────
const loop=()=>{
  requestAnimationFrame(loop);
  if(!sim)return;
  if(state==='demo'){stepWorld();if(sim.over&&sim.koT>KO_HOLD)startDemo();}
  else if(state==='fight'){for(let i=0;i<speed;i++)stepWorld();}
  else if(state==='odds')return; // world is busy simulating
  drawWorld();
  if(state==='fight'){if(recOn)Rec.frame();if(sim.over&&sim.koT>KO_HOLD)finishFight();}
};
requestAnimationFrame(loop);

window.ARENA={PRESETS,simulate,matchTitle,get state(){return state;},get sim(){return sim;},get save(){return save;},
  openBet:i=>openBet(PRESETS[i]),setSpeed:s=>{speed=s;}};
