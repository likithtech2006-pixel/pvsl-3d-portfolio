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
export function rankings({el,current,display}){
 const modal=el('rankings'),list=el('countries'),input=el('find-country'),submit=el('publish-run'),status=el('rank-state');
 let time=true,bestLap=0;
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
 function update(score){
   if(!code||!validScore(code,score)||score<=(local[code]||0))return;
   local[code]=score;save('city-records',JSON.stringify(local));
   if(!online)billboard();
 }
 function remember(ms){
   if(!validLap(code,ms)||ms>=(laps[code]||Infinity))return;
   laps[code]=ms;save('circuit-times',JSON.stringify(laps));
 }
 function finish(ms){
   if(!bestLap||ms<bestLap){bestLap=ms;save('personal-lap',String(ms))}
   remember(ms);billboard();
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
   const mine=time?bestLap:local[code];
   const format=time?formatLap:fmt;
   const scores=time?(online?world:laps):(online?shared:local);
   const better=time?mine<(world[code]||Infinity):mine>(shared[code]||0);
   el('time-tab').setAttribute('aria-pressed',String(time));
   el('points-tab').setAttribute('aria-pressed',String(!time));
   el('units').textContent=time?'FASTEST LAP':'BEST PTS';
   el('local-best').textContent='YOUR BEST   '+(mine?format(mine):'—');
   submit.disabled=!online||pending||!code||!mine||!better;
   submit.textContent=pending?'Connecting…':!online?'Local only':code&&mine&&!better?'Record up to date':time?'Post best lap ↗':'Post best score ↗';
   el('rank-scope').textContent=online?'WORLD RECORDS':'ON THIS DEVICE';
   const rows=ranked(scores,input.value,time);
   list.replaceChildren();
   const fragment=document.createDocumentFragment();
   for(const c of rows){
     const row=document.createElement('button');row.type='button';
     row.setAttribute('aria-pressed',String(code===c.code));
     row.dataset.code=c.code;
     for(const value of [c.rank?'#'+c.rank:'—',c.flag,c.name,c.points?format(c.points):'—']){
       const span=document.createElement('span');span.textContent=value;row.append(span);
     }
     fragment.append(row);
   }
   list.append(fragment);
   if(!rows.length)list.textContent='No matching country. Try a name or a two-letter code.';
 }
 async function refresh(post=false){
   if(pending)return;
   pending=true;
   status.textContent=post?'Saving your record…':'Checking world scores…';render();
   try{
     if(location.protocol==='file:')throw Error();
     const response=await fetch('/api/scores',{signal:AbortSignal.timeout(8500),...(post?{
       method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(time?{code,lap:bestLap}:{code,score:local[code]})
     }:{})});
     if(!response.ok)throw Error();
     const {scores}=await response.json();
     for(const c of codes)if(validScore(c,scores[c]))shared[c]=Math.max(shared[c]||0,scores[c]);
     for(const c of codes)if(validLap(c,scores.laps?.[c]))world[c]=Math.min(world[c]||Infinity,scores.laps[c]);
     online=true;
     status.textContent=post?'Record submitted. Each country keeps its fastest lap and highest score.':'Choose a country to post your best. Only the country code and selected result are shared.';
   }catch{
     online=false;
     status.textContent='World scores are unavailable. Scores are saved on this device. Use Refresh to retry.';
   }finally{pending=false;render();billboard()}
 }
 list.onclick=e=>{
   const row=e.target.closest('[data-code]');
   if(!row)return;
   code=row.dataset.code;save('city-country',code);
   update(current());remember(bestLap);render();billboard();
   list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 };
 input.oninput=()=>{render();list.scrollTop=0};
 el('country-form').onsubmit=e=>{e.preventDefault();list.scrollTop=0;list.querySelector('button')?.focus()};
 el('country-clear').onclick=()=>{input.value='';input.oninput();input.focus()};
 el('rank-refresh').onclick=()=>refresh();
 submit.onclick=()=>refresh(true);
 function open(){
   input.value='';render();modal.showModal();list.scrollTop=0;refresh();
 }
 el('time-tab').onclick=()=>{time=true;render();list.scrollTop=0};
 el('points-tab').onclick=()=>{time=false;render();list.scrollTop=0};
 el('choose-country').onclick=open;
 el('rank-close').onclick=()=>modal.close();
 render();
 return {update,finish,billboard,best:()=>bestLap,showTimes(){time=true;open()},open:()=>modal.open,load(){if(!loaded){loaded=true;refresh()}}};
}
