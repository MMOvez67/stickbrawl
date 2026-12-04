// Gierturm – baut eine einzelne HTML-Datei (alle Skripte eingebettet, Lizenz von planck.js im Kopf).
// node gierturm/build.cjs [--copy]   ->  gierturm/dist/greed-tower.html (mit --copy auch nach /mnt/project-files/spiele/gierturm/)
// Das Zip für itch.io kommt in B4 dazu.
const fs=require('fs'),path=require('path');
const dir=__dirname,dist=path.join(dir,'dist');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const lic=fs.readFileSync(path.join(dir,'vendor/LICENSE-planck.txt'),'utf8').replace(/--/g,'- -');
let n=0;
html=html.replace(/<script src="([^"]+)"><\/script>/g,(m,src)=>{n++;const code=fs.readFileSync(path.join(dir,src),'utf8').replace(/<\/script/gi,'<\\/script');return `<script>/* ${src} */\n${code}\n</script>`;});
html=html.replace('<head>',`<head>\n<!--\nGREED TOWER – built ${new Date().toISOString().slice(0,10)}. Contains planck.js 1.5.1 (MIT):\n${lic}\n-->`);
html=html.replace(/url\((fonts\/[^)]+\.woff2)\)/g,(m,f)=>`url(data:font/woff2;base64,${fs.readFileSync(path.join(dir,f)).toString('base64')})`);
const ofl=fs.readFileSync(path.join(dir,'fonts/OFL-barlow-condensed.txt'),'utf8').replace(/--/g,'- -');
html=html.replace('-->',`\nContains Barlow Condensed (SIL Open Font License 1.1):\n${ofl}\n-->`);
if(/url\(fonts\//.test(html))throw new Error('Schrift nicht eingebettet');
if(/<script src=/.test(html))throw new Error('externe Skripte übrig');
fs.mkdirSync(dist,{recursive:true});
const out=path.join(dist,'greed-tower.html');fs.writeFileSync(out,html);
console.log(`${out}: ${n} Skripte eingebettet, ${(html.length/1024).toFixed(0)} KB`);
if(process.argv.includes('--copy')){const t='/mnt/project-files/spiele/gierturm/greed-tower.html';fs.mkdirSync(path.dirname(t),{recursive:true});fs.copyFileSync(out,t);console.log('kopiert nach '+t);}
