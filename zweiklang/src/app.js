// Zweiklang – Oberfläche, Eingabe (Tastatur, zwei Controller, Maus), Animationen.
(function(){
const K=ZK,R=K.R,T=ZK_TON,B=ZK_BUEHNE;
const $=s=>document.querySelector(s);
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;};
const fmt=n=>K.kurz(n);
const fmtM=n=>n>=1e5?K.kurz(n):(Math.round(n*100)/100).toLocaleString('de-DE');
const warte=ms=>new Promise(r=>setTimeout(r,ms*V.tempo*(V.schnell?.3:1)));
// Kartenzeichen: selbst gezeichnet, wie aus Papier geschnitten
const STRAHL=Array.from({length:12},(_,i)=>{const a=Math.PI*i/6,l=i%2?9.2:11.4,w=.26,P=(r,d)=>`${(12+Math.cos(a+d)*r).toFixed(2)} ${(12+Math.sin(a+d)*r).toFixed(2)}`;return`M${P(6.4,-w)} L${P(l,0)} L${P(6.4,w)}Z`;}).join(' ');
const SYM={
  sonne:`<svg viewBox="0 0 24 24"><path fill="currentColor" d="${STRAHL}"/><circle cx="12" cy="12" r="5.7" fill="currentColor"/><circle cx="12" cy="12" r="3.7" fill="#fffbf3" opacity=".32"/><circle cx="10.6" cy="10.6" r="1.2" fill="#fffbf3" opacity=".7"/></svg>`,
  mond:`<svg viewBox="0 0 24 24"><path fill="currentColor" d="M14.8 2.4A9.7 9.7 0 1 0 21.6 17.4 7.9 7.9 0 1 1 14.8 2.4z"/><circle cx="8.2" cy="14.6" r="1.35" fill="#fffbf3" opacity=".35"/><circle cx="11.2" cy="18.6" r=".9" fill="#fffbf3" opacity=".35"/><path fill="currentColor" d="M19 3.2l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/></svg>`,
  blatt:`<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4.2 20.4C3.5 10.8 9.8 3.4 21.2 3c.3 11.2-6.9 17.7-17 17.4z"/><g stroke="#fffbf3" stroke-width="1.15" stroke-linecap="round" fill="none" opacity=".85"><path d="M5.6 18.9 17.4 7"/><path d="M9.2 15.3 9 11.2M12.3 12.2l.1-3.6M15 9.5l.4-2.4M9.2 15.3l4 .3M12.3 12.2l3.6.3"/></g><path d="M4.2 20.4 2.6 22" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  funke:`<svg viewBox="0 0 24 24"><path fill="currentColor" d="M11 2 13.1 9.4 20.5 11.5 13.1 13.6 11 21 8.9 13.6 1.5 11.5 8.9 9.4z"/><path fill="currentColor" d="M19.3 15.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/><circle cx="19" cy="4.6" r="1.3" fill="currentColor"/><circle cx="11" cy="11.5" r="1.6" fill="#fffbf3" opacity=".45"/></svg>`,
};
const MUENZE=`<svg class="muenze" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#bf8a1c"/><circle cx="10" cy="10" r="6.2" fill="none" stroke="#fff3cf" stroke-width="1.6"/></svg>`;
const STERN=`<svg class="muenze" viewBox="0 0 20 20"><path fill="#bf8a1c" d="M10 1.2l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1L10 14.8l-5.4 3 1.2-6.1L1.3 7.5l6.1-.7z"/></svg>`;

// ---------- Speicher (bleibt über Läufe) ----------
const SAVE_KEY='zweiklang.v1';
const save={namen:['Links','Rechts'],sterne:0,frei:[],album:[],best:-1,laeufe:0,siege:0,tempo:1,ton:'alles'};
try{Object.assign(save,JSON.parse(localStorage.getItem(SAVE_KEY))||{});}catch(e){}
const speichern=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}};

let st=null;
const V={modus:'weg',cur:[0,0],mcur:[0,0],hcur:0,bereit:[false,false],busy:false,schnell:false,tempo:[1,.5,.25].includes(save.tempo)?save.tempo:1,handSnap:null,gesehen:[new Set(),new Set()],frage:[null,null],msgT:[0,0],ende:null,gkAbend:0};
T.setzeModus(save.ton);
const TEMPI=[1,.5,.25],tempoName=t=>({1:'1×',.5:'2×',.25:'4×'})[t]||'Test';

// ---------- Bühne skalieren ----------
let scale=1;
function skaliere(){const b=$('#buehne');scale=Math.min(innerWidth/1280,innerHeight/720);b.style.transform=`scale(${scale})`;b.style.left=((innerWidth-1280*scale)/2)+'px';b.style.top=((innerHeight-720*scale)/2)+'px';}
addEventListener('resize',skaliere);
function lage(e){const b=e.getBoundingClientRect(),s=$('#buehne').getBoundingClientRect();return{x:(b.left-s.left)/scale,y:(b.top-s.top)/scale,w:b.width/scale,h:b.height/scale};}
function schwebe(text,e,farbe,dy){const r=lage(e),f=el('div','flt',text);f.style.left=(r.x+r.w/2)+'px';f.style.top=(r.y+(dy||-8))+'px';f.style.color=farbe||'var(--gold)';$('#schicht').appendChild(f);setTimeout(()=>f.remove(),1100);}
function pop(e){e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');}
const neu=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c);};

// ---------- Papiertheater ----------
const V2={szene:-1,ziel:-1};
function baueTheater(){
  $('#rahmen').innerHTML=B.rahmen();$('#faden').innerHTML=B.faden();
  $('#fig0').innerHTML=B.figur(0);$('#fig1').innerHTML=`<div class="spiegel">${B.figur(1)}</div>`;
}
function setzeSzene(k){const i=B.szenenNr(k);V2.ziel=i;if(i===V2.szene)return;V2.szene=i;$('#szene').innerHTML=B.szene(k);$('#theater').dataset.station=i;}
// Szenenwechsel hinter dem Vorhang (echte Zeit, nicht vom Tempo abhängig)
function zeigeSzene(k){
  const i=B.szenenNr(k);if(i===V2.ziel)return;
  if(V2.szene<0){setzeSzene(k);return;}
  V2.ziel=i;const th=$('#theater');th.classList.add('zu');T.vorhang();
  setTimeout(()=>{if(V2.ziel!==i)return;V2.szene=-2;setzeSzene(k);setTimeout(()=>{if(V2.ziel===i)th.classList.remove('zu');},140);},620);
}
// Auf dem Titel: die nächste Station, die ihr noch nicht geschafft habt
const wegSzene=()=>{let k=0;while(save.album.includes(k)&&k<R.stationen.length-1)k++;return k;};
function figur(p,c,ms){const f=$('#fig'+p);neu(f,c);if(ms)setTimeout(()=>f.classList.remove(c),ms);}
function figurenRuhe(){for(const p of [0,1])$('#fig'+p).classList.remove('hand','jubel','zitter','wipp');}
function bebe(stark){for(const s of ['#theater','#mitte']){const e=$(s);e.classList.remove('bebe','bebe2');void e.offsetWidth;e.classList.add(stark?'bebe2':'bebe');}}
function ruf(text){const r=$('#ruf');r.innerHTML='';const sp=el('span','',text),d=Math.max(500,dauer(1500));sp.style.setProperty('--d',d+'ms');r.appendChild(sp);setTimeout(()=>{if(sp.parentNode)sp.remove();},d+100);}
const dauer=ms=>ms*V.tempo*(V.schnell?.3:1);
const mitteVon=e=>{const r=lage(e);return{x:r.x+r.w/2,y:r.y+r.h/2};};
// Funken fliegen von einer Stelle zur anderen; das Versprechen löst sich bei der Ankunft
function flug(von,nach,farbe,n,ms){
  const d=dauer(ms);if(!von||!nach||d<60)return warte(ms);
  const a=mitteVon(von),b=mitteVon(nach),sch=$('#schicht');
  for(let i=0;i<n;i++){const f=el('div','funke');f.style.background=farbe;f.style.left=a.x+'px';f.style.top=a.y+'px';sch.appendChild(f);
    const ox=(Math.random()-.5)*34,oy=(Math.random()-.5)*22,mx=(b.x-a.x)/2+(Math.random()-.5)*130,my=Math.min(0,b.y-a.y)-36-Math.random()*56;
    const an=f.animate([{transform:`translate(${ox}px,${oy}px) scale(.5)`,opacity:0},{transform:`translate(${mx}px,${my}px) scale(1.15)`,opacity:1,offset:.45},{transform:`translate(${b.x-a.x}px,${b.y-a.y}px) scale(.45)`,opacity:.85}],
      {duration:d*(.78+Math.random()*.22),delay:i*d*.025,easing:'cubic-bezier(.45,0,.55,1)',fill:'forwards'});
    an.onfinish=()=>f.remove();}
  return new Promise(r=>setTimeout(r,d));
}
const KONF=['#cf5236','#1b6f6b','#bf8a1c','#e0a52c','#fffbf3','#c23a68','#3b5aa3','#4d8a3a'];
function konfetti(n,gross){
  const th=lage($('#theater')),sch=$('#schicht');
  for(let i=0;i<n;i++){const k=el('div','konf');k.style.background=KONF[i%KONF.length];k.style.left=(th.x+Math.random()*th.w)+'px';k.style.top=(th.y-14)+'px';sch.appendChild(k);
    const dx=(Math.random()-.5)*170,dy=th.h*(.55+Math.random()*(gross?1.9:.75)),rot=(Math.random()-.5)*960,d=1500+Math.random()*1300;
    const an=k.animate([{transform:'translate(0,0) rotate(0deg)',opacity:1},{transform:`translate(${dx*.4}px,${dy*.5}px) rotate(${rot*.5}deg)`,opacity:1,offset:.5},{transform:`translate(${dx}px,${dy}px) rotate(${rot}deg)`,opacity:0}],
      {duration:d,delay:Math.random()*(gross?700:280),easing:'cubic-bezier(.25,.6,.45,1)',fill:'forwards'});an.onfinish=()=>k.remove();}
}

// ---------- Steuerungshinweise ----------
const pads={map:{},prev:{},rep:{}};
const padVon=p=>Object.keys(pads.map).some(k=>pads.map[k]===p);
function tasten(p){
  if(padVon(p))return'Controller: Steuerkreuz · A wählen · X tauschen · Y bereit · B leeren';
  return p===0?'Tastatur: A D bewegen · W wählen · S tauschen · Leertaste bereit':'Tastatur: ← → bewegen · ↑ wählen · ↓ tauschen · Enter bereit';
}
const kbd=(p,a)=>padVon(p)?{wahl:'A',tausch:'X',bereit:'Y'}[a]:(p===0?{wahl:'W',tausch:'S',bereit:'Leertaste'}:{wahl:'↑',tausch:'↓',bereit:'Enter'})[a];

// ---------- Seiten aufbauen ----------
function baueSeiten(){
  for(const p of [0,1]){
    const s=$('#seite'+p);
    s.innerHTML=`<div class="skopf"><span class="name"></span><span class="pille bereitP">bereit</span><span class="tausch"></span></div>
      <div class="gbs"></div><div class="hand"></div>
      <div class="sfuss"><button class="btn tauschB"></button><button class="btn bereit bereitB"></button><span class="msg"></span></div>
      <div class="tasten"></div>`;
    s.querySelector('.tauschB').onclick=()=>aktion(p,'tausch');
    s.querySelector('.bereitB').onclick=()=>aktion(p,'bereit');
  }
}
function karteEl(c){
  const f=R.farben[c.s],e=el('div','karte');e.dataset.id=c.id;e.style.setProperty('--f',f.col);
  e.innerHTML=`<span class="rang">${c.r}</span><span class="mini">${SYM[f.id]}</span><span class="sym">${SYM[f.id]}</span><span class="mini unten">${SYM[f.id]}</span><span class="rang unten">${c.r}</span>`;
  return e;
}
function msg(p,t){const m=$('#seite'+p+' .msg');m.textContent=t;clearTimeout(V.msgT[p]);V.msgT[p]=setTimeout(()=>{m.textContent='';},2600);}

// ---------- Zeichnen ----------
function renderTheater(){
  const th=$('#theater'),overlay=V.hilfe||['weg','geschafft','ende','gewonnen'].includes(V.modus);
  zeigeSzene(st?st.kapitel:wegSzene());
  th.classList.toggle('pause',!!st&&V.modus==='laden');th.classList.toggle('ruhe',overlay);
  if(st&&['spiel','anim','laden','geschafft','gewonnen'].includes(V.modus))T.musik.start(st.kapitel);else T.musik.stop();
  T.musik.stimmen(V.gkAbend);
  const tb=$('#tempoB');tb.innerHTML=`Tempo ${tempoName(V.tempo)}<kbd>T</kbd>`;
  $('#ton').textContent=T.modus()==='alles'?'':T.modus()==='effekte'?'Musik aus · M':'Ton aus · M';
}
function render(){
  renderTheater();
  if(!st){renderTafel();return;}
  renderKopf();renderSeiten();
  const laden=V.modus==='laden';
  $('#markt').classList.toggle('an',laden);$('#mitte').style.display=laden?'none':'';
  if(laden)renderMarkt();else if(V.modus==='spiel')renderVorschau();
  renderTafel();
}
function renderKopf(){
  const A=R.abende[st.abend];
  $('#station').textContent=`Station ${st.kapitel+1} · ${K.stationName(st.kapitel)}`;
  $('#abendZeile').innerHTML=st.gewitter?`<span class="gewitter">${A.name}: ${st.gewitter.name}</span> – ${st.gewitter.text}`:`${A.name} · Abend ${st.abend+1} von 3`;
  $('#pz').textContent=fmt(V.pzAnzeige!=null?V.pzAnzeige:st.punkte);$('#zz').textContent=fmt(st.ziel);
  const pzA=V.pzAnzeige!=null?V.pzAnzeige:st.punkte;
  $('#balken i').style.width=Math.min(100,100*pzA/st.ziel)+'%';$('#balken').classList.toggle('glut',pzA>=st.ziel);
  $('#zuege').innerHTML='Züge '+Array.from({length:st.zuegeGesamt},(_,i)=>`<b class="${i<st.zuegeLeft?'voll':''}"></b>`).join('');
  $('#gold').innerHTML=MUENZE+(V.goldAnzeige!=null?V.goldAnzeige:st.gold);
}
function renderSeiten(){
  const pv=V.modus==='spiel'?K.bewerte(st):null;
  for(const p of [0,1]){
    const s=$('#seite'+p);
    s.querySelector('.name').textContent=save.namen[p];
    const bp=s.querySelector('.bereitP');bp.classList.toggle('an',V.bereit[p]);bp.style.visibility=(V.modus==='spiel'||V.modus==='laden')&&V.bereit[p]?'visible':'hidden';
    s.querySelector('.tausch').textContent=`Tausch ${st.tausch[p]} · ${st.wahl[p].length}/${R.maxWahl} gewählt`;
    // Glücksbringer
    const g=s.querySelector('.gbs');g.innerHTML='';
    for(let i=0;i<R.plaetze;i++){const id=st.gb[p][i];
      const d=el('div','slot'+(id?' s'+K.GB[id].s:' leer'));d.dataset.slot=i;
      if(id){const x=K.GB[id];d.innerHTML=`<div class="sn">${x.name}</div><div class="st">${x.text}</div>`;d.title=x.text;}
      else d.textContent='freier Platz';
      if(V.modus==='laden'){const L=ladenListe();if(V.mcur[p]===L.slot0+i)d.classList.add('cur');d.onclick=()=>{V.mcur[p]=L.slot0+i;aktion(p,'wahl');};}
      g.appendChild(d);}
    // Hand
    const h=s.querySelector('.hand'),cards=(V.handSnap||st.hands)[p];
    const key=cards.map(c=>c.id).join(',');
    if(h.dataset.key!==key){h.innerHTML='';h.dataset.key=key;
      cards.forEach((c,i)=>{const e=karteEl(c);if(!V.gesehen[p].has(c.id)){e.classList.add('neu');e.style.animationDelay=(i*40)+'ms';V.gesehen[p].add(c.id);}
        e.onclick=()=>{V.cur[p]=i;aktion(p,'wahl');};h.appendChild(e);});}
    [...h.children].forEach((e,i)=>{const id=e.dataset.id,sel=st.wahl[p].includes(id);
      e.classList.toggle('cur',V.modus==='spiel'&&V.cur[p]===i);e.classList.toggle('sel',sel&&V.modus!=='anim');
      const nein=sel&&pv&&!pv.wert.includes(id);e.classList.toggle('nein',!!nein);
      let z=e.querySelector('.zaehlt');if(sel&&pv){if(!z){z=el('div','zaehlt');e.appendChild(z);}z.textContent=nein?'zählt nicht':'zählt';}else if(z)z.remove();});
    const tb=s.querySelector('.tauschB'),bb=s.querySelector('.bereitB');
    const spiel=V.modus==='spiel';
    tb.style.visibility=spiel?'visible':'hidden';tb.disabled=!st.tausch[p]||!st.wahl[p].length;
    tb.innerHTML=`Tauschen<kbd>${kbd(p,'tausch')}</kbd>`;
    bb.style.visibility=(spiel||V.modus==='laden')?'visible':'hidden';bb.classList.toggle('an',V.bereit[p]);
    bb.innerHTML=(V.bereit[p]?'Bereit!':(V.modus==='laden'?'Weiter':'Bereit'))+`<kbd>${kbd(p,'bereit')}</kbd>`;
    s.querySelector('.tasten').textContent=tasten(p);
  }
}
function renderVorschau(){
  const pv=K.bewerte(st);const gkAus=st.gewitter&&st.gewitter.keinGK;
  const gb=$('#gkBadge');gb.textContent=gkAus?'Kein Gleichklang heute':`Gleichklang ×${K.R.gleichklang===2&&st.gb.flat().includes('haendchen')?3:R.gleichklang}`;
  $('#theater').classList.toggle('gkVor',!!(pv&&pv.gk));
  if(!pv){$('#kombiName').innerHTML='';$('#pBox').textContent='–';$('#mBox').textContent='–';$('#tBox').textContent='';gb.classList.remove('an');
    $('#hinweis').textContent='Wählt Karten aus beiden Händen. Gewertet wird die beste Kombi.';return;}
  $('#kombiName').innerHTML=pv.name+(pv.stufe>1?`<small>Stufe ${pv.stufe}</small>`:'');
  $('#pBox').textContent=fmt(pv.p);$('#mBox').textContent=fmtM(pv.m);$('#tBox').textContent=fmt(pv.total);
  gb.classList.toggle('an',pv.gk);
  $('#hinweis').textContent=pv.gk?'Beide „Bereit“ = Zug spielen':(gkAus?'Beide „Bereit“ = Zug spielen':'Kommen Karten von euch beiden in die Kombi, zählt sie doppelt.');
}
function ladenListe(){const n=st.angebot.length;return{n,misch:n,slot0:n+1,len:n+1+R.plaetze};}
function renderMarkt(){
  const nA=st.abend+1>2?{k:st.kapitel+1,a:0}:{k:st.kapitel,a:st.abend+1};
  const tmp={kapitel:nA.k,abend:nA.a};const ziel=K.ziel(tmp);
  const gw=nA.a===2?` · <b>Gewitter:</b> ${st.gw.name} – ${st.gw.text}`:'';
  $('#mkopf').innerHTML=`<b>Markt</b> · Als Nächstes: <b>${R.abende[nA.a].name}</b> in Station ${nA.k+1} „${K.stationName(nA.k)}“, Ziel <b>${fmt(ziel)}</b>${gw}`;
  const box=$('#angebot');box.innerHTML='';const L=ladenListe();
  st.angebot.forEach((it,i)=>{
    const w=el('div','ware'+(it.art==='lied'?' lied':'')+(it.weg?' weg':''));
    if(it.art==='gb'){const x=K.GB[it.id];w.innerHTML=`<div class="art">Glücksbringer${x.s===3?' · selten':x.s===2?' · besonders':''}</div><div class="wname">${x.name}</div><div class="wtext">${x.text}</div>`;}
    else{const k=K.KOMBI[it.id],l=st.stufen[it.id]||1;w.innerHTML=`<div class="art">Lied · für euch beide</div><div class="wname">${k.name} → Stufe ${l+1}</div><div class="wtext">${k.name} gibt dauerhaft +${k.sp} Punkte und +${k.sm} Mult.</div>`;}
    w.innerHTML+=`<div class="wpreis">${it.weg?'verkauft':MUENZE+it.preis}</div>`;
    const kb=el('div','kaufen');
    if(it.art==='gb')[0,1].forEach(p=>{const b=el('button','',save.namen[p]);b.style.background=`var(--p${p})`;b.onclick=()=>{V.mcur[p]=i;aktion(p,'wahl');};kb.appendChild(b);});
    else{const b=el('button','','Kaufen');b.style.background='var(--tinte)';b.onclick=()=>{V.mcur[0]=i;aktion(0,'wahl');};kb.appendChild(b);}
    w.appendChild(kb);markiere(w,i);box.appendChild(w);});
  const m=el('div','ware misch',`<div class="wname">Neu mischen</div><div class="wpreis">${MUENZE+st.mischPreis}</div>`);
  m.onclick=()=>{V.mcur[0]=L.misch;aktion(0,'wahl');};markiere(m,L.misch);box.appendChild(m);
  $('#mfuss').innerHTML=`Wählen = kaufen · auf eigenem Glücksbringer = verkaufen · Lieder gelten für euch beide · beide „Weiter“ = nächster Abend`;
}
function markiere(w,i){for(const p of [0,1])if(V.mcur[p]===i){w.classList.add('c'+p);const m=el('span','marke m'+p,save.namen[p]);w.appendChild(m);}}

// ---------- Tafeln ----------
function zweier(){return`<div class="zweier"><span class="pille p0 ${V.bereit[0]?'an':''}">${save.namen[0]} ${V.bereit[0]?'bereit':'…'}</span><span class="pille p1 ${V.bereit[1]?'an':''}">${save.namen[1]} ${V.bereit[1]?'bereit':'…'}</span></div>`;}
function wegPfad(){
  const n=R.stationen.length,xs=R.stationen.map((_,i)=>4+i*(92/(n-1)));
  const ys=xs.map((_,i)=>i%2?62:26);
  const pts=xs.map((x,i)=>`${x*7.44},${ys[i]}`).join(' ');
  let h=`<div class="weg-pfad"><svg viewBox="0 0 744 120" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="rgba(43,37,33,.22)" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/></svg>`;
  R.stationen.forEach((s,i)=>{const da=save.album.includes(i);h+=`<div class="station ${da?'da':''}" style="left:${xs[i]}%;top:${ys[i]-13}px"><i></i>${i+1}. ${s}</div>`;});
  return h+'</div>';
}
function renderTafel(){
  const o=$('#overlay'),t=$('#tafel');t.classList.remove('weit');
  const an=V.hilfe||['weg','geschafft','ende','gewonnen'].includes(V.modus);
  o.classList.toggle('an',an);if(!an)return;
  if(V.hilfe){t.innerHTML=hilfeHTML();return;}
  if(V.modus==='weg'){
    const frei=save.frei;
    const himmel=R.himmel.map((h,i)=>{const f=frei.includes(h.id);return`<div class="stern ${f?'frei':(save.sterne<h.preis?'zuteuer':'')} ${V.hcur===i?'c':''}" data-i="${i}"><b>${h.name}</b>${h.text}<div class="sp">${f?'freigeschaltet':STERN+h.preis}</div></div>`;}).join('');
    t.classList.add('weit');
    t.innerHTML=`<h1><span class="a">Zwei</span><span class="b">klang</span></h1>
      <div class="unter">Ein Kartenspiel für zwei auf einer Couch. Gewertet wird immer die beste Kombi aus euren beiden Händen.</div>
      <div class="spalten"><div>
        <div class="namen"><label>Links<input id="n0" maxlength="12" style="--c:var(--p0)" value="${save.namen[0]}"></label><label>Rechts<input id="n1" maxlength="12" style="--c:var(--p1)" value="${save.namen[1]}"></label></div>
        <h3 style="margin-top:12px">Unser Weg</h3><p style="margin:0">${save.album.length} von ${R.stationen.length} Stationen geschafft · ${save.laeufe} Läufe${save.siege?` · ${save.siege}× ans Ziel`:''}</p>
        ${wegPfad()}
        <div class="steuer"><div style="--c:var(--p0)"><b>${save.namen[0]}</b> · ${tasten(0)}</div><div style="--c:var(--p1)"><b>${save.namen[1]}</b> · ${tasten(1)}</div></div>
      </div><div>
        <h3>Sternenhimmel <span style="font-weight:600;color:var(--weich)">· ${STERN}${save.sterne} Sterne</span></h3><p style="margin:0;font-size:13px">Sterne gibt es nach jedem Lauf. Was ihr hier freischaltet, bleibt für immer.</p>
        <div class="himmel">${himmel}</div>
      </div></div>
      ${zweier()}
      <div class="zweier" style="margin-top:10px"><button class="gross" id="los">Los geht's</button><button class="btn" id="hilfeB">Regeln <kbd>H</kbd></button></div>
      <div class="klein">Beide „Bereit“ startet · Controller einfach drücken: der erste gehört Links, der zweite Rechts · Sterne: auswählen und „wählen“ drücken</div>`;
    t.querySelectorAll('.stern').forEach(e=>e.onclick=()=>{V.hcur=+e.dataset.i;kaufeStern();});
    t.querySelector('#los').onclick=()=>starteLauf();
    t.querySelector('#hilfeB').onclick=()=>{V.hilfe=true;render();};
    for(const p of [0,1]){const inp=t.querySelector('#n'+p);inp.onchange=inp.oninput=()=>{save.namen[p]=(inp.value.trim()||['Links','Rechts'][p]).slice(0,12);speichern();if(st)renderSeiten();};}
    return;
  }
  if(V.modus==='geschafft'){
    const b=st.belohnung;
    t.innerHTML=`<h2>${st.abend===2?`Station ${st.kapitel+1} geschafft!`:'Abend geschafft!'}</h2>
      <p>${fmt(st.punkte)} von ${fmt(st.ziel)} Punkten${st.abend===2?` · „${K.stationName(st.kapitel)}“ liegt hinter euch.`:''}</p>
      <div class="liste"><span>${R.abende[st.abend].name}</span><b>+${b.abend}</b><span>Übrige Züge</span><b>+${b.zuege}</b><span>Zinsen</span><b>+${b.zins}</b>${b.spar?`<span>Sparschwein</span><b>+${b.spar}</b>`:''}</div>
      <p>Gold jetzt: <b style="color:var(--gold)">${st.gold}</b></p>${zweier()}
      <div class="zweier"><button class="gross" id="ok">Zum Markt</button></div><div class="klein">Beide „Bereit“ drücken</div>`;
    t.querySelector('#ok').onclick=()=>{V.bereit=[true,true];weiterOverlay();};return;
  }
  if(V.modus==='gewonnen'){
    t.innerHTML=`<h2>Für immer.</h2><p>Ihr habt alle ${R.stationen.length} Stationen eures Wegs geschafft. Bester Zug: ${fmt(st.stats.bester)} (${st.stats.besteKombi}).</p>
      ${wegPfad()}${zweier()}<div class="zweier"><button class="gross" id="ok">Zugabe spielen</button><button class="btn" id="end">Lauf beenden</button></div>
      <div class="klein">Beide „Bereit“ = Zugabe (endlos, Sterne gibt es am Ende) · Esc oder B = Lauf beenden</div>`;
    t.querySelector('#ok').onclick=()=>{V.bereit=[true,true];weiterOverlay();};t.querySelector('#end').onclick=()=>beendeLauf();return;
  }
  if(V.modus==='ende'){
    const e=V.ende;
    t.innerHTML=`<h2>${e.sieg?'Was für ein Weg.':'Der Abend ist vorbei.'}</h2>
      <p>Ihr kamt bis Station ${e.kapitel+1} „${K.stationName(e.kapitel)}“ · ${R.abende[e.abend].name}. ${fmt(e.punkte)} von ${fmt(e.ziel)} Punkten.</p>
      <p>Bester Zug: ${fmt(st.stats.bester)} (${st.stats.besteKombi||'–'}) · ${st.stats.gleichklaenge} Gleichklänge in ${st.stats.zuege} Zügen</p>
      <div class="liste"><span>Geschaffte Abende</span><b>+${e.t.abende}</b><span>Neue Stationen${e.t.neu.length?` (${e.t.neu.map(k=>K.stationName(k)).join(', ')})`:''}</span><b>+${e.t.stationen}</b>${e.t.sieg?`<span>Ans Ziel gekommen</span><b>+${e.t.sieg}</b>`:''}</div>
      <p>${STERN}<b style="color:var(--gold)">+${e.t.summe} Sterne</b> · jetzt ${save.sterne}. Im Sternenhimmel schaltet ihr damit Dauerhaftes frei.</p>${zweier()}
      <div class="zweier"><button class="gross" id="ok">Zu unserem Weg</button></div>`;
    t.querySelector('#ok').onclick=()=>{V.bereit=[true,true];weiterOverlay();};return;
  }
}
function hilfeHTML(){
  const rows=R.kombis.slice().reverse().map(k=>{const l=st?(st.stufen[k.id]||1):1;return`<b>${k.name}</b><span>${k.p+k.sp*(l-1)} Punkte</span><span>× ${k.m+k.sm*(l-1)} Mult</span><span>${l>1?'Stufe '+l:''}</span>`;}).join('');
  return`<h2>So spielt ihr</h2>
    <p>Jede Person hat eigene Karten und legt bis zu ${R.maxWahl} davon dazu. Aus allen gelegten Karten zählt die beste Kombi: Punkte der Kombi plus Kartenwerte, mal Mult.
    Stammen Karten der Kombi von <b>euch beiden</b>, gibt es <b>Gleichklang</b>: alles ×${R.gleichklang}. Erreicht das Ziel des Abends in ${R.zuege} Zügen. Tauschen wirft gewählte Karten ab und zieht neue.</p>
    <div class="kombis">${rows}</div>
    <p>Pro Station gibt es drei Abende: Kerzenlicht, Laternenfest und ein Gewitter mit einer Erschwernis. Nach jedem Abend kauft ihr im Markt Glücksbringer (jede Person für sich) und Lieder (für beide).
    Nach jedem Lauf gibt es Sterne. Damit schaltet ihr im Sternenhimmel Dinge frei, die für immer bleiben. Euer Ziel: alle ${R.stationen.length} Stationen eures Wegs.</p>
    <div class="klein">H oder Esc schließt · T Tempo der Wertung (1×, 2×, 4×) · M Ton: alles, nur Effekte, aus</div>`;
}

// ---------- Ablauf ----------
function starteLauf(){
  T.init();V.hilfe=false;
  const seed=+(new URLSearchParams(location.search).get('seed'))||Math.floor(Math.random()*2147483647)+1;
  st=K.neuerLauf(seed,{frei:save.frei});
  V.modus='spiel';V.cur=[0,0];V.bereit=[false,false];V.gesehen=[new Set(),new Set()];V.pzAnzeige=null;V.gkAbend=0;
  $('#reihe').innerHTML='';figurenRuhe();render();
}
function kaufeStern(){const h=R.himmel[V.hcur];const r=K.kaufeHimmel(save,h.id);if(r.ok){T.kasse();speichern();}else T.fehler();render();}
function beendeLauf(){
  const t=K.sterneFuerLauf(st,save.album);
  save.sterne+=t.summe;for(const k of t.neu)save.album.push(k);save.album.sort((a,b)=>a-b);
  save.laeufe++;if(t.sieg)save.siege++;const stufe=st.kapitel*3+st.abend;if(stufe>save.best)save.best=stufe;speichern();
  V.ende={t,sieg:!!t.sieg,kapitel:st.kapitel,abend:st.abend,punkte:st.punkte,ziel:st.ziel};
  V.modus='ende';V.bereit=[false,false];render();
}
function weiterOverlay(){
  if(!(V.bereit[0]&&V.bereit[1])){render();return;}
  V.bereit=[false,false];
  if(V.modus==='geschafft'){K.zumLaden(st);V.modus='laden';V.mcur=[0,0];}
  else if(V.modus==='gewonnen'){K.endlos(st);K.zumLaden(st);V.modus='laden';V.mcur=[0,0];}
  else if(V.modus==='ende'){st=null;V.modus='weg';}
  T.tick();render();
}
// Mal-Glücksbringer (sie multiplizieren den Mult statt ihn zu erhöhen)
const MAL=['funkenflug','gleichschritt','ganzinfarbe','letztertanz'];
async function spielen(){
  if(V.busy)return;
  if(!st.wahl[0].length&&!st.wahl[1].length){msg(0,'Wählt mindestens eine Karte');msg(1,'Wählt mindestens eine Karte');T.fehler();V.bereit=[false,false];render();return;}
  V.busy=true;V.schnell=false;V.modus='anim';V.bereit=[false,false];
  const start={};
  for(const p of [0,1])for(const id of st.wahl[p]){const e=$(`#seite${p} .hand .karte[data-id="${id}"]`);if(e)start[id]=lage(e);}
  V.handSnap=[0,1].map(p=>st.hands[p].filter(c=>!st.wahl[p].includes(c.id)));
  const alt=st.punkte;V.pzAnzeige=alt;V.goldAnzeige=st.gold;
  const res=K.spiele(st);
  $('#theater').classList.remove('gkVor');
  render();
  // Karten in die Mitte
  const reihe=$('#reihe');reihe.innerHTML='';const els={},karte={};
  res.karten.forEach(c=>{const e=karteEl(c);const w=el('div','wer');w.style.setProperty('--pw',`var(--p${c.p})`);e.appendChild(w);reihe.appendChild(e);els[c.id]=e;karte[c.id]=c;});
  for(const c of res.karten){const e=els[c.id],z=lage(e),s=start[c.id];if(s){e.style.transition='none';e.style.transform=`translate(${s.x-z.x}px,${s.y-z.y}px)`;}}
  void reihe.offsetWidth;
  for(const c of res.karten){const e=els[c.id];e.style.transition='';e.style.transform='';}
  const pB=$('#pBox'),mB=$('#mBox'),tB=$('#tBox'),th=$('#theater');
  $('#kombiName').innerHTML='';pB.textContent='0';mB.textContent='0';tB.textContent='';$('#gkBadge').classList.remove('an');$('#hinweis').textContent='';
  await warte(480);
  for(const c of res.karten)if(!res.wert.includes(c.id))els[c.id].classList.add('blass');
  let P=0,M=0,ni=0;
  const zeige=s=>{if(s.P!==P){pB.textContent=fmt(s.P);pop(pB);}if(s.M!==M){mB.textContent=fmtM(s.M);pop(mB);}P=s.P;M=s.M;};
  for(const s of res.schritte){
    const lang=s.art==='gleichklang'?720:s.art==='kombi'?380:320;let schon=0;
    if(s.art==='kombi'){const k=$('#kombiName');k.innerHTML=res.name+(res.stufe>1?`<small>Stufe ${res.stufe}</small>`:'');neu(k,'stempel');T.tick();zeige(s);}
    else if(s.art==='karte'){const e=els[s.karte],c=karte[s.karte];neu(e,'hop');schwebe('+'+s.wert,e,'var(--tinte)',-30);T.note(ni++);
      await flug(e,pB,R.farben[c.s].col,4,260);schon=260;zeige(s);}
    else if(s.art==='stumm'){const e=els[s.karte];e.classList.add('stumm');schwebe('stumm',e,'var(--grau)');T.stumm();figur(karte[s.karte].p,'zitter',450);zeige(s);}
    else if(s.art==='gb'){const slot=$(`#seite${s.owner} .gbs .slot[data-slot="${s.slot}"]`);
      const dp=s.P-P,dm=s.M-M,x=K.GB[s.id],mal=MAL.includes(s.id);
      const txt=dp>0&&dm>0?`+${fmt(dp)} / +${fmtM(dm)} Mult`:dp>0?`+${fmt(dp)} Punkte`:(mal?`×${fmtM(x.v)} Mult`:`+${fmtM(dm)} Mult`);
      if(slot){neu(slot,'feuer');schwebe(txt,slot,`var(--p${s.owner})`);}
      if(s.karte&&els[s.karte])schwebe(x.name,els[s.karte],`var(--p${s.owner})`,-56);
      T.gb(ni++);figur(s.owner,'wipp',360);
      const farbe=x.s===3?'#e0a52c':x.s===2?'#3b5aa3':`var(--p${s.owner})`;
      if(dp>0&&dm>0){flug(slot,pB,farbe,3,280);await flug(slot,mB,farbe,3,300);}
      else await flug(slot,dp>0?pB:mB,farbe,mal?7:4,mal?340:280);
      schon=mal?340:290;zeige(s);
      if(mal){T.mal();bebe(false);}}
    else if(s.art==='gleichklang'){
      th.classList.add('gk');figur(0,'hand');figur(1,'hand');
      for(const id of res.wert)if(els[id])els[id].classList.add('glimm');
      const g=$('#gkBadge');g.textContent=`Gleichklang ×${s.faktor}`;g.classList.add('an');neu(g,'stempel');
      T.akkord();await warte(280);schon=280;bebe(true);zeige(s);
      V.gkAbend++;T.musik.stimmen(V.gkAbend);}
    else zeige(s);
    await warte(Math.max(60,lang-schon));
  }
  await zaehle(tB,0,res.total,560);T.kasse();
  await warte(200);
  // Punkte fliegen in den Zielbalken
  const ziel=st.punkte,geknackt=alt<st.ziel&&ziel>=st.ziel,mitEinem=geknackt&&res.total>=st.ziel;
  await flug(tB,$('#balken'),'#e0a52c',mitEinem?16:9,420);
  await zaehle(null,alt,ziel,500,v=>{V.pzAnzeige=v;renderKopf();});V.pzAnzeige=null;
  if(geknackt){
    th.classList.add('glut');figurenRuhe();figur(0,'jubel');figur(1,'jubel');
    konfetti(mitEinem?120:46,mitEinem);
    if(mitEinem){T.fanfare();ruf('Mit einem Zug!');bebe(true);}else{T.ziel();ruf('Ziel erreicht!');}
    await warte(1100);
  }else await warte(500);
  for(const e of Object.values(els))e.classList.add('raus');
  th.classList.remove('gk');figurenRuhe();
  await warte(380);reihe.innerHTML='';th.classList.remove('glut');
  V.handSnap=null;V.busy=false;V.schnell=false;V.goldAnzeige=null;
  if(st.phase==='geschafft'){V.modus='geschafft';T.sieg();}
  else if(st.phase==='gewonnen'){V.modus='gewonnen';T.sieg();}
  else if(st.phase==='verloren'){T.verloren();beendeLauf();return;}
  else V.modus='spiel';
  for(const p of [0,1])V.cur[p]=Math.min(V.cur[p],st.hands[p].length-1);
  render();
}
function zaehle(e,von,bis,ms,fn){return new Promise(r=>{const t0=performance.now(),d=ms*V.tempo*(V.schnell?.3:1);
  const f=now=>{const k=Math.min(1,(now-t0)/Math.max(1,d)),v=von+(bis-von)*(1-Math.pow(1-k,3));if(e)e.textContent=fmt(v);if(fn)fn(v);if(k<1)requestAnimationFrame(f);else r();};requestAnimationFrame(f);});}

// ---------- Aktionen ----------
function aktion(p,a){
  T.init();
  if(V.busy){V.schnell=true;return;}
  if(V.hilfe){if(a==='bereit'||a==='leeren'){V.hilfe=false;render();}return;}
  switch(V.modus){
    case'weg':{
      if(a==='links'||a==='rechts'){V.hcur=(V.hcur+(a==='links'?-1:1)+R.himmel.length)%R.himmel.length;T.tick();render();}
      else if(a==='wahl')kaufeStern();
      else if(a==='bereit'){V.bereit[p]=!V.bereit[p];T.wahl(p);if(V.bereit[0]&&V.bereit[1])starteLauf();else render();}
      return;}
    case'spiel':return spielAktion(p,a);
    case'laden':return ladenAktion(p,a);
    case'geschafft':case'ende':case'gewonnen':
      if(a==='bereit'){V.bereit[p]=true;T.wahl(p);weiterOverlay();}
      else if(a==='leeren'&&V.modus==='gewonnen')beendeLauf();
      return;
  }
}
function spielAktion(p,a){
  const h=st.hands[p];
  if(a==='links'||a==='rechts'){V.cur[p]=(V.cur[p]+(a==='links'?-1:1)+h.length)%h.length;T.tick();render();return;}
  if(a==='wahl'){const c=h[V.cur[p]];if(!c)return;const war=st.wahl[p].includes(c.id);
    if(K.waehle(st,p,c.id)){V.bereit=[false,false];war?T.ab():T.wahl(p);if(!war)figur(p,'wipp',360);}else{msg(p,`Höchstens ${R.maxWahl} Karten`);T.fehler();}render();return;}
  if(a==='leeren'){if(st.wahl[p].length){st.wahl[p]=[];V.bereit=[false,false];T.ab();render();}return;}
  if(a==='tausch'){
    if(!st.wahl[p].length){msg(p,'Erst Karten wählen, dann tauschen');T.fehler();return;}
    if(st.tausch[p]<=0){msg(p,'Kein Tausch mehr an diesem Abend');T.fehler();return;}
    K.tausche(st,p);V.bereit=[false,false];T.misch();V.cur[p]=Math.min(V.cur[p],st.hands[p].length-1);render();return;}
  if(a==='bereit'){V.bereit[p]=!V.bereit[p];T.wahl(p);if(V.bereit[0]&&V.bereit[1])spielen();else render();}
}
function ladenAktion(p,a){
  const L=ladenListe();
  if(a==='links'||a==='rechts'){V.mcur[p]=(V.mcur[p]+(a==='links'?-1:1)+L.len)%L.len;V.frage[p]=null;T.tick();render();return;}
  if(a==='bereit'){V.bereit[p]=!V.bereit[p];T.wahl(p);if(V.bereit[0]&&V.bereit[1]){V.bereit=[false,false];K.weiter(st);V.modus='spiel';V.cur=[0,0];V.gesehen=[new Set(),new Set()];V.gkAbend=0;render();}else render();return;}
  if(a!=='wahl')return;
  const i=V.mcur[p];
  if(i<L.n){const r=K.kaufe(st,p,i);if(r.ok){T.kasse();const it=st.angebot[i];msg(p,it.art==='gb'?`${K.GB[it.id].name} gehört jetzt ${save.namen[p]}`:`${K.KOMBI[it.id].name} ist jetzt Stufe ${st.stufen[it.id]}`);}else{msg(p,r.grund);T.fehler();}}
  else if(i===L.misch){if(K.mischeAngebot(st))T.misch();else{msg(p,'Zu wenig Gold');T.fehler();}}
  else{const slot=i-L.slot0,id=st.gb[p][slot];
    if(!id){msg(p,'Hier liegt nichts');}
    else if(V.frage[p]===slot){K.verkaufe(st,p,slot);V.frage[p]=null;T.kasse();msg(p,'Verkauft');}
    else{V.frage[p]=slot;msg(p,`Nochmal wählen = ${K.GB[id].name} für ${K.verkaufsPreis(id)} Gold verkaufen`);}}
  render();
}

function tempoWeiter(){const i=TEMPI.indexOf(V.tempo);V.tempo=TEMPI[(i+1)%TEMPI.length];save.tempo=V.tempo;speichern();T.tick();render();}
$('#tempoB').onclick=()=>tempoWeiter();

// ---------- Tastatur ----------
const KEYS={KeyA:[0,'links'],KeyD:[0,'rechts'],KeyW:[0,'wahl'],KeyS:[0,'tausch'],Space:[0,'bereit'],KeyQ:[0,'leeren'],
  ArrowLeft:[1,'links'],ArrowRight:[1,'rechts'],ArrowUp:[1,'wahl'],ArrowDown:[1,'tausch'],Enter:[1,'bereit'],NumpadEnter:[1,'bereit'],Backspace:[1,'leeren']};
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT'){if(e.key==='Enter'||e.key==='Escape')e.target.blur();return;}
  if(e.code==='KeyH'){V.hilfe=!V.hilfe;render();return;}
  if(e.code==='Escape'){if(V.hilfe){V.hilfe=false;render();}else if(V.modus==='gewonnen')beendeLauf();return;}
  if(e.code==='KeyM'){T.init();save.ton=T.weiter();speichern();render();return;}
  if(e.code==='KeyT'){tempoWeiter();return;}
  const k=KEYS[e.code];if(!k)return;e.preventDefault();if(e.repeat&&!/links|rechts/.test(k[1]))return;
  aktion(k[0],k[1]);
});

// ---------- Controller (Gamepad API) ----------
addEventListener('gamepaddisconnected',e=>{delete pads.map[e.gamepad.index];render();});
function pollPads(){
  const gps=navigator.getGamepads?navigator.getGamepads():[];const now=performance.now();
  for(const gp of gps){if(!gp)continue;
    const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),ax=gp.axes[0]||0;
    const s={links:b(14)||ax<-.55,rechts:b(15)||ax>.55,wahl:b(0),tausch:b(2),bereit:b(3)||b(9),leeren:b(1)};
    const prev=pads.prev[gp.index]||{};pads.prev[gp.index]=s;
    if(!(gp.index in pads.map)){
      if(Object.keys(s).some(a=>s[a]&&!prev[a])){const frei=[0,1].find(p=>!padVon(p));if(frei!==undefined){pads.map[gp.index]=frei;T.init();T.wahl(frei);if(st)msg(frei,'Controller verbunden');render();}}
      continue;}
    const p=pads.map[gp.index];
    for(const a in s){
      if(s[a]&&!prev[a]){aktion(p,a);pads.rep[gp.index+a]=now+380;}
      else if(s[a]&&(a==='links'||a==='rechts')&&now>(pads.rep[gp.index+a]||Infinity)){aktion(p,a);pads.rep[gp.index+a]=now+130;}
    }
  }
  requestAnimationFrame(pollPads);
}

// ---------- Start ----------
baueSeiten();baueTheater();skaliere();render();requestAnimationFrame(pollPads);
document.fonts&&document.fonts.ready.then(()=>render());
window.ZKT={state:()=>st,view:V,save,aktion,starteLauf,render,
  botWahl(){const b=K.botZug(st);st.wahl=b.wahl;V.bereit=[false,false];render();return b.r.total;},
  tempo(x){V.tempo=x;},
  szene(k){V2.ziel=-1;setzeSzene(k);},
  theater:()=>({station:+$('#theater').dataset.station,zu:$('#theater').classList.contains('zu'),ton:T.modus(),musik:T.musik.laeuft()})};
})();
