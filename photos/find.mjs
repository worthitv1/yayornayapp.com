/* One-time helper, run while the site is being built: looks up free-to-use product photos on Wikimedia Commons, so each one can be checked by eye before the app shows it.
   It says who it is, asks for one thing at a time, and always ends without an error, so it can never stop the site from going live. */
import fs from 'fs';
for(const e of['uncaughtException','unhandledRejection'])process.on(e,x=>{console.log('PHOTOS stopped early:',x&&x.message);process.exit(0)});
const UA='YayOrNayPhotoImport/1.0 (https://yayornayapp.com; yayornayapp.hq@gmail.com) AI-Scraper',HOME='https://yayornayapp.com/photos/c/',DIR='photos/c/';
const T0=Date.now(),LIMIT=12*60e3,left=()=>LIMIT-(Date.now()-T0),nap=ms=>new Promise(r=>setTimeout(r,ms));
const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const strip=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const FREE=/^(cc0|cc[ -]by([ -]sa)?([ -]|$)|public domain|pd([ -]|$)|no restrictions)/i;
let stop='',calls=0,got=0,miss=0,no=0;
async function ask(u,bin){for(let k=0;k<4&&!stop&&left()>0;k++){let r;try{r=await fetch(u,{headers:{'User-Agent':UA,'Accept-Encoding':'gzip'},signal:AbortSignal.timeout(15000)})}catch(e){if(++miss>12)stop='no connection: '+e.message;await nap(1500);continue}
  miss=0;
  if(r.status===429||r.status===503){const w=Math.min(60,+(r.headers.get('retry-after')||5*(k+1)));console.log('asked to slow down, waiting',w);await nap(w*1000);continue}
  if(r.status===403&&bin&&++no<10)return null;
  if(r.status===403){stop='refused: '+(await r.text()).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,300);return null}
  if(!r.ok)return null;return bin?Buffer.from(await r.arrayBuffer()):r.json()}return null}
const C='https://commons.wikimedia.org/w/api.php?format=json&action=query&maxlag=5&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiurlwidth=250&iiextmetadatafilter=LicenseShortName%7CLicenseUrl%7CArtist%7CImageDescription%7CCategories';
const pages=d=>Object.values(((d||{}).query||{}).pages||{}).sort((a,b)=>(a.index||0)-(b.index||0));
const pack=p=>{const i=p.imageinfo&&p.imageinfo[0];if(!i)return null;const m=i.extmetadata||{},v=k=>strip(m[k]&&m[k].value),l=v('LicenseShortName');if(!FREE.test(l)||!/jpeg|png|webp/.test(i.mime)||Math.min(i.width,i.height)<300)return null;return{t:p.title.slice(5),w:i.width,h:i.height,th:i.thumburl,l,lu:m.LicenseUrl?m.LicenseUrl.value:'',a:v('Artist').slice(0,90),d:v('ImageDescription').slice(0,120),c:v('Categories').slice(0,220)}};
const SKIP=/^(Books|Software & Apps|Money & Banking|Education & Classes|Phones & Internet)$/,SKIPSUB=/^(Video games|Streaming services|Trading cards|Sports cards|Pokémon|Greeting cards|Stickers|Handguns|Rifles|Shotguns|Muzzleloaders|Ammunition|Air guns|Dress-up costumes|Action figures)$/;
const STOP=new Set('the and of a by for in to with set series original classic company brand'.split(' '));
const BAD=/\b(logo|store|shop|supermarket|headquarters|hq|factory|building|office|sign|billboard|racing|race|nascar|stadium|arena|airport|booth|expo|convention|cosplay|poster|advert\w*|ad|museum|team|driver|parade|protest|street|city|bus|train station|plane|aircraft|soldier|army|people|man|woman|girl|boy|portrait|wikimania|map|diagram|screenshot|18\d\d|19[0-7]\d)\b/;
const singular=s=>plain(s).replace(/\b(\w{3,}?)(es|s)\b/g,(m,a,b)=>b==='es'&&!/(sh|ch|x|ss)$/.test(a)?a+'e':a);
const cat=JSON.parse(fs.readFileSync('catalog.json','utf8'));fs.mkdirSync(DIR,{recursive:true});
let F={at:0,items:{}};try{const r=await fetch(HOME+'found.json?x='+T0,{signal:AbortSignal.timeout(15000)});if(r.ok)F=await r.json()}catch(e){}
/* keep what an earlier build already found */
for(const k in F.items)for(let j=0;j<F.items[k].length;j++)try{const r=await fetch(HOME+k+'-'+j+'.jpg');if(r.ok)fs.writeFileSync(DIR+k+'-'+j+'.jpg',Buffer.from(await r.arrayBuffer()))}catch(e){}
const score=(x,tk,hint,lead)=>{const t=plain(x.t.replace(/\.\w+$/,'')),all=t+' '+plain(x.d)+' '+plain(x.c),has=(s,w)=>(' '+s+' ').includes(' '+w)?1:0;const a=tk.reduce((n,w)=>n+has(t,w),0)/tk.length,b=tk.reduce((n,w)=>n+has(all,w),0)/tk.length,h=hint.some(w=>w.length>2&&has(all,w))?1:0,r=x.w/x.h;
 return{s:a*2+b*1.5+h*.8+(lead?1.6:0)+(Math.min(x.w,x.h)>=700?.4:0)+(r>.55&&r<1.9?.4:-.4)-(BAD.test(t)?1.6:0)-(BAD.test(plain(x.d))?.5:0),ok:(b>=.99||(b>=.6&&lead)||(lead&&a>0))&&(tk.length>1||h||lead)}};
const queue=[];let feeding=true;
const saver=(async()=>{while(feeding||queue.length){const q=queue.shift();if(!q){await nap(60);continue}const b=await ask(q[0],true);if(b&&b.length>800){fs.writeFileSync(DIR+q[1],b);got++}await nap(60)}})();
/* leads: the picture at the top of the Wikipedia article with exactly this name */
const todo=cat.map((x,i)=>[i,...x]).filter(([i,c,s])=>i>=F.at&&!SKIP.test(c)&&!SKIPSUB.test(s));
for(let b=0;b<todo.length&&!stop&&left()>90e3;b+=40){const part=todo.slice(b,b+40),names=[...new Set(part.map(x=>x[3]))];
 const w=await ask('https://en.wikipedia.org/w/api.php?format=json&action=query&redirects=1&prop=pageimages&piprop=name&pilicense=free&pilimit=50&maxlag=5&titles='+encodeURIComponent(names.join('|')));calls++;const lead={};
 if(w&&w.query){const to={};for(const n of w.query.normalized||[])to[n.from]=n.to;const rd={};for(const n of w.query.redirects||[])rd[n.from]=n.to;const im={};for(const p of pages(w))if(p.pageimage)im[p.title]=p.pageimage;for(const n of names){let t=to[n]||n;t=rd[t]||t;if(im[t])lead[n]=im[t]}}
 const fl=[...new Set(Object.values(lead))],info={};if(fl.length){const d=await ask(C+'&titles='+encodeURIComponent(fl.map(x=>'File:'+x).join('|')));calls++;for(const p of pages(d)){const x=pack(p);if(x)info[plain(x.t)]=x}}
 for(const[i,c,s,n]of part){if(stop||left()<60e3)break;const tk=plain(n).split(' ').filter(w=>!STOP.has(w)&&w.length>0),hint=singular(s).split(' ').filter(w=>w.length>2),L=lead[n]&&info[plain(lead[n])];
  const q=(n.replace(/[!?"&:/()]/g,' ')+(tk.length<2?' '+singular(s):'')).replace(/\s+/g,' ').trim();
  const d=await ask(C+'&generator=search&gsrnamespace=6&gsrlimit=10&gsrsearch='+encodeURIComponent('filetype:bitmap '+q));calls++;await nap(100);
  const seen=new Set(),o=[];for(const[x,l]of[...(L?[[L,1]]:[]),...pages(d).map(p=>[pack(p),0])]){if(!x||seen.has(x.t))continue;seen.add(x.t);const z=score(x,tk.length?tk:[plain(n)],hint,l);if(z.ok&&z.s>2.2)o.push({...x,s:+z.s.toFixed(2),lead:l||undefined})}
  o.sort((a,b)=>b.s-a.s);const top=o.slice(0,3);if(top.length){F.items[i]=top.map(({t,w,h,th,l,lu,a,d,s,lead})=>({t,w,h,th,l,lu,a,d,s,lead}));top.forEach((x,j)=>queue.push([x.th,i+'-'+j+'.jpg']))}F.at=i+1}}
feeding=false;await Promise.race([saver,nap(Math.max(5000,left()))]);
F.done=!stop&&F.at>=cat.length-1;F.stop=stop;fs.writeFileSync(DIR+'found.json',JSON.stringify(F));
fs.writeFileSync(DIR+'sheet.html','<!doctype html><meta charset=utf-8><meta name=robots content=noindex><title>Photo check</title><style>body{margin:0;background:#111;color:#fff;font:11px/13px system-ui}main{display:grid;grid-template-columns:repeat(4,1fr);gap:3px 8px;padding:4px}div{height:124px;overflow:hidden}p{margin:0;height:13px;white-space:nowrap;overflow:hidden;color:#ffb800}p:before{content:attr(data-n)}img{width:112px;height:108px;object-fit:contain;background:#fff;margin-right:3px}</style><main aria-hidden=true></main><script>const q=new URLSearchParams(location.search),N=28;Promise.all(["found.json","../../catalog.json"].map(u=>fetch(u).then(r=>r.json()))).then(([F,C])=>{const k=Object.keys(F.items),p=+(q.get("p")||0),l=q.get("only")?q.get("only").split(","):k.slice(p*N,p*N+N);document.title=k.length+" products, at "+F.at+(F.done?" done":"")+(F.stop?" "+F.stop:"");for(const i of l){const d=document.createElement("div"),t=document.createElement("p");t.dataset.n=i+" "+C[i][2]+" · "+C[i][1];d.append(t);F.items[i].forEach((x,j)=>{const m=new Image;m.src=i+"-"+j+".jpg";m.alt="";d.append(m)});document.querySelector("main").append(d)}})</script>');
console.log('PHOTOS',JSON.stringify({at:F.at,products:Object.keys(F.items).length,pictures:got,calls,stop,seconds:Math.round((Date.now()-T0)/1000)}));process.exit(0);
