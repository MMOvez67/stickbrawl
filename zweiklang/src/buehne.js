// Zweiklang – Papiertheater: acht Stationsbühnen, Rahmen mit Vorhang und zwei Papierfiguren (alles SVG, selbst gezeichnet).
(function(g){
const W=1248,H=268,BODEN=236;
const r1=n=>Math.round(n*10)/10;
// Papierschatten als SVG-Filter; jede SVG bekommt eine eigene ID, damit nichts ins Leere zeigt, wenn eine Szene ausgetauscht wird
const SCHATTEN=id=>`<filter id="${id}" x="-5%" y="-5%" width="110%" height="120%"><feDropShadow dx="0" dy="2" stdDeviation=".7" flood-color="#2b2521" flood-opacity=".2"/></filter>`;
const SVG=cls=>`<svg class="${cls}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
// Jede Lage ist eine eigene SVG (eigene Ebene im Browser): sie schwankt per CSS, ohne dass der Schatten neu gerechnet wird
const lage=(cls,inhalt)=>`</svg>${SVG('lage '+cls)}<defs>${SCHATTEN('pp'+cls)}</defs><g filter="url(#pp${cls})">${inhalt}</g></svg>${SVG('flach')}`;
const himmel=(a,b)=>`<defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#hg)"/>`;
// Hügel oder Wellenfläche aus geraden Schnitten (wie mit der Schere)
function flaeche(y,amp,len,ph,farbe,schritt){schritt=schritt||26;let d=`M-10 ${H} L-10 ${r1(y)}`;
  for(let x=0;x<=W+26;x+=schritt)d+=` L${x} ${r1(y+amp*Math.sin(x/len+ph)+amp*.35*Math.sin(x/(len*.43)+ph*1.7))}`;
  return`<path d="${d} L${W+10} ${H}Z" fill="${farbe}"/>`;}
function bogen(y,breite,hoehe,farbe){let d=`M-20 ${H} L-20 ${y}`;for(let x=-20;x<W+20;x+=breite)d+=` q${breite/2} ${-hoehe} ${breite} 0`;return`<path d="${d} L${W+20} ${H}Z" fill="${farbe}"/>`;}
const wolke=(x,y,s,f)=>`<g fill="${f}"><ellipse cx="${x}" cy="${y}" rx="${46*s}" ry="${13*s}"/><circle cx="${x-18*s}" cy="${y-8*s}" r="${14*s}"/><circle cx="${x+6*s}" cy="${y-15*s}" r="${19*s}"/><circle cx="${x+27*s}" cy="${y-6*s}" r="${12*s}"/></g>`;
const stern=(x,y,r,f)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;d+=(i?'L':'M')+r1(x+q*Math.cos(a))+' '+r1(y+q*Math.sin(a));}return`<path d="${d}Z" fill="${f}"/>`;};
const baum=(x,y,s,krone,stamm)=>`<rect x="${x-4*s}" y="${y-34*s}" width="${8*s}" height="${34*s}" fill="${stamm}"/><g fill="${krone}"><circle cx="${x}" cy="${y-52*s}" r="${24*s}"/><circle cx="${x-17*s}" cy="${y-38*s}" r="${16*s}"/><circle cx="${x+18*s}" cy="${y-40*s}" r="${17*s}"/></g>`;
const pappel=(x,y,s,f)=>`<rect x="${x-2*s}" y="${y-18*s}" width="${4*s}" height="${18*s}" fill="#8b6b4e"/><ellipse cx="${x}" cy="${y-42*s}" rx="${10*s}" ry="${30*s}" fill="${f}"/>`;
const zaun=(x0,x1,y,f)=>{let s=`<rect x="${x0}" y="${y-24}" width="${x1-x0}" height="5" fill="${f}"/><rect x="${x0}" y="${y-12}" width="${x1-x0}" height="5" fill="${f}"/>`;for(let x=x0;x<=x1-8;x+=17)s+=`<path d="M${x} ${y} V${y-30} l4 -6 l4 6 V${y}Z" fill="${f}"/>`;return s;};
const blume=(x,y,h,f)=>`<path d="M${x} ${y} Q${x-4} ${y-h/2} ${x} ${y-h}" stroke="#7fa46f" stroke-width="3" fill="none"/><g fill="${f}">${[0,72,144,216,288].map(a=>`<circle cx="${r1(x+7*Math.cos(a*Math.PI/180))}" cy="${r1(y-h+7*Math.sin(a*Math.PI/180))}" r="5.5"/>`).join('')}</g><circle cx="${x}" cy="${y-h}" r="3.6" fill="#f3c95c"/>`;
const regen=(x0,x1,f)=>{let s='';for(let i=0,x=x0;x<x1;i++,x+=23){const y=20+((i*53)%150);s+=`<line x1="${x}" y1="${y}" x2="${x-7}" y2="${y+22}" stroke="${f}" stroke-width="2" stroke-linecap="round"/>`;}return s;};

const SZENEN=[
  // 1 Erstes Treffen: Café am Abend, Lichterkette
  ()=>himmel('#f8d9c2','#f6ebdc')
    +lage('l1',(()=>{let s='';for(let x=-10,i=0;x<W;i++){const w=60+(i*37)%50,h=40+(i*29)%45;s+=`<rect x="${x}" y="${BODEN-h-40}" width="${w}" height="${h+40}" fill="#ecd3bd"/><path d="M${x-4} ${BODEN-h-40} L${x+w/2} ${BODEN-h-66} L${x+w+4} ${BODEN-h-40}Z" fill="#e6c8ae"/>`;x+=w+6;}return s;})())
    +`<path d="M80 34 Q624 96 1168 34" stroke="#9a7a63" stroke-width="1.6" fill="none"/>`+Array.from({length:19},(_,i)=>{const t=(i+1)/20,x=80+1088*t,y=34+2*62*t*(1-t)*1;return`<circle cx="${r1(x)}" cy="${r1(y+2)}" r="5" fill="#f6c86a" opacity=".95"/><circle cx="${r1(x)}" cy="${r1(y+2)}" r="10" fill="#f6c86a" opacity=".18"/>`;}).join('')
    +lage('l2',`<rect x="70" y="62" width="250" height="180" fill="#d89f86"/><rect x="104" y="118" width="120" height="86" fill="#fbe2a6"/><path d="M104 160 H224" stroke="#d89f86" stroke-width="5"/><path d="M164 118 V204" stroke="#d89f86" stroke-width="5"/>
      <path d="M56 96 h278 v12 ${Array.from({length:10},()=>'q-13.9 16 -27.8 0').join(' ')}Z" fill="#f8efe2"/>${Array.from({length:5},(_,i)=>`<path d="M${56+i*55.6} 96 h27.8 v12 q-13.9 16 -27.8 0Z" fill="#c9654f"/>`).join('')}
      <rect x="246" y="150" width="56" height="86" fill="#b9806a"/><circle cx="292" cy="196" r="3" fill="#f6c86a"/>`)
    +lage('l2',`<rect x="1086" y="70" width="6" height="166" fill="#8a6f5e"/><path d="M1074 70 h30 l-6 -20 h-18Z" fill="#8a6f5e"/><circle cx="1089" cy="78" r="16" fill="#f6c86a" opacity=".35"/><rect x="1110" y="196" width="110" height="9" rx="3" fill="#a8846b"/><rect x="1118" y="205" width="6" height="31" fill="#8a6f5e"/><rect x="1206" y="205" width="6" height="31" fill="#8a6f5e"/><rect x="1110" y="170" width="110" height="7" rx="3" fill="#a8846b"/>`),
  // 2 Der erste Ausflug: Hügel, kleiner Zug, Sonne
  ()=>himmel('#d3e9ec','#f4efe2')
    +`<circle cx="1000" cy="70" r="34" fill="#f6d48b"/><circle cx="1000" cy="70" r="52" fill="#f6d48b" opacity=".2"/>`+wolke(260,60,1,'#fbf8f1')+wolke(760,44,.8,'#fbf8f1')
    +lage('l1',flaeche(132,13,190,.4,'#cfe0c4'))
    +lage('l2',flaeche(168,15,150,2.1,'#b2cea2')+`<g transform="translate(830 128)"><rect x="0" y="12" width="36" height="20" rx="3" fill="#7c5b4a"/><rect x="38" y="16" width="32" height="16" rx="2" fill="#c9654f"/><rect x="72" y="16" width="32" height="16" rx="2" fill="#3b5aa3"/><rect x="6" y="0" width="8" height="14" fill="#7c5b4a"/><circle cx="10" cy="-8" r="6" fill="#fbf8f1"/><circle cx="20" cy="-18" r="8" fill="#fbf8f1"/><circle cx="34" cy="-24" r="10" fill="#fbf8f1" opacity=".8"/></g>`)
    +lage('l3',flaeche(206,10,120,4,'#94b98b')+pappel(120,214,1,'#6f9b6a')+pappel(160,210,.8,'#7aa874')+pappel(1120,212,1.1,'#6f9b6a')+pappel(1170,216,.8,'#7aa874')),
  // 3 Die erste Wohnung: Fenster, Kartons, Glühbirne
  ()=>himmel('#f3e5d0','#efe3d1')
    +Array.from({length:24},(_,i)=>`<rect x="${i*54}" y="0" width="27" height="${BODEN}" fill="#e9dcc6" opacity=".55"/>`).join('')
    +lage('l1',`<rect x="96" y="40" width="200" height="150" fill="#9c7b62"/><rect x="108" y="52" width="176" height="126" fill="#c8d2ea"/><circle cx="240" cy="92" r="18" fill="#fbf3d6"/><circle cx="232" cy="86" r="18" fill="#c8d2ea"/>${[[140,80],[170,130],[260,150],[200,70]].map(([x,y])=>stern(x,y,4,'#fbf3d6')).join('')}<path d="M196 52 V178 M108 115 H284" stroke="#9c7b62" stroke-width="6"/><rect x="86" y="186" width="220" height="10" fill="#8a6b55"/>`)
    +`<path d="M624 0 V54" stroke="#6b5444" stroke-width="2"/><circle cx="624" cy="66" r="12" fill="#fbe2a6"/><circle cx="624" cy="66" r="28" fill="#fbe2a6" opacity=".25"/><rect x="618" y="50" width="12" height="8" fill="#6b5444"/>`
    +lage('l2',`<rect x="930" y="160" width="120" height="76" fill="#d8b48a"/><rect x="1060" y="146" width="140" height="90" fill="#cfa77b"/><rect x="980" y="96" width="110" height="64" fill="#dcbb93"/><path d="M990 160 V236 M1130 146 V236 M1035 96 V160" stroke="#bf9262" stroke-width="9" opacity=".6"/><path d="M1070 186 h40 M940 200 h30" stroke="#8a6b55" stroke-width="3" stroke-linecap="round"/>
      <rect x="150" y="204" width="44" height="32" fill="#c9654f"/><g fill="#6f9b6a"><ellipse cx="160" cy="194" rx="10" ry="18" transform="rotate(-20 160 194)"/><ellipse cx="184" cy="192" rx="10" ry="20" transform="rotate(18 184 192)"/><ellipse cx="172" cy="184" rx="9" ry="22"/></g>`),
  // 4 Der erste Streit: Gewitter, Regen, kleines Haus mit Licht
  ()=>himmel('#d9dee8','#eef0f1')
    +lage('l1',wolke(140,46,1.6,'#c9d0dc')+wolke(430,30,1.3,'#c3cad8')+wolke(820,40,1.5,'#c9d0dc')+wolke(1120,34,1.4,'#c3cad8'))
    +`<g opacity=".55">${regen(30,1240,'#a8b3c6')}</g><path d="M1000 60 l-22 46 h18 l-14 40 l40 -56 h-20 l16 -30Z" fill="#e8bd45"/>`
    +lage('l2',wolke(300,70,1.2,'#b8c1d1')+wolke(980,66,1.1,'#b8c1d1')+flaeche(200,8,160,1,'#c4cbc1'))
    +lage('l3',`<rect x="120" y="150" width="110" height="86" fill="#b8a48f"/><path d="M108 152 L175 104 L242 152Z" fill="#8d6e60"/><rect x="146" y="176" width="26" height="24" fill="#f8dc8f"/><rect x="188" y="196" width="22" height="40" fill="#7b6152"/>`
      +`<ellipse cx="1090" cy="232" rx="70" ry="6" fill="#c3cddc"/><ellipse cx="560" cy="234" rx="50" ry="4" fill="#c3cddc"/>`),
  // 5 Die große Reise: Meer, Segelboot, Möwen
  ()=>himmel('#fcdcc6','#f6efe4')
    +`<circle cx="880" cy="148" r="48" fill="#f4b98a"/><circle cx="880" cy="148" r="70" fill="#f4b98a" opacity=".18"/>`+wolke(330,52,.9,'#fdf3ea')
    +`<g fill="none" stroke="#8a7d70" stroke-width="2.2" stroke-linecap="round"><path d="M520 60 q8 -8 16 0 q8 -8 16 0"/><path d="M590 82 q6 -6 12 0 q6 -6 12 0"/><path d="M1090 50 q7 -7 14 0 q7 -7 14 0"/></g>`
    +lage('l1',flaeche(150,3,90,0,'#acd0d6',30))
    +lage('l2',bogen(182,48,10,'#90bfca')+`<g transform="translate(250 112)"><path d="M0 52 h110 l-16 20 h-80Z" fill="#8a5a44"/><path d="M56 0 V50" stroke="#6b4a3a" stroke-width="3"/><path d="M58 4 L100 46 H58Z" fill="#fffbf3"/><path d="M54 10 L20 46 H54Z" fill="#f4e3d0"/><path d="M58 0 l14 5 l-14 5Z" fill="#cf5236"/></g>`)
    +lage('l3',bogen(212,36,9,'#76adba')),
  // 6 Ein eigenes Zuhause: Haus mit Licht, Rauch, Zaun, Bäume
  ()=>himmel('#dcebee','#f5efe4')
    +wolke(220,56,1,'#fbf8f1')+wolke(640,40,.7,'#fbf8f1')
    +lage('l1',flaeche(176,12,220,1.3,'#c9dbb8'))
    +lage('l2',`<g fill="#fbf8f1" opacity=".9"><circle cx="1052" cy="44" r="9"/><circle cx="1062" cy="28" r="12"/><circle cx="1078" cy="12" r="14"/></g><rect x="1040" y="62" width="20" height="40" fill="#9b5f4f"/>
      <rect x="900" y="118" width="210" height="118" fill="#f0d2b4"/><path d="M884 122 L1005 50 L1126 122Z" fill="#b9634f"/><rect x="984" y="170" width="38" height="66" fill="#8a5a44"/><circle cx="1014" cy="204" r="3" fill="#f6c86a"/><rect x="920" y="146" width="44" height="36" fill="#f8dc8f"/><rect x="1044" y="146" width="44" height="36" fill="#f8dc8f"/><path d="M942 146 V182 M920 164 H964 M1066 146 V182 M1044 164 H1088" stroke="#f0d2b4" stroke-width="4"/>`
      +baum(1180,236,1,'#8fb58a','#8b6b4e')+baum(90,236,1.2,'#94b98b','#8b6b4e'))
    +lage('l3',zaun(150,420,236,'#fbf3e6')),
  // 7 Der Garten: Hecke, Blumen, Schmetterling, Baum
  ()=>himmel('#e3efd9','#f6f1e4')
    +`<circle cx="300" cy="60" r="28" fill="#f6dc9a"/>`+wolke(860,50,.9,'#fbf8f1')
    +lage('l1',(()=>{let s=`<rect x="-10" y="170" width="${W+20}" height="${H}" fill="#a9c79a"/>`;for(let x=-10;x<W+30;x+=46)s+=`<circle cx="${x}" cy="${172+((x*7)%9)}" r="${26+((x*13)%8)}" fill="#a9c79a"/>`;return s;})())
    +lage('l2',baum(110,236,1.5,'#86ad7e','#8b6b4e')+zaun(860,1240,236,'#fbf3e6')+`<g transform="translate(700 74)"><ellipse cx="-6" cy="0" rx="8" ry="11" fill="#e48a72" transform="rotate(-25 -6 0)"/><ellipse cx="6" cy="0" rx="8" ry="11" fill="#e48a72" transform="rotate(25 6 0)"/><rect x="-1.5" y="-8" width="3" height="16" rx="1.5" fill="#5f5349"/></g>`)
    +lage('l3',[[190,40,'#f2a7a0'],[226,30,'#b5c4ec'],[262,44,'#f6cf7a'],[300,34,'#e8a3c0'],[338,26,'#f2a7a0'],[910,30,'#e8a3c0'],[950,42,'#f6cf7a'],[990,32,'#b5c4ec'],[1030,40,'#f2a7a0'],[1070,28,'#f6cf7a']].map(([x,h,f])=>blume(x,236,h,f)).join('')),
  // 8 Für immer: Sternenhügel in der Dämmerung, Baum, Bank, Mond
  ()=>himmel('#cdd1ea','#f0e7ee')
    +Array.from({length:26},(_,i)=>stern(30+((i*389)%1190),14+((i*157)%120),3+(i%3)*1.6,'#fff6d8')).join('')
    +`<circle cx="1010" cy="62" r="26" fill="#fff6d8"/><circle cx="998" cy="54" r="24" fill="#cdd1ea"/>`
    +lage('l1',flaeche(170,16,260,2.5,'#c7c9e2'))
    +lage('l2',flaeche(204,18,200,.8,'#b5b9da')+baum(200,214,1.4,'#9ea4cb','#7f7a99')+`<rect x="1050" y="196" width="100" height="8" rx="3" fill="#8f86a6"/><rect x="1050" y="176" width="100" height="6" rx="3" fill="#8f86a6"/><rect x="1058" y="204" width="6" height="26" fill="#7f7a99"/><rect x="1136" y="204" width="6" height="26" fill="#7f7a99"/>`)
    +lage('l3',`<g fill="#f6c86a"><circle cx="420" cy="226" r="3"/><circle cx="460" cy="214" r="2.4"/><circle cx="820" cy="220" r="3"/><circle cx="860" cy="230" r="2.4"/></g>`),
];
// Station k (ab 8 Zugabe: die Orte kommen der Reihe nach wieder)
const szenenNr=k=>k<SZENEN.length?Math.max(0,k):(k-SZENEN.length)%SZENEN.length;
function szene(k){const i=szenenNr(k);return`<div class="szene" data-station="${i}">${SVG('flach')}${SZENEN[i]()}</svg></div>`.replace(/<svg class="flach"[^>]*><\/svg>/g,'');}

// Rahmen: Vorhang links und rechts, Volant oben, Bühnenboden mit Rampenlichtern
function rahmen(){
  const vor=(sp)=>{const x=sp?W:0,s=sp?-1:1,X=v=>r1(x+s*v);
    return`<path d="M${X(0)} 0 H${X(104)} C${X(86)} 60 ${X(70)} 120 ${X(40)} 150 C${X(52)} 190 ${X(58)} 230 ${X(66)} ${H} H${X(0)}Z" fill="#9e3f46"/>
      <path d="M${X(14)} 0 C${X(18)} 70 ${X(16)} 120 ${X(14)} 150 C${X(18)} 200 ${X(20)} 240 ${X(22)} ${H}" stroke="#7f3038" stroke-width="7" fill="none"/>
      <path d="M${X(54)} 0 C${X(50)} 60 ${X(42)} 110 ${X(30)} 150 C${X(38)} 196 ${X(42)} 236 ${X(46)} ${H}" stroke="#b8545a" stroke-width="6" fill="none" opacity=".8"/>
      <path d="M${X(14)} 146 Q${X(32)} 140 ${X(46)} 150 Q${X(30)} 160 ${X(14)} 156Z" fill="#d6a645"/><circle cx="${X(48)}" cy="153" r="5" fill="#d6a645"/><path d="M${X(46)} 157 l${s*-3} 20 h${s*6}Z" fill="#c4932f"/>`;};
  let volant=`<path d="M0 0 H${W} V18 `;for(let x=W;x>0;x-=48)volant+=`q-24 18 -48 0 `;volant+=`Z" fill="#8c3740"/><path d="M0 18 `;for(let x=0;x<W;x+=48)volant+=`q24 18 48 0 `;volant+=`" stroke="#d6a645" stroke-width="2.5" fill="none"/>`;
  for(let x=24;x<W;x+=96)volant+=`<path d="M${x} 26 l-3 16 h6Z" fill="#d6a645"/><circle cx="${x}" cy="26" r="3" fill="#d6a645"/>`;
  let boden=`<rect x="0" y="${BODEN}" width="${W}" height="${H-BODEN}" fill="#e6cda8"/>`;
  for(let i=0;i<4;i++)boden+=`<path d="M0 ${BODEN+4+i*7.5} H${W}" stroke="#d4b68c" stroke-width="1.2"/>`;
  boden+=`<path d="M0 ${BODEN} H${W}" stroke="#c49d6c" stroke-width="2.5"/>`;
  for(let x=150;x<W-140;x+=105)boden+=`<path d="M${x-14} ${H} a14 9 0 0 1 28 0Z" fill="#f6c86a"/>`;
  return`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${SCHATTEN('ppRahmen')}</defs>${boden}<g filter="url(#ppRahmen)">${vor(0)}${vor(1)}${volant}</g></svg>`;
}

// Papierfigur am Stab. p=0 links (Koralle), p=1 rechts (Petrol). Der innere Arm zeigt zur Bühnenmitte.
function figur(p){
  const c=p?'#1b6f6b':'#cf5236',haut=p?'#e9c2a0':'#f3d3b8',haar=p?'#3a2e28':'#6b3f2a';
  const frisur=p?`<path d="M30 36 Q30 18 45 18 Q61 18 61 34 Q54 26 45 27 Q36 27 30 36Z" fill="${haar}"/>`
               :`<path d="M29 44 Q26 18 45 18 Q64 18 61 44 Q60 30 52 26 Q42 30 32 30 Q30 36 29 44Z" fill="${haar}"/><circle cx="45" cy="16" r="7" fill="${haar}"/>`;
  return`<svg viewBox="0 0 92 150" width="92" height="150"><defs>${SCHATTEN('ppFig'+p)}</defs>
    <line x1="45" y1="118" x2="45" y2="150" stroke="#a07850" stroke-width="5" stroke-linecap="round"/>
    <g class="koerper" filter="url(#ppFig${p})">
      <rect x="35" y="98" width="8" height="24" rx="3" fill="#3a302a"/><rect x="47" y="98" width="8" height="24" rx="3" fill="#3a302a"/>
      <path class="arm aussen" d="M32 64 Q22 82 25 98" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M28 106 Q25 62 45 55 Q65 62 62 106Z" fill="${c}" stroke="#fffbf3" stroke-width="2"/>
      <g class="arm innen"><path d="M58 64 Q68 82 65 98" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="65" cy="99" r="4.5" fill="${haut}"/></g>
      <circle cx="45" cy="37" r="15" fill="${haut}" stroke="#fffbf3" stroke-width="2"/>${frisur}
      <circle cx="40" cy="39" r="1.7" fill="#2b2521"/><circle cx="50" cy="39" r="1.7" fill="#2b2521"/>
      <path class="mund" d="M41 45 Q45 48.5 49 45" stroke="#2b2521" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <circle cx="36.5" cy="44" r="2.6" fill="#e99a86" opacity=".6"/><circle cx="53.5" cy="44" r="2.6" fill="#e99a86" opacity=".6"/>
    </g></svg>`;
}
// Figuren stehen FIG_X vom Rand; der innere Arm dreht sich für den Gleichklang um -70° um (59|66) und zeigt zur Mitte.
// Daraus die Hand in Bühnenkoordinaten (für den Faden zwischen beiden).
const FIG_X=110,FIG_Y=H-150;
const HAND=(()=>{const a=-70*Math.PI/180,dx=6,dy=33,hx=59+dx*Math.cos(a)-dy*Math.sin(a),hy=66+dx*Math.sin(a)+dy*Math.cos(a);
  return{x0:r1(FIG_X+hx),x1:r1(W-FIG_X-hx),y:r1(FIG_Y+hy)};})();
function faden(){const{x0,x1,y}=HAND,m=y+58;
  return`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><linearGradient id="fadenG" x1="0" x2="1"><stop offset="0" stop-color="#cf5236"/><stop offset=".5" stop-color="#e0a52c"/><stop offset="1" stop-color="#1b6f6b"/></linearGradient></defs>
    <path class="glanz" d="M${x0} ${y} C ${r1(x0+260)} ${m}, ${r1(x1-260)} ${m}, ${x1} ${y}" stroke="#f6c86a" stroke-width="9" fill="none" stroke-linecap="round" opacity=".35" pathLength="100"/>
    <path class="linie" d="M${x0} ${y} C ${r1(x0+260)} ${m}, ${r1(x1-260)} ${m}, ${x1} ${y}" stroke="url(#fadenG)" stroke-width="3.2" fill="none" stroke-linecap="round" pathLength="100"/></svg>`;}
g.ZK_BUEHNE={W,H,BODEN,FIG_X,FIG_Y,szene,szenenNr,rahmen,figur,faden,HAND,anzahl:SZENEN.length};
})(this);
