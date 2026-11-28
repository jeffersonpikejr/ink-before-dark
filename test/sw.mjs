import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
// The service worker, run against a stand-in browser (no network).
//   node test/sw.mjs
// It proves what may enter the offline cache and what may not: only the game's own files, each under one fixed name,
// and only from a good answer. An error page, a redirect or an odd query string must never become the offline game.
const here=path.dirname(new URL(import.meta.url).pathname),root=path.join(here,'..');
const src=fs.readFileSync(path.join(root,'sw.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const SITE='https://example.github.io/ink-before-dark/',fail=[];const ok=(c,m)=>{if(!c)fail.push(m);};
const stores=new Map();const cacheOf=n=>{if(!stores.has(n))stores.set(n,new Map());const m=stores.get(n);return{put:async(k,r)=>{m.set(typeof k==='string'?k:k.url,r);},match:async k=>m.get(typeof k==='string'?k:k.url)};};
const caches={open:async n=>cacheOf(n),keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),match:async()=>{throw new Error('sw.js must look in its own cache only');}};
const res=(body,o={})=>({body,ok:o.status==null||o.status===200,status:o.status==null?200:o.status,type:o.type||'basic',redirected:!!o.redirected,clone(){return this;}});
let net=()=>{throw new Error('offline');},asked=[];
const handlers={};let skipped=0,claimed=0;
const sb={URL,Map,Promise,Error,console,caches,Request:class{constructor(url,o={}){this.url=String(url);this.method='GET';this.cache=o.cache;}},Response:{error:()=>res('',{status:0,type:'error'})},
  fetch:async r=>{const url=typeof r==='string'?r:r.url;asked.push(url);return net(url,r);},
  self:{location:{href:SITE+'sw.js'},addEventListener:(t,f)=>{handlers[t]=f;},skipWaiting:()=>{skipped++;},clients:{claim:()=>{claimed++;}}}};
vm.createContext(sb);vm.runInContext(src,sb);
const life=async t=>{let p=null;handlers[t]({waitUntil:x=>{p=x;}});await p;};
// asks the worker for one address; answers {handled, response}
const ask=async(url,o={})=>{let p=null;const waits=[];handlers.fetch({request:{url:new URL(url,SITE).href,method:o.method||'GET',mode:o.mode||'navigate'},respondWith:x=>{p=x;},waitUntil:x=>{waits.push(x);}});
  if(!p)return{handled:false};const response=await p;await Promise.all(waits);return{handled:true,response};};
const kept=()=>[...(stores.get(CACHE)||new Map()).keys()].sort();
const CACHE=(src.match(/const CACHE = '([^']+)'/)||[])[1],VERSION=(html.match(/const VERSION='([^']+)'/)||[])[1];
ok(CACHE==='ibd-v'+VERSION,'sw.js CACHE is '+CACHE+' but the game is v'+VERSION+': bump it with every version');
// 1. install keeps exactly the game's files, fetched fresh, and nothing if one of them is not a good answer
const page=u=>res('GAME '+u);net=u=>page(u);
await life('install');const names=kept();
ok(names.length===6&&names.every(n=>n.startsWith(SITE)&&!n.includes('?'))&&names.includes(SITE)&&names.includes(SITE+'index.html')&&names.includes(SITE+'privacy.html'),'install kept: '+names.join(' '));ok(skipped===1,'install did not skip waiting');
for(const f of['index.html','privacy.html','manifest.webmanifest','assets/icon-192.png','assets/icon-512.png'])ok(fs.existsSync(path.join(root,f)),'sw.js keeps a file that is not there: '+f);
{const before=new Map(stores.get(CACHE));stores.get(CACHE).clear();net=u=>u.endsWith('privacy.html')?res('Not found',{status:404}):page(u);let threw=false;try{await life('install');}catch(e){threw=true;}ok(threw,'install succeeded with a 404 among its files');ok(kept().length===0,'a failed install left '+kept().length+' files half-kept');stores.set(CACHE,before);net=u=>page(u);}
// 2. activate removes this game's old caches and nobody else's (the github.io origin is shared with other projects)
stores.set('ibd-v0.18',new Map([[SITE,res('OLD')]]));stores.set('another-project',new Map([['x',res('theirs')]]));await life('activate');
ok(!stores.has('ibd-v0.18')&&stores.has('another-project')&&stores.has(CACHE)&&claimed===1,'activate left: '+[...stores.keys()].join(' '));
// 3. online: the network answer is what the player gets, and a good one replaces the kept copy (a new version wins)
net=()=>res('GAME v-next');let r=await ask('./');ok(r.handled&&r.response.body==='GAME v-next'&&(await cacheOf(CACHE).match(SITE)).body==='GAME v-next','a new version did not replace the kept page');
// 4. online, bad answers: passed through, never kept. Each of these once destroyed the offline copy.
const bad={'a 404 page':res('Page not found',{status:404}),'a 503':res('Service Unavailable',{status:503}),'a 414 for a long address':res('URI Too Long',{status:414}),'a redirect followed elsewhere':res('LANDING',{redirected:true}),'an opaque answer':res('',{status:0,type:'opaque'}),'a 206':res('part',{status:206})};
for(const[what,b]of Object.entries(bad)){net=()=>b;const q=what.includes('414')?'./?'+'a'.repeat(9000):'./';r=await ask(q);
  ok(r.handled&&r.response===b,what+' was not passed through');ok((await cacheOf(CACHE).match(SITE)).body==='GAME v-next',what+' replaced the kept page');ok(kept().length===6,what+' added a cache entry: '+kept().length);}
// 5. offline: the kept copy answers, whatever the query string; a file never kept gets a plain failure, not the game's page
net=()=>{throw new Error('offline');};
for(const u of['./','./?dev','./?utm_source=share','./?'+'a'.repeat(9000)]){r=await ask(u);ok(r.handled&&r.response.body==='GAME v-next','offline, '+u.slice(0,24)+' was not answered with the kept page');}
for(const u of['index.html','index.html?x=1']){r=await ask(u);ok(r.handled&&r.response.body==='GAME '+SITE+'index.html','offline, '+u+' was not answered with its kept copy');}
r=await ask('privacy.html');ok(r.handled&&/privacy/.test(r.response.body),'offline, the privacy page was not kept');
// 6. everything else is left to the browser: other files of this site, other paths on the shared origin, other hosts, anything but GET
for(const[u,o]of[['test/walk.js',{mode:'cors'}],['store/APP_STORE.md',{}],['nonsense.html',{}],['https://example.github.io/another-project/',{}],['https://example.github.io/',{}],['https://elsewhere.example/x.png',{mode:'no-cors'}],['./',{method:'POST'}]]){
  asked=[];r=await ask(u,o);ok(!r.handled&&asked.length===0,'the worker answered '+u+(o.method?' ('+o.method+')':''));}
// 7. the cache cannot grow: three hundred addresses, still six entries
net=u=>page(u);for(let i=0;i<300;i++)await ask('./?fbclid='+i);ok(kept().length===6,'the cache grew to '+kept().length+' entries');
// 8. the worker never reads another cache or falls back to the page for a different file
ok(!/caches\.match\(/.test(src)&&!/ignoreSearch/.test(src),'sw.js matches across caches or ignores the query string again');
console.log(fail.length?'SERVICE WORKER: FAIL\n  '+fail.join('\n  '):'SERVICE WORKER: PASS  only the game\'s six files are kept, only from good answers; bad answers, query strings and other paths never reach the cache');process.exit(fail.length?1:0);
