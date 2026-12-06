// Balance-Messung: node zweiklang/tests/balance.cjs [laeufe]
// Ein Bot spielt beide Personen (wählt die beste Kombi aus beiden Händen, tauscht schwache Karten, kauft einfach ein).
const K=require('../src/kern.js');
const N=+process.argv[2]||200;
const stufe=st=>st.kapitel*3+st.abend; // erreichter Abend (0 = Kapitel 1 Kerzenlicht)
const res=[];let gew=0,gk=0,zuege=0;const kombis={};
const t0=Date.now();
for(let i=1;i<=N;i++){const st=K.botLauf(i*7919);res.push(stufe(st));if(st.phase==='gewonnen')gew++;gk+=st.stats.gleichklaenge;zuege+=st.stats.zuege;}
res.sort((a,b)=>a-b);
const name=s=>`K${Math.floor(s/3)+1}/${['Kerze','Laterne','Gewitter'][s%3]}`;
const q=f=>name(res[Math.floor(f*(res.length-1))]);
console.log(`${N} Läufe in ${Date.now()-t0} ms`);
console.log(`Ende erreicht (Abend, an dem verloren): 10% ${q(.1)} · Median ${q(.5)} · 90% ${q(.9)}`);
console.log(`Gewonnen (Kapitel 8 geschafft): ${(100*gew/N).toFixed(0)} %`);
console.log(`Gleichklang in ${(100*gk/zuege).toFixed(0)} % der Züge`);
const hist={};for(const s of res){const k='K'+(Math.floor(s/3)+1);hist[k]=(hist[k]||0)+1;}
console.log('Verloren in Kapitel:',JSON.stringify(hist));
