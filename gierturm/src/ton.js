// Gierturm – kleine Synth-Töne (WebAudio). Alles geht über einen Ausgang, den clip.js (B3) mit aufnehmen kann.
// Math.random ist hier erlaubt (nur Rauschen), der Kern wird nie berührt.
(function(root){
'use strict';
let AC=null,out=null,muted=false,last={};
const ctx=()=>{
  if(AC)return AC;
  try{AC=new (root.AudioContext||root.webkitAudioContext)();out=AC.createGain();out.gain.value=0.5;out.connect(AC.destination);}catch(e){AC=null;}
  return AC;
};
const tone=(f,dur,type='sine',vol=0.3,slide=0,delay=0)=>{
  const a=ctx();if(!a||muted)return;const t=a.currentTime+delay;
  const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+0.02);
};
const noise=(dur,vol=0.3,freq=800)=>{
  const a=ctx();if(!a||muted)return;const n=Math.floor(a.sampleRate*dur),buf=a.createBuffer(1,n,a.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=buf;f.type='lowpass';f.frequency.value=freq;g.gain.value=vol;
  s.connect(f);f.connect(g);g.connect(out);s.start();
};
// höchstens ein Ton derselben Art alle `ms` Millisekunden
const gate=(k,ms)=>{const n=Date.now();if(last[k]&&n-last[k]<ms)return false;last[k]=n;return true;};
const T={
  unlock(){const a=ctx();if(a&&a.state==='suspended')a.resume();},
  impact(strength){if(!gate('hit',70))return;const s=Math.min(1,strength);tone(90+60*s,0.12+0.1*s,'triangle',0.15+0.35*s,0.5);noise(0.06+0.06*s,0.12+0.25*s,500+900*s);},
  card(){if(gate('card',60))tone(660,0.08,'square',0.12);},
  move(){if(gate('move',50))tone(420,0.03,'sine',0.05);},
  drop(){tone(520,0.12,'sine',0.15,0.6);},
  settle(){tone(880,0.09,'sine',0.12);tone(1320,0.12,'sine',0.1,1,0.07);},
  bank(){[523,659,784,1047].forEach((f,i)=>tone(f,0.25,'triangle',0.22,1,i*0.08));},
  bust(){noise(0.7,0.5,1200);tone(160,0.9,'sawtooth',0.25,0.3);},
  setMuted(m){muted=!!m;},get muted(){return muted;},
  get context(){return ctx();},get output(){ctx();return out;},
};
if(typeof module!=='undefined'&&module.exports)module.exports=T;else(root.GT=root.GT||{}).ton=T;
})(typeof window!=='undefined'?window:globalThis);
