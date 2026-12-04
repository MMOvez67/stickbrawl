// Gierturm – Clip 9:16 (PLAN §Teilen und Clip, B3-4). Spielt das Finale einer Partie aus Seed und Protokoll neu ab
// und nimmt es als webm auf (1080 × 1920, 30 Bilder/s, Ton über den gemeinsamen Ausgang von ton.js).
// Bis kurz vor der vorletzten Kartenwahl wird ohne Zeichnen vorgespult, danach in Echtzeit gezeichnet, am Ende 2 s Standbild.
// Wartezeiten der Spielerin (Turm ruht, nächste Eingabe weit weg) werden übersprungen; die Physik läuft trotzdem Tick für Tick.
(function(root){
'use strict';
const {kern:K,regeln:R,ansicht:A,ton:T}=root.GT;
const CW=1080,CH=1920,TOP=210,BOT=230;
const GH=CH-TOP-BOT,GW=Math.round(GH*A.W/A.H),GX=Math.round((CW-GW)/2);
const LEAD=30,IDLE=40,HOLD=2;   // Ticks vor der vorletzten Wahl, Ticks Wartezeit vor einer Eingabe, Sekunden Standbild

const supported=()=>typeof root.MediaRecorder!=='undefined'&&typeof HTMLCanvasElement!=='undefined'&&!!HTMLCanvasElement.prototype.captureStream;
const txt=(x,s,px,py,size,col,align='center',w=800)=>{x.font=`${w} ${size}px ${A.HEAD}`;x.fillStyle=col;x.textAlign=align;x.textBaseline='alphabetic';x.fillText(s,px,py);};

// opt: {seed, log, endTick, sub, look} -> Promise<{blob, mime, frames, seconds}> (blob null, wenn der Browser nicht aufnehmen kann)
function record(opt){
  return new Promise(resolve=>{
    if(!supported()){resolve({blob:null});return;}
    const log=opt.log.slice(),picks=log.map((e,i)=>e.type==='pick'?i:-1).filter(i=>i>=0);
    const from=picks.length>=2?picks[picks.length-2]:0;
    const startTick=Math.max(from>0?log[from-1].tick:0,(log[from]?log[from].tick:0)-LEAD);
    const run=K.replay(opt.seed,log.slice(0,from),startTick);
    let next=from;
    const view=A.createView(),ui={aimX:0,aimRot:0,wobble:0,banner:null,peak:K.towerTop(run),shownPot:null,best:0,look:opt.look};
    for(let i=0;i<120;i++)A.update(view,run,ui,1/60);
    let impact=0;run.world.on('post-solve',(c,imp)=>{const n=imp.normalImpulses;for(let i=0;i<n.length;i++)if(n[i]>impact)impact=n[i];});

    const g=document.createElement('canvas');g.width=A.W;g.height=A.H;const gx=g.getContext('2d');
    const c=document.createElement('canvas');c.width=CW;c.height=CH;const x=c.getContext('2d');
    const res=()=>K.result(run);
    const compose=()=>{
      A.draw(gx,run,view,ui);
      x.fillStyle=A.COL.paper;x.fillRect(0,0,CW,CH);
      txt(x,R.GAME_NAME,CW/2,120,110,A.COL.ink);
      x.fillStyle=A.COL.gold;x.fillRect(CW/2-150,140,300,10);
      txt(x,opt.sub||'',CW/2,196,44,A.COL.ink2,'center',700);
      x.drawImage(g,0,0,A.W,A.H,GX,TOP,GW,GH);
      x.strokeStyle=A.COL.ink;x.lineWidth=6;x.strokeRect(GX,TOP,GW,GH);
      const done=run.state==='bust'||run.state==='banked';
      if(done){
        const r=res();
        txt(x,r.bust?`BUST. Lost ${K.fmt(r.lost)}`:`BANKED ${K.fmt(r.banked)}`,CW/2,CH-BOT+105,92,r.bust?A.COL.crazy:A.COL.good);
        txt(x,'How greedy are you?',CW/2,CH-BOT+180,52,A.COL.ink2,'center',700);
      }else{
        txt(x,'POT',CW/2-20,CH-BOT+108,52,A.COL.ink2,'right',700);
        txt(x,K.fmt(run.pot),CW/2,CH-BOT+108,96,A.COL.ink,'left');
        txt(x,`piece ${run.settled+1}`,CW/2,CH-BOT+180,46,A.COL.ink2,'center',700);
      }
    };
    compose();

    const stream=c.captureStream(30);let tap=null;
    try{const ac=T.context,out=T.output;if(ac&&out&&ac.createMediaStreamDestination){tap=ac.createMediaStreamDestination();out.connect(tap);tap.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr));}}catch(e){tap=null;}
    const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))||'';
    const mr=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:8e6}:{videoBitsPerSecond:8e6});
    const chunks=[];mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
    let frames=0,hold=0,ending=false,acc=0,last=0,t0=performance.now();
    const finish=()=>{
      mr.onstop=()=>{try{if(tap)T.output.disconnect(tap);}catch(e){}resolve({blob:new Blob(chunks,{type:'video/webm'}),mime:mime||'video/webm',frames,seconds:(performance.now()-t0)/1000});};
      mr.stop();
    };

    const applyInputs=()=>{
      while(next<log.length&&log[next].tick===run.tick&&!(run.state==='bust'||run.state==='banked')){
        const e=log[next++];if(!K.input(run,e))break;
        if(e.type==='pick'){T.card();const d=log.slice(next).find(q=>q.type==='drop');ui.aimRot=d?d.rot:0;ui.aimX=d?d.x:K.topCenter(run);}
        else if(e.type==='drop')T.drop();
        else if(e.type==='bank'){ui.banner={big:'BANKED',small:K.fmt(run.pot),col:A.COL.good};A.confetti(view);T.bank();}
      }
    };
    const oneTick=()=>{
      applyInputs();
      if(run.state==='banked')return;
      const before=run.state;impact=0;K.step(run);
      let w=0;for(const pc of run.pieces){const b=pc.body;w=Math.max(w,b.getLinearVelocity().length()+Math.abs(b.getAngularVelocity())*R.calm.angW);}
      ui.wobble=run.state==='fall'?w:ui.wobble*0.95;ui.peak=Math.max(ui.peak,K.towerTop(run));
      if(impact>2)T.impact(Math.min(1,impact/25));
      if(before==='fall'&&run.state==='offer')T.settle();
      if(run.state==='bust'&&before!=='bust'){ui.banner={big:'BUST',small:'lost '+K.fmt(run.lost),col:A.COL.crazy};view.shake=1;T.bust();}
    };
    const skipIdle=()=>{
      // Spielerin denkt nach: Turm steht still, nächste Eingabe ist weit weg -> ohne Bild bis kurz davor
      if(next>=log.length||!(run.state==='offer'||run.state==='aim')||!K.isCalm(run))return;
      while(run.tick<log[next].tick-IDLE&&(run.state==='offer'||run.state==='aim'))K.step(run);
    };
    const frame=t=>{
      const dt=Math.min(0.1,last?(t-last)/1000:1/60);last=t;
      if(!ending){
        acc+=dt;let n=0;
        while(acc>=1/R.world.hz&&n<8){skipIdle();oneTick();acc-=1/R.world.hz;n++;if(run.state==='bust'||run.state==='banked')break;}
        if(run.state==='bust'||run.state==='banked'||next>=log.length&&opt.endTick!=null&&run.tick>opt.endTick+R.calm.maxTicks){ending=true;hold=HOLD;}   // zweite Bedingung: Sicherung
      }else{
        hold-=dt;if(run.state==='bust')K.step(run);
      }
      A.update(view,run,ui,dt);compose();frames++;
      if(ending&&hold<=0){finish();return;}
      requestAnimationFrame(frame);
    };
    mr.start(250);requestAnimationFrame(frame);
  });
}

(root.GT=root.GT||{}).clip={record,supported,size:{w:CW,h:CH}};
})(window);
