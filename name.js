import {clamp,smooth} from './experience-model.js';

// One set of sampled points moves from the loading screen to the portrait.
export function nameIntro(motion){
 const intro=document.querySelector('#intro'), heading=document.querySelector('#hero-title');
 const main=heading.querySelector('canvas'),stage=intro.querySelector('canvas');
 const ctx=main.getContext('2d'),loading=stage.getContext('2d');
 // A reload at home should replay the introduction even after scrolling.
 if(['','#home'].includes(location.hash)&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
   history.scrollRestoration='manual';window.scrollTo({top:0,behavior:'instant'});
 }
 let running=!motion.paused&&['','#home'].includes(location.hash)&&window.scrollY<8;
 let frame=0,start=0,w,h,points=[],radius,rect;
 let x=-1000,y=-1000,energy=0;
 function size(canvas,target,width,height){
   const ratio=Math.min(2,devicePixelRatio);
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
   target.setTransform(ratio,0,0,ratio,0,0);
 }
 function rebuild(){
   rect=heading.getBoundingClientRect();w=rect.width;h=rect.height;
   size(main,ctx,w,h);
   if(running)size(stage,loading,innerWidth,innerHeight);
   const mobile=innerWidth<=900,step=Math.max(2.3,Math.min(w/201,h/32));
   radius=step*.407;
   const sampler=document.createElement('canvas');sampler.width=1800;sampler.height=360;
   const pen=sampler.getContext('2d',{willReadFrequently:true});
   pen.font='950 320px Mona,Arial,sans-serif';
   let seed=981;
   const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   points=[];
   for(const [word,left,right,a,b] of [['SAI',0,mobile?.32:.395,.18,.38],['LIKITH',mobile?.365:.605,1,.413,.82]]){
     pen.clearRect(0,0,1800,360);
     const metrics=pen.measureText(word);
     pen.fillText(word,35,305);
     const image=pen.getImageData(0,0,1800,360).data;
     const cols=Math.round(w*(right-left)/step),rows=Math.round((h-2)/step);
     for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
       const u=(i+.5)/cols,v=(j+.5)/rows;
       const sx=Math.floor(35-metrics.actualBoundingBoxLeft+u*(metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight));
       const sy=Math.floor(305-metrics.actualBoundingBoxAscent+v*(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent));
       if(image[4*(1800*sy+sx)+3]<110)continue;
       const angle=random()*Math.PI*2,spread=(.09+random()*.52)*Math.max(innerWidth,innerHeight);
       points.push({x:w*(left+u*(right-left)),y:1+v*(h-2),
         startX:innerWidth*(a+u*(b-a)),startY:innerHeight/2+(v-.5)*Math.min(innerWidth*.115,innerHeight*.24),
         dx:Math.cos(angle)*spread,dy:Math.sin(angle)*spread,delay:random()*.21+u*.12});
     }
   }
   if(!running)paint();
 }
 function dot(context,cx,cy,r){
   context.moveTo(cx+r,cy);context.arc(cx,cy,r,0,Math.PI*2);
 }
 function paint(){
   ctx.clearRect(0,0,w,h);
   ctx.beginPath();
   for(const p of points){
     const dx=p.x-x,dy=p.y-y;
     const influence=energy*Math.exp(-(dx*dx+dy*dy)/3000);
     dot(ctx,p.x+dx*.44*influence,p.y+dy*.44*influence,radius*(1+.2*influence));
   }
   ctx.fillStyle='#15271d';ctx.fill();
   heading.classList.add('dotted');
 }
 function finish(){
   if(!running)return;
   running=false;cancelAnimationFrame(frame);frame=0;intro.hidden=true;
   document.body.classList.remove('forming');stage.width=1;paint();
 }
 function tick(now){
   frame=0;
   if(!running)return;
   if(!start)start=now;
   const time=(now-start)/1800;
   if(time>=1.95||motion.paused||scrollY>6)return finish();
   const travel=smooth((time-1.22)/.7);
   loading.clearRect(0,0,innerWidth,innerHeight);loading.beginPath();
   const r=radius*((innerWidth<=900?.63:.68)+travel*(innerWidth<=900?.37:.32));
   for(const p of points){
     const f=(1-clamp((time-p.delay)/.77))**3;
     dot(loading,p.startX+(rect.left+p.x-p.startX)*travel+f*p.dx,
                 p.startY+(rect.top+p.y-p.startY)*travel+f*p.dy,r);
   }
   loading.fillStyle='rgb('+[213-192*travel,252-213*travel,82-53*travel].join(',')+')';
   loading.fill();
   intro.style.setProperty('--open',travel);
   intro.style.setProperty('--loaded',clamp(time/1.19));
   frame=requestAnimationFrame(tick);
 }
 if(running){
   intro.hidden=false;document.body.classList.add('forming');
   intro.querySelector('button').onclick=finish;
   addEventListener('keydown',finish,{once:true});
   setTimeout(finish,5000);
 }
 rebuild();
 if(running)frame=requestAnimationFrame(tick);
 document.fonts.ready.then(rebuild);
 new ResizeObserver(rebuild).observe(heading);
 addEventListener('resize',rebuild);
 function ripple(){
   frame=0;energy*=.95;
   if(energy<.008||motion.paused)energy=0;
   paint();if(energy)frame=requestAnimationFrame(ripple);
 }
 document.querySelector('.hero').addEventListener('pointermove',event=>{
   if(running||motion.paused||event.pointerType==='touch')return;
   const r=heading.getBoundingClientRect();
   if(event.clientY<r.top-44||event.clientY>r.bottom+44)return;
   x=event.clientX-r.left;y=event.clientY-r.top;energy=1;
   if(!frame)frame=requestAnimationFrame(ripple);
 },{passive:true});
}
