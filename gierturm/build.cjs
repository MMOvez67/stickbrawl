// Gierturm – baut eine einzelne HTML-Datei (alle Skripte eingebettet, Lizenz von planck.js im Kopf).
// node gierturm/build.cjs [--copy]   ->  gierturm/dist/greed-tower.html (mit --copy auch nach /mnt/project-files/spiele/gierturm/)
// Dazu dist/greed-tower-itch.zip mit genau einer Datei index.html (itch.io: HTML-Projekt, Zip hochladen).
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
// Zip ohne Abhängigkeit: ein Eintrag, Methode „gespeichert“, CRC-32
const crcT=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0;});
const crc32=b=>{let c=0xFFFFFFFF;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};
const zip1=(name,data)=>{
  const nm=Buffer.from(name),crc=crc32(data),d=new Date(),dt=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate())&0xFFFF,tm=(d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1)&0xFFFF;
  const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(0x0800,6);lh.writeUInt16LE(0,8);lh.writeUInt16LE(tm,10);lh.writeUInt16LE(dt,12);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(data.length,22);lh.writeUInt16LE(nm.length,26);lh.writeUInt16LE(0,28);
  const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(0x0800,8);ch.writeUInt16LE(0,10);ch.writeUInt16LE(tm,12);ch.writeUInt16LE(dt,14);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(data.length,24);ch.writeUInt16LE(nm.length,28);ch.writeUInt32LE(0,42);
  const off=lh.length+nm.length+data.length,cd=Buffer.concat([ch,nm]);
  const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(off,16);
  return Buffer.concat([lh,nm,data,cd,end]);
};
const zipOut=path.join(dist,'greed-tower-itch.zip');fs.writeFileSync(zipOut,zip1('index.html',Buffer.from(html)));
console.log(`${zipOut}: index.html, ${(fs.statSync(zipOut).size/1024).toFixed(0)} KB`);
if(process.argv.includes('--copy')){const t='/mnt/project-files/spiele/gierturm/';fs.mkdirSync(t,{recursive:true});fs.copyFileSync(out,t+'greed-tower.html');fs.copyFileSync(zipOut,t+'greed-tower-itch.zip');console.log('kopiert nach '+t);}
