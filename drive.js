import {island,stops,loop,coast} from './island.js';
import {fleet,fly,stunts,land,onRoad,islands,links,attitude,topple,launchRoll,limit,innerRing,circuit,districtRadius,worldScale} from './arcade.js';
import {projects} from './portfolio-data.js';
import {clamp} from './experience-model.js';

export function newCar(){
 return {letters:[],wet:false,sink:0,bob:0,roll:0,spin:0,recover:0,pitch:0,x:0,z:0,a:0,y:0,v:0,vy:0,turn:0,slip:0,boost:0,vehicle:0,flying:false,landing:false,targetY:0,rampY:0,jump:null,clock:0,score:0,zone:-1,visited:new Set(),collected:new Set(),rings:new Set(),explored:new Set()};
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const grids=new WeakMap();
function blocked(x,z,objects){
 if(Math.max(Math.abs(x),Math.abs(z))>limit)return true;
 if(!grids.has(objects)){
   const grid=new Map();
   for(const obj of objects){
     const [u,v,r]=obj;
     for(let i=Math.floor((u-r-1)/5);i<=Math.floor((u+r+1)/5);i++)
       for(let j=Math.floor((v-r-1)/5);j<=Math.floor((v+r+1)/5);j++){
         const key=1000*i+j;
         if(!grid.has(key))grid.set(key,[]);
         grid.get(key).push(obj);
       }
   }
   grids.set(objects,grid);
 }
 const bucket=grids.get(objects).get(1000*Math.floor(x/5)+Math.floor(z/5));
 return !!bucket?.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r+1.36)**2);
}
// Build a short route on the drivable grid, then remove unnecessary bends.
export function route(start,target,objects){
 function clear(a,b){
   const n=Math.ceil(distance(a,b)*5);
   for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,objects))return false;
   return true;
 }
 // Follow the coast road between project stops.
 const radius=Math.hypot(start.x,start.z);
 if(Math.abs(radius-loop)<2.65&&target.angle!=null){
   const angle=Math.atan2(start.x,-start.z);
   const arc=Math.atan2(Math.sin(target.angle-angle),Math.cos(target.angle-angle));
   const n=Math.ceil(Math.abs(arc)*6);
   const points=Array.from({length:Math.max(0,n-1)},(_,i)=>{
     const a=angle+(i+1)*arc/n;
     return {x:loop*Math.sin(a),z:-loop*Math.cos(a)};
   });
   points.push(target);
   if(points.every((t,i)=>clear(points[i-1]||start,t)))return points;
 }
 if(clear(start,target))return [target];
 const queue=[{x:start.x,z:start.z}],seen=new Set();
 for(let i=0;i<queue.length;i++){
   const q=queue[i];
   if(clear(q,target)){
     const result=[target];
     for(let t=q;t.prev;t=t.prev)if(!clear(t.prev,result[0]))result.unshift(t);
     return result;
   }
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
     const x=Math.round(q.x)+dx,z=Math.round(q.z)+dz,id=x+','+z;
     if(seen.has(id)||!land(x,z)||blocked(x,z,objects)||!clear(q,{x,z}))continue;
     seen.add(id);queue.push({x,z,prev:q});
   }
 }
 return [];
}
// Integrate a bicycle-style steering response with surface-dependent side grip.
export function groundStep(p,held,dt,objects,cue){
 const spec=fleet[p.vehicle],before=p.v,air=p.y>0;
 p.y=Math.max(0,p.y+p.vy*dt);p.vy=p.y>0?p.vy-20*dt:0;
 attitude(p,dt,cue);
 if(p.recover){p.v*=Math.exp(-6*dt);return}
 const gas=Number(held.has('ArrowUp'))-Number(held.has('ArrowDown'));
 const steer=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
 p.turn+=(steer-p.turn)*(1-Math.exp(-(steer?9:15)*dt));
 const speed=Math.abs(p.v),r=Math.hypot(p.x,p.z);
 const spoke=stops.some(s=>Math.abs(p.x*s.z-p.z*s.x)<5*loop&&p.x*s.x+p.z*s.z>0&&r<loop);
 const paved=r<9||Math.abs(r-innerRing)<5||Math.abs(r-loop)<5||spoke||onRoad(p.x,p.z)||
   islands.some(o=>Math.abs(distance(p,o)-circuit)<6);
 if(spoke&&r>39&&r<46&&p.v>5&&p.boost<=0&&p.x*Math.sin(p.a)-p.z*Math.cos(p.a)>0){
   p.boost=.82;cue('boost');
 }
 const cap=p.wet?Math.max(10,spec.dirt*.68):p.boost>0?spec.speed+9:paved?spec.speed:spec.dirt;
 const acceleration=gas*p.v<0?39:spec.power*(1-.29*clamp(speed/cap));
 p.v+=gas*acceleration*dt*(air?.13:p.wet?.68:1);
 if(p.boost>0&&gas>=0&&!p.wet)p.v=Math.min(cap,p.v+dt*34);
 if(p.v>cap&&!air)p.v=Math.max(cap,p.v-dt*25);
 if(!gas&&p.boost<=0)p.v*=Math.exp(-(air?.15:p.wet?2.25:paved?1.05:1.62)*dt);
 p.v=Math.max(-12,p.v);
 const yaw=p.turn*Math.tanh(p.v/5)*spec.steering/(1+speed*.028)*(air?.29:p.wet?.78:1);
 p.a+=yaw*dt;
 const grip=air?.62:p.wet?3.9:paved?9.6:4.9;
 p.slip=(p.slip-yaw*p.v*dt*.86)*Math.exp(-grip*dt);
 p.pitch+=((p.v-before)/dt*.003-p.pitch)*(1-Math.exp(-9*dt));
 p.bob=p.wet?.07*Math.sin(p.clock*5):!paved&&!air?Math.min(speed/600,.035)*Math.sin(p.clock*21):0;
 const x=p.x+(Math.sin(p.a)*p.v+Math.cos(p.a)*p.slip)*dt;
 const z=p.z+(-Math.cos(p.a)*p.v+Math.sin(p.a)*p.slip)*dt;
 if(!blocked(x,z,objects)){p.x=x;p.z=z}
 else{
   if(speed>4)cue('bump');
   const slideX=!blocked(x,p.z,objects),slideZ=!blocked(p.x,z,objects);
   if(slideX&&(!slideZ||Math.abs(x-p.x)>Math.abs(z-p.z)))p.x=x;
   else if(slideZ)p.z=z;
   p.v*=slideX||slideZ?.6:-.26;p.slip=0;p.boost=0;
 }
}
export function mountDrive({lock,motion,sound}){
 const el=id=>document.getElementById(id),dialog=el('drive'),preview=el('island-preview'),canvas=document.createElement('canvas');
 const scene=island(canvas),held=new Set(),pins=[],dash=el('stop-info'),guide=el('guide');
 let car=newCar(),map=false,playing=false,visible=false,frame=0,last=0,near=-1,path=[],destination=-1;
 const destinations=[...stops,...islands];
 const project=el('project-dialog');
 const keys={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
 const inputs=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'];
 preview.append(canvas);
 function schedule(){
   if(!frame&&(playing||visible)&&!document.hidden&&!project.open)frame=requestAnimationFrame(tick);
 }
 function size(){
   const host=canvas.parentElement;
   scene.size(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight));schedule();
 }
 const monitor=new ResizeObserver(size);monitor.observe(preview);monitor.observe(el('terrain'));monitor.observe(el('showroom'));
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(preview);
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
 function clear(){held.clear();last=0;sound.motor(0,false)}
 addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{clear();schedule()});
 project.addEventListener('close',schedule);
 new MutationObserver(()=>{if(project.open)clear()}).observe(project,{attributes:true,attributeFilter:['open']});
 const garage=el('garage'),flyButton=el('fly'),controls=el('controls');
 const defaults=controls.innerHTML;
 const help=el('drive-help');
 el('how-to').onclick=()=>{clear();help.showModal()};
 el('resume-drive').onclick=()=>help.close();
 help.onclose=()=>{clear();schedule()};
 let best=0,selected=0,awardTimer,autoFlight=false;
 try{
   best=Number(localStorage.getItem('circuit-islands-v1-best'))||0;
   car.vehicle=fleet[Number(localStorage.getItem('circuit-car'))]?.id??0;
 }catch{}
 function updateScore(){
   el('score').textContent=car.score.toLocaleString('en-US');
   if(car.score>best){
     best=car.score;
     try{localStorage.setItem('circuit-islands-v1-best',String(best))}catch{}
   }
   el('record').textContent='BEST '+best.toLocaleString('en-US');
 }
 function notice(text){
   const n=el('award');n.hidden=false;n.textContent=text;
   clearTimeout(awardTimer);awardTimer=setTimeout(()=>n.hidden=true,1650);
 }
 function award(name,value,cue){
   car.score+=value;updateScore();notice('+'+value+'  ·  '+name);sound.effect(cue);
 }
 updateScore();
 function flightUI(){
   flyButton.setAttribute('aria-pressed',String(car.flying));
   flyButton.textContent=car.flying?'Land':'Fly';
   dialog.classList.toggle('flying',car.flying);
   controls.innerHTML=car.flying?'<span>W climb · Shift + W forward · S descend · A / D steer · F land</span><span>↑ Climb · GO Forward · ↓ Descend · ← → Steer</span>':defaults;
   for(const b of el('pedals').children){
     const key=b.dataset.drive;
     if(key==='Space'||key==='Forward'){
       b.dataset.drive=car.flying?'Forward':'Space';b.textContent=car.flying?'GO':'⤒';
       b.setAttribute('aria-label',car.flying?'Fly forward':'Jump');
     }
     if(key==='ArrowUp')b.setAttribute('aria-label',car.flying?'Climb':'Accelerate');
     if(key==='ArrowDown')b.setAttribute('aria-label',car.flying?'Descend':'Reverse');
   }
   hint();
 }
 function safeLanding(){
   if(!blocked(car.x,car.z,scene.obstacles))return true;
   notice('Move above clear ground to land');return false;
 }
 function toggleFlight(){
   setMap(false);manual();
   if(car.flying&&!safeLanding())return;
   car.roll=car.spin=car.recover=car.pitch=0;car.flying=!car.flying;car.landing=!car.flying;
   car.vy=car.v=car.slip=car.boost=car.rampY=0;car.jump=null;
   if(car.flying){
     car.targetY=Math.max(car.y,5);visit(-1);sound.effect('lift');
   }
   flightUI();
 }
 flyButton.onclick=toggleFlight;
 function selectVehicle(index){
   selected=index;
   const spec=fleet[index];
   el('vehicle-spec').innerHTML='<strong>'+spec.name+'</strong><span>'+spec.type+' · '+Math.round(spec.speed*3.6)+' km/h · '+Math.round(spec.dirt*3.6)+' km/h off-road</span>';
   for(const [i,b] of [...el('vehicle-list').children].entries())b.setAttribute('aria-pressed',String(i===index));
   el('equip').textContent='Drive '+spec.name+'  →';schedule();
 }
 for(const spec of fleet){
   const b=document.createElement('button');
   b.innerHTML='<i style="background:#'+spec.color.toString(16).padStart(6,'0')+'"></i><span>'+spec.name+'<small>'+spec.type+'</small></span>';
   b.onclick=()=>selectVehicle(spec.id);el('vehicle-list').append(b);
 }
 el('garage-open').onclick=()=>{
   setMap(false);manual();clear();garage.showModal();
   el('showroom').append(canvas);selectVehicle(car.vehicle);size();
 };
 el('equip').onclick=()=>{
   car.vehicle=selected;car.v=car.slip=0;
   try{localStorage.setItem('circuit-car',String(selected))}catch{}
   garage.close();
 };
 el('cancel-garage').onclick=()=>garage.close();
 garage.onclose=()=>{el('terrain').append(canvas);clear();size()};
 function setMap(on){
   map=on;clear();dialog.classList.toggle('overview',map);
   el('atlas').textContent=map?'Drive':'Map';el('atlas').setAttribute('aria-pressed',String(map));
   hint();schedule();
 }
 function hint(){
   guide.textContent=map?'Select a project or island to travel there':destination>=0?'Heading to '+destinations[destination].label+'…':car.flying?'Fly through gold rings for 300 points':car.visited.size===5?'All five stamps collected!':'Collect stamps, hit TNT crates and launch off ramps';
 }
 function manual(){if(autoFlight)car.targetY=Math.max(5,car.y);autoFlight=false;path=[];destination=-1;hint()}
 function choose(i){
   if(!playing)return;
   setMap(false);
   manual();
   autoFlight=i>=stops.length||car.flying||Math.hypot(car.x,car.z)>coast;
   path=autoFlight?[destinations[i]]:route(car,destinations[i],scene.obstacles);
   destination=path.length?i:-1;
   car.roll=car.spin=car.recover=car.pitch=0;car.landing=false;car.flying=autoFlight;car.vy=car.rampY=0;car.jump=null;
   if(!autoFlight)car.y=0;
   flightUI();
   car.v=0;car.slip=0;car.boost=0;hint();
   if(destination<0)guide.textContent='Move away from the obstacle and try again';
   el('atlas').focus({preventScroll:true});
 }
 destinations.forEach((s,i)=>{
   const outer=i>=stops.length;
   const b=document.createElement('button');
   b.className=outer?'district-pin':'project-pin';
   b.textContent=s.label;b.setAttribute('aria-label','Drive to '+s.label);
   b.onclick=()=>choose(i);el('pins').append(b);pins.push(b);
 });
 function status(){
   const n=car.visited.size;
   el('stamps').textContent=n===5?'✓ 5 / 5 complete':n+' / 5 stamps';
   pins.forEach((b,i)=>b.classList.toggle('found',i<5?car.visited.has(i):car.explored.has(i-5)));
   hint();
 }
 function visit(index){
   if(index===near)return;
   near=index;dash.hidden=near<0;
   if(near<0){dash.replaceChildren();return}
   const {key}=stops[near],data=projects[key];
   if(!car.visited.has(index))award(car.visited.size===4?'All five stamps':'Project stamp',car.visited.size===4?750:250,car.visited.size===4?'finish':'stamp');
   car.visited.add(index);status();
   const title=data?.title||'Pratap Veera Sai Likith';
   const text=data?.summary||'I study Computer Science and Information Security at VIT Vellore. I build AI agents, web platforms and real-time mobile apps.';
   dash.innerHTML='<small>✓ '+(car.visited.size===5?'Island complete · 5 / 5':'Stamp collected')+'</small><h3>'+title+'</h3><p>'+text+'</p>'+
     (data?'<button data-open-project="'+key+'">View case study ↗</button>':'<button id="read-about">About me ↗</button><a target="_blank" rel="noopener" href="resume.html">Résumé ↗</a>');
   if(!data)el('read-about').onclick=()=>dialog.close('about');
 }
 function reset(){
   manual();car={...newCar(),vehicle:car.vehicle};clear();setMap(false);visit(-1);status();flightUI();updateScore();
   el('award').hidden=true;el('location-tag').textContent='';
 }
 el('play').onclick=()=>{
   playing=true;sound.game(true);dialog.returnValue='';lock(true);dialog.showModal();
   el('terrain').append(canvas);clear();size();el('exit-drive').focus({preventScroll:true});
 };
 el('exit-drive').onclick=()=>dialog.close();
 dialog.onclose=()=>{
   playing=false;sound.game(false);clear();preview.append(canvas);lock(false);size();
   if(dialog.returnValue==='about'){
     location.hash='about';document.getElementById('about').scrollIntoView({behavior:'instant'});
   }else {
     el('play').focus({preventScroll:true});
     if(el('game').getBoundingClientRect().top>innerHeight*.3 || el('play').getBoundingClientRect().bottom>innerHeight)
       el('game').scrollIntoView({block:'end',behavior:'instant'});
   }
 };
 el('atlas').onclick=()=>setMap(!map);
 el('mini-map').onclick=()=>setMap(true);
 el('restart').onclick=reset;
 function press(code){
   if(map)setMap(false);
   if(destination>=0)manual();
   if(code==='Space'&&car.y===0&&!car.flying&&!car.landing&&!car.recover){
     car.vy=9;car.y=.02+car.rampY;car.rampY=0;car.jump={x:car.x,z:car.z};
     if(Math.abs(car.v)>10||Math.abs(car.turn)>.45)launchRoll(car,car.turn<0?-1:1,false);
     sound.effect('jump');
   }
   held.add(code);
 }
 addEventListener('keydown',e=>{
   if(!playing||project.open||garage.open||e.metaKey||e.ctrlKey||e.altKey)return;
   const code=keys[e.code]||e.code;
   if(help.open){if(code==='KeyH'&&!e.repeat)help.close();return}
   if(code==='KeyH'){if(!e.repeat)el('how-to').click();return}
   if(code==='KeyR'){if(!e.repeat)reset();return}
   if(code==='KeyF'){if(!e.repeat)toggleFlight();return}
   if(code==='KeyG'){if(!e.repeat)el('garage-open').click();return}
   if(code==='KeyM'){if(!e.repeat)setMap(!map);return}
   if(code.startsWith('Shift')){held.add(code);return}
   if(!inputs.includes(code))return;
   if(e.shiftKey)held.add('ShiftModifier');else held.delete('ShiftModifier');
   e.preventDefault();if(!e.repeat)press(code);
 });
 addEventListener('keyup',e=>{
   held.delete(keys[e.code]||e.code);
   if(!e.shiftKey||e.code.startsWith('Shift')||e.code==='KeyW'||e.code==='KeyS')held.delete('ShiftModifier');
 });
 for(const button of el('pedals').children){
   button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);press(button.dataset.drive)};
   button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>held.delete(button.dataset.drive);
 }
 function step(dt){
   const p=car,spec=fleet[p.vehicle];
   p.boost=Math.max(0,p.boost-dt);
   if(p.flying&&!autoFlight){
     fly(p,held,dt);
   }else if(p.landing){
     p.y=Math.max(0,p.y-dt*13);
     if(p.y===0){p.landing=false;p.vy=0;hint()}
   }else if(path.length){
     const target=path[0],d=distance(p,target);
     const a=Math.atan2(target.x-p.x,p.z-target.z);
     const delta=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a));
     p.a+=clamp(delta,-4.4*dt,4.4*dt);
     p.turn=clamp(delta,-1,1);
     if(autoFlight)p.y+=clamp(20-p.y,-dt*14,dt*14);
     p.v=Math.abs(delta)<.25&&(!autoFlight||p.y>6)?Math.min(d/dt,autoFlight?48:16):0;
     if(p.v>0){p.x+=(target.x-p.x)*p.v*dt/d;p.z+=(target.z-p.z)*p.v*dt/d}
     if(d<.03){
       path.shift();
       if(!path.length){
         if(autoFlight){p.flying=false;p.landing=true;flightUI()}
         manual();p.v=0;
       }
     }
   }else{
     groundStep(p,held,dt,scene.obstacles,sound.effect);
   }
   if(!path.length)stunts(p,dt,award);
   else p.clock+=dt;
   topple(p,dt,award);
   const wet=!land(p.x,p.z)&&!p.flying&&!p.landing&&p.y<.22;
   if(wet&&!p.wet)sound.effect('splash');
   p.wet=wet;
   const depth=wet?clamp(Math.min(Math.hypot(p.x,p.z)-coast,
     ...islands.map(o=>distance(p,o)-districtRadius))/10,0,1):0;
   p.sink+=(-1.66*depth-p.sink)*(1-Math.exp(-14*dt));
   const surface=!p.flying&&!p.landing&&p.y<.65;
   visit(surface?stops.findIndex((s,i)=>distance(s,p)<(near===i?3.2:2.36)):-1);
   const zone=islands.findIndex(o=>distance(p,o)<districtRadius);
   if(zone!==p.zone){
     p.zone=zone;
     el('location-tag').textContent=zone<0?'':islands[zone].label;
   }
   if(surface&&zone>=0&&!p.explored.has(zone)){
     p.explored.add(zone);status();award(islands[zone].label,200,'stamp');
   }
 }
 const radar=el('radar'),pen=radar.getContext('2d');
 function drawMap(){
   const c=pen;
   c.clearRect(0,0,240,240);
   const scale=.61/worldScale;
   c.lineWidth=4;c.strokeStyle='#869e99';
   for(const l of links){
     c.beginPath();c.moveTo(120+l.x*scale,120+l.z*scale);
     c.lineTo(120+(l.x+l.ux*l.length)*scale,120+(l.z+l.uz*l.length)*scale);c.stroke();
   }
   for(const o of [{x:0,z:0,tint:0x79ac78},...islands]){
     c.beginPath();c.fillStyle='#'+o.tint.toString(16);c.arc(120+o.x*scale,120+o.z*scale,o.tint===0x79ac78?36:27,0,Math.PI*2);c.fill();
     c.strokeStyle='#283f42';c.lineWidth=3;c.beginPath();c.arc(120+o.x*scale,120+o.z*scale,o.tint===0x79ac78?24:20,0,Math.PI*2);c.stroke();
   }
   for(const [i,s] of stops.entries()){
     const x=120+s.x*scale,y=120+s.z*scale;
     c.fillStyle=car.visited.has(i)?'#66ff8c':'#fff8ec';
     c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();
   }
   c.save();c.translate(120+car.x*scale,120+car.z*scale);c.rotate(car.a);
   c.beginPath();c.moveTo(0,-15);c.lineTo(11,12);c.lineTo(0,7);c.lineTo(-11,12);c.closePath();
   c.strokeStyle='#10221e';c.stroke();c.fillStyle='white';c.fill();c.restore();
 }
 function tick(now){
   frame=0;
   if(help.open||project.open||(!playing&&!visible)){clear();return}
   if(garage.open){
     scene.draw({...car,vehicle:selected},now/1000,'garage',!motion.paused);
     if(!motion.paused)schedule();return;
   }
   const elapsed=last?Math.min(.09,(now-last)/1000):0;last=now;
   if(playing&&!map){
     for(let t=elapsed;t>0;t-=.012)step(Math.min(.012,t));
   }
   if(playing&&!map){
     drawMap();sound.motor(Math.abs(car.v),true);
     el('speed').textContent=car.flying?'ALT '+Math.round(car.y)+' m · '+Math.round(Math.abs(car.v)*3.6)+' km/h':(car.wet?'WATER  ':car.boost>0?'BOOST  ':'')+Math.round(Math.abs(car.v)*3.6)+' km/h';
   }
   scene.draw(car,now/1000,playing?(map?'map':'drive'):'preview',!motion.paused);
   if(playing){
     const w=canvas.clientWidth,h=canvas.clientHeight;
     pins.forEach((button,i)=>{
       const s=destinations[i];let [x,y]=scene.screen(s.x,s.z);
       // Compact maps use a labelled list of project stops below the islands.
       if(map&&w<=620&&h>=630){
         if(i<5){
           const row=i<3?0:1;
           x=w/2+(i<3?i-1:i-3.5)*Math.min(104,w*.31);y=h-91+row*39;
         }else y+=16;
       }else if(map&&h<540){
         if(i<5){x=w*.13;y=h/2+(i-2)*Math.min(39,(h-95)/5)+28}
         else{x=w*.87;y=h/2+(i-7)*Math.min(39,(h-95)/5)+28}
       }else if(map&&Math.min(w,h)<850&&i<5){
         x=w/2+Math.sin(s.angle)*Math.min(88,w*.21,h*.133);
         y=h/2-Math.cos(s.angle)*Math.min(72,h*.12)+19;
       }
       button.hidden=!map&&(i>=5||car.flying||i===near||x<44||x>w-44||y<140||y>h-92);
       if(!button.hidden){
         const top=y-(map?20:Math.min(40,y-36));
         button.style.transform='translate('+clamp(x,52,w-52)+'px,'+clamp(top,60,h-43)+'px) translate(-50%,-100%)';
       }
     });
   }
   if((playing&&!map)||!motion.paused)schedule();
 }
 size();
}
