// Gierturm – Zeichnen, Kamera, Partikel. Liest den Kern, verändert ihn nie.
// Spielfeld 540 × 960 logische Pixel, 50 Pixel pro Meter (Zoom 1).
(function(root){
'use strict';
const K=root.GT.kern,R=root.GT.regeln;
const W=540,H=960,PPM=50;
const COL={bg1:'#f7f4ee',bg2:'#e6edf6',ink:'#1d2430',mute:'#6b7686',grid:'rgba(29,36,48,.10)',
  safe:'#8b9bb4',risky:'#f08a24',crazy:'#e0483a',platform:'#3a4352',bust:'rgba(224,72,58,.55)',gold:'#e8a317',good:'#2f9e5b'};
const tierCol=id=>COL[K.PIECE[id].tier];

const createView=()=>({bottom:-0.2*H/PPM,zoom:1,fx:[],shake:0,t:0});
const ppm=v=>PPM*v.zoom;
const sx=(v,x)=>W/2+x*ppm(v);
const sy=(v,y)=>H-(y-v.bottom)*ppm(v);

// Kamera: Turmspitze plus Abwurfhöhe bleibt unter der Kopfzeile; bei Bust zoomt sie auf den ganzen Turm
const update=(v,run,ui,dt)=>{
  v.t+=dt;
  let zoomT=1,bottomT;
  const top=K.towerTop(run),Hm=H/PPM;
  if(run.state==='bust'||run.state==='banked'){
    let hi=top;for(const pc of run.pieces)hi=Math.max(hi,K.pieceTop(pc));
    hi=Math.max(hi,ui.peak||0);
    zoomT=Math.min(1,(Hm*0.72)/(hi+3.5));bottomT=-2.2;
  }else{
    const need=top+R.world.dropGap+2.2;
    bottomT=Math.max(-0.2*Hm,need-0.80*Hm);
  }
  const k=Math.min(1,dt*3);
  v.zoom+=(zoomT-v.zoom)*k;v.bottom+=(bottomT-v.bottom)*k;
  for(const p of v.fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=900*dt;p.r+=p.vr*dt;p.life-=dt;}
  v.fx=v.fx.filter(p=>p.life>0&&p.y<H+40);
  v.shake=Math.max(0,v.shake-dt*3);
};
const confetti=(v,n=140)=>{
  const cs=[COL.gold,COL.risky,COL.crazy,COL.safe,COL.good];
  for(let i=0;i<n;i++)v.fx.push({x:W*Math.random(),y:-20-Math.random()*200,vx:(Math.random()-.5)*160,vy:Math.random()*120,r:Math.random()*6,vr:(Math.random()-.5)*10,c:cs[i%cs.length],life:3+Math.random()*1.5});
};

const pathShapes=(ctx,v,list)=>{
  for(const sh of list){
    ctx.beginPath();
    if(sh.poly){sh.poly.forEach(([x,y],i)=>i?ctx.lineTo(sx(v,x),sy(v,y)):ctx.moveTo(sx(v,x),sy(v,y)));ctx.closePath();}
    else ctx.arc(sx(v,sh.x),sy(v,sh.y),sh.circle*ppm(v),0,Math.PI*2);
    ctx.fill();ctx.stroke();
    if(!sh.poly&&sh.ang!=null){ctx.beginPath();ctx.moveTo(sx(v,sh.x),sy(v,sh.y));ctx.lineTo(sx(v,sh.x+Math.cos(sh.ang)*sh.circle*.8),sy(v,sh.y+Math.sin(sh.ang)*sh.circle*.8));ctx.stroke();}
  }
};
const drawPiece=(ctx,v,pc)=>{
  const list=K.worldShapes(pc.body,pc.id);
  for(const sh of list)if(!sh.poly)sh.ang=pc.body.getAngle()+Math.PI/2;
  ctx.fillStyle=tierCol(pc.id);ctx.strokeStyle=COL.ink;ctx.lineWidth=2.5;ctx.lineJoin='round';
  pathShapes(ctx,v,list);
};
// Geisterbild beim Zielen: exakte 90°-Drehung, Position wie beim Abwurf
const ghostShapes=(id,rot,x,y)=>K.shapes(id).map(sh=>sh.poly?{poly:sh.poly.map(p=>{const[a,b]=K.rotPt(p,rot);return[x+a,y+b];})}:{circle:sh.circle,x,y,ang:rot*Math.PI/2+Math.PI/2});

const text=(ctx,s,x,y,size,col,align='left',weight=900)=>{ctx.font=`${weight} ${size}px system-ui,-apple-system,'Segoe UI',Arial,sans-serif`;ctx.textAlign=align;ctx.fillStyle=col;ctx.fillText(s,x,y);};

const draw=(ctx,run,v,ui)=>{
  ctx.save();
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,COL.bg2);g.addColorStop(1,COL.bg1);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(v.shake>0)ctx.translate((Math.random()-.5)*v.shake*10,(Math.random()-.5)*v.shake*10);
  // Höhenmarken
  const p=ppm(v),y0=Math.floor(v.bottom),y1=Math.ceil(v.bottom+H/p);
  ctx.lineWidth=1;
  for(let m=Math.max(0,y0);m<=y1;m++){
    const yy=sy(v,m),major=m%5===0;
    ctx.strokeStyle=COL.grid;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(major?28:14,yy);ctx.stroke();
    if(major&&m>0)text(ctx,m+' m',32,yy+7,20,COL.mute,'left',800);
  }
  // Absturzlinie
  ctx.strokeStyle=COL.bust;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(0,sy(v,R.world.bustY));ctx.lineTo(W,sy(v,R.world.bustY));ctx.stroke();ctx.setLineDash([]);
  // Plattform
  const pw=R.world.platformW,ph=R.world.platformH;
  ctx.fillStyle=COL.platform;ctx.fillRect(sx(v,-pw/2),sy(v,0),pw*p,ph*p);
  ctx.fillStyle='rgba(58,67,82,.08)';ctx.fillRect(sx(v,-pw/2)+6,sy(v,-ph),pw*p-12,Math.max(0,H-sy(v,-ph)));
  // Teile
  for(const pc of run.pieces)drawPiece(ctx,v,pc);
  // Zielen
  if(run.state==='aim'&&run.current){
    const id=run.current,rot=ui.aimRot,x=ui.aimX,y=K.spawnY(run,id,rot),bb=K.bbox(id,rot);
    const top=K.towerTop(run);
    ctx.strokeStyle='rgba(29,36,48,.35)';ctx.lineWidth=2;ctx.setLineDash([6,8]);
    ctx.beginPath();ctx.moveTo(sx(v,x),sy(v,y-bb.h/2));ctx.lineTo(sx(v,x),sy(v,Math.min(top,y-bb.h/2)));ctx.stroke();ctx.setLineDash([]);
    ctx.globalAlpha=0.55;ctx.fillStyle=tierCol(id);ctx.strokeStyle=COL.ink;ctx.lineWidth=2.5;
    pathShapes(ctx,v,ghostShapes(id,rot,x,y));ctx.globalAlpha=1;
  }
  ctx.restore();
  // Kopfzeile
  ctx.fillStyle='rgba(250,251,253,.96)';ctx.fillRect(0,0,W,104);
  ctx.strokeStyle='rgba(29,36,48,.12)';ctx.beginPath();ctx.moveTo(0,104);ctx.lineTo(W,104);ctx.stroke();
  text(ctx,'POT',20,32,22,COL.mute,'left',800);
  text(ctx,K.fmt(ui.shownPot!=null?ui.shownPot:run.pot),20,88,54,COL.ink);
  text(ctx,'PIECE '+(run.settled+(run.state==='fall'||run.state==='aim'?1:0)),W-20,32,22,COL.mute,'right',800);
  if(run.state==='fall'||ui.wobble>0.02){
    const w=Math.min(1,(ui.wobble||0)/2.5),bx=W-200,by=50,bw=180,bh=18;
    text(ctx,'WOBBLE',W-20,by+44,18,COL.mute,'right',800);
    ctx.fillStyle='rgba(29,36,48,.10)';ctx.fillRect(bx,by,bw,bh);
    ctx.fillStyle=w<.35?COL.good:w<.7?COL.risky:COL.crazy;ctx.fillRect(bx,by,bw*w,bh);
    ctx.strokeStyle=COL.ink;ctx.lineWidth=1.5;ctx.strokeRect(bx,by,bw,bh);
  }
  // Großer Text
  if(ui.banner){
    ctx.fillStyle='rgba(255,255,255,.86)';ctx.fillRect(0,H*0.40-66,W,118);
    text(ctx,ui.banner.big,W/2,H*0.40,58,ui.banner.col||COL.ink,'center');
    if(ui.banner.small)text(ctx,ui.banner.small,W/2,H*0.40+38,26,COL.mute,'center',800);
  }
  for(const q of v.fx){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r);ctx.fillStyle=q.c;ctx.fillRect(-5,-3,10,6);ctx.restore();}
};

// kleines SVG eines Teils für die Karten
const svgIcon=(id,size=64)=>{
  const rot=0,bb=K.bbox(id,rot),s=(size-8)/Math.max(bb.w,bb.h,1.6),c=size/2;
  const parts=K.shapes(id).map(sh=>sh.poly?`<polygon points="${sh.poly.map(([x,y])=>`${(c+x*s).toFixed(1)},${(c-y*s).toFixed(1)}`).join(' ')}"/>`:`<circle cx="${c}" cy="${c}" r="${(sh.circle*s).toFixed(1)}"/>`).join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><g fill="${tierCol(id)}" stroke="${COL.ink}" stroke-width="2.5" stroke-linejoin="round">${parts}</g></svg>`;
};

const A={W,H,PPM,COL,createView,update,draw,confetti,svgIcon,tierCol,toWorldX:(v,px)=>(px-W/2)/ppm(v)};
(root.GT=root.GT||{}).ansicht=A;
})(window);
