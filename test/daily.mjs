import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
// Tonight's bay: for each of DAYS dates, every level must exist, hold one, two and three complications (Hard holding Medium's,
// Medium holding Easy's), pair nothing that clashes, and obey the rule every shipped chart obeys: a blank chart loses the first
// night and a perfect one wins all three. The search must give the same bays twice. It also reports how the slash bot (a player
// who strikes what lies on likely courses) does at each level, which is a reading, not a gate.
//   node test/daily.mjs [DAYS] [first date]
const here=path.dirname(new URL(import.meta.url).pathname);
const html=fs.readFileSync(path.join(here,'..','index.html'),'utf8');const src=html.slice(html.indexOf("<script>\n'use strict'")+8,html.lastIndexOf('</script>'));
const noop=()=>{};const ctx2d=new Proxy({},{get:(t,k)=>(k in t?t[k]:(k==='createRadialGradient'?()=>({addColorStop:noop}):noop)),set:(t,k,v)=>{t[k]=v;return true;}});
const elem=()=>({style:{},classList:{add:noop,remove:noop,toggle:noop},firstElementChild:{style:{},textContent:''},lastElementChild:{innerHTML:''},getContext:()=>ctx2d,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:640}),addEventListener:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],width:0,height:0,textContent:''});
const sb={console,performance:{now:()=>Date.now()},requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,innerWidth:1000,innerHeight:640,addEventListener:noop,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},document:{addEventListener:noop,hidden:false,getElementById:elem,createElement:elem,body:{classList:{toggle:noop}}}};sb.window=sb;vm.createContext(sb);
vm.runInContext(src+`;globalThis.__d={dailyPlans,dailySearch,dailyDiff,fairBay,genBay,newChart,bottle,botSlash,runNight,clash,MECH,setDiff:d=>{DIFF=d;},get DIFF(){return DIFF;}};`,sb);
const D=sb.__d,days=Number(process.argv[2]||10),d0=new Date((process.argv[3]||'2026-12-01')+'T12:00:00');
const bad=[],slash=[[0,0],[0,0],[0,0]],names={};let worst=0,tot=0;
for(let i=0;i<days;i++){const d=new Date(d0);d.setDate(d.getDate()+i);const key=d.toISOString().slice(0,10),t=Date.now();
  const ps=D.dailyPlans(key),ms=Date.now()-t;worst=Math.max(worst,ms);tot+=ms;
  if(ps.length!==3){bad.push(key+': only '+ps.length+' levels');continue;}
  ps.forEach((P,k)=>{if(P.ids.length!==k+1||(k&&P.ids.slice(0,k).join()!==ps[k-1].ids.join()))bad.push(key+' '+(k+1)+': not nested '+P.ids);
    for(const a of P.ids)for(const b of P.ids)if(a!==b&&D.clash(a,b))bad.push(key+': clash '+a+'+'+b);
    const keep=D.DIFF;D.setDiff(D.dailyDiff(P.ids));const bay=D.genBay(P.seed,60);D.setDiff(keep);
    if(!D.fairBay(bay))bad.push(key+' '+(k+1)+': not fair');
    const c=D.newChart(bay);let h=0;for(let ni=0;ni<3;ni++){c.ink=D.bottle(bay,ni);D.botSlash(bay,c,ni);if(D.runNight(bay,c,ni).made)h++;}slash[k][0]+=h;slash[k][1]+=3;
    for(const id of P.ids)names[id]=(names[id]||0)+1;});
  const g=D.dailySearch(key);let r;do r=g.next();while(!r.done);if(JSON.stringify(r.value)!==JSON.stringify(ps))bad.push(key+': a second search gave other bays');
  console.log(key,ps.map(P=>P.ids.map(id=>D.MECH[id].name).join(' + ')).join('  |  '),'  '+ms+' ms');}
console.log('slash bot home by level (Easy / Medium / Hard):',slash.map(([a,b])=>Math.round(100*a/b)+'%').join(' / '),' · search avg',Math.round(tot/days),'ms, worst',worst,'ms');
console.log('complications drawn:',JSON.stringify(names));
console.log(bad.length?'DAILY: FAIL\n  '+bad.join('\n  '):'DAILY: PASS ('+days+' days, three levels each, all fair)');process.exit(bad.length?1:0);
