import {projects} from './portfolio-data.js';
import {layers,pipelines} from './experience-model.js';
import {journey} from './journey.js';
import {startIntro} from './dots.js';
import {setupSound} from './sound.js';
const $=s=>document.querySelector(s);
const sound=setupSound();
const motion={paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
try{motion.paused ||= localStorage.getItem('portfolio-motion')==='paused'}catch{}
const {gsap,ScrollTrigger,Lenis}=window;
let lenis,effects,preview,visible=false;
const stage=$('.hero-stage');
new ResizeObserver(()=>stage.style.setProperty('--hero-h',stage.clientHeight+'px')).observe(stage);
const finishIntro=startIntro(stage,motion);
const drawJourney=journey($('#journey-path'));

// The top and bottom edges bow together as the card rolls past the camera.
function bend(card,progress){
 const distance=2*progress-1;
 const depth=Math.min(1,Math.max(0,(Math.abs(distance)-.12)/.88));
 if(!depth){
   card.style.removeProperty('clip-path');
   card.style.removeProperty('transform');
   return;
 }
 const sign=Math.sign(distance),curve=depth*sign;
 const edge=Array.from({length:29},(_,i)=>{
   const x=i/28;
   return [x*100,depth*9*(sign>0?4*x*(1-x):(2*x-1)**2)];
 });
 const top=edge.map(([x,y])=>x+'% '+y+'%');
 const bottom=edge.reverse().map(([x,y])=>x+'% '+(100-depth*9+y)+'%');
 card.style.clipPath='polygon('+top.concat(bottom).join(',')+')';
 card.style.transform='rotateX('+(-curve*29)+'deg) scale('+(1-depth*.09)+')';
}
function lock(on){
 document.body.classList.toggle('locked',on);
 if(on)lenis?.stop();else lenis?.start();
}
function configure(){
 document.body.classList.toggle('motion-paused',motion.paused);
 $('#motion').textContent=motion.paused?'Enable motion':'Pause motion';
 effects?.revert();
 if(motion.paused)finishIntro();
 document.body.classList.toggle("work-motion",!!(gsap&&ScrollTrigger&&!motion.paused));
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
   // Pin the original capsule until it covers even the viewport corners.
   // The final stretch holds solid black before the project track can enter.
   const work=gsap.timeline({scrollTrigger:{trigger:'.work-entry',start:'top top',end:'bottom bottom',scrub:true,invalidateOnRefresh:true}});
   work.to('.work-capsule span,.portal p',{opacity:0,duration:.18},0)
     .to('.work-capsule',{scale:()=>1.04*Math.hypot(innerWidth,innerHeight)/$('.work-capsule').offsetWidth,
       rotation:28,ease:'power2.in',duration:.87},0)
     .to({},{duration:.13});
   for(const card of document.querySelectorAll('.proj-reel-card')){
     ScrollTrigger.create({trigger:card.parentElement,start:'top bottom',end:'bottom top',
       onUpdate:self=>bend(card,self.progress),onRefresh:self=>bend(card,self.progress)});
     gsap.fromTo(card.querySelector('.project-art'),{yPercent:-4},{yPercent:4,ease:'none',
       scrollTrigger:{trigger:card.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
   }
   ScrollTrigger.create({trigger:'.journey-stage',start:'top bottom',end:'bottom top',
     onRefresh:self=>drawJourney(self.progress),onUpdate:self=>drawJourney(self.progress)});
   gsap.from('.oss-title',{yPercent:30,opacity:0,ease:'none',scrollTrigger:{trigger:'.oss-title',start:'top bottom',end:'top 67%',scrub:true}});
   gsap.from('.repositories article',{y:65,rotationX:-14,opacity:0,stagger:.1,duration:.65,ease:'power2.out',
     scrollTrigger:{trigger:'.repositories',start:'top 96%',once:true}});
   for(const line of document.querySelectorAll('.about-mline,.entry,.paper details')){
     gsap.from(line,{y:28,opacity:0,duration:.65,ease:'power2.out',scrollTrigger:{trigger:line,start:'top 99%',once:true}});
   }
   gsap.from('.journey-intro',{xPercent:-8,opacity:0,scrollTrigger:{trigger:'.journey-stage',start:'top 94%',end:'top 50%',scrub:true}});
   return ()=>{
     for(const card of document.querySelectorAll('.proj-reel-card'))card.style.removeProperty('clip-path'),card.style.removeProperty('transform');
     drawJourney(.48);
   };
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
