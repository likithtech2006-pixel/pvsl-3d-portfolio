import {projects} from './portfolio-data.js';
import {clamp,forms,projectKeys,projectNames,galleryCopy,layers,pipelines,skillGroups,skillProjects,chapterProgress} from './experience-model.js';
import {setupSound} from './sound.js';
import {nameIntro} from './name.js';
const {gsap,ScrollTrigger,Lenis}=window;
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);
let engine,lenis,proof,network,networkActive=false;
const dialog=document.querySelector('#project-dialog');
function lock(active){
 document.body.classList.toggle('locked',active);
 if(active)lenis?.stop();else lenis?.start();
}
function configure(){
 if(motion.paused){
   lenis?.destroy();lenis=null;
 }else if(!lenis){
   lenis=new Lenis({lerp:.105,anchors:true,stopInertiaOnNavigate:true});
   lenis.on('scroll',ScrollTrigger.update);
 }
 network?.(networkActive&&!motion.paused);
 engine?.invalidate();
 requestAnimationFrame(()=>{ScrollTrigger.refresh();updateScroll()});
}
gsap.ticker.add(seconds=>lenis?.raf(seconds*1000));
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let storedMotion=null;try{storedMotion=localStorage.getItem('portfolio-motion');}catch{}
const motion={paused:reduced.matches||storedMotion==='paused'};
document.body.classList.add('js-ready');
nameIntro(motion);
const sound=setupSound();
$('#skills').addEventListener('click',e=>{
 if(e.target.closest('[data-skill],[data-skill-category]'))sound.keyClick();
});
new IntersectionObserver(([entry])=>{$('#sound-dock').hidden=entry.isIntersecting}).observe($('.site-header'));

function applyMotion(){document.body.classList.toggle('motion-paused',motion.paused);$('.motion-toggle').setAttribute('aria-pressed',String(motion.paused));$('.motion-toggle').setAttribute('aria-label',motion.paused?'Enable animations':'Pause animations');$('.motion-label').textContent=motion.paused?'Motion off':'Motion on';configure();}
$('.motion-toggle').addEventListener('click',()=>{motion.paused=!motion.paused;try{localStorage.setItem('portfolio-motion',motion.paused?'paused':'active');}catch{}applyMotion();});
reduced.addEventListener('change',event=>{motion.paused=event.matches;applyMotion();});

const menu=$('#mobile-menu'),menuButton=$('.menu-toggle');
function closeMenu(restoreFocus=true){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open menu');lock(false);$('main').inert=false;if(restoreFocus)menuButton.focus();}
menuButton.addEventListener('click',()=>{const open=menu.hidden;if(open){menu.hidden=false;menuButton.setAttribute('aria-expanded','true');menuButton.setAttribute('aria-label','Close menu');lock(true);$('main').inert=true;menu.querySelector('a').focus();}else closeMenu();});
$$('a',menu).forEach(a=>a.addEventListener('click',()=>closeMenu(false)));
document.addEventListener('keydown',event=>{if(menu.hidden)return;if(event.key==='Escape'){event.preventDefault();closeMenu();}if(event.key==='Tab'){const elements=[menuButton,...$$('a',menu)];const first=elements[0],last=elements.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
matchMedia('(min-width: 901px)').addEventListener('change',e=>{if(e.matches&&!menu.hidden)closeMenu(false);});

const revealObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;entry.target.classList.add('visible');revealObserver.unobserve(entry.target);}},{threshold:.1});
$$('.reveal').forEach(el=>revealObserver.observe(el));
const state={motion,forms:0,gallery:0,architecture:0,skills:0,journey:0,contact:0,about:0,hero:0,
 selectedArchitecture:'rfq',selectedSkill:'Python',selectedCategory:0,caseProject:'rfq'};
const number=i=>String(i+1).padStart(2,'0');
const pressed=(selector,i)=>$$(selector).forEach((button,j)=>button.setAttribute('aria-pressed',i===j));
const tags=list=>list.map(tag=>'<span>'+tag+'</span>').join('');
let currentForm=-1,currentProject=-1,category=-1;
function syncText(){
 const f=Math.round(state.forms),i=Math.round(state.gallery),k=projectKeys[i];
 if(f!==currentForm){
   currentForm=f;
   const [value,caption,description,label,target]=forms[f];
   $('#particle-phase').textContent=value;
   $('#particle-caption').textContent=caption;
   $('#particle-description').textContent=description;
   $('.particle-fallback').textContent=value;
   $('#highlight-link').innerHTML=target.startsWith('#')?'<a href="'+target+'">'+label+' ↗</a>':'<button data-open-project="'+target+'">'+label+' ↗</button>';
   pressed('[data-form]',f);
 }
 if(i!==currentProject){
   currentProject=i;
   $('#gallery-number').textContent=number(i)+' / 04';
   ['category','title','summary'].forEach((key,n)=>$('#gallery-'+key).textContent=galleryCopy[i][n]);
   $('#gallery-tags').innerHTML=tags(projects[k].tags.slice(0,4));
   $('.portal-trigger').dataset.openProject=k;
   $('[data-world=gallery] .view-fallback').textContent=projectNames[k];
   pressed('[data-project-select]',i);
   if(!motion.paused)gsap.fromTo('.gallery-description',{opacity:.35,y:16},{opacity:1,y:0,duration:.34,overwrite:true});
 }
 const group=Math.round(state.skills);
 if(category!==group){
   category=state.selectedCategory=group;
   const {description,skills}=skillGroups[group];
   $('#skill-category-description').textContent=description;
   $('#skill-picker').innerHTML=skills.map(s=>'<button data-skill="'+s+'">'+s+'</button>').join('');
   pressed('[data-skill-category]',group);
   selectSkill(skills[0],true);
 }
 const layerIndex=Math.min(3,Math.floor(state.architecture*4));
 const selected=state.selectedArchitecture;
 if(selected&&$('#layer-caption').dataset.focus!==selected+layerIndex){
   const [type,tech,info]=layers[selected][layerIndex];
   const caption=$('#layer-caption');
   caption.dataset.focus=selected+layerIndex;
   caption.textContent=number(layerIndex)+' / 04   ·   '+type;
   $('#system-tech').textContent=tech;
   $('#system-note').textContent=info;
   pressed('[data-layer]',layerIndex);
   if(!motion.paused)gsap.fromTo('.system-copy h3,.system-copy p',{opacity:.25,y:14},{opacity:1,y:0,duration:.38,overwrite:true});
 }
 $$('.pipeline div').forEach((el,j)=>el.classList.toggle('active',state.architecture*5>=j));
}
function selectSkill(name,force=false){
 const idx=skillGroups[category].skills.indexOf(name);
 if(idx<0||(!force&&state.selectedSkill===name))return;
 state.selectedSkill=name;
 pressed('[data-skill]',idx);
 const keys=skillProjects[name];
 if(proof)proof(name,keys);
 else{
   $('#skill-proof-label').textContent=keys.length?'PROJECTS USING':'ADDITIONAL SKILL';
   $('#skill-proof-title').textContent=name;
   $('#skill-proof-links').innerHTML=keys.map(k=>'<button data-open-project="'+k+'">'+projectNames[k]+' ↗</button>').join('')||'<a href="resume.html">See résumé ↗</a>';
 }
 engine?.invalidate();
}
function setLayers(key){
 state.selectedArchitecture=key;
 $('#architecture-details').dataset.openProject=key;
 const icons=[
   '<rect x="4" y="6" width="40" height="35" rx="4"/><path d="M4 16H44M11 11H13M18 11H20M12 24H24M12 31H35"/>',
   '<path d="m15 12-12 12 12 12m18-24 12 12-12 12M28 5l-8 38"/>',
   '<ellipse cx="24" cy="10" rx="17" ry="6"/><path d="M7 10v28c0 8 34 8 34 0V10M7 23c0 8 34 8 34 0"/>',
   '<path d="M24 4v40M4 24h40M10 10l28 28M38 10 10 38"/><circle cx="24" cy="24" r="13"/>'
 ];
 $('#flow-core b').textContent=({rfq:'RFQ',agent:'AI',dsa:'DSA',shuttle:'VIT'})[key];
 $('#layer-descriptions').innerHTML=layers[key].map(([type,tech],j)=>
 '<button data-layer="'+j+'" aria-label="'+type+' · '+tech+'"><svg viewBox="0 0 48 48" aria-hidden="true">'+icons[j]+'</svg><span>'+number(j)+' / '+type+'</span></button>').join('');
 $('#layer-caption').dataset.focus='';
 pressed('[data-system]',projectKeys.indexOf(key));
 $('.pipeline').setAttribute('aria-label',projectNames[key]+' workflow');
 $('.pipeline').innerHTML=pipelines[key].map((step,j)=>'<div><span>'+number(j)+'</span> '+step+'</div>').join('<i>→</i>');
 syncText();engine?.invalidate();
}
$('#layer-descriptions').addEventListener('click',e=>{
 const row=e.target.closest('[data-layer]');
 if(!row)return;
 e.preventDefault();seek('architecture',(+row.dataset.layer+.5)/4);
});
for(const b of $$('[data-system]'))b.onclick=()=>setLayers(b.dataset.system);
function stepLayer(delta){
 const current=Math.min(3,Math.floor(state.architecture*4));
 seek('architecture',((current+delta+4)%4+.5)/4);
}
$('#prev-layer').onclick=()=>stepLayer(-1);
$('#next-layer').onclick=()=>stepLayer(1);
for(const type of ['pointerover','focusin','click'])$('#skill-picker').addEventListener(type,e=>{
 if(e.target.dataset.skill)selectSkill(e.target.dataset.skill);
});
const chapters={forms:[$('#particle-story'),forms.length-1],gallery:[$('#work'),3],architecture:[$('#architecture'),1],skills:[$('#skills'),3]};
const manual=()=>motion.paused||document.body.classList.contains('no-webgl')||matchMedia('(max-height: 650px)').matches;
function updateScroll(){
 const h=innerHeight;
 $('.scroll-progress').style.transform='scaleX('+clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h))+')';
 for(const [name,[el,count]] of Object.entries(chapters)){
   const sticky=el.firstElementChild;
   if(!manual())state[name]=count*chapterProgress(el.getBoundingClientRect().top,el.offsetHeight,sticky.offsetHeight);
   sticky.style.setProperty(name==='forms'?'--particle-progress':'--progress',state[name]/count);
 }
 state.hero=motion.paused?0:clamp(scrollY/h);
 $('.hero-title').style.translate='0 '+(-28*state.hero)+'px';
 for(const name of ['about','journey','contact']){
   const r=$('#'+name).getBoundingClientRect();
   state[name]=motion.paused?1:clamp((h*.75-r.top)/Math.max(1,name==='contact'?h*.60:r.height-h*.4));
 }
 $('#journey').style.setProperty('--journey-progress',state.journey);
 syncText();engine?.invalidate();
}
function seek(name,index){
 const [el,n]=chapters[name];
 if(manual()){state[name]=index;updateScroll();return}
 const y=scrollY+el.getBoundingClientRect().top+index/n*(el.offsetHeight-el.firstElementChild.offsetHeight);
 lenis?lenis.scrollTo(y,{duration:name==='forms'?1.65:.78,easing:t=>t*t*(3-2*t)}):scrollTo({top:y,behavior:'smooth'});
}
for(const [attr,chapter] of [['form','forms'],['project-select','gallery'],['skill-category','skills']]){
 $$('[data-'+attr+']').forEach((b,i)=>b.onclick=()=>seek(chapter,i));
}
let trigger,savedY,closing=false;
function openProject(key,button=$('.portal-trigger')){
 if(dialog.open)return;
 trigger=button;savedY=scrollY;
 const data=projects[key];state.caseProject=key;
 $('#dialog-content').innerHTML=`<span class="dialog-kicker">${data.category}</span><h2 class="dialog-title" id="dialog-title">${data.title}</h2>
 <div class="project-tags">${tags(data.tags)}</div><p class="dialog-summary">${data.summary}</p>
 <div class="dialog-metrics">${data.metrics.map(([value,label])=>`<div class="dialog-metric"><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>
 <h3 class="dialog-subheading">WHAT I BUILT</h3><ul class="dialog-list">${data.bullets.map(b=>'<li>'+b+'</li>').join('')}</ul>
 <div class="case-layers">${layers[key].map(([type,tech])=>'<p>'+type+'<strong>'+tech+'</strong></p>').join('')}</div>
 <p class="dialog-foot"><a href="mailto:likithtech2006@gmail.com?subject=${encodeURIComponent(data.title)}">Discuss this project ↗</a></p>`;
 const r=button.getBoundingClientRect();
 lock(true);dialog.showModal();dialog.scrollTop=0;
 window.portfolioView?.(key);engine?.setDialog(true);
 $('.dialog-close').focus({preventScroll:true});
 if(!motion.paused){
   gsap.fromTo(dialog,{opacity:0,scale:.64,transformOrigin:(r.left+r.width/2-dialog.offsetLeft)+'px '+(r.top-dialog.offsetTop)+'px',clipPath:'circle(8% at 50% 28%)'},
   {opacity:1,scale:1,clipPath:'circle(130% at 50% 28%)',duration:.62,ease:'power3.out',clearProps:'all'});
 }
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-open-project]');
 if(button)openProject(button.dataset.openProject,button);
});
function closeProject(){
 if(closing)return;
 closing=true;
 if(motion.paused)dialog.close();
 else gsap.to(dialog,{opacity:0,scale:.86,duration:.2,overwrite:true,onComplete:()=>dialog.close()});
}
$('.dialog-close').onclick=closeProject;
dialog.oncancel=e=>{e.preventDefault();closeProject()};
dialog.onclick=e=>{
 const r=dialog.getBoundingClientRect();
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeProject();
};
dialog.onclose=()=>{
 closing=false;dialog.removeAttribute('style');engine?.setDialog(false);lock($("#drive").open);
 if(lenis)lenis.scrollTo(savedY,{immediate:true});else scrollTo({top:savedY,behavior:'instant'});
 trigger?.focus({preventScroll:true});
};
$('.copy-email').addEventListener('click',async()=>{try{await navigator.clipboard.writeText('likithtech2006@gmail.com');$('#copy-status').textContent='Email copied.';}catch{$('#copy-status').textContent='Select and copy: likithtech2006@gmail.com';}});
$('#year').textContent=new Date().getFullYear();

// Local light follows the pointer; independent transform variables compose with scroll.
$$('.project-card,.hover-depth,.skill-row,.certifications a').forEach(element=>{
  let pending=0,latest=null;
  function paint(){pending=0;if(!latest||motion.paused)return;const rect=element.getBoundingClientRect();const x=clamp((latest.x-rect.left)/rect.width),y=clamp((latest.y-rect.top)/rect.height);element.style.setProperty('--light-x',`${x*100}%`);element.style.setProperty('--light-y',`${y*100}%`);element.style.setProperty('--hover-x',`${(y-.5)*-7}deg`);element.style.setProperty('--hover-y',`${(x-.5)*9}deg`);}
  element.addEventListener('pointermove',event=>{if(event.pointerType==='touch'||motion.paused)return;latest={x:event.clientX,y:event.clientY};if(!pending)pending=requestAnimationFrame(paint);},{passive:true});
  element.addEventListener('pointerleave',()=>{cancelAnimationFrame(pending);pending=0;latest=null;element.style.setProperty('--hover-x','0deg');element.style.setProperty('--hover-y','0deg');});
});
$$('.pill,.resume-link,.contact-arrow').forEach(element=>{
  element.addEventListener('pointermove',event=>{if(event.pointerType==='touch'||motion.paused)return;const r=element.getBoundingClientRect();element.style.translate=`${(event.clientX-r.left-r.width/2)*.11}px ${(event.clientY-r.top-r.height/2)*.16}px`;},{passive:true});
  element.addEventListener('pointerleave',()=>element.style.translate='');
});
setLayers('rfq');
applyMotion();
ScrollTrigger.create({start:0,end:'max',onUpdate:updateScroll,onRefresh:updateScroll});
ScrollTrigger.create({trigger:'#particle-story',start:'top bottom',end:'bottom top',onToggle:self=>{
 networkActive=self.isActive;network?.(networkActive&&!motion.paused);
}});
addEventListener('resize',updateScroll);
import('./spotlight.js').then(({mount})=>{
 proof=mount($('.skill-proof'));
 selectSkill(state.selectedSkill,true);
}).catch(console.warn);
document.fonts.ready.then(()=>import('./scene.js')).then(async ({initScenes,setupBackground})=>{
 engine=await initScenes(state,{keyClick:sound.keyClick,selectSkill,openProject,selectProject:i=>seek('gallery',i)});
 network=setupBackground($('#network'));
 networkActive=$('#particle-story').getBoundingClientRect().top<innerHeight&&$('#particle-story').getBoundingClientRect().bottom>0;
 network(networkActive&&!motion.paused);
 updateScroll();
}).catch(error=>{console.warn(error);document.body.classList.add('no-webgl');ScrollTrigger.refresh()});

// Load the circuit only as the visitor approaches the last section.
let gameLoad;
function loadGame(){
 return gameLoad??=import('./drive.js').then(({mountDrive})=>mountDrive({motion,lock,sound})).catch(error=>{
   console.warn(error);
   $('#play').textContent='Retry loading the game';
   $('#play').onclick=()=>location.reload();
 });
}
const gameObserver=new IntersectionObserver(entries=>{
 if(entries.some(e=>e.isIntersecting)){gameObserver.disconnect();loadGame()}
},{rootMargin:'650px'});
gameObserver.observe($('#game'));
$('#play').onclick=async()=>{await loadGame();$('#play').click()};

const stack=document.querySelector('.oss-stack');
if(stack){
 gsap.fromTo(stack,{rotationX:62,rotationZ:-48},{rotationX:48,rotationZ:40,ease:'none',scrollTrigger:{trigger:'#open-source',scrub:true,start:'top bottom',end:'bottom top',onUpdate(self){if(motion.paused)self.animation.progress(.45)}}});
 document.querySelectorAll('[data-repo]').forEach((row,i)=>{
   const plate=stack.children[4-i];
   const highlight=active=>{
     plate.classList.toggle('active',active);
     if(!motion.paused)gsap.to(plate,{x:active?42:0,duration:.36,overwrite:true});
   };
   for(const ev of ['mouseenter','focusin','mouseleave','focusout'])row.addEventListener(ev,()=>highlight(ev==='mouseenter'||ev==='focusin'));
 });
}
