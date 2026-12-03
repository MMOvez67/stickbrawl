// One Bullet ("Ein Schuss") – one level a day for everyone, one bouncing bullet.
// Standalone: no dependencies, no build step. Everything that decides the result is
// seeded and pure (genLevel, simulate, bestShot); drawing and sound never touch it.
'use strict';

// ── RULES (change here only) ──────────────────────────────────────────────
const GAME_NAME='ONE BULLET';
const F=900;                 // square field, logical pixels
const MAX_BOUNCES=10;        // the bullet dies on the next wall after this many
const STEP=2,SUBSTEPS=10;    // 20 px per tick
const HIT_R=18,BARREL_R=16,BLAST_R=95,CHAIN_DELAY=8;
const KILL_PTS=100,CLEAR_BONUS=500;   // k-th kill is worth KILL_PTS*k
const ANGLE_STEP=0.25;       // degrees; shots snap to this grid
const EPOCH=Date.UTC(2026,11,1);      // daily level #1

// ── SEEDED RANDOM ─────────────────────────────────────────────────────────
const mulberry32=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const hashStr=str=>{let h=2166136261;for(const c of str){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const dayNumber=(now=Date.now())=>{const d=new Date(now);return Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-EPOCH)/864e5)+1;};
const dailySeed=n=>hashStr('one-bullet-daily-'+n);

// ── LEVEL ─────────────────────────────────────────────────────────────────
const inBlock=(blocks,x,y,pad=0)=>blocks.some(b=>x>b.x-pad&&x<b.x+b.w+pad&&y>b.y-pad&&y<b.y+b.h+pad);
const buildLevel=seed=>{
  const r=mulberry32(seed),ri=(a,b)=>a+Math.floor(r()*(b-a+1));
  const shooter={x:ri(120,780),y:ri(730,830)};
  const blocks=[];
  for(let n=ri(5,8),tries=0;blocks.length<n&&tries<200;tries++){
    const flat=r()<.5,w=flat?ri(90,240):ri(26,46),h=flat?ri(26,46):ri(90,240);
    const b={x:ri(40,F-40-w),y:ri(60,640-h),w,h};
    if(blocks.some(o=>b.x<o.x+o.w+50&&b.x+b.w+50>o.x&&b.y<o.y+o.h+50&&b.y+b.h+50>o.y))continue;
    blocks.push(b);
  }
  const things=[];
  const place=(kind,n)=>{
    for(let i=0,tries=0;i<n&&tries<400;tries++){
      const x=ri(50,F-50),y=ri(50,700);
      if(inBlock(blocks,x,y,26)||Math.hypot(x-shooter.x,y-shooter.y)<140||things.some(t=>Math.hypot(x-t.x,y-t.y)<56))continue;
      things.push({kind,x,y});i++;
    }
  };
  place('barrel',ri(1,3));place('target',ri(8,12));
  return{seed,shooter,blocks,targets:things.filter(t=>t.kind==='target'),barrels:things.filter(t=>t.kind==='barrel')};
};

// ── SIMULATION (pure) ─────────────────────────────────────────────────────
// angleIdx is an integer on the ANGLE_STEP grid. With rec=true the result also
// carries what the renderer needs (bullet position per tick, events, corner points).
const simulate=(lv,angleIdx,rec=false)=>{
  const a=angleIdx*ANGLE_STEP*Math.PI/180;
  let x=lv.shooter.x,y=lv.shooter.y,dx=Math.cos(a),dy=Math.sin(a);
  const dead=new Uint8Array(lv.targets.length),blown=new Int32Array(lv.barrels.length).fill(-1);
  let kills=0,score=0,bounces=0,tick=0,alive=true;
  const pos=[],events=[],path=rec?[[x,y]]:null,fuse=[];
  const kill=(i,vx,vy)=>{dead[i]=1;kills++;score+=KILL_PTS*kills;if(rec)events.push({t:tick,type:'kill',i,vx,vy});};
  const blow=j=>{
    blown[j]=tick;const b=lv.barrels[j];if(rec)events.push({t:tick,type:'boom',i:j});
    lv.targets.forEach((t,i)=>{if(!dead[i]){const d=Math.hypot(t.x-b.x,t.y-b.y);if(d<BLAST_R)kill(i,(t.x-b.x)/(d||1),(t.y-b.y)/(d||1));}});
    lv.barrels.forEach((o,k)=>{if(blown[k]<0&&!fuse.some(f=>f.j===k)&&Math.hypot(o.x-b.x,o.y-b.y)<BLAST_R)fuse.push({j:k,t:tick+CHAIN_DELAY});});
  };
  while((alive||fuse.length)&&tick<4000){
    for(let i=fuse.length-1;i>=0;i--)if(fuse[i].t<=tick){const j=fuse[i].j;fuse.splice(i,1);if(blown[j]<0)blow(j);}
    for(let s=0;alive&&s<SUBSTEPS;s++){
      let hit=false;
      const nx=x+dx*STEP;
      if(nx<0||nx>F||inBlock(lv.blocks,nx,y)){dx=-dx;hit=true;}else x=nx;
      const ny=y+dy*STEP;
      if(ny<0||ny>F||inBlock(lv.blocks,x,ny)){dy=-dy;hit=true;}else y=ny;
      if(hit){
        if(rec){path.push([x,y]);events.push({t:tick,type:'bounce',x,y});}
        if(++bounces>MAX_BOUNCES){alive=false;break;}
      }
      for(let i=0;i<lv.targets.length;i++)if(!dead[i]){const t=lv.targets[i];if((t.x-x)**2+(t.y-y)**2<HIT_R*HIT_R)kill(i,dx,dy);}
      for(let j=0;j<lv.barrels.length;j++)if(blown[j]<0){const b=lv.barrels[j];if((b.x-x)**2+(b.y-y)**2<BARREL_R*BARREL_R){const k=fuse.findIndex(f=>f.j===j);if(k>=0)fuse.splice(k,1);blow(j);}}
    }
    if(rec)pos.push(alive?[x,y]:null);
    tick++;
  }
  const total=lv.targets.length;
  if(kills===total)score+=CLEAR_BONUS;
  const out={kills,total,score,bounces:Math.min(bounces,MAX_BOUNCES),ticks:tick};
  if(rec){if(path[path.length-1][0]!==x||path[path.length-1][1]!==y)path.push([x,y]);Object.assign(out,{pos,events,path});}
  return out;
};
const ANGLES=Math.round(360/ANGLE_STEP);
const bestShot=lv=>{let best={score:-1};for(let i=0;i<ANGLES;i++){const r=simulate(lv,i);if(r.score>best.score)best={score:r.score,kills:r.kills,angleIdx:i};}return best;};
// A level only ships if a good shot exists: at least half the targets and never fewer than five.
const genLevel=seed=>{
  for(let k=0;k<12;k++){
    const lv=buildLevel((seed+k*7919)>>>0),best=bestShot(lv);
    if(lv.targets.length>=8&&best.kills>=Math.max(5,Math.ceil(lv.targets.length/2))){lv.best=best;lv.seed=seed;return lv;}
  }
  const lv=buildLevel(seed);lv.best=bestShot(lv);return lv;
};
const stars=(score,best)=>score>=best?3:score>=best*.6?2:score>=best*.3?1:0;
const shareText=(label,r,best)=>`${GAME_NAME} ${label}\n${'💀'.repeat(r.kills)}${'🧍'.repeat(r.total-r.kills)}\n${r.kills}/${r.total} · ${r.score.toLocaleString('en-US')} pts · ${'⭐'.repeat(stars(r.score,best.score))||'no stars'}\nOne shot. Can you beat it?`;

if(typeof module!=='undefined')module.exports={dayNumber,dailySeed,genLevel,simulate,bestShot,stars,shareText,ANGLES,MAX_BOUNCES};

// ── BROWSER ONLY BELOW ────────────────────────────────────────────────────
if(typeof document!=='undefined')(()=>{
const $=id=>document.getElementById(id);
const canvas=$('gc'),ctx=canvas.getContext('2d');
const SAVE_KEY='oneBullet.v1';
let save={days:{},streak:0,lastDay:0};
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&s.days)save=Object.assign(save,s);}catch(e){}
const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}};

// sound: tiny synth, also fed into the clip
let AC=null,tap=null;
const beep=(f,d,type='square',v=.06)=>{
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;
    g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);if(tap)g.connect(tap);o.start();o.stop(AC.currentTime+d);}catch(e){}
};

let mode='daily',day=dayNumber(),level=null,label='',aim=ANGLES*3/4,state='aim',run=null,t=0,slow=0,fx=[],bodies=[],practiceSeed=0;
const urlP=new URLSearchParams(location.search).get('p');

const loadLevel=()=>{
  if(mode==='daily'){level=genLevel(dailySeed(day));label='#'+day;}
  else{level=genLevel(practiceSeed);label='practice '+practiceSeed;}
  aim=ANGLES*3/4;run=null;fx=[];bodies=[];state='aim';
  $('mDaily').classList.toggle('sel',mode==='daily');$('mPractice').classList.toggle('sel',mode==='practice');
  $('dayNo').textContent='#'+day;$('streak').textContent='🔥 '+save.streak;
  $('info').textContent=`${level.targets.length} targets · ${level.barrels.length} barrel${level.barrels.length===1?'':'s'}`;
  $('p-aim').hidden=false;$('p-res').hidden=true;$('clipDl').hidden=true;
  const done=mode==='daily'&&save.days[day];
  if(done){aim=done.angle;startRun(false);}
};
const startRun=fresh=>{
  run=simulate(level,aim,true);t=0;slow=0;fx=[];bodies=[];state='fly';$('p-aim').hidden=true;$('p-res').hidden=true;
  if(fresh){
    beep(180,.12,'sawtooth',.09);
    if(mode==='daily'&&!save.days[day]){
      save.days[day]={angle:aim,score:run.score,kills:run.kills,total:run.total};
      save.streak=save.lastDay===day-1?save.streak+1:1;save.lastDay=day;persist();
    }
  }
};
const showResult=()=>{
  state='done';const s=stars(run.score,level.best.score);
  $('resTitle').textContent=`${run.kills}/${run.total} down · ${run.score.toLocaleString('en-US')} pts ${'⭐'.repeat(s)}`;
  $('resMsg').textContent=run.score>=level.best.score?'Perfect. Nobody can beat this shot.':`Best possible shot: ${level.best.kills}/${run.total} for ${level.best.score.toLocaleString('en-US')} pts.`;
  $('resHint').textContent=mode==='daily'?'One shot per day. Next level at midnight UTC. Practice has unlimited levels.':`Challenge a friend with this exact level: add ?p=${practiceSeed} to the link.`;
  $('next').hidden=mode==='daily';$('streak').textContent='🔥 '+save.streak;$('p-res').hidden=false;
};

// ── DRAW ──────────────────────────────────────────────────────────────────
const stick=(x,X,Y,col,rot=0,alpha=1)=>{
  x.save();x.translate(X,Y);x.rotate(rot);x.globalAlpha=alpha;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=4;x.lineCap='round';
  x.beginPath();x.arc(0,-13,7,0,7);x.fill();
  x.beginPath();x.moveTo(0,-6);x.lineTo(0,8);x.moveTo(-9,-1);x.lineTo(9,-1);x.moveTo(0,8);x.lineTo(-7,19);x.moveTo(0,8);x.lineTo(7,19);x.stroke();x.restore();
};
const drawField=(x,upTo)=>{
  x.fillStyle='#f6f7fb';x.fillRect(0,0,F,F);
  x.strokeStyle='#e3e7ef';x.lineWidth=1;x.beginPath();for(let g=90;g<F;g+=90){x.moveTo(g,0);x.lineTo(g,F);x.moveTo(0,g);x.lineTo(F,g);}x.stroke();
  x.fillStyle='#1d2430';for(const b of level.blocks){x.beginPath();x.roundRect(b.x,b.y,b.w,b.h,6);x.fill();}
  const dead=new Set(),blown=new Set();
  if(run)for(const e of run.events){if(e.t>upTo)break;if(e.type==='kill')dead.add(e.i);if(e.type==='boom')blown.add(e.i);}
  level.barrels.forEach((b,j)=>{if(blown.has(j))return;x.fillStyle='#FF6B00';x.beginPath();x.arc(b.x,b.y,BARREL_R,0,7);x.fill();x.fillStyle='#fff';x.font='bold 18px Arial';x.textAlign='center';x.fillText('!',b.x,b.y+6);});
  level.targets.forEach((tg,i)=>{if(!dead.has(i))stick(x,tg.x,tg.y,'#2f6fd6');});
  for(const b of bodies)stick(x,b.x,b.y,'#9aa5b5',b.rot,Math.max(0,1-b.age/70));
  // bullet trail
  if(run){
    const cur=run.pos[Math.min(Math.floor(upTo),run.pos.length-1)];
    let n=1;for(const e of run.events)if(e.type==='bounce'&&e.t<=upTo)n++;
    const pts=cur?run.path.slice(0,n).concat([cur]):run.path; // path[0]=start, path[k]=k-th bounce
    x.strokeStyle='rgba(255,107,0,.85)';x.lineWidth=3;x.lineJoin='round';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();
    if(cur){x.fillStyle='#FF6B00';x.beginPath();x.arc(cur[0],cur[1],6,0,7);x.fill();}
  }
  for(const p of fx){
    if(p.ring){x.strokeStyle=`rgba(255,107,0,${1-p.age/22})`;x.lineWidth=8;x.beginPath();x.arc(p.x,p.y,BLAST_R*p.age/22,0,7);x.stroke();}
    else{x.fillStyle=p.col;x.globalAlpha=Math.max(0,1-p.age/p.life);x.fillRect(p.x-3,p.y-3,6,6);x.globalAlpha=1;}
  }
  // shooter + aim preview (first stretch only, so the bounces stay a guess)
  const s=level.shooter;stick(x,s.x,s.y,'#e63946');
  if(state==='aim'){
    const a=aim*ANGLE_STEP*Math.PI/180;x.strokeStyle='#e63946';x.lineWidth=3;x.setLineDash([10,10]);x.beginPath();x.moveTo(s.x,s.y);x.lineTo(s.x+Math.cos(a)*170,s.y+Math.sin(a)*170);x.stroke();x.setLineDash([]);
  }
};

// ── CLIP RECORDER (9:16, replays the shot) ────────────────────────────────
const Rec={
  mr:null,chunks:[],c:null,x:null,
  start(){
    if(typeof MediaRecorder==='undefined')return false;
    this.chunks=[];this.c=document.createElement('canvas');this.c.width=1080;this.c.height=1920;this.x=this.c.getContext('2d');this.frame();
    const st=this.c.captureStream(30);
    try{if(AC){tap=AC.createMediaStreamDestination();tap.stream.getAudioTracks().forEach(tr=>st.addTrack(tr));}}catch(e){tap=null;}
    const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
    this.mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:8e6});
    this.mr.ondataavailable=e=>{if(e.data.size)this.chunks.push(e.data);};this.mr.start(250);return true;
  },
  frame(){
    const x=this.x;if(!x)return;
    x.fillStyle='#fff';x.fillRect(0,0,1080,1920);x.textAlign='center';
    x.fillStyle='#FF6B00';x.font='900 120px Arial, sans-serif';x.fillText(GAME_NAME,540,210);
    x.fillStyle='#1d2430';x.font='bold 56px Arial, sans-serif';x.fillText(`${label} · one shot, ${MAX_BOUNCES} bounces`,540,310);
    x.drawImage(canvas,0,0,F,F,0,400,1080,1080);
    let k=0;if(run)for(const e of run.events)if(e.type==='kill'&&e.t<=t)k++;
    x.font='900 110px Arial, sans-serif';x.fillStyle='#1d2430';x.fillText(`${k} / ${level.targets.length}`,540,1640);
    x.font='bold 50px Arial, sans-serif';x.fillStyle='#6b7686';x.fillText(state==='done'||t>=run.ticks?'Can you beat it?':'How many will it get?',540,1740);
  },
  stop(){return new Promise(res=>{if(!this.mr||this.mr.state==='inactive'){res(null);return;}this.mr.onstop=()=>{tap=null;this.x=null;res(new Blob(this.chunks,{type:'video/webm'}));};this.mr.stop();});},
};
let recording=false,hold=0;

// ── LOOP (fixed 60 ticks per second) ──────────────────────────────────────
const tickOnce=()=>{
  for(const p of fx){p.age++;if(!p.ring){p.x+=p.vx;p.y+=p.vy;p.vy+=.25;}}
  fx=fx.filter(p=>p.age<(p.ring?22:p.life));
  for(const b of bodies){b.age++;b.x+=b.vx;b.y+=b.vy;b.vy+=.3;b.rot+=b.spin;}
  bodies=bodies.filter(b=>b.age<70);
  if(state!=='fly')return;
  if(slow>0){slow--;if(slow%3)return;}
  for(const e of run.events)if(e.t===t){
    if(e.type==='bounce')beep(520,.04);
    if(e.type==='kill'){const tg=level.targets[e.i];bodies.push({x:tg.x,y:tg.y,vx:e.vx*7,vy:e.vy*7-3,rot:0,spin:(e.vx>0?1:-1)*.25,age:0});
      for(let i=0;i<10;i++)fx.push({x:tg.x,y:tg.y,vx:(Math.random()-.5)*8,vy:(Math.random()-.8)*8,age:0,life:30,col:'#2f6fd6'});beep(880,.09,'triangle',.08);slow=12;}
    if(e.type==='boom'){const b=level.barrels[e.i];fx.push({ring:true,x:b.x,y:b.y,age:0});
      for(let i=0;i<24;i++)fx.push({x:b.x,y:b.y,vx:(Math.random()-.5)*14,vy:(Math.random()-.7)*14,age:0,life:40,col:'#FF6B00'});beep(70,.35,'sawtooth',.12);slow=18;}
  }
  if(++t>=run.ticks+45){
    if(recording){if(++hold>90){recording=false;hold=0;Rec.stop().then(blob=>{if(blob){const a=$('clipDl');a.href=URL.createObjectURL(blob);a.download=`one-bullet-${label.replace(/\W+/g,'-')}.webm`;a.hidden=false;}$('clip').disabled=false;$('clip').textContent='SAVE CLIP 9:16';});showResult();}}
    else showResult();
  }
};
let last=0,acc=0;
const loop=now=>{
  acc+=Math.min(100,now-(last||now));last=now;
  while(acc>=1000/60){tickOnce();acc-=1000/60;}
  if(level){drawField(ctx,state==='aim'?-1:state==='done'?run.ticks:t);if(recording)Rec.frame();}
  requestAnimationFrame(loop);
};

// ── INPUT ─────────────────────────────────────────────────────────────────
const setAim=i=>{aim=((Math.round(i)%ANGLES)+ANGLES)%ANGLES;};
const aimAt=e=>{if(state!=='aim')return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*F/r.width,y=(e.clientY-r.top)*F/r.height;setAim(Math.atan2(y-level.shooter.y,x-level.shooter.x)*180/Math.PI/ANGLE_STEP);};
let dragging=false;
canvas.addEventListener('pointerdown',e=>{dragging=true;aimAt(e);});
canvas.addEventListener('pointermove',e=>{if(dragging||e.pointerType==='mouse')aimAt(e);});
addEventListener('pointerup',()=>{dragging=false;});
const fire=()=>{if(state==='aim')startRun(true);};
$('fire').onclick=fire;$('aL').onclick=()=>setAim(aim-1);$('aR').onclick=()=>setAim(aim+1);
addEventListener('keydown',e=>{if(state!=='aim')return;if(e.key==='ArrowLeft')setAim(aim-1);else if(e.key==='ArrowRight')setAim(aim+1);else if(e.key===' '){e.preventDefault();fire();}});
$('mDaily').onclick=()=>{mode='daily';loadLevel();};
$('mPractice').onclick=()=>{mode='practice';if(!practiceSeed)practiceSeed=1+Math.floor(Math.random()*999999);loadLevel();};
$('next').onclick=()=>{practiceSeed=1+Math.floor(Math.random()*999999);loadLevel();};
$('replay').onclick=()=>{startRun(false);};
$('share').onclick=async()=>{const txt=shareText(label,run,level.best);try{await navigator.clipboard.writeText(txt);$('share').textContent='COPIED!';}catch(e){prompt('Copy your result:',txt);}setTimeout(()=>{$('share').textContent='SHARE RESULT';},1500);};
$('clip').onclick=()=>{
  beep(1,.01,'sine',.0001); // make sure the audio context exists before the recorder taps it
  startRun(false);
  if(!Rec.start()){$('resHint').textContent='This browser cannot record clips.';showResult();return;}
  recording=true;hold=0;$('clip').disabled=true;$('clip').textContent='RECORDING…';
};

if(urlP&&/^\d{1,9}$/.test(urlP)){mode='practice';practiceSeed=+urlP;}
loadLevel();requestAnimationFrame(loop);
window.ONEB={genLevel,simulate,bestShot,dayNumber,dailySeed,shareText,ANGLES,get state(){return state;},get run(){return run;},get level(){return level;},get save(){return save;},setAim};
})();
