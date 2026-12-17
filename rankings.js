import {codes,validScore,validLap,formatLap} from './countries.js';
const names=new Intl.DisplayNames(['en'],{type:'region'});
const flag=code=>Array.from(code,c=>String.fromCodePoint(127397+c.charCodeAt(0))).join('');
const fmt=value=>value.toLocaleString('en-US');
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const countries=codes.map(code=>({code,name:names.of(code),flag:flag(code)}));
const aliases={US:'usa america',AE:'uae emirates',GB:'uk britain england',KR:'south korea',TR:'turkey',CZ:'czech republic',CI:'ivory coast'};
export function ranked(scores,query='',time=false){
 const term=clean(query);
 const exact=c=>clean(c.name)===term||c.code.toLowerCase()===term||!!aliases[c.code]?.split(' ').includes(term);
 return countries.slice().sort((a,b)=>(time?(scores[a.code]||Infinity)-(scores[b.code]||Infinity):(scores[b.code]||0)-(scores[a.code]||0))||a.name.localeCompare(b.name,'en'))
 .map((c,i)=>({...c,rank:scores[c.code]?i+1:null,points:scores[c.code]||0}))
 .filter(c=>!term||clean(c.name).includes(term)||c.code.toLowerCase()===term||aliases[c.code]?.split(' ').includes(term))
 .sort((a,b)=>Number(exact(b))-Number(exact(a)));
}
export function rankings({el,current,racing,display}){
 const modal=el('rankings'),list=el('countries'),input=el('find-country'),status=el('rank-state');
 let time=true,bestLap=0,startRace=null,retryTimer,retryDelay=4000;
 const laps={},world={};
 let local={},shared={},code='',online=false,pending=false,loaded=false;
 const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}};
 const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
 try{
   const data=JSON.parse(read('city-records','{}'));
   for(const c of codes)if(validScore(c,data[c]))local[c]=data[c];
 }catch{}
 try{
   const data=JSON.parse(read('circuit-times','{}'));
   for(const c of codes)if(validLap(c,data[c]))laps[c]=data[c];
   const ms=Number(read('personal-lap','0'));
   if(validLap('IN',ms))bestLap=ms;
 }catch{}
 code=read('city-country','');
 if(!codes.includes(code))code='';
 // Preserve the original country on each pending result, even across reloads.
 const queue=new Map();
 try{
   for(const result of JSON.parse(read('circuit-outbox','[]'))){
     if(validLap(result.code,result.lap))enqueue(result.code,'lap',result.lap);
     else if(validScore(result.code,result.score))enqueue(result.code,'score',result.score);
   }
 }catch{}
 function persist(){save('circuit-outbox',JSON.stringify([...queue.values()]))}
 function enqueue(country,kind,value){
   const key=country+':'+kind, previous=queue.get(key)?.[kind];
   if(previous&&(kind==='lap'?previous<=value:previous>=value))return;
   queue.set(key,{code:country,[kind]:value});
 }
 function syncBest(){
   if(!code)return;
   if(local[code]>(shared[code]||0))enqueue(code,'score',local[code]);
   if(laps[code]<(world[code]||Infinity))enqueue(code,'lap',laps[code]);
   persist();
   if(queue.size&&!pending&&!retryTimer)refresh();
 }
 function update(score){
   if(!code||!validScore(code,score)||score<=(local[code]||0))return;
   local[code]=score;save('city-records',JSON.stringify(local));
   syncBest();
 }
 function remember(ms){
   if(!validLap(code,ms)||ms>=(laps[code]||Infinity))return;
   laps[code]=ms;save('circuit-times',JSON.stringify(laps));
 }
 function finish(ms){
   if(!validLap(code,ms))return;
   if(!bestLap||ms<bestLap){bestLap=ms;save('personal-lap',String(ms))}
   remember(ms);syncBest();billboard();
 }
 function billboard(){
   const rows=ranked(online?world:laps,'',true).filter(c=>c.points).map(c=>[c.code,c.points]);
   if(bestLap&&(!code||!rows.some(([key,ms])=>key===code&&ms===bestLap)))rows.push(['YOU',bestLap]);
   display(rows.sort((a,b)=>a[1]-b[1]).slice(0,10),online);
 }
 function render(){
   const country=countries.find(c=>c.code===code);
   el('choose-country').textContent=country?country.flag+' '+code+' · Scores':'Select country';
   el('represent').textContent=country?country.flag+' '+country.name:'Select a country';
   el('rank-title').textContent=startRace?'Choose your country':'Leaderboard';
   const mine=time?laps[code]:local[code];
   const format=time?formatLap:fmt;
   const scores=time?(online?world:laps):(online?shared:local);
   el('time-tab').setAttribute('aria-pressed',String(time));
   el('points-tab').setAttribute('aria-pressed',String(!time));
   el('units').textContent=time?'FASTEST LAP':'BEST PTS';
   el('local-best').textContent='YOUR BEST   '+(mine?format(mine):'—');
   status.textContent=startRace?'Select a country to start the race. Your best results will sync automatically.':
     racing()?'Country selection is locked during the race.':
     pending?'Syncing country records…':!online?'Saved on this device. World records will sync when you’re back online.':
     'Best results sync automatically. Only the country code and points or lap time are shared.';
   el('rank-scope').textContent=online?'WORLD RECORDS':'ON THIS DEVICE';
   const rows=ranked(scores,input.value,time);
   list.replaceChildren();
   const fragment=document.createDocumentFragment();
   for(const c of rows){
     const row=document.createElement('button');row.type='button';
     row.setAttribute('aria-pressed',String(code===c.code));
     row.disabled=racing();row.dataset.code=c.code;
     for(const value of [c.rank?'#'+c.rank:'—',c.flag,c.name,c.points?format(c.points):'—']){
       const span=document.createElement('span');span.textContent=value;row.append(span);
     }
     fragment.append(row);
   }
   list.append(fragment);
   if(!rows.length)list.textContent='No matching country. Try a name or a two-letter code.';
 }
 async function request(result){
   const response=await fetch('/api/scores',{
     signal:AbortSignal.timeout(8500),
     ...(result?{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(result)}:{})
   });
   if(!response.ok)throw Error('Leaderboard unavailable');
   const {scores}=await response.json();
   for(const c of codes){
     if(validScore(c,scores[c]))shared[c]=Math.max(shared[c]||0,scores[c]);
     if(validLap(c,scores.laps?.[c]))world[c]=Math.min(world[c]||Infinity,scores.laps[c]);
   }
   online=true;
 }
 async function refresh(){
   if(pending||location.protocol==='file:')return;
   clearTimeout(retryTimer);retryTimer=null;
   pending=true;
   if(modal.open)render();
   try{
     if(!queue.size)await request();
     // A score may improve while a previous request is still in flight.
     while(queue.size){
       const [key,result]=queue.entries().next().value;
       const {code:country,lap,score}=result;
       if(lap?lap<(world[country]||Infinity):score>(shared[country]||0))await request(result);
       if(queue.get(key)===result)queue.delete(key);
       persist();
     }
     retryDelay=4000;
   }catch{
     online=false;
     if(queue.size){
       retryTimer=setTimeout(refresh,retryDelay);
       retryDelay=Math.min(retryDelay*2,60000);
     }
   }finally{
     pending=false;
     if(modal.open)render();
     billboard();
   }
 }
 window.addEventListener('online',()=>{if(loaded)refresh()});
 list.onclick=e=>{
   const row=e.target.closest('[data-code]');
   if(!row||racing())return;
   const resume=startRace;
   startRace=null;
   const first=!code;
   code=row.dataset.code;save('city-country',code);
   modal.close();
   if(first)update(current());
   el('choose-country').textContent=flag(code)+' '+code+' · Scores';
   syncBest();billboard();
   resume?.();
 };
 input.oninput=()=>{render();list.scrollTop=0};
 el('country-form').onsubmit=e=>{e.preventDefault();list.scrollTop=0;list.querySelector('button')?.focus()};
 el('country-clear').onclick=()=>{input.value='';input.oninput();input.focus()};
 el('rank-refresh').onclick=()=>refresh();
 function open(){
   input.value='';render();modal.showModal();list.scrollTop=0;refresh();
 }
 el('time-tab').onclick=()=>{time=true;render();list.scrollTop=0};
 el('points-tab').onclick=()=>{time=false;render();list.scrollTop=0};
 el('choose-country').onclick=open;
 el('rank-close').onclick=()=>{startRace=null;modal.close()};
 modal.addEventListener('close',()=>{if(!modal.open)startRace=null});
 render();
 return {
   update,finish,billboard,best:()=>bestLap,selected:()=>!!code,
   chooseForRace(callback){if(!modal.open){startRace=callback;time=true;open()}},
   showTimes(){time=true;open()},open:()=>modal.open,
   load(){if(!loaded){loaded=true;syncBest();if(!pending)refresh()}}
 };
}
