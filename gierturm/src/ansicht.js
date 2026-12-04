// Gierturm – Zeichnen, Kamera, Partikel. Liest den Kern, verändert ihn nie.
// Spielfeld 540 × 960 logische Pixel, 50 Pixel pro Meter (Zoom 1). Stil nach PLAN §2b.
(function(root){
'use strict';
const K=root.GT.kern,R=root.GT.regeln;
const W=540,H=960,PPM=50;
const COL={paper:'#f6f1e7',paper2:'#ebe3d2',ink:'#1f2a44',ink2:'#545e73',grid:'rgba(31,42,68,.13)',line:'#d8cdb6',
  safe:'#56695f',risky:'#d9821a',crazy:'#b8402b',gold:'#f2b705',good:'#2b7149',bust:'rgba(184,64,43,.7)'};
const HEAD="'Barlow Condensed',system-ui,-apple-system,'Segoe UI',Arial,sans-serif";
const tierOf=id=>K.PIECE[id].tier;
const tierCol=id=>COL[tierOf(id)];

// Material je Teile-Satz und Stufe als kleines Muster (einmal erzeugt). Shop B3b: Standard, Holz, Stein, Glas.
// Standard: sicher glatt mit Fuge, riskant Schraffur, verrückt Warnstreifen. Die Stufe bleibt in jedem Satz am Farbton erkennbar.
const SETS={
  standard:{safe:COL.safe,risky:COL.risky,crazy:COL.crazy},
  wood:{safe:'#9a6b3f',risky:'#c48a3a',crazy:'#7a3a24'},
  stone:{safe:'#7f8790',risky:'#a8957a',crazy:'#8a5a55'},
  glass:{safe:'rgba(120,170,190,.55)',risky:'rgba(230,170,80,.55)',crazy:'rgba(210,90,70,.55)'},
};
const patterns={};
const pattern=(ctx,tier,set='standard')=>{
  const key=set+'/'+tier;if(patterns[key])return patterns[key];
  const base=(SETS[set]||SETS.standard)[tier];
  const c=(root.document?document.createElement('canvas'):null);if(!c)return base;
  const s=set==='wood'?32:16;c.width=c.height=s;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,s,s);
  if(set==='standard'){
    if(tier==='safe'){g.fillStyle='rgba(255,255,255,.13)';g.fillRect(0,0,s,s/2);g.fillStyle='rgba(31,42,68,.12)';g.fillRect(0,s-2,s,2);}
    else if(tier==='risky'){g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=3;g.beginPath();g.moveTo(-4,s+4);g.lineTo(s+4,-4);g.moveTo(-4,4);g.lineTo(4,-4);g.moveTo(s-4,s+4);g.lineTo(s+4,s-4);g.stroke();}
    else{g.fillStyle='rgba(31,42,68,.28)';g.beginPath();g.moveTo(0,0);g.lineTo(s/2,0);g.lineTo(0,s/2);g.closePath();g.fill();g.beginPath();g.moveTo(s,0);g.lineTo(s,s/2);g.lineTo(s/2,s);g.lineTo(0,s);g.closePath();g.fill();}
  }else if(set==='wood'){
    // Maserung: waagerechte Wellenlinien
    g.strokeStyle='rgba(40,20,5,.25)';g.lineWidth=1.5;
    for(let y=3;y<s;y+=7){g.beginPath();for(let x=0;x<=s;x+=4)g.lineTo(x,y+Math.sin((x+y*3)/s*Math.PI*2)*1.6);g.stroke();}
    g.fillStyle='rgba(255,255,255,.08)';g.fillRect(0,0,s,s/3);
  }else if(set==='stone'){
    // Körnung: feste Punkte (kein Zufall, damit jedes Bild gleich aussieht)
    const dots=[[2,3,.25],[9,2,.18],[13,7,.3],[5,9,.2],[11,13,.22],[3,14,.28],[7,6,.12],[14,12,.15]];
    for(const[x,y,a]of dots){g.fillStyle=`rgba(31,42,68,${a})`;g.fillRect(x,y,2,2);}
    g.fillStyle='rgba(255,255,255,.18)';g.fillRect(6,11,2,1);g.fillRect(1,7,1,2);
  }else if(set==='glass'){
    g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,0,s,3);
    g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1.5;g.beginPath();g.moveTo(2,s-2);g.lineTo(s-2,2);g.stroke();
  }
  return(patterns[key]=ctx.createPattern(c,'repeat'));
};
const look=ui=>(ui&&ui.look)||{set:'standard',bg:'day',gold:false};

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
  for(const p of v.fx){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.g??900)*dt;p.r+=p.vr*dt;p.life-=dt;if(p.dust){p.vx*=1-Math.min(1,dt*4);p.size+=dt*14;}}
  v.fx=v.fx.filter(p=>p.life>0&&p.y<H+40);
  v.shake=Math.max(0,v.shake-dt*3);
};
// Staub beim Aufprall (B4-2): Weltpunkt, Stärke 0..1. Nur Zeichnung.
const puff=(v,x,y,s)=>{
  const px=sx(v,x),py=sy(v,y),n=4+Math.round(10*s);
  for(let i=0;i<n;i++){const d=i%2?1:-1;v.fx.push({dust:true,x:px+d*Math.random()*30*(.5+s),y:py-Math.random()*4,vx:d*(40+Math.random()*140*s),vy:-20-Math.random()*60*s,g:60,r:0,vr:0,size:3+Math.random()*4,c:'rgba(84,94,115,.35)',life:.35+Math.random()*.35});}
};
const confetti=(v,n=140)=>{
  const cs=[COL.gold,COL.risky,COL.crazy,COL.safe,COL.ink];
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
const drawPiece=(ctx,v,pc,set)=>{
  const list=K.worldShapes(pc.body,pc.id);
  for(const sh of list)if(!sh.poly)sh.ang=pc.body.getAngle()+Math.PI/2;
  ctx.fillStyle=pattern(ctx,tierOf(pc.id),set);ctx.strokeStyle=COL.ink;ctx.lineWidth=2.5;ctx.lineJoin='round';
  pathShapes(ctx,v,list);
};
// Geisterbild beim Zielen: exakte 90°-Drehung, Position wie beim Abwurf
const ghostShapes=(id,rot,x,y)=>K.shapes(id).map(sh=>sh.poly?{poly:sh.poly.map(p=>{const[a,b]=K.rotPt(p,rot);return[x+a,y+b];})}:{circle:sh.circle,x,y,ang:rot*Math.PI/2+Math.PI/2});

// Auftreffpunkt (PLAN B2b-3): höchste Stelle von Turm oder Plattform unter der Breite des Teils. Reine Geometrie.
const surfaceY=(run,a,b)=>{
  let best=null;const pw=(run.platformW||R.world.platformW)/2;
  if(b>=-pw&&a<=pw)best=0;
  for(const pc of run.pieces){
    for(const sh of K.worldShapes(pc.body,pc.id)){
      if(sh.poly){
        const P=sh.poly;
        for(let i=0;i<P.length;i++){
          const [x1,y1]=P[i],[x2,y2]=P[(i+1)%P.length];
          const lo=Math.max(a,Math.min(x1,x2)),hi=Math.min(b,Math.max(x1,x2));
          if(lo>hi)continue;
          const yAt=x=>x2===x1?Math.max(y1,y2):y1+(y2-y1)*(x-x1)/(x2-x1);
          const y=Math.max(yAt(lo),yAt(hi));
          if(best==null||y>best)best=y;
        }
      }else{
        const dx=Math.max(0,Math.abs(sh.x-Math.max(a,Math.min(b,sh.x))));
        if(dx<sh.circle){const y=sh.y+Math.sqrt(sh.circle*sh.circle-dx*dx);if(best==null||y>best)best=y;}
      }
    }
  }
  return best;
};
const landing=(run,id,rot,x)=>{const bb=K.bbox(id,rot);const a=x-bb.w/2,b=x+bb.w/2;return{a,b,y:surfaceY(run,a,b)};};

const text=(ctx,s,x,y,size,col,align='left',weight=800,font=HEAD)=>{ctx.font=`${weight} ${size}px ${font}`;ctx.textAlign=align;ctx.fillStyle=col;ctx.fillText(s,x,y);};

// Hintergründe (Shop B3b): Tag (Papier), Abend (warmer Verlauf mit Sonne), Baustelle (Gerüst und Kran). Nur Zeichnung.
const drawBackground=(ctx,bg,v)=>{
  const g=ctx.createLinearGradient(0,0,0,H);
  if(bg==='dusk'){g.addColorStop(0,'#f3e2c8');g.addColorStop(0.6,'#f0c9a4');g.addColorStop(1,'#e6ad8f');}
  else{g.addColorStop(0,COL.paper);g.addColorStop(1,COL.paper2);}
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(bg==='dusk'){
    const sy0=H*0.62-Math.max(0,v.bottom)*6;
    ctx.fillStyle='rgba(242,183,5,.35)';ctx.beginPath();ctx.arc(W*0.72,sy0,70,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(184,64,43,.10)';ctx.fillRect(0,H*0.78,W,H*0.22);
  }else if(bg==='site'){
    // Kran rechts und Gerüst-Gitter links, wandern langsam mit der Kamera
    const off=(v.bottom*ppm(v)*0.35)%40;
    ctx.strokeStyle='rgba(31,42,68,.10)';ctx.lineWidth=3;
    for(let y=-40+off;y<H;y+=40){ctx.beginPath();ctx.moveTo(40,y);ctx.lineTo(110,y);ctx.moveTo(40,y);ctx.lineTo(110,y+40);ctx.stroke();}
    ctx.beginPath();ctx.moveTo(40,0);ctx.lineTo(40,H);ctx.moveTo(110,0);ctx.lineTo(110,H);ctx.stroke();
    ctx.strokeStyle='rgba(242,183,5,.45)';ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(W-70,H);ctx.lineTo(W-70,150);ctx.lineTo(W-260,150);ctx.moveTo(W-70,150);ctx.lineTo(W-20,150);ctx.moveTo(W-70,190);ctx.lineTo(W-110,150);ctx.stroke();
    ctx.strokeStyle='rgba(31,42,68,.18)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W-230,150);ctx.lineTo(W-230,260);ctx.stroke();
  }
};
const draw=(ctx,run,v,ui)=>{
  ctx.save();
  const L=look(ui);
  drawBackground(ctx,L.bg,v);
  if(v.shake>0)ctx.translate((Math.random()-.5)*v.shake*10,(Math.random()-.5)*v.shake*10);
  // Höhenmarken wie ein Zollstock am linken Rand
  const p=ppm(v),y0=Math.floor(v.bottom),y1=Math.ceil(v.bottom+H/p);
  ctx.lineWidth=2;
  for(let m=Math.max(0,y0);m<=y1;m++){
    const yy=sy(v,m),major=m%5===0;
    ctx.strokeStyle=major?'rgba(31,42,68,.35)':COL.grid;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(major?30:14,yy);ctx.stroke();
    if(major&&m>0)text(ctx,m+' M',36,yy+8,24,COL.ink2,'left',700);
  }
  // Absturzlinie
  ctx.lineWidth=2;ctx.strokeStyle=COL.bust;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(0,sy(v,R.world.bustY));ctx.lineTo(W,sy(v,R.world.bustY));ctx.stroke();ctx.setLineDash([]);
  // Plattform mit Warnstreifen
  const pw=run.platformW||R.world.platformW,ph=R.world.platformH,px=sx(v,-pw/2),py=sy(v,0),pwp=pw*p,php=ph*p;
  ctx.fillStyle='rgba(31,42,68,.10)';ctx.fillRect(px+8,sy(v,-ph),pwp-16,Math.max(0,H-sy(v,-ph)));
  ctx.fillStyle=L.gold?COL.gold:COL.ink;ctx.fillRect(px,py,pwp,php);
  if(L.gold){ctx.strokeStyle=COL.ink;ctx.lineWidth=2.5;ctx.strokeRect(px,py,pwp,php);ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(px+4,py+php*0.55,pwp-8,3);}
  ctx.save();ctx.beginPath();ctx.rect(px,py,pwp,php*0.45);ctx.clip();ctx.fillStyle=L.gold?COL.ink:COL.gold;
  for(let s=-php;s<pwp+php;s+=18){ctx.beginPath();ctx.moveTo(px+s,py+php*0.45);ctx.lineTo(px+s+9,py+php*0.45);ctx.lineTo(px+s+9+php*.45,py);ctx.lineTo(px+s+php*.45,py);ctx.closePath();ctx.fill();}
  ctx.restore();
  // Teile
  for(const pc of run.pieces)drawPiece(ctx,v,pc,L.set);
  // Zielen: Fallweg, Auftreffpunkt, Geisterbild
  if(run.state==='aim'&&run.current){
    const id=run.current,rot=ui.aimRot,x=ui.aimX,y=K.spawnY(run,id,rot),bb=K.bbox(id,rot);
    const LD=landing(run,id,rot,x),hit=LD.y!=null;
    const yLand=hit?LD.y:R.world.bustY;
    ctx.strokeStyle='rgba(31,42,68,.35)';ctx.lineWidth=2;ctx.setLineDash([6,8]);
    ctx.beginPath();ctx.moveTo(sx(v,x),sy(v,y-bb.h/2));ctx.lineTo(sx(v,x),sy(v,yLand));ctx.stroke();ctx.setLineDash([]);
    // Klammer an der Auftreffstelle
    const ya=sy(v,yLand),xa=sx(v,LD.a),xb=sx(v,LD.b);
    const yb=ya-5,br=()=>{ctx.beginPath();ctx.moveTo(xa,yb-14);ctx.lineTo(xa,yb);ctx.lineTo(xb,yb);ctx.lineTo(xb,yb-14);ctx.stroke();};
    ctx.lineJoin='round';ctx.strokeStyle=COL.paper;ctx.lineWidth=7;br();
    ctx.strokeStyle=hit?COL.ink:COL.crazy;ctx.lineWidth=3;ctx.setLineDash(hit?[10,5]:[4,4]);br();ctx.setLineDash([]);
    const cx=sx(v,x);ctx.fillStyle=hit?COL.ink:COL.crazy;ctx.beginPath();ctx.moveTo(cx-8,yb-14);ctx.lineTo(cx+8,yb-14);ctx.lineTo(cx,yb-3);ctx.closePath();ctx.fill();
    if(!hit)text(ctx,'MISS',sx(v,x),ya-16,26,COL.crazy,'center');
    ctx.globalAlpha=0.6;ctx.fillStyle=pattern(ctx,tierOf(id),L.set);ctx.strokeStyle=COL.ink;ctx.lineWidth=2.5;
    pathShapes(ctx,v,ghostShapes(id,rot,x,y));ctx.globalAlpha=1;
  }
  ctx.restore();
  // Kopfzeile
  ctx.fillStyle=COL.paper;ctx.fillRect(0,0,W,110);
  ctx.fillStyle=COL.ink;ctx.fillRect(0,108,W,3);
  text(ctx,'POT',20,34,26,COL.ink2,'left',700);
  text(ctx,K.fmt(ui.shownPot!=null?ui.shownPot:run.pot),18,96,70,COL.ink);
  text(ctx,'PIECE '+(run.settled+(run.state==='fall'||run.state==='aim'?1:0)),W-20,34,26,COL.ink2,'right',700);
  if(ui.best>0&&run.state!=='bust'&&run.pot>ui.best&&run.turn>1){
    const bw=128,bx=W-20-bw,by=48;ctx.fillStyle=COL.gold;ctx.fillRect(bx,by,bw,30);ctx.strokeStyle=COL.ink;ctx.lineWidth=2;ctx.strokeRect(bx,by,bw,30);
    text(ctx,'NEW BEST',bx+bw/2,by+23,22,COL.ink,'center');
  }else if(run.state==='fall'||ui.wobble>0.02){
    const w=Math.min(1,(ui.wobble||0)/2.5),bx=W-200,by=52,bw=180,bh=18;
    text(ctx,'WOBBLE',W-20,by+46,22,COL.ink2,'right',700);
    ctx.fillStyle='rgba(31,42,68,.10)';ctx.fillRect(bx,by,bw,bh);
    ctx.fillStyle=w<.35?COL.good:w<.7?COL.risky:COL.crazy;ctx.fillRect(bx,by,bw*w,bh);
    ctx.strokeStyle=COL.ink;ctx.lineWidth=2;ctx.strokeRect(bx,by,bw,bh);
  }
  // Großer Text
  if(ui.banner){
    ctx.fillStyle='rgba(246,241,231,.92)';ctx.fillRect(0,H*0.40-72,W,128);
    ctx.fillStyle=COL.ink;ctx.fillRect(0,H*0.40-72,W,3);ctx.fillRect(0,H*0.40+53,W,3);
    text(ctx,ui.banner.big,W/2,H*0.40+2,78,ui.banner.col||COL.ink,'center');
    if(ui.banner.small)text(ctx,ui.banner.small,W/2,H*0.40+42,32,COL.ink2,'center',700);
  }
  for(const q of v.fx){if(q.dust){ctx.globalAlpha=Math.min(1,q.life*3);ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,q.size,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;continue;}ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r);ctx.fillStyle=q.c;ctx.fillRect(-5,-3,10,6);ctx.restore();}
};

// kleines SVG eines Teils für die Karten
const svgIcon=(id,size=64)=>{
  const rot=0,bb=K.bbox(id,rot),s=(size-8)/Math.max(bb.w,bb.h,1.6),c=size/2;
  const parts=K.shapes(id).map(sh=>sh.poly?`<polygon points="${sh.poly.map(([x,y])=>`${(c+x*s).toFixed(1)},${(c-y*s).toFixed(1)}`).join(' ')}"/>`:`<circle cx="${c}" cy="${c}" r="${(sh.circle*s).toFixed(1)}"/>`).join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><g fill="${tierCol(id)}" stroke="${COL.ink}" stroke-width="2.5" stroke-linejoin="round">${parts}</g></svg>`;
};
// eigene Ikonen (keine Emojis)
const ICON={
  soundOn:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  soundOff:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  left:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L6 12l9 8z" fill="currentColor"/></svg>',
  right:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l9 8-9 8z" fill="currentColor"/></svg>',
  rotate:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 3v5h-5"/></svg>',
};

const A={W,H,PPM,COL,HEAD,ICON,SETS,createView,update,draw,confetti,puff,svgIcon,tierCol,landing,surfaceY,toWorldX:(v,px)=>(px-W/2)/ppm(v)};
(root.GT=root.GT||{}).ansicht=A;
})(window);
