import {projects} from './portfolio-data.js';
import {layers,pipelines} from './experience-model.js';
import {setupSound} from './sound.js';
const $=s=>document.querySelector(s);
const sound=setupSound();
const motion={paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
try{motion.paused ||= localStorage.getItem('portfolio-motion')==='paused'}catch{}
const {gsap,ScrollTrigger,Lenis}=window;
let lenis,effects,preview,visible=false;
const stage=$('.hero-stage');
new ResizeObserver(()=>stage.style.setProperty('--hero-h',stage.clientHeight+'px')).observe(stage);
if(!motion.paused&&(!location.hash||location.hash==="#home")){
 document.documentElement.classList.add('active-intro');
 setTimeout(()=>document.documentElement.classList.remove('active-intro'),1500);
}
const portrait=$('.portrait-card');
portrait.onpointermove=e=>{
 const r=portrait.getBoundingClientRect();
 portrait.style.setProperty('--x',e.clientX-r.left+'px');
 portrait.style.setProperty('--y',e.clientY-r.top+'px');
};
portrait.onpointerleave=()=>portrait.style.removeProperty('--x');
function lock(on){
 document.body.classList.toggle('locked',on);
 if(on)lenis?.stop();else lenis?.start();
}
function configure(){
 document.body.classList.toggle('motion-paused',motion.paused);
 $('#motion').textContent=motion.paused?'Enable motion':'Pause motion';
 effects?.revert();
 lenis?.destroy();lenis=null;
 if(visible)preview?.then(show=>show?.(8));
 if(motion.paused||!gsap||!ScrollTrigger)return;
 gsap.registerPlugin(ScrollTrigger);
 if(Lenis){
   lenis=new Lenis({autoRaf:true,lerp:.12,anchors:true});
   lenis.on('scroll',ScrollTrigger.update);
 }
 effects=gsap.context(()=>{
   gsap.to('.hero-stage',{yPercent:16,scale:1.08,ease:'none',scrollTrigger:{trigger:'#home',start:'top top',end:'bottom top',scrub:true}});
   const work=gsap.timeline({scrollTrigger:{trigger:'.portal',start:'center 58%',end:'bottom 14%',scrub:.5}});
   work.to('.work-capsule span',{opacity:0,duration:.15}).to('.work-capsule',{scale:24,rotation:28,ease:'power2.in',duration:1},0);
   for(const item of document.querySelectorAll('.proj-reel-item')){
     gsap.fromTo(item.querySelector('button'),{rotationX:22,scale:.82},{rotationX:0,scale:1,transformOrigin:'50% 90%',scrollTrigger:{trigger:item,start:'top bottom',end:'center 60%',scrub:.55}});
   }
   for(const line of document.querySelectorAll('.about-mline,.entry,.repositories article,.paper details')){
     gsap.from(line,{y:28,opacity:0,duration:.65,ease:'power2.out',scrollTrigger:{trigger:line,start:'top 99%',once:true}});
   }
   gsap.fromTo('.chess img',{yPercent:-8},{yPercent:8,ease:'none',scrollTrigger:{trigger:'.chess',start:'top bottom',end:'bottom top',scrub:true}});
 });
}
configure();
$('#motion').onclick=()=>{
 motion.paused=!motion.paused;
 try{localStorage.setItem('portfolio-motion',motion.paused?'paused':'active')}catch{}
 configure();
};
for(const row of document.querySelectorAll('#skills details')){
 row.querySelector('summary').addEventListener('click',()=>sound.keyClick());
 row.addEventListener('toggle',()=>ScrollTrigger?.refresh());
}
const dialog=$('#project-dialog');
let opener;
for(const button of document.querySelectorAll('[data-project-select]')){
 button.onclick=()=>{
   const key=button.dataset.projectSelect,project=projects[key];
   opener=button;
   $('#dialog-content').innerHTML=`
    <span class="dialog-kicker">${project.category}</span>
    <h2 class="dialog-title" id="dialog-title">${project.title}</h2>
    <div class="project-tags">${project.tags.map(tag=>'<span>'+tag+'</span>').join(' ')}</div>
    <p class="dialog-summary">${project.summary}</p>
    <div class="dialog-metrics">${project.metrics.map(([value,label])=>'<div class="dialog-metric"><strong>'+value+'</strong><span>'+label+'</span></div>').join('')}</div>
    <h3 class="dialog-subheading">WHAT I BUILT</h3><ul class="dialog-list">${project.bullets.map(text=>'<li>'+text+'</li>').join('')}</ul>
    <h3 class="dialog-subheading">SYSTEM ARCHITECTURE</h3>
    <div class="case-layers">${layers[key].map(([type,tech,info])=>'<p>'+type+'<strong>'+tech+'</strong><span>'+info+'</span></p>').join('')}</div>
    <p class="pipeline">${pipelines[key].join(' → ')}</p>
    <p class="dialog-foot">${key==='dsa'?'<a href="https://github.com/likithtech2006-pixel/knowledge-dependency-mapper" target="_blank" rel="noopener">GitHub ↗</a> &nbsp; ':''}<a href="mailto:likithtech2006@gmail.com?subject=${encodeURIComponent(project.title)}">Discuss this project ↗</a></p>`;
   dialog.showModal();dialog.scrollTop=0;lock(true);window.portfolioView?.(key);
 };
}
$('.dialog-close').onclick=()=>dialog.close();
dialog.onclose=()=>{lock(false);opener?.focus({preventScroll:true})};
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
let gameLoad;
function loadGame(){
 return gameLoad??=import('./drive.js').then(({mountDrive})=>mountDrive({motion,lock,sound})).catch(()=>{
   gameLoad=null;$('#play').textContent='Retry loading the game';
 });
}
$('#play').onclick=async function launch(){
 await loadGame();
 if(this.onclick!==launch)this.click();
};
const previewMotion={get paused(){return motion.paused||!visible||$('#drive').open}};
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;
 if(!visible)return;
 loadGame();
 if(location.protocol==='file:')return;
 preview??=import('./showroom.js').then(({showroom})=>showroom($('#circuit-preview'),previewMotion)).catch(()=>null);
 preview.then(show=>show?.(8));
},{rootMargin:'250px'}).observe($('#game'));
$('#drive').addEventListener('close',()=>preview?.then(show=>show?.(8)));
$('#year').textContent=new Date().getFullYear();
