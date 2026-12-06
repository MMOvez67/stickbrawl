// Zweiklang – kleine Klänge mit Web Audio (keine Dateien). Jede gewertete Karte spielt einen Ton, Gleichklang einen Akkord.
(function(g){
let ctx=null,an=true;
const PENTA=[0,2,4,7,9];
function init(){if(ctx)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){ctx=null;}}
function ton(freq,dur,typ,vol,delay){
  if(!ctx||!an)return;if(ctx.state==='suspended')ctx.resume();
  const t=ctx.currentTime+(delay||0),o=ctx.createOscillator(),gn=ctx.createGain();
  o.type=typ||'triangle';o.frequency.value=freq;
  gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(vol||.12,t+.012);gn.gain.exponentialRampToValueAtTime(.0008,t+dur);
  o.connect(gn);gn.connect(ctx.destination);o.start(t);o.stop(t+dur+.05);
}
const stufe=i=>261.63*Math.pow(2,(Math.floor(i/5)*12+PENTA[((i%5)+5)%5])/12);
g.ZK_TON={
  init,
  an:()=>an,
  schalte(){an=!an;return an;},
  tick(){ton(990,.04,'square',.025);},
  wahl(p){ton(p?392:523.25,.14,'triangle',.11);ton(p?784:1046.5,.08,'sine',.04);},
  ab(){ton(330,.08,'triangle',.06);},
  note(i){ton(stufe(i+3),.38,'triangle',.14);ton(stufe(i+3)*2,.22,'sine',.045);},
  gb(){ton(1046.5,.14,'sine',.08);ton(1318.5,.2,'sine',.07,.05);},
  akkord(){[261.63,329.63,392,523.25,659.25].forEach((x,i)=>ton(x,1.1,'triangle',.09,i*.035));},
  stumm(){ton(98,.28,'sawtooth',.05);},
  kasse(){ton(1318.5,.08,'square',.04);ton(1760,.2,'square',.04,.07);},
  misch(){for(let i=0;i<5;i++)ton(180+i*55,.05,'square',.025,i*.03);},
  sieg(){[0,2,4,5,7,10].forEach((x,i)=>ton(stufe(x+5),.45,'triangle',.11,i*.09));},
  verloren(){[4,2,0,-1].forEach((x,i)=>ton(stufe(x+5),.6,'sine',.1,i*.22));},
  fehler(){ton(140,.14,'square',.04);},
};
})(this);
