import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
// The App Store build's game-side code, run against stand-in plugins (no Xcode, no device).
//   node test/native.mjs
// It proves what the JavaScript asks of each plugin, and in what order. It cannot prove the Swift side answers.
const here=path.dirname(new URL(import.meta.url).pathname);
const html=fs.readFileSync(path.join(here,'..','index.html'),'utf8');const src=html.slice(html.indexOf("<script>\n'use strict'")+8,html.lastIndexOf('</script>'));
const noop=()=>{};const ctx2d=new Proxy({},{get:(t,k)=>(k in t?t[k]:(k==='createRadialGradient'?()=>({addColorStop:noop}):noop)),set:(t,k,v)=>{t[k]=v;return true;}});
const made={};const elem=id=>{if(id&&made[id])return made[id];const e={id,style:{},classList:{add:noop,remove:noop,toggle:noop},firstElementChild:{style:{},textContent:''},lastElementChild:{innerHTML:''},getContext:()=>ctx2d,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:640}),addEventListener:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],setPointerCapture:noop,width:0,height:0,textContent:'',innerHTML:''};if(id)made[id]=e;return e;};
const store={},timers=[],calls=[];
const world={owned:false,buyFails:false,storeFails:false,storeLags:false,gcSignedIn:true,vault:null,consent:'REQUIRED',canAds:true,consentFails:false,formFails:false,formGives:undefined,optNeeded:'REQUIRED',adHolds:false,cancelAd:false};
const ears={},fire=ev=>{(ears[ev]||[]).slice().forEach(f=>f({}));};
const rec=(p,m,a)=>{calls.push([p,m,a]);};
const Plugins={
  Haptics:{impact:async a=>rec('Haptics','impact',a),notification:async a=>rec('Haptics','notification',a)},
  NativePurchases:{
    getPurchases:async a=>{rec('Store','getPurchases',a);if(world.storeFails)throw new Error('StoreKit could not answer');return{purchases:world.owned&&!world.storeLags?[{productIdentifier:'com.inkbeforedark.game.removeads'}]:[]};},
    getProduct:async a=>{rec('Store','getProduct',a);return{product:{identifier:a.productIdentifier,title:'Remove Ads',priceString:'$3.99',price:3.99}};},
    purchaseProduct:async a=>{rec('Store','purchaseProduct',a);if(world.buyFails)throw new Error('cancelled');world.owned=true;return{transactionId:'1',productIdentifier:a.productIdentifier};},
    restorePurchases:async()=>{rec('Store','restorePurchases');}},
  GameCenter:{signIn:async a=>{rec('GC','signIn',a);return{signedIn:world.gcSignedIn};},submitScore:async a=>{rec('GC','submitScore',a);return{submitted:true};},showLeaderboard:async a=>{rec('GC','showLeaderboard',a);return{shown:true};}},
  Vault:{get:async a=>{rec('Vault','get',a);return{value:world.vault};},set:async a=>{rec('Vault','set',a);world.vault=a.value;}},
  AdMob:{requestConsentInfo:async()=>{rec('AdMob','requestConsentInfo');if(world.consentFails)throw new Error('Request consent info failed');return{status:world.consent,isConsentFormAvailable:true,canRequestAds:world.canAds,privacyOptionsRequirementStatus:world.optNeeded};},showConsentForm:async()=>{rec('AdMob','showConsentForm');if(world.formFails)throw new Error('Consent Form not available');return world.formGives;},
    initialize:async a=>{rec('AdMob','initialize',a);},requestTrackingAuthorization:async()=>{rec('AdMob','requestTrackingAuthorization');},
    addListener:(ev,fn)=>{(ears[ev]=ears[ev]||[]).push(fn);return Promise.resolve({remove:()=>{ears[ev]=ears[ev].filter(f=>f!==fn);}});},
    // like the real plugin: an interstitial's call answers when the ad goes UP, a rewarded ad's when the reward is earned; the ad closes later
    prepareInterstitial:async a=>{rec('AdMob','prepareInterstitial',a);},showInterstitial:async()=>{rec('AdMob','showInterstitial');if(!world.adHolds)Promise.resolve().then(()=>fire('interstitialAdDismissed'));},
    prepareRewardVideoAd:async a=>{rec('AdMob','prepareRewardVideoAd',a);},showRewardVideoAd:async()=>{rec('AdMob','showRewardVideoAd');if(world.cancelAd){const e=new Error('Rewarded ad dismissed before earning a reward.');e.code='REWARDED_AD_CANCELLED';throw e;}if(!world.adHolds)Promise.resolve().then(()=>fire('onRewardedVideoAdDismissed'));return{type:'supply',amount:1};},showPrivacyOptionsForm:async()=>{rec('AdMob','showPrivacyOptionsForm');}}};
const sb={console,performance:{now:()=>0},requestAnimationFrame:noop,setTimeout:(fn)=>{timers.push(fn);return timers.length;},clearTimeout:noop,innerWidth:1000,innerHeight:640,addEventListener:noop,removeEventListener:noop,navigator:{},location:{search:'',protocol:'capacitor:'},
  Capacitor:{isNativePlatform:()=>true,Plugins},
  localStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}},
  document:{addEventListener:noop,hidden:false,getElementById:elem,createElement:()=>elem(),body:{classList:{toggle:noop,add:c=>rec('body','class',c)},appendChild:noop}}};sb.window=sb;vm.createContext(sb);
vm.runInContext(src+`;globalThis.__n={Native,Ads,loadMeta,saveMeta,nativeLine,cleanSave,meta:()=>META,setMeta:m=>{META=m;},S,
  blank(){return{schema:SCHEMA,muted:false,bays:0,nightsHome:0,nights:0,daily:{},coast:{bays:[]},coast2:{bays:[]},coast3:{bays:[]},inv:{ink:0,light:0,tide:0},cards:{off:true,seen:{}}};},
  today:()=>META.daily[dayKey()],
  playBay(daily,lv,draw){if(daily)startBay(true,null,null,lv?dailyPlans(dayKey())[lv-1]:null);else{S.co=0;startBay(false,null,0);}for(let ni=0;ni<3;ni++){if(draw)botOmni(S.bay,S.chart,ni);startNight();let g=0;while(S.phase==='night'&&g++<60000)update(1/60);g=0;while(g++<900)update(1/60);if(ni<2){S.ni++;startDusk();}}return S.results.map(r=>({made:r.made,strikes:r.strikes,margin:r.margin}));}
};`,sb);
const N=sb.__n,fail=[];const ok=(c,m)=>{if(!c)fail.push(m);};const tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve();await new Promise(r=>setImmediate(r));};
const of=(p,m)=>calls.filter(c=>c[0]===p&&c[1]===m);const flush=()=>{while(timers.length)timers.shift()();};
await tick();
// 1. boot: the store is asked what is owned, then for the price; the row of native links is shown
ok(of('Store','getPurchases').length===1&&of('Store','getPurchases')[0][2].onlyCurrentEntitlements===true,'boot did not ask the store for current entitlements');
ok(N.Native.price==='$3.99','the price did not come from the store');ok(made.storeRow.style.display==='flex','the store row is not shown in the app');
ok(/\$3\.99/.test(made.bNoAds.textContent),'the purchase link does not show the store price: '+made.bNoAds.textContent);
ok(of('GC','signIn').length===0,'Game Center asked for sign-in at first launch');ok(of('AdMob','initialize').length===0,'the ad SDK was started at launch');
// 2. buying: cancelled, then bought
world.buyFails=true;ok(await N.Native.buy()===false&&!N.meta().noAds,'a cancelled purchase removed ads');
world.buyFails=false;ok(await N.Native.buy()===true&&N.meta().noAds===true,'a purchase did not remove ads');ok(made.bNoAds.textContent==='Ads between charts removed'&&made.bRestore.style.display==='none','the title does not show the purchase as owned');
const bought=of('Store','purchaseProduct').pop()[2];ok(bought.productIdentifier==='com.inkbeforedark.game.removeads'&&bought.productType==='inapp','wrong product asked for');
// 3. restore on a fresh install, and one empty answer from the store never takes ownership away
N.setMeta(N.blank());world.owned=true;ok(await N.Native.restore()===true&&of('Store','restorePurchases').length===1,'restore did not bring the purchase back');
world.owned=false;await N.Native.storeCheck();ok(N.meta().noAds===true,'an empty answer from the store took the purchase away');
// 3b. ownership follows the store, not the save: a flag the store does not back (a refund, or an edited save) goes after three separate days of "not owned"
const yesterday=()=>{N.meta().noAdsMiss.k='2000-01-01';};
N.setMeta(N.blank());N.meta().noAds=true;world.owned=false;await N.Native.storeCheck();await N.Native.storeCheck();ok(N.meta().noAds===true&&N.meta().noAdsMiss.n===1,'two empty answers on one day counted twice, or took the flag away: '+JSON.stringify(N.meta().noAdsMiss));
yesterday();await N.Native.storeCheck();ok(N.meta().noAds===true&&N.meta().noAdsMiss.n===2,'the second day of empty answers was not counted');
yesterday();await N.Native.storeCheck();ok(N.meta().noAds===false&&!N.meta().noAdsMiss&&N.Ads.off===false,'a flag the store never backed survived three days of asking');ok(made.bNoAds.textContent!=='Ads between charts removed','the title still shows ads as removed');
N.setMeta(N.blank());N.meta().noAds=true;world.storeFails=true;for(let i=0;i<5;i++){await N.Native.storeCheck();if(N.meta().noAdsMiss)yesterday();}ok(N.meta().noAds===true&&!N.meta().noAdsMiss,'a store that could not answer counted against the purchase');world.storeFails=false;
N.meta().noAdsMiss={k:'2000-01-01',n:2};world.owned=true;await N.Native.storeCheck();ok(N.meta().noAds===true&&!N.meta().noAdsMiss,'the store confirming the purchase did not clear the doubt');
// a purchase the App Store has just verified counts at once, even while its list of entitlements lags behind
N.setMeta(N.blank());world.owned=false;world.storeLags=true;ok(await N.Native.buy()===true&&N.meta().noAds===true,'a verified purchase was not honoured because the list lagged');world.storeLags=false;
// 4. ads: consent before the first request; no interstitial in a first session; one per three charts; none once bought; five rewarded a day
N.setMeta(N.blank());N.Ads.ready=false;calls.length=0;N.meta().sessions=1;for(let i=0;i<5;i++)await N.Ads.between();ok(of('AdMob','showInterstitial').length===0,'an interstitial showed in the first session');
N.meta().sessions=2;N.Ads.chartsSince=0;for(let i=0;i<7;i++)await N.Ads.between();ok(of('AdMob','showInterstitial').length===2,'interstitials in seven charts: '+of('AdMob','showInterstitial').length+' (want 2)');
const order=calls.filter(c=>c[0]==='AdMob').map(c=>c[1]);ok(order.indexOf('requestConsentInfo')<order.indexOf('showConsentForm')&&order.indexOf('showConsentForm')<order.indexOf('initialize')&&order.indexOf('initialize')<order.indexOf('prepareInterstitial'),'consent did not come before the first ad request: '+order.slice(0,5));
ok(of('AdMob','initialize').length===1,'the ad SDK was started more than once');
N.meta().noAds=true;calls.length=0;N.Ads.chartsSince=0;for(let i=0;i<6;i++)await N.Ads.between();ok(of('AdMob','showInterstitial').length===0,'an interstitial showed after Remove Ads');
N.meta().noAds=false;let won=0;for(let i=0;i<7;i++)if(await N.Ads.rewarded(noop))won++;ok(won===5,'rewarded ads in a day: '+won+' (want 5)');
// 4b. an ad holds what follows until it has CLOSED: no dusk starts under an interstitial, no wheel spins under a rewarded ad's last card
world.adHolds=true;N.setMeta(N.blank());N.meta().sessions=2;N.Ads.chartsSince=2;calls.length=0;let through=false;N.Ads.between().then(()=>{through=true;});await tick();
ok(of('AdMob','showInterstitial').length===1&&!through,'the game went on while an interstitial was still up');fire('interstitialAdDismissed');await tick();ok(through,'the game did not go on after the interstitial closed');
let paid=null;N.Ads.rewarded(noop).then(v=>{paid=v;});await tick();ok(of('AdMob','showRewardVideoAd').length===1&&paid===null,'the wheel was paid while the rewarded ad was still up');fire('onRewardedVideoAdDismissed');await tick();ok(paid===true&&N.meta().adDay.n===1,'the reward was not paid once the ad closed');
world.adHolds=false;world.cancelAd=true;let said='';ok(await N.Ads.rewarded(t=>{said=t;})===false&&/whole ad/.test(said)&&N.meta().adDay.n===1,'a rewarded ad closed early paid out, or was not explained: '+said);world.cancelAd=false;
await tick();ok(Object.values(ears).every(a=>a.length===0),'ad listeners were left attached: '+JSON.stringify(Object.fromEntries(Object.entries(ears).map(([k,v])=>[k,v.length]))));
// 4c. no ad is requested unless Google's consent SDK says it may be (canRequestAds), and the player can always get back to its form
const fresh=()=>{N.setMeta(N.blank());N.Ads.ready=false;N.Ads.mayAsk=false;N.Ads.asked=false;N.Ads.privacyOpt=false;calls.length=0;};
const asks=()=>calls.filter(c=>c[0]==='AdMob'&&/^(initialize|prepare|show(Reward|Interstitial))/.test(c[1])).map(c=>c[1]);
for(const[what,set,unset]of[['says ads may not be requested',()=>{world.canAds=false;},()=>{world.canAds=true;}],['cannot be reached',()=>{world.consentFails=true;},()=>{world.consentFails=false;}],['could not show its form',()=>{world.formFails=true;},()=>{world.formFails=false;}]]){
  fresh();set();said='';ok(await N.Ads.rewarded(t=>{said=t;})===false&&asks().length===0&&/No ad/.test(said),'a rewarded ad was requested though the consent SDK '+what+': '+asks());
  N.meta().sessions=2;N.Ads.chartsSince=2;await N.Ads.between();ok(asks().length===0,'an interstitial was requested though the consent SDK '+what+': '+asks());ok(N.Ads.chartsSince===0,'after a refusal the consent SDK would be asked again at the very next chart');
  unset();ok(await N.Ads.rewarded(noop)===true&&asks().includes('showRewardVideoAd'),'no ad once the consent SDK allowed it again ('+what+')');}
// the form's own answer is the one that counts: before it the SDK says no, after it yes
fresh();world.canAds=false;world.formGives={status:'OBTAINED',canRequestAds:true,privacyOptionsRequirementStatus:'REQUIRED'};ok(await N.Ads.rewarded(noop)===true,'the consent form was answered but no ad followed');world.canAds=true;world.formGives=undefined;
ok(N.Ads.privacyOpt===true&&N.meta().adOpt===true&&made.wOpt.style.display==='block','the "Ad privacy choices" link is not shown after the form');
// a later session, before any ad: the link is already there, and it asks the SDK itself before opening Google's form
N.Ads.ready=false;N.Ads.mayAsk=false;N.Ads.asked=false;N.Ads.privacyOpt=false;calls.length=0;N.nativeLine();ok(made.wOpt.style.display==='block'&&calls.length===0,'a returning player cannot reach "Ad privacy choices" until an ad is requested');
made.bAdOpt.onclick({preventDefault:noop});await tick();{const o=calls.filter(c=>c[0]==='AdMob').map(c=>c[1]);ok(o[0]==='requestConsentInfo'&&o[1]==='showPrivacyOptionsForm'&&!o.includes('initialize'),'"Ad privacy choices" did not ask the consent SDK and open its form: '+o);}
// and once the player has been to that form, an earlier yes is not assumed if the SDK cannot be asked again
N.Ads.mayAsk=true;N.Ads.asked=true;world.consentFails=true;made.bAdOpt.onclick({preventDefault:noop});await tick();ok(N.Ads.mayAsk===false,'an earlier consent answer was still trusted after the privacy form, though the SDK could not be asked');world.consentFails=false;
world.optNeeded='NOT_REQUIRED';fresh();N.meta().adOpt=true;await N.Ads.rewarded(noop);ok(N.meta().adOpt===false&&made.wOpt.style.display==='none','the link stayed after Google said it is no longer needed');world.optNeeded='REQUIRED';
// 5. a night: strikes and lamps are felt, and so is the dawn
N.setMeta(N.blank());calls.length=0;const res=N.playBay(false);await tick();const strikes=res.reduce((a,r)=>a+r.strikes,0),heavy=of('Haptics','impact').filter(c=>c[2].style==='HEAVY').length,note=of('Haptics','notification').length;
ok(strikes>0&&heavy===strikes,'strikes '+strikes+' but heavy taps '+heavy);ok(note===3,'dawn was felt '+note+' times in three nights');ok(of('GC','submitScore').length===0,'a coast bay was posted to the leaderboard');
// 6. tonight's bay: posted once, first try only, and only if Game Center is signed in
N.setMeta(N.blank());calls.length=0;const day=N.playBay(true);await tick();const posts=of('GC','submitScore');
ok(posts.length===1&&posts[0][2].leaderboardID==='com.inkbeforedark.game.tonight.easy'&&posts[0][2].score===N.Native.score(day),'tonight\'s bay was not posted correctly: '+JSON.stringify(posts.map(p=>p[2])));
ok(of('GC','signIn').every(c=>c[2]&&c[2].silent===true),'posting a score could put the Game Center sign-in sheet up unasked');
N.playBay(true);await tick();ok(of('GC','submitScore').length===1,'a second try at tonight\'s bay was posted');
// each level has its own board, first try only; the day's lanterns are the hardest level brought home two nights of three
{const hard=N.playBay(true,3);await tick();const ps=of('GC','submitScore');ok(ps.length===2&&ps[1][2].leaderboardID==='com.inkbeforedark.game.tonight.hard'&&ps[1][2].score===N.Native.score(hard),'Hard was not posted to its own board: '+JSON.stringify(ps.map(p=>p[2])));
  const r=N.today(),eh=day.filter(x=>x.made).length,hh=hard.filter(x=>x.made).length;ok(r.t[0]===eh&&r.t[2]===hh&&r.t[1]===-1&&r.lv===(hh>=2?3:eh>=2?1:0),'the day\'s record or lanterns are wrong: '+JSON.stringify(r)+' easy '+eh+' hard '+hh);
  N.playBay(true,3,true);await tick();ok(of('GC','submitScore').length===2,'a second try at Hard was posted');ok(N.today().lv===3,'a Hard bay brought home did not light three lanterns: '+JSON.stringify(N.today()));}
calls.length=0;await N.Native.gcShow(2);ok(of('GC','showLeaderboard')[0][2].leaderboardID==='com.inkbeforedark.game.tonight.medium','the leaderboard link did not open the level asked for');calls.length=0;await N.Native.gcShow();ok(of('GC','signIn')[0][2].silent===false&&of('GC','showLeaderboard').length===1,'the leaderboard link did not sign in and show the board');
ok(N.Native.score([{made:true,margin:4,strikes:0},{made:true,margin:2.5,strikes:1},{made:false,margin:-1,strikes:3}])===1040+975-150,'score arithmetic');
N.setMeta(N.blank());world.gcSignedIn=false;calls.length=0;N.playBay(true);await tick();ok(of('GC','submitScore').length===0,'a score was posted without Game Center');
// 7. the save is copied out, and the newer copy wins at launch
flush();await tick();N.setMeta(N.blank());N.meta().nights=4;calls.length=0;N.saveMeta();N.saveMeta();flush();await tick();const sets=of('Vault','set');ok(sets.length===1&&JSON.parse(sets[0][2].value).nights===4&&sets[0][2].key==='ibd_save','the save was not copied to the vault once: '+sets.length);
store.ibd_save=JSON.stringify({schema:1,nights:1,bays:1,stamp:100});world.vault=JSON.stringify({schema:1,nights:9,bays:3,stamp:200});N.setMeta(N.blank());await N.loadMeta();ok(N.meta().nights===9,'a newer vault copy did not win');
store.ibd_save=JSON.stringify({schema:1,nights:7,bays:2,stamp:300});N.setMeta(N.blank());await N.loadMeta();ok(N.meta().nights===7,'an older vault copy overwrote the web save');
delete store.ibd_save;N.setMeta(N.blank());await N.loadMeta();ok(N.meta().nights===9,'a lost web save was not restored from the vault');
world.vault='not json';N.setMeta(N.blank());await N.loadMeta();ok(N.meta().nights===0,'a damaged vault copy broke loading');
// 8. the save is not trusted, wherever it comes from: only known fields, each of its own type and range; markup and junk never reach the game
const X='<img src=x onerror=alert(1)>',hostile='{"schema":1,"stamp":9000000000000000,"layDays":"'+X.replace(/"/g,'')+'","bestRun":["'+X+'"],"sessions":-1e308,"nights":"7","bays":1e308,"muted":"yes","adDay":{"k":"'+X+'","n":-1000},"noAdsMiss":{"k":"2026-01-01","n":-9},"inv":{"ink":"'+X+'","light":1e308,"tide":-5},'+
  '"coast":{"bays":[{"lamps":-1,"tries":"x","dry":"'+X+'"},"junk",{"lamps":99}]},"coast2":"'+X+'","log":"x","lay":{"'+X+'":1,"2026-01-03":1},"daily":{"'+X+'":{"home":1},"2026-01-01":{"home":9,"strikes":-3,"lv":"'+X+'","t":[9,"'+X+'",-5]},"2026-01-02":5},'+
  '"cards":{"off":"no","seen":{"dusk":1,"'+X+'":1}},"noAds":"yes","gc":1,"evil":"'+X+'","__proto__":{"layDays":"'+X+'","polluted":1}}';
const looksClean=(m,where)=>{const j=JSON.stringify(m);ok(!/[<>]/.test(j),where+': markup survived in the save: '+j.slice(0,200));
  ok(m.layDays===0&&m.bestRun===0&&m.sessions===0&&m.nights===0&&m.bays===1e9&&m.muted===false,where+': scalars not forced to type and range');
  ok(m.adDay.n===0&&m.adDay.k===''&&m.noAdsMiss.n===0&&m.inv.ink===0&&m.inv.light===999&&m.inv.tide===0,where+': counters not clamped: '+JSON.stringify([m.adDay,m.inv]));
  ok(m.coast.bays.length===3&&m.coast.bays[0].lamps===0&&m.coast.bays[0].dry===false&&m.coast.bays[1]===null&&m.coast.bays[2].lamps===3&&Array.isArray(m.coast2.bays)&&m.coast2.bays.length===0&&Array.isArray(m.coast10.bays),where+': coasts not repaired');
  ok(m.log===undefined&&Object.keys(m.lay).join()==='2026-01-03'&&Object.keys(m.daily).join()==='2026-01-01'&&m.daily['2026-01-01'].home===3&&m.daily['2026-01-01'].strikes===0&&m.daily['2026-01-01'].lv===0&&m.daily['2026-01-01'].t.join()==='3,-1,-1',where+': log, lay days or daily record not repaired');
  ok(m.cards.off===false&&Object.keys(m.cards.seen).join()==='dusk'&&!('noAds' in m)&&!('gc' in m)&&!('evil' in m)&&m.polluted===undefined&&!N.Ads.off,where+': flags or unknown fields got through');};
world.vault=null;store.ibd_save=hostile;N.setMeta(N.blank());await N.loadMeta();looksClean(N.meta(),'web save');
delete store.ibd_save;world.vault=hostile;N.setMeta(N.blank());await N.loadMeta();looksClean(N.meta(),'vault copy');
store.ibd_save=JSON.stringify({schema:1,nights:3,stamp:Date.now()});N.setMeta(N.blank());await N.loadMeta();looksClean(N.meta(),'vault copy with a far-future stamp');world.vault=null;
// a day key that is not a string must not throw (it once did, and the whole save was then taken for junk and written over)
for(const k of['{"toString":0}','["2026-11-28"]','7','null']){store.ibd_save='{"schema":1,"nights":120,"inv":{"ink":4},"adDay":{"k":'+k+',"n":1},"noAdsMiss":{"k":'+k+',"n":1}}';N.setMeta(N.blank());await N.loadMeta();ok(N.meta().nights===120&&N.meta().inv.ink===4&&N.meta().adDay.k===''&&N.meta().noAdsMiss.k==='','a save with an odd day key ('+k+') was lost or kept the key: '+JSON.stringify(N.meta().adDay));}
{const many={};for(let i=0;i<500;i++)many['c'+i]=1;store.ibd_save=JSON.stringify({schema:1,nights:2,cards:{seen:many}});N.setMeta(N.blank());await N.loadMeta();ok(Object.keys(N.meta().cards.seen).length<=64,'the list of seen cards is not bounded');}
for(const junk of['[1,2]','"x"','5','null','{"schema":1,"stamp":{}}','{"schema":2,"nights":4}']){store.ibd_save=junk;N.setMeta(N.blank());let threw=false;try{await N.loadMeta();}catch(e){threw=true;}ok(!threw&&N.meta().nights===0&&typeof N.meta().inv.ink==='number','a junk save broke loading: '+junk);}
// an honest save comes through whole, and a second pass changes nothing
const honest={schema:1,layout:2,muted:true,bays:5,nightsHome:11,nights:15,daily:{'2026-11-28':{home:3,strikes:0,lv:2,t:[3,2,1]},'2026-11-27':{home:1,strikes:4,lv:0,t:[1,-1,-1]}},coast:{bays:[{lamps:3,dry:true,tries:2,spare:true,first:false},{lamps:2,dry:false,tries:1,spare:false,first:false}]},coast2:{bays:[]},coast3:{bays:[]},inv:{ink:1,light:0,tide:2},
  cards:{off:false,seen:{dusk:1,draw:1,night:1,guided:1,again:1,ink:1,wreck:1,tide:1,lamps:1,marks:1,log:1,supplies:1}},sessions:4,log:[[1795885840,'S',0,0],[1795885841,'B',1,1],[1795885842,'B',0,-1],[1795885842,'N',1,0],[1795885842,'F',3,0],[1795885842,'D',1,0]],stamp:1795885843122,layDays:1,lay:{'2026-11-20':1},
  coast4:{bays:[]},coast5:{bays:[]},coast6:{bays:[]},coast7:{bays:[]},coast8:{bays:[]},coast9:{bays:[]},coast10:{bays:[]},bestRun:6,adDay:{k:'2026-11-28',n:1},noAds:true,noAdsMiss:{k:'2026-11-27',n:1},gc:true,askedATT:true,adOpt:false};
const same=(a,b)=>{const srt=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,srt(v[k])])):Array.isArray(v)?v.map(srt):v;return JSON.stringify(srt(a))===JSON.stringify(srt(b));};
store.ibd_save=JSON.stringify(honest);N.setMeta(N.blank());await N.loadMeta();ok(same(N.meta(),honest),'an honest save did not load whole: '+JSON.stringify(N.meta()).slice(0,300));ok(same(N.cleanSave(JSON.parse(JSON.stringify(N.meta()))),honest),'cleaning a clean save changed it');
// a save from before v0.16 (no cards) is still credited with what its player has met
store.ibd_save=JSON.stringify({schema:1,muted:false,bays:2,nightsHome:4,nights:6,daily:{'2026-11-28':{home:1,strikes:8}},coast:{bays:[{lamps:3,dry:true,tries:1}]},coast2:{bays:[{lamps:1,dry:false,tries:1}]},inv:{ink:0,light:1,tide:0}});N.setMeta(N.blank());await N.loadMeta();
{const sn=N.meta().cards.seen;ok(sn.dusk&&sn.guided&&sn.lamps&&sn.marks&&sn.current&&sn.log&&sn.supplies&&!sn.river&&N.meta().coast.bays[0].lamps===3,'an old save lost its progress or its card credit: '+Object.keys(sn));}
// v0.19.1 reordered the coasts: a v0.19.0 save (no layout) has each coast's progress moved to the coast's new place
store.ibd_save=JSON.stringify({schema:1,nights:30,coast4:{bays:[{lamps:3,dry:true,tries:1}]},coast6:{bays:[{lamps:2,dry:false,tries:4}]},coast9:{bays:[{lamps:1,dry:false,tries:2}]},cards:{seen:{dusk:1}}});N.setMeta(N.blank());await N.loadMeta();
{const m=N.meta();ok(m.layout===2&&m.coast9.bays[0].lamps===3&&m.coast4.bays[0].lamps===2&&m.coast5.bays[0].lamps===1&&!m.coast6.bays.length,'a v0.19.0 save did not follow its coasts to their new places: '+JSON.stringify([m.coast4,m.coast5,m.coast6,m.coast9]));
  ok(same(N.cleanSave(JSON.parse(JSON.stringify(m))),m),'a remapped save moved again on its next load');}
delete store.ibd_save;
console.log(fail.length?'NATIVE (mock plugins): FAIL\n  '+fail.join('\n  '):'NATIVE (mock plugins): PASS  store and a purchase that follows it, ads cadence, consent before any request, ads holding the game until they close, haptics, Game Center, vault, a save that is not trusted');process.exit(fail.length?1:0);
