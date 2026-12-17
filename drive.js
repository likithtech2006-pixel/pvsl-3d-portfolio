import {rankings} from './rankings.js';
import {formatLap} from './countries.js';
import {fleet} from './arcade.js';
import {projects} from './portfolio-data.js';
import {projectKeys,layers} from './experience-model.js';
import {showroom} from './showroom.js';

function newCar(){
 return {overhead:true,x:0,z:0,a:0,y:0,v:0,vy:0,turn:0,vehicle:8,flying:false,landing:false,targetY:0,clock:0,score:0,zone:-1,visited:new Set()};
}
export function mountDrive({lock,motion,sound}){
 const el=id=>document.getElementById(id),dialog=el('drive'),project=el('project-dialog');
 const held=new Set(),pins=[],dash=el('stop-info'),guide=el('guide'),notes=el('field-notes');
 let car=newCar(),map=false,playing=false,frame=0,last=0,near=-1;
 const keys={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
 const inputs=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'];
 function schedule(){
   if(!frame&&playing&&!document.hidden)frame=requestAnimationFrame(tick);
 }
 function clear(){held.clear();last=0}
 addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{clear();schedule()});
 function restore(){
   clear();if(playing&&!modal())dialog.focus({preventScroll:true});schedule();
 }
 for(const popup of [project,notes,el('drive-help'),el('garage'),el('rankings')]){
   popup.addEventListener('close',restore);
   new MutationObserver(()=>{if(popup.open)clear();schedule()}).observe(popup,{attributes:true,attributeFilter:['open']});
 }
 const garage=el('garage'),flyButton=el('fly'),controls=el('controls');
 const defaults=controls.innerHTML;
 const help=el('drive-help');
 el('how-to').onclick=()=>{clear();help.showModal()};
 el('resume-drive').onclick=()=>help.close();
 let best=0,selected=8,awardTimer,preview;
 try{
   best=Number(localStorage.getItem('circuit-islands-v1-best'))||0;
   const saved=localStorage.getItem('circuit-car');
   if(saved!==null&&fleet[Number(saved)])car.vehicle=Number(saved);
 }catch{}
 const iframe=document.createElement('iframe'),loader=el('circuit-load');
 iframe.allow='autoplay';iframe.title='PV Sai Likith · Folio Circuit';iframe.tabIndex=-1;
 iframe.className='folio-view';
 let started=0,api=null,requested=-1;
 const board=rankings({el,current:()=>car.score,racing:()=>!!api?.racing,display:(rows,online)=>api?.times(rows,online)});
 function modal(){return project.open||help.open||garage.open||board.open()||notes.open}
 const spawn=[
   ['career',26.3,9.6],['projects',35.8,17.6],['bridge',52.2,26.2],
   ['behindTheScene',48.8,-11.5],['achievements',70,20.4],['circuit',-13.7,14.7],
   ['social',25.7,-14.5],['bowling',21.3,62.2],['landing',39.5,37.8],['timeMachine',-56.5,-64.7],['lab',17.9,18.8],['cookie',15.64,36.38]
 ];
 const mapNames=['VIT • Profile','RFQ Lab','Shuttle','DSA Map','Assistant','Raceway','Contact','Bowling','PV Sai Likith','Archive','Open Source','Views'];
 const plans=[];
 const repoLinks=Array.from(document.querySelectorAll('[data-repo] > a:first-of-type'),a=>a.outerHTML).join('');
 function showLab(){
   dash.hidden=false;
   dash.innerHTML='<small>PV Sai Likith · GitHub</small><h3>Open Source</h3><div class="repo-links">'+repoLinks+'</div><button id="lab-details">Explore all five ↗</button>';
   el('lab-details').onclick=()=>action('opensource');
 }
 const interact=el('interact'),browse=el('browse'),raceBar=el('racebar');
 const contact='<a href="https://github.com/likithtech2006-pixel" target="_blank" rel="noopener">GitHub ↗</a><a href="https://www.linkedin.com/in/sai-likith-16568b374/" target="_blank" rel="noopener">LinkedIn ↗</a><a href="https://leetcode.com/u/sailikith_11/" target="_blank" rel="noopener">LeetCode ↗</a><a href="mailto:likithtech2006@gmail.com">Email ↗</a>';
 function note(title,html){
   clear();el('note-heading').textContent=title;el('note-body').innerHTML=html;
   if(!notes.open)notes.showModal();
   notes.scrollTop=0;el('note-close').focus({preventScroll:true});
 }
 el('note-close').onclick=backToDrive;
 notes.oncancel=e=>{e.preventDefault();backToDrive()};
 function action(type,value){
   if(!playing&&type!=='finish')return;
   if(type==='race'){
     if(board.selected())return true;
     clear();
     board.chooseForRace(()=>{if(playing&&!api.racing){clear();api.paused=false;api.restartRace()}});
     return false;
   }
   if(type==='lap'){
     clear();board.finish(value);award('Race complete · '+formatLap(value),1000,'finish');
   }
   if(type==='finish'){
     clear();
     if(!playing)return;
     note('Lap complete','<strong>'+formatLap(value)+'</strong><p>Personal best &nbsp; '+formatLap(board.best())+'</p><p>Your fastest lap and highest score sync automatically.</p><button id="see-times">Leaderboard</button><button id="race-again">Race again</button>');
     el('see-times').onclick=()=>{notes.close();board.showTimes()};
     el('race-again').onclick=()=>{notes.close();api.restartRace()};
   }
   if(type==='views'){
     note('Portfolio views','<strong id="view-count" role="status">Loading…</strong><p>Page loads since the Views stop opened. Reloads count, too.</p>');
     const count=el('view-count');
     Promise.resolve(window.portfolioLoad).then(()=>fetch('/api/views')).then(response=>{
       if(!response.ok)throw Error();
       return response.json();
     }).then(({total})=>{
       if(!Number.isSafeInteger(total))throw Error();
       count.textContent=total.toLocaleString('en-IN');
     }).catch(()=>{count.textContent='View count unavailable'});
   }
   if(type==='map')setMap(true);
   if(type==='controls')el('how-to').click();
   if(type==='music'&&!sound.prefs.game)dialog.querySelector('[data-music]').click();
   if(type==='contact'){
     if(value==='mailto:likithtech2006@gmail.com'||/^https:\/\/(github\.com\/likithtech2006-pixel$|www\.linkedin\.com\/in\/sai-likith-16568b374\/|leetcode\.com\/u\/sailikith_11\/)/.test(value)){
       if(value.startsWith('mailto:')){notice('likithtech2006@gmail.com');location.href=value}
       else window.open(value,'_blank','noopener,noreferrer');
     }else note('Contact','<p>likithtech2006@gmail.com</p>'+contact);
   }
   if(type==='github'||type==='opensource'){
     const repos=Array.from(document.querySelectorAll('[data-repo]')).filter(r=>!value||r.querySelector('a').href===value);
     if(repos.length===1)window.portfolioView?.(repos[0].dataset.repo);
     note('Open Source',repos.map(r=>'<p>'+r.querySelector('a').outerHTML+'</p><p>'+r.querySelector('p').textContent+'</p>').join('')||repoLinks);
   }
   if(type==='project'){
     const id=projectKeys[value],data=projects[id];if(!data)return;
     window.portfolioView?.(id);
     note(data.title,'<p>'+data.summary+'</p>'+data.bullets.map(b=>'<p>'+b+'</p>').join('')+(id==='dsa'?'<a href="https://github.com/likithtech2006-pixel/knowledge-dependency-mapper" target="_blank" rel="noopener">GitHub ↗</a>':''));
   }
   if(type==='archive'||type==='behind'){
     note(type==='archive'?'Project archive':'System architecture',projectKeys.map((key,i)=>'<button data-case="'+i+'">'+projects[key].title+'</button><p>'+layers[key].map(l=>l[1]).join(' → ')+'</p>').join(''));
   }
   if(type==='profile'||type==='achievements')note(type==='profile'?'Pratap Veera Sai Likith':'Milestones','<p>B.Tech in Computer Science and Engineering, specialising in Information Security at VIT Vellore, 2024–2028. CGPA 9/10.</p><p>AWS Certified Cloud Practitioner · 200+ LeetCode problems solved · Co-author of a research survey on cybersecurity threats and solutions.</p><p>I build AI agents, web platforms and real-time mobile apps.</p>'+contact);
 }
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('[data-case]');
   if(b)action('project',Number(b.dataset.case));
 });
 function circuitAudio(){
   const active=playing&&!document.hidden&&(!modal()||notes.open)&&!map;
   api?.audio(active,sound.prefs.fx,sound.prefs.game);
 }
 function unlockCircuit(){if(playing)api?.resume()}
 addEventListener('pointerdown',unlockCircuit,true);
 document.addEventListener('visibilitychange',circuitAudio);
 window.addEventListener('pagehide',()=>api?.audio(false,false,false));
 function widget(){
   const cinema=!!(api?.cinema),race=!!(api?.racing);
   const prompt=!car.flying&&!car.landing&&!map?api?.prompt:'';
   interact.hidden=!prompt||cinema||prompt==='Start race!';
   if(prompt&&interact.textContent!==prompt+'  ↵')interact.textContent=prompt+'  ↵';
   browse.hidden=!cinema;raceBar.hidden=!race||api.celebrating;
   if(race)el('race-clock').textContent=api.raceTime==null?'Ready…':formatLap(api.raceTime);
   dialog.classList.toggle('in-gallery',cinema);
   dialog.classList.toggle('in-race',race);dialog.classList.toggle('on-podium',!!api?.celebrating);
   if(cinema||race)held.delete('Space');
 }
 interact.onclick=()=>api?.key('Enter');
 for(const button of dialog.querySelectorAll('[data-circuit]')){
   button.onclick=button.dataset.circuit==='Escape'?backToDrive:()=>api?.key(button.dataset.circuit);
 }
 // A case study can sit over a 3D display. Dismiss both in one action.
 function backToDrive(){
   if(!notes.open&&!map&&!api?.cinema&&!api?.racing)return;
   if(notes.open)notes.close();
   if(map)setMap(false);
   else if(api?.cinema||api?.racing)api.key('Escape');
   restore();
 }
 function handleNative(e,code){
   const enter=code==='Enter'||code==='NumpadEnter';
   if(enter){
     if(map&&e.target.closest?.('#pins button,#atlas'))return true;
     e.preventDefault();e.stopImmediatePropagation();
     if(!e.repeat&&!map&&(api?.prompt||api?.celebrating))api.key('Enter');
     return true;
   }
   if(!api||map)return false;
   unlockCircuit();
   if(api.cinema&&code.startsWith('Arrow')||code==='KeyJ'||code==='KeyR'&&api.racing){
     e.preventDefault();if(!e.repeat)api.key(code==='KeyJ'?'KeyH':code);return true;
   }
   if(code==='KeyB'){held.add(code);return true}
   return api.cinema||api.racing&&['KeyG','KeyM','KeyF','KeyL'].includes(code);
 }
 function bindWindow(){
   const w=iframe.contentWindow;
   w.addEventListener('keydown',e=>{
     if(!playing)return;
     e.stopImmediatePropagation();

     down(e);
   },true);
   w.addEventListener('keyup',e=>{e.stopImmediatePropagation();up(e)},true);
   w.addEventListener('blur',clear);
   w.addEventListener('pointerdown',unlockCircuit,true);
 }
 function enter(){
   dialog.classList.add('native');
   if(!iframe.parentNode){
     started=performance.now();
     for(const theme of ['day','night']){
       const img=new Image();img.onload=schedule;img.src='assets/folio/ui/map/map-'+theme+'.webp';plans.push(img);
     }
     iframe.src='assets/folio/index.html#skip';el('terrain').append(iframe);
   }
   loader.hidden=!!api;sound.external(true);
   widget();circuitAudio();hint();
 }
 function circuitTick(dt){
   if(!api){
     const w=iframe.contentWindow;
     api=w?.circuit;
     if(!api){
       const progress=Math.round((w?.progress||0)*100);
       if(!loader.querySelector('button'))loader.textContent=progress===100?'Starting the circuit…':'Loading Folio Circuit · '+progress+'%';
       if(w?.failure||performance.now()-started>60000){
         if(!loader.querySelector('button')){
           loader.innerHTML='<button>Retry loading the circuit</button>';
           loader.firstChild.onclick=()=>{iframe.remove();loader.textContent='Loading…';enter()};
         }
       }
       return;
     }
     loader.hidden=true;bindWindow();board.billboard();
     api.attach(car,held,award,sound.effect,action);
     if(requested>=0)api.travel(spawn[requested][0]);
   }
   api.paused=false;
   if(api.p!==car)api.attach(car,held,award,sound.effect,action);
   car.clock+=dt;
   if(car.flying||car.landing||api.racing){car.zone=-1;visit(-1);return;}
   const i=spawn.findIndex(([,x,z],i)=>Math.hypot(car.x-x,car.z-z)<(i===near?5:3.7));
   if(i!==car.zone){
     car.zone=i;
     el('location-tag').textContent=i<0?'':mapNames[i];
     if(i>=0&&i<5)visit(i);
     else{
       visit(-1);
       if(i===10){near=10;showLab()}else if(i===6){near=6;
         dash.hidden=false;
         dash.innerHTML='<small>PV Sai Likith · Connect</small><h3>Find me online</h3>'+contact;
       }else dash.hidden=true;
     }
   }
 }
 function chart(c,w){
   const art=plans[api?.night?1:0];
   if(!art?.naturalWidth)return;
   c.drawImage(art,0,0,w,w);
   const unit=w/192;
   spawn.forEach(([,x,z],i)=>{
     c.beginPath();c.arc(w/2+x*unit,w/2+z*unit,w*.008,0,Math.PI*2);
     c.fillStyle=car.visited.has(i)?'#adff64':'#fff';c.strokeStyle='#222';c.lineWidth=w*.003;c.fill();c.stroke();
   });
   c.save();c.translate(w/2+car.x*unit,w/2+car.z*unit);c.rotate(car.a);c.scale(w/260,w/260);
   c.beginPath();c.moveTo(0,-13);c.lineTo(9,8);c.lineTo(0,5);c.lineTo(-9,8);c.closePath();
   c.lineWidth=2;c.strokeStyle='#132520';c.stroke();c.fillStyle='#d9ff45';c.fill();c.restore();
 }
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
   car.score+=value;board.update(car.score);updateScore();notice('+'+value+'  ·  '+name);sound.effect(cue);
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
 function toggleFlight(){
   if(!api||api.racing||api.cinema)return;
   setMap(false);clear();
   car.flying=!car.flying;car.landing=!car.flying;
   if(car.flying){
     car.vy=car.v=car.turn=0;car.targetY=Math.max(car.y,3.6);visit(-1);sound.effect('lift');
   }
   flightUI();
 }
 flyButton.onclick=toggleFlight;
 function selectVehicle(index){
   selected=index;
   const spec=fleet[index];
   el('vehicle-spec').innerHTML='<strong>'+spec.name+'</strong><span>'+spec.type+' · Drag to rotate</span>';
   preview?.then(draw=>draw?.(index));
   for(const [i,b] of [...el('vehicle-list').children].entries())b.setAttribute('aria-pressed',String(i===index));
   el('equip').textContent='Drive '+spec.name+'  →';schedule();
 }
 for(const spec of fleet){
   const b=document.createElement('button');
   b.innerHTML='<i style="background:#'+spec.color.toString(16).padStart(6,'0')+'"></i><span>'+spec.name+'<small>'+spec.type+'</small></span>';
   b.onclick=()=>selectVehicle(spec.id);el('vehicle-list').append(b);
 }
 const upcoming=document.createElement('button');upcoming.disabled=true;
 upcoming.innerHTML='<i></i><span>Iron Man<small>Upcoming</small></span>';
 el('vehicle-list').append(upcoming);
 el('garage-open').onclick=()=>{
   setMap(false);clear();garage.showModal();
   const host=el('showroom');
   preview??=showroom(host,motion).catch(()=>{host.textContent='Preview unavailable. Select a vehicle below.'});
   selectVehicle(car.vehicle);
 };
 el('equip').onclick=()=>{
   car.vehicle=selected;hint();
   try{localStorage.setItem('circuit-car',String(selected))}catch{}
   garage.close();
 };
 el('cancel-garage').onclick=()=>garage.close();
 function setMap(on){
   map=on;clear();dialog.classList.toggle('overview',map);
   el('atlas').textContent=map?'Drive':'Map';el('atlas').setAttribute('aria-pressed',String(map));
   if(api)api.paused=map;widget();circuitAudio();
   if(map)chart(overlay.getContext('2d'),1536);else if(playing)dialog.focus({preventScroll:true});
   hint();schedule();
 }
 function hint(){
   guide.textContent=map?'Select a stop to travel there':car.flying?'Shift + W to fly forward':car.landing?'Landing…':'Shift to boost · M to explore my projects';
 }
 function choose(i){
   if(!playing||api?.racing||api?.cinema)return;
   setMap(false);requested=i;car.flying=car.landing=false;car.zone=-1;car.v=0;car.y=0;visit(-1);flightUI();
   api?.travel(spawn[i][0]);widget();
 }
 mapNames.forEach((name,i)=>{
   const b=document.createElement('button');b.hidden=true;
   b.className=i>=5?'district-pin':'project-pin';
   b.textContent=name;b.setAttribute('aria-label','Drive to '+name);
   b.onclick=()=>choose(i);el('pins').append(b);pins.push(b);
 });
 function status(){
   const n=car.visited.size;
   el('stamps').textContent=n===5?'✓ 5 / 5 complete':n+' / 5 stamps';
   pins.forEach((b,i)=>b.classList.toggle('found',car.visited.has(i)));
   hint();
 }
 function visit(index){
   if(index===near)return;
   near=index;dash.hidden=near<0;
   if(near<0){dash.replaceChildren();return}
   const key=projectKeys[near-1],data=projects[key];
   if(!car.visited.has(index))award(car.visited.size===4?'All five stamps':'Project stamp',car.visited.size===4?750:250,car.visited.size===4?'finish':'stamp');
   car.visited.add(index);status();
   const title=data?.title||'Pratap Veera Sai Likith';
   const text=data?.summary||'I study Computer Science and Information Security at VIT Vellore. I build AI agents, web platforms and real-time mobile apps.';
   dash.innerHTML='<small>✓ '+(car.visited.size===5?'Circuit complete · 5 / 5':'Stamp collected')+'</small><h3>'+title+'</h3><p>'+text+'</p>'+
     (data?'<button data-case="'+(near-1)+'">View case study</button>':'<button id="read-about">About me</button>');
   if(!data)el('read-about').onclick=()=>action('profile');
 }
 function reset(){
   api?.reset();requested=-1;car={...newCar(),vehicle:car.vehicle,overhead:car.overhead};clear();setMap(false);visit(-1);status();flightUI();updateScore();
   el('award').hidden=true;el('location-tag').textContent='';
 }
 el('play').onclick=()=>{
   if(location.protocol==='file:'){el('play').textContent='Run npm start to play on localhost';return}playing=true;board.load();sound.game(true);dialog.returnValue='';lock(true);dialog.showModal();
   enter();clear();dialog.focus({preventScroll:true});
 };
 el('exit-drive').onclick=()=>dialog.close();
 dialog.oncancel=e=>{e.preventDefault();if(!modal())backToDrive()};
 dialog.onclose=()=>{
   playing=false;if(api?.racing)api.key('Escape');
   if(api)api.paused=true;circuitAudio();sound.external(false);sound.game(false);clear();lock(false);
   el('play').focus({preventScroll:true});
 };
 el('atlas').onclick=()=>setMap(!map);
 el('mini-map').onclick=()=>{if(!api?.racing&&!api?.cinema)setMap(true)};
 el('restart').onclick=()=>api?.racing?api.key('KeyR'):reset();
 function cameraMode(overhead){
   car.overhead=overhead;
   el('cam-2d').setAttribute('aria-pressed',String(overhead));
   el('cam-3d').setAttribute('aria-pressed',String(!overhead));
   try{localStorage.setItem('city-view',overhead?'2d':'3d')}catch{}
 }
 el('camera-toggle').onclick=()=>cameraMode(!car.overhead);
 el('cam-2d').onclick=()=>cameraMode(true);
 el('cam-3d').onclick=()=>cameraMode(false);
 try{cameraMode(localStorage.getItem('city-view')!=='3d')}catch{}
 function press(code){
   if(api?.cinema){api.key(code==='Space'?'Enter':code);return}
   if(map)setMap(false);
   if(code==='Space'&&!car.flying&&!car.landing){api?.jump();return}
   held.add(code);
 }
 function down(e){
   if(!playing||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='Escape'||e.code==='Escape'){
     e.preventDefault();e.stopImmediatePropagation();
     if(e.repeat)return;
     if(project.open)project.querySelector('.dialog-close').click();
     else if(garage.open)garage.close();
     else if(board.open())el('rank-close').click();
     else if(help.open)help.close();
     else backToDrive();
     return;
   }
   if(notes.open||project.open||garage.open||board.open())return;
   const code=keys[e.code]||e.code;
   if(help.open){if(code==='KeyH'&&!e.repeat)help.close();return}
   if(handleNative(e,code))return;
   if(code==='KeyH'){e.preventDefault();if(!e.repeat)el('how-to').click();return}
   
   if(code==='KeyL'){e.preventDefault();if(!e.repeat)el('choose-country').click();return}
   if(code==='KeyV'){if(!e.repeat)el('camera-toggle').click();return}
   if(code==='KeyR'){if(!e.repeat)reset();return}
   if(code==='KeyF'){if(!e.repeat)toggleFlight();return}
   if(code==='KeyG'){if(!e.repeat)el('garage-open').click();return}
   if(code==='KeyM'){if(!e.repeat)setMap(!map);return}
   if(code.startsWith('Shift')){held.add(code);return}
   if(!inputs.includes(code))return;
   if(e.shiftKey)held.add('ShiftModifier');else held.delete('ShiftModifier');
   e.preventDefault();if(!e.repeat)press(code);
 }
 addEventListener('keydown',down,true);
 function up(e){
   held.delete(keys[e.code]||e.code);
   if(!e.shiftKey||e.code.startsWith('Shift')||e.code==='KeyW'||e.code==='KeyS')held.delete('ShiftModifier');
 }
 addEventListener('keyup',up);
 for(const button of el('pedals').children){
   button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);press(button.dataset.drive)};
   button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>held.delete(button.dataset.drive);
 }
 const radar=el('radar'),pen=radar.getContext('2d');
 const overlay=el('city-chart');
 function tick(now){
   frame=0;widget();circuitAudio();
   if(api)api.paused=!playing||map||modal()||document.hidden;
   if(modal()||!playing||document.hidden){clear();return}
   const elapsed=last?Math.min(.09,(now-last)/1000):0;last=now;
   if(!map){
     const landing=car.landing;circuitTick(elapsed);
     if(!car.landing&&guide.textContent==='Landing…')hint();
     chart(pen,240);
     el('speed').textContent=(car.flying||landing?'ALT '+Math.round(car.y)+' m · ':'')+Math.round(Math.abs(car.v)*3.6)+' km/h';
   }else chart(overlay.getContext('2d'),1536);
   const w=dialog.clientWidth,h=dialog.clientHeight;
   pins.forEach((button,i)=>{
         button.hidden=!map;
         if(map){
           const rect=overlay.getBoundingClientRect(),[,u,v]=spawn[i];
           const small=w<760||h<650;
           const offsets=[[0,-5],[0,18],[27,20],[0,0],[45,2],[0,0],[0,0],[0,0],[0,15],[0,0],[-26,-1],[-30,10]][i];
           const x=small?w/2+(i%3-1)*Math.min(108,w*.30):rect.left+rect.width*(.5+u/192)+offsets[0];
           const y=small?h-153+Math.floor(i/3)*33:rect.top+rect.height*(.5+v/192)-3+offsets[1];
           button.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
         }
   });
   if(!map)schedule();
 }
 addEventListener('resize',schedule);
}
