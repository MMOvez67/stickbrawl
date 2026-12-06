// Zweiklang – baut eine einzelne HTML-Datei (Skripte und Schrift eingebettet).
// node zweiklang/build.cjs [--copy]  ->  zweiklang/dist/zweiklang.html (mit --copy auch nach /mnt/project-files/spiele/zweiklang/)
const fs=require('fs'),path=require('path');
const dir=__dirname,dist=path.join(dir,'dist');
let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
let n=0;
html=html.replace(/<script src="([^"]+)"><\/script>/g,(m,src)=>{n++;const code=fs.readFileSync(path.join(dir,src),'utf8').replace(/<\/script/gi,'<\\/script');return `<script>/* ${src} */\n${code}\n</script>`;});
html=html.replace(/url\((fonts\/[^)]+\.woff2)\)/g,(m,f)=>`url(data:font/woff2;base64,${fs.readFileSync(path.join(dir,f)).toString('base64')})`);
const ofl=fs.readFileSync(path.join(dir,'fonts/OFL-fraunces.txt'),'utf8').replace(/--/g,'- -');
html=html.replace('<head>',`<head>\n<!--\nZWEIKLANG – gebaut ${new Date().toISOString().slice(0,10)}. Enthält die Schrift Fraunces (SIL Open Font License 1.1):\n${ofl}\n-->`);
if(/url\(fonts\//.test(html))throw new Error('Schrift nicht eingebettet');
if(/<script src=/.test(html))throw new Error('externe Skripte übrig');
fs.mkdirSync(dist,{recursive:true});
const out=path.join(dist,'zweiklang.html');fs.writeFileSync(out,html);
console.log(`${out}: ${n} Skripte eingebettet, ${(html.length/1024).toFixed(0)} KB`);
if(process.argv.includes('--copy')){const t='/mnt/project-files/spiele/zweiklang/';fs.mkdirSync(t,{recursive:true});fs.copyFileSync(out,t+'zweiklang.html');console.log('kopiert nach '+t);}
