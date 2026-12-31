/* Runs while the site is being built: puts each product photo named in photos/list.json into the site, in two sizes, and writes the credits page.
   Photos already on the live site are reused; only new ones are fetched from Wikimedia Commons, one at a time, saying who we are.
   It always ends without an error, so it can never stop the site from going live. A photo that is missing simply shows the product's picture tile instead. */
import fs from 'fs';
for(const e of['uncaughtException','unhandledRejection'])process.on(e,x=>{console.log('PHOTOS stopped early:',x&&x.message);process.exit(0)});
const UA='YayOrNayPhotoImport/1.0 (https://yayornayapp.com; yayornayapp.hq@gmail.com) AI-Scraper',HOME='https://yayornayapp.com/photos/',DIR='photos/';
const T0=Date.now(),left=()=>8*60e3-(Date.now()-T0),nap=ms=>new Promise(r=>setTimeout(r,ms)),L=JSON.parse(fs.readFileSync(DIR+'list.json','utf8')),names=Object.keys(L);fs.mkdirSync(DIR+'l',{recursive:true});
const pic=b=>b.length>800&&(b[0]===0xff&&b[1]===0xd8||b[0]===0x89&&b[1]===0x50||b.slice(0,4).toString()==='RIFF');
let old={},reused=0,fresh=0,lost=[],stop='';
try{const r=await fetch(HOME+'list.json?x='+T0,{signal:AbortSignal.timeout(15000)});if(r.ok)old=await r.json()}catch(e){}
const files=names.flatMap(n=>['','l/'].map(d=>[n,d,d+n+'.jpg'])),need=[];
/* 1. what the live site already has */
{const q=[...files];await Promise.all([...Array(6)].map(async()=>{while(q.length){const f=q.shift(),[n,,file]=f;if(!old[n]||old[n].u!==L[n].u){need.push(f);continue}
 try{const r=await fetch(HOME+file,{signal:AbortSignal.timeout(20000)}),b=Buffer.from(await r.arrayBuffer());if(r.ok&&pic(b)){fs.writeFileSync(DIR+file,b);reused++;continue}}catch(e){}need.push(f)}}))}
/* 2. the rest, from Wikimedia Commons, at the sizes it offers */
const address=(p,big)=>{const png=/\.png$/i.test(p.t),w=png?(big?500:330):(big?960:500);return!/\/thumb\//.test(p.th)?p.th:p.w>w?p.th.replace(/\/\d+px-([^/]+)$/,'/'+w+'px-$1'):p.th.replace(/^https:\/\/[^/]+/,'https://upload.wikimedia.org').replace('/thumb/','/').replace(/\/[^/]+$/,'')};
for(const[n,d,file]of need){if(stop||left()<20e3){lost.push(file);continue}let ok=false;for(let k=0;k<3&&!ok&&!stop;k++)try{const r=await fetch(address(L[n],!!d),{headers:{'User-Agent':UA},signal:AbortSignal.timeout(30000)});
  if(r.status===429||r.status===503){await nap(1000*Math.min(40,+(r.headers.get('retry-after')||6*(k+1))));continue}if(r.status===403&&/user-agent/i.test(await r.clone().text())){stop='refused';break}
  const b=Buffer.from(await r.arrayBuffer());if(r.ok&&pic(b)){fs.writeFileSync(DIR+file,b);fresh++;ok=true}else break}catch(e){await nap(1200)}
 if(!ok)lost.push(file);await nap(100)}
/* 3. who took each photo */
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),web=u=>/^https?:\/\//.test(u||'')?esc(u):'';
fs.writeFileSync(DIR+'credits.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Photo credits · Yay or Nay</title><link rel="icon" href="/favicon.png"><style>body{margin:0 auto;max-width:680px;padding:20px;background:#0b0b0b;color:#f3f3f3;font:16px/1.5 -apple-system,system-ui,sans-serif}a{color:#ff9d2e}li{margin:8px 0;overflow-wrap:anywhere}ul{padding-left:20px}</style></head><body><p><a href="/">‹ Yay or Nay</a></p><h1>Photo credits</h1><p>Real product photos come from Wikimedia Commons, where people share photos that are free to use. We resized them and changed nothing else. The people who took them have nothing to do with Yay or Nay and do not endorse it. Brand names belong to their owners.</p><p>Is something wrong with a photo? Email <a href="mailto:yayornayapp.hq@gmail.com">yayornayapp.hq@gmail.com</a>.</p><ul>'+names.sort((a,b)=>L[a].n.localeCompare(L[b].n)).map(n=>{const p=L[n];return'<li><b>'+esc(p.n)+'</b>: <a href="'+web(p.u)+'">'+esc(p.a||'Wikimedia Commons')+'</a>, '+(web(p.lu)?'<a href="'+web(p.lu)+'">'+esc(p.l)+'</a>':esc(p.l))+'</li>'}).join('')+'</ul></body></html>');
console.log('PHOTOS',JSON.stringify({products:names.length,reused,fresh,missing:lost.slice(0,40),missed:lost.length,stop,seconds:Math.round((Date.now()-T0)/1000)}));process.exit(0);
