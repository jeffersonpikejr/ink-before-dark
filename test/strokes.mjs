import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
// The stroke answer, checked without a browser. First-hand play of v0.18.1 found short strokes that left no ink and no word
// until the night; v0.18.4 fixed both. This holds them fixed.
//   node test/strokes.mjs
// 1. on every shipped chart, a stroke that touches a rock you can see is always answered at pen-up: a tap or a short stroke
//    well inside it gets the caution, a stroke across all of it is hatched. None is left silent.
// 2. a rock you cannot see (under cloud, hidden, or after the light has mostly gone) gets no answer, so the answer never tells you more than the chart shows.
// 3. ink stays readable on the paper through the dusk: it may cross the paper's colour for no more than half a second.
const here=path.dirname(new URL(import.meta.url).pathname);
const html=fs.readFileSync(path.join(here,'..','index.html'),'utf8');const src=html.slice(html.indexOf("<script>\n'use strict'")+8,html.lastIndexOf('</script>'));
const noop=()=>{};const ctx2d=new Proxy({},{get:(t,k)=>(k in t?t[k]:(k==='createRadialGradient'?()=>({addColorStop:noop}):noop)),set:(t,k,v)=>{t[k]=v;return true;}});
const elem=()=>({style:{},classList:{add:noop,remove:noop,toggle:noop},firstElementChild:{style:{},textContent:''},lastElementChild:{innerHTML:''},getContext:()=>ctx2d,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:640}),addEventListener:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],width:0,height:0,textContent:''});
const sb={console,performance:{now:()=>0},requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,innerWidth:1000,innerHeight:640,addEventListener:noop,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},document:{addEventListener:noop,hidden:false,getElementById:elem,createElement:elem,body:{classList:{toggle:noop}}}};sb.window=sb;vm.createContext(sb);
vm.runInContext(src+`;globalThis.__t={
  answers(){const bad=[];let seen=0,unseen=0;
    COASTS.forEach((C,co)=>C.seeds.forEach((sd,L)=>{DIFF=coastDiff(L,co);const bay=genBay(sd);
      for(let ni=0;ni<3;ni++)for(const d of [.1,.5,.79,.9])bay.rocks.forEach((q,k)=>{const vis=rockSeen(bay,q,ni,d,0),at=(co+1)+'.'+(L+1)+' night '+(ni+1)+' rock '+k+' dark '+d;
        const ask=st=>{const c=newChart(bay);const v=strokeVerdict(bay,c,st,ni,d,0);return v.ok.includes(k)?'hatch':v.short.includes(k)?'caution':'none';};
        let mn=0,mx=0;q.rad.forEach((r,j)=>{const v=Math.cos(j/q.rad.length*Math.PI*2)*r;mn=Math.min(mn,v);mx=Math.max(mx,v);});
        // a short stroke is one that stops more than MARK_TOL short of both edges; a rock too narrow for that is covered by any stroke on it
        const room=Math.min(-mn,mx)-MARK_TOL-4,tap=ask([q.x,q.y]),inside=room>0?ask([q.x-3,q.y,q.x+3,q.y]):null,across=ask([q.x-q.rmax-6,q.y,q.x,q.y,q.x+q.rmax+6,q.y]);
        if(vis){seen++;if(tap!=='caution')bad.push(at+': a tap got '+tap);if(inside&&inside!=='caution')bad.push(at+': a short stroke got '+inside);if(across!=='hatch')bad.push(at+': a stroke across got '+across);}
        else{unseen++;for(const [w,a] of [['tap',tap],['short stroke',inside],['stroke across',across]])if(a&&a!=='none')bad.push(at+': unseen, yet a '+w+' got '+a);}});}));
    return{bad,seen,unseen};},
  contrast(){const lum=s=>{const m=s.match(/\\d+(\\.\\d+)?/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]);};
    const cr=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};let faint=0;const dt=1/120;
    for(let t=0;t<CFG.DUSK;t+=dt){const d=smooth((t-CFG.GRACE)/(CFG.DUSK-CFG.GRACE))*0.985;if(cr(mixc(INK,CREAM,inkK(d)),mixc(PAPER,NIGHT,d))<2)faint+=dt;}
    return faint;}};`,sb);
const a=sb.__t.answers(),faint=sb.__t.contrast(),bad=a.bad.slice();if(faint>0.5)bad.push('ink is fainter than 2:1 on the paper for '+faint.toFixed(2)+' s of the dusk (at most 0.5)');
console.log('stroke answers: '+a.seen+' rocks in sight checked, '+a.unseen+' out of sight; ink faint for '+faint.toFixed(2)+' s of dusk; problems:',bad.length);
for(const b of bad.slice(0,20))console.log('  '+b);process.exit(bad.length?1:0);
