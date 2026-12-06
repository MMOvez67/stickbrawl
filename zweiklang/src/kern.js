// Zweiklang – reiner Spielkern (ohne DOM, ohne Uhrzeit, Zufall nur über den Zustand st.r).
// In Node testbar: const K=require('./kern.js').
(function(g){
const R=(typeof module!=='undefined'&&module.exports)?require('./regeln.js'):g.ZK_REGELN;
const KOMBI={};R.kombis.forEach((k,i)=>KOMBI[k.id]=Object.assign({rang:i},k));
const GB={};R.gb.forEach(x=>GB[x.id]=x);
const FARBE=R.farben.map(f=>f.id);

// ---------- Zufall (mulberry32, Zustand im Spielstand) ----------
function rnd(st){let t=(st.r=(st.r+0x6D2B79F5)>>>0);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
function mische(st,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(st)*(i+1));const x=a[i];a[i]=a[j];a[j]=x;}return a;}

// ---------- Kombis ----------
function kategorie(cs){
  const n=cs.length,byR={};
  for(const c of cs)(byR[c.r]=byR[c.r]||[]).push(c);
  const gr=Object.values(byR).sort((a,b)=>b.length-a.length||b[0].r-a[0].r);
  const flush=n===5&&cs.every(c=>c.s===cs[0].s);
  let straight=false;
  if(n===5&&gr.length===5){const rs=cs.map(c=>c.r).sort((a,b)=>a-b);straight=rs[4]-rs[0]===4||rs.join()==='1,10,11,12,13';}
  if(straight&&flush)return{id:'farbreihe',wert:cs.slice()};
  if(gr[0].length===4)return{id:'vierling',wert:gr[0]};
  if(gr[0].length===3&&gr[1]&&gr[1].length===2)return{id:'vollhaus',wert:gr[0].concat(gr[1])};
  if(flush)return{id:'farbe',wert:cs.slice()};
  if(straight)return{id:'reihe',wert:cs.slice()};
  if(gr[0].length===3)return{id:'drilling',wert:gr[0]};
  if(gr[0].length===2&&gr[1]&&gr[1].length===2)return{id:'zweipaar',wert:gr[0].concat(gr[1])};
  if(gr[0].length===2)return{id:'paar',wert:gr[0]};
  return{id:'einzel',wert:[gr[0][0]]};
}
function anzahl(st,p,id){return st.gb[p].filter(x=>x===id).length;}
function hatIrgendwer(st,id){return anzahl(st,0,id)+anzahl(st,1,id);}
function gkFaktor(st){if(st.gewitter&&st.gewitter.keinGK)return 1;return hatIrgendwer(st,'haendchen')?GB.haendchen.v:R.gleichklang;}

// Wertung einer Kombi. ctx: {beitrag:[n0,n1], letzter:bool}. Gibt Summe und Schritte für die Anzeige.
function rechne(st,kat,ctx){
  const K=KOMBI[kat.id],lvl=st.stufen[kat.id]||1;
  let p=K.p+K.sp*(lvl-1),m=K.m+K.sm*(lvl-1);
  const S=[];const step=o=>{o.P=p;o.M=Math.round(m*100)/100;S.push(o);};
  step({art:'kombi'});
  const stumm=st.gewitter&&st.gewitter.stumm;
  const fx=(owner,slot,id)=>({art:'gb',owner,slot,id});
  for(const c of kat.wert){
    if(stumm&&FARBE[c.s]===stumm){step({art:'stumm',karte:c.id});continue;}
    p+=c.r;step({art:'karte',karte:c.id,wert:c.r});
    const f=FARBE[c.s];
    for(const o of [0,1])st.gb[o].forEach((id,slot)=>{const v=GB[id].v;let hit=true;
      switch(id){
        case'sonnenuhr':if(f==='sonne')p+=v;else hit=false;break;
        case'mondsichel':if(f==='mond')m+=v;else hit=false;break;
        case'blattwerk':if(f==='blatt'){p+=v;m+=GB[id].v2;}else hit=false;break;
        case'funkenflug':if(f==='funke')m*=v;else hit=false;break;
        case'rueckenwind':if(c.p!==o)m+=v;else hit=false;break;
        case'eigensinn':if(c.p===o)p+=v;else hit=false;break;
        case'kleinegeste':if(c.r<=5)m+=v;else hit=false;break;
        case'grossebuehne':if(c.r>=10)p+=v;else hit=false;break;
        default:hit=false;}
      if(hit)step(Object.assign(fx(o,slot,id),{karte:c.id}));});
  }
  const kid=kat.id,b=ctx.beitrag||[0,0];
  for(const o of [0,1])st.gb[o].forEach((id,slot)=>{const v=GB[id].v;let hit=true;
    switch(id){
      case'paartanz':if(kid==='paar'||kid==='zweipaar'||kid==='vollhaus')m+=v;else hit=false;break;
      case'dreiklang':if(kid==='drilling'||kid==='vollhaus'||kid==='vierling')m+=v;else hit=false;break;
      case'treue':if(st.gkZahl>0)m+=st.gkZahl*v;else hit=false;break;
      case'ruhepol':if(b[o]===0)m+=v;else hit=false;break;
      case'spiegel':if(b[0]===b[1])m+=v;else hit=false;break;
      case'goldrand':{const x=Math.floor(st.gold/v);if(x>0)m+=x;else hit=false;break;}
      case'grundton':m+=v;break;
      default:hit=false;}
    if(hit)step(fx(o,slot,id));});
  for(const o of [0,1])st.gb[o].forEach((id,slot)=>{const v=GB[id].v;let hit=true;
    switch(id){
      case'gleichschritt':if(kid==='reihe'||kid==='farbreihe')m*=v;else hit=false;break;
      case'ganzinfarbe':if(kid==='farbe'||kid==='farbreihe')m*=v;else hit=false;break;
      case'letztertanz':if(ctx.letzter)m*=v;else hit=false;break;
      default:hit=false;}
    if(hit)step(fx(o,slot,id));});
  const gk=kat.wert.some(c=>c.p===0)&&kat.wert.some(c=>c.p===1);
  const gf=gk?gkFaktor(st):1;
  if(gk&&gf>1){m*=gf;step({art:'gleichklang',faktor:gf});}
  const total=Math.floor(p*m);
  return{kombi:kid,name:K.name,stufe:lvl,wert:kat.wert.map(c=>c.id),gk:gk&&gf>1,gkFaktor:gf,p,m:Math.round(m*100)/100,total,schritte:S};
}
function teilmengen(cs,max,fn){const n=cs.length;for(let mask=1;mask<(1<<n);mask++){let k=0;for(let i=0;i<n;i++)if(mask>>i&1)k++;if(k>max)continue;const sub=[];for(let i=0;i<n;i++)if(mask>>i&1)sub.push(cs[i]);fn(sub);}}
// Beste Wertung aus den gewählten Karten beider Personen
function bewerte(st,wahl){
  wahl=wahl||st.wahl;
  const cs=[0,1].flatMap(p=>wahl[p].map(id=>st.hands[p].find(c=>c.id===id)).filter(Boolean));
  if(!cs.length)return null;
  const ctx={beitrag:[wahl[0].length,wahl[1].length],letzter:st.zuegeLeft===1};
  let best=null;
  teilmengen(cs,5,sub=>{const r=rechne(st,kategorie(sub),ctx);
    if(!best||r.total>best.total||(r.total===best.total&&KOMBI[r.kombi].rang>KOMBI[best.kombi].rang))best=r;});
  best.gespielt=cs.map(c=>c.id);
  return best;
}

// ---------- Lauf, Abend, Züge ----------
function handGroesse(st,p){return R.handGroesse+((st.gewitter&&st.gewitter.hand)||0)+anzahl(st,p,'wunschzettel')*GB.wunschzettel.v;}
function tauschStart(st,p){if(st.gewitter&&st.gewitter.tausch===0)return 0;return R.tausch+anzahl(st,1-p,'geschenk')*GB.geschenk.v+(hat(st,'atem')?1:0);}
function hat(st,id){return !!(st.frei&&st.frei.includes(id));}
function ziel(st){const k=st.kapitel,Z=R.kapitelZiel,last=Z.length-1;
  const basis=k<=last?Z[k]:Z[last]*Math.pow(1.7,k-last);
  return Math.round(basis*R.abende[st.abend].f/10)*10;}
// meta: {frei:[ids aus R.himmel]} – bleibende Freischaltungen
function neuerLauf(seed,meta){
  const frei=((meta&&meta.frei)||[]).filter(id=>R.himmel.some(h=>h.id===id));
  const st={version:R.version,seed:seed>>>0,r:(seed>>>0)||1,kapitel:0,abend:0,phase:'spiel',gold:R.startGold,gb:[[],[]],stufen:{},gkZahl:0,endlos:false,frei,
    stats:{zuege:0,gleichklaenge:0,bester:0,besteKombi:null,summe:0,abende:0,stationen:[]}};
  if(hat(st,'beutel'))st.gold+=3;
  if(hat(st,'lieblingslied'))st.stufen.paar=2;
  if(hat(st,'mitgift'))for(const p of [0,1]){const pool=gbPool(st).filter(x=>x.s===1&&!st.gb[0].includes(x.id));st.gb[p].push(pool[Math.floor(rnd(st)*pool.length)].id);}
  st.gw=R.gewitter[Math.floor(rnd(st)*R.gewitter.length)];
  starteAbend(st);return st;
}
function sortiere(h){h.sort((a,b)=>a.r-b.r||a.s-b.s);}
function nachziehen(st){
  for(let p=0;p<2;p++){while(st.hands[p].length<handGroesse(st,p)&&st.deck.length){const c=st.deck.pop();c.p=p;st.hands[p].push(c);}sortiere(st.hands[p]);}
}
function starteAbend(st){
  st.gewitter=st.abend===2?st.gw:null;
  st.ziel=ziel(st);st.punkte=0;
  st.zuegeGesamt=st.zuegeLeft=((st.gewitter&&st.gewitter.zuege)||R.zuege)+(hat(st,'vierhaendig')?1:0);
  st.tausch=[tauschStart(st,0),tauschStart(st,1)];
  const deck=[];for(let s=0;s<R.farben.length;s++)for(let r=1;r<=R.raenge;r++)deck.push({id:FARBE[s][0]+r,s,r,p:-1});
  st.deck=mische(st,deck);st.hands=[[],[]];st.wahl=[[],[]];st.ablage=[];st.letzte=null;st.belohnung=null;
  nachziehen(st);st.phase='spiel';
}
function waehle(st,p,id){
  if(st.phase!=='spiel')return false;
  if(!st.hands[p].some(c=>c.id===id))return false;
  const w=st.wahl[p],i=w.indexOf(id);
  if(i>=0){w.splice(i,1);return true;}
  if(w.length>=R.maxWahl)return false;
  w.push(id);return true;
}
function tausche(st,p){
  if(st.phase!=='spiel'||st.tausch[p]<=0||!st.wahl[p].length)return false;
  const ids=st.wahl[p].slice(0,R.maxTausch);
  st.hands[p]=st.hands[p].filter(c=>{if(ids.includes(c.id)){st.ablage.push(c);return false;}return true;});
  st.wahl[p]=[];st.tausch[p]--;nachziehen(st);return true;
}
function spiele(st){
  if(st.phase!=='spiel')return null;
  const res=bewerte(st);if(!res)return null;
  st.punkte+=res.total;if(res.gk){st.gkZahl++;st.stats.gleichklaenge++;}
  st.stats.zuege++;st.stats.summe+=res.total;
  if(res.total>st.stats.bester){st.stats.bester=res.total;st.stats.besteKombi=res.name;}
  res.karten=[];
  for(let p=0;p<2;p++){st.hands[p]=st.hands[p].filter(c=>{if(st.wahl[p].includes(c.id)){res.karten.push(Object.assign({},c));st.ablage.push(c);return false;}return true;});}
  st.wahl=[[],[]];st.zuegeLeft--;
  if(st.punkte>=st.ziel){
    const A=R.abende[st.abend];
    const b={abend:A.gold,zuege:st.zuegeLeft*R.goldProZug,zins:Math.min(R.zinsMax+(hat(st,'zinsen')?3:0),Math.floor(st.gold/R.zinsJe)),spar:hatIrgendwer(st,'sparschwein')*GB.sparschwein.v};
    b.summe=b.abend+b.zuege+b.zins+b.spar;st.gold+=b.summe;st.belohnung=b;st.stats.abende++;if(st.abend===2)st.stats.stationen.push(st.kapitel);
    st.phase=(st.kapitel===R.kapitelZiel.length-1&&st.abend===2&&!st.endlos)?'gewonnen':'geschafft';
  }else if(st.zuegeLeft<=0)st.phase='verloren';
  else nachziehen(st);
  st.letzte=res;return res;
}

// ---------- Laden ----------
function gbPool(st){return R.gb.filter(x=>!x.gesperrt||hat(st,'schatz'));}
function zieheGB(st,schon){
  const frei=gbPool(st).filter(x=>!schon.includes(x.id)&&!st.gb[0].includes(x.id)&&!st.gb[1].includes(x.id));
  if(!frei.length)return null;
  const sum=frei.reduce((a,x)=>a+R.seltenGewicht[x.s],0);let z=rnd(st)*sum;
  for(const x of frei){z-=R.seltenGewicht[x.s];if(z<0)return x.id;}return frei[frei.length-1].id;
}
function neuesAngebot(st){
  const a=[],schon=[];
  for(let i=0;i<R.angebotGB+(hat(st,'markt')?1:0);i++){const id=zieheGB(st,schon);if(!id)break;schon.push(id);a.push({art:'gb',id,preis:R.preis[GB[id].s]});}
  const ks=R.kombis.map(k=>k.id);const ls=[];
  while(ls.length<R.angebotLied){const k=ks[Math.floor(rnd(st)*ks.length)];if(!ls.includes(k))ls.push(k);}
  for(const k of ls)a.push({art:'lied',id:k,preis:R.liedPreis});
  st.angebot=a;
}
function zumLaden(st){if(st.phase!=='geschafft')return false;st.phase='laden';st.mischPreis=R.neuMischen;st.bereit=[false,false];neuesAngebot(st);return true;}
function kaufe(st,p,i){
  if(st.phase!=='laden')return{ok:false,grund:'Kein Laden'};
  const it=st.angebot[i];if(!it||it.weg)return{ok:false,grund:'Schon weg'};
  if(st.gold<it.preis)return{ok:false,grund:'Zu wenig Gold'};
  if(it.art==='gb'){if(st.gb[p].length>=R.plaetze)return{ok:false,grund:'Plätze voll – erst verkaufen'};st.gb[p].push(it.id);}
  else st.stufen[it.id]=(st.stufen[it.id]||1)+1;
  st.gold-=it.preis;it.weg=true;return{ok:true};
}
function verkaufsPreis(id){return Math.floor(R.preis[GB[id].s]/2);}
function verkaufe(st,p,slot){
  if(st.phase!=='laden'&&st.phase!=='spiel')return false;
  const id=st.gb[p][slot];if(!id)return false;
  st.gold+=verkaufsPreis(id);st.gb[p].splice(slot,1);return true;
}
function mischeAngebot(st){if(st.phase!=='laden'||st.gold<st.mischPreis)return false;st.gold-=st.mischPreis;st.mischPreis++;neuesAngebot(st);return true;}
function weiter(st){
  if(st.phase!=='laden')return false;
  st.abend++;if(st.abend>2){st.abend=0;st.kapitel++;st.gw=R.gewitter[Math.floor(rnd(st)*R.gewitter.length)];}
  starteAbend(st);return true;
}
function endlos(st){if(st.phase!=='gewonnen')return false;st.endlos=true;st.phase='geschafft';return true;}

// ---------- Unser Weg: Sterne und Freischaltungen (bleiben über Läufe) ----------
// album: Liste der Stationen (Kapitel-Index), die schon einmal geschafft wurden
function sterneFuerLauf(st,album){
  album=album||[];
  const neu=[...new Set(st.stats.stationen)].filter(k=>k<R.stationen.length&&!album.includes(k));
  const sieg=st.stats.stationen.includes(R.stationen.length-1)?1:0;
  const t={abende:st.stats.abende*R.sterne.abend,stationen:neu.length*R.sterne.neueStation,sieg:sieg*R.sterne.sieg,neu};
  t.summe=t.abende+t.stationen+t.sieg;return t;
}
function kaufeHimmel(meta,id){
  const h=R.himmel.find(x=>x.id===id);if(!h)return{ok:false,grund:'Unbekannt'};
  meta.frei=meta.frei||[];if(meta.frei.includes(id))return{ok:false,grund:'Schon frei'};
  if((meta.sterne||0)<h.preis)return{ok:false,grund:'Zu wenig Sterne'};
  meta.sterne-=h.preis;meta.frei.push(id);return{ok:true};
}
function stationName(k){return k<R.stationen.length?R.stationen[k]:'Zugabe '+(k-R.stationen.length+1);}

// ---------- Bot (für Balance-Messung und Autotest) ----------
// Sucht unter allen Teilmengen beider Hände (je Person höchstens maxWahl, zusammen höchstens 5) die beste Wertung.
function botWahl(st){
  const all=st.hands[0].concat(st.hands[1]);let best=null;
  const ctxL=st.zuegeLeft===1;
  teilmengen(all,5,sub=>{const n0=sub.filter(c=>c.p===0).length,n1=sub.length-n0;if(n0>R.maxWahl||n1>R.maxWahl)return;
    const r=rechne(st,kategorie(sub),{beitrag:[n0,n1],letzter:ctxL});
    if(!best||r.total>best.r.total)best={r,wahl:[sub.filter(c=>c.p===0).map(c=>c.id),sub.filter(c=>c.p===1).map(c=>c.id)]};});
  return best;
}
// Tauscht Karten, die nicht zur besten Kombi gehören, solange der Zug unter dem nötigen Schnitt liegt.
function botZug(st){
  for(let n=0;n<8;n++){
    const b=botWahl(st),noetig=(st.ziel-st.punkte)/st.zuegeLeft;
    if(b.r.total>=noetig||(st.tausch[0]<=0&&st.tausch[1]<=0))return b;
    const p=st.tausch[0]>=st.tausch[1]?0:1;if(st.tausch[p]<=0)return b;
    const keep=new Set(b.r.wert);
    const weg=st.hands[p].filter(c=>!keep.has(c.id)).sort((a,c)=>a.r-c.r).slice(0,R.maxTausch).map(c=>c.id);
    if(!weg.length)return b;
    st.wahl[p]=weg;tausche(st,p);
  }
  return botWahl(st);
}
function botLaden(st){
  for(let n=0;n<6;n++){
    let did=false;
    const gbs=st.angebot.map((it,i)=>({it,i})).filter(x=>!x.it.weg&&x.it.art==='gb'&&x.it.preis<=st.gold).sort((a,b)=>b.it.preis-a.it.preis);
    for(const x of gbs){const p=st.gb[0].length<=st.gb[1].length?0:1;if(kaufe(st,p,x.i).ok){did=true;break;}}
    if(!did){const l=st.angebot.findIndex(it=>!it.weg&&it.art==='lied'&&it.preis<=st.gold&&['paar','zweipaar','drilling','vollhaus'].includes(it.id));if(l>=0&&kaufe(st,0,l).ok)did=true;}
    if(!did)break;
  }
}
function botLauf(seed,maxKapitel,meta){
  const st=neuerLauf(seed,meta);maxKapitel=maxKapitel||R.kapitelZiel.length;
  for(let guard=0;guard<2000;guard++){
    if(st.phase==='spiel'){const b=botZug(st);st.wahl=b.wahl;spiele(st);}
    else if(st.phase==='geschafft'){zumLaden(st);botLaden(st);weiter(st);}
    else break;
    if(st.kapitel>=maxKapitel)break;
  }
  return st;
}

// Große Zahlen kurz: bis 99.999 voll, dann Tsd., Mio., Mrd., Bio. (deutsche Schreibweise)
function kurz(n){n=Math.floor(n);const a=Math.abs(n),de=(x,d)=>x.toLocaleString('de-DE',{maximumFractionDigits:d,minimumFractionDigits:0});
  if(a<1e5)return de(n,0);if(a<1e6)return de(Math.floor(n/1e3),0)+' Tsd.';
  const E=[[1e12,'Bio.'],[1e9,'Mrd.'],[1e6,'Mio.']];for(const[e,w]of E)if(a>=e){const v=n/e;return de(Math.floor(v*(v<10?100:v<100?10:1))/(v<10?100:v<100?10:1),2)+' '+w;}}

const API={R,KOMBI,GB,FARBE,rnd,mische,kategorie,rechne,bewerte,neuerLauf,starteAbend,waehle,tausche,spiele,zumLaden,kaufe,verkaufe,verkaufsPreis,mischeAngebot,weiter,endlos,handGroesse,tauschStart,ziel,gbPool,sterneFuerLauf,kaufeHimmel,stationName,botWahl,botZug,botLaden,botLauf,kurz};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else g.ZK=API;
})(this);
