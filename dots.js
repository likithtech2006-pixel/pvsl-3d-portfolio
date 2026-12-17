// Sample the portrait and initials for the opening animation in CSS pixels.
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const radians=-5*Math.PI/180,cos=Math.cos(radians),sin=Math.sin(radians);

function surface(w,h){
 const c=document.createElement('canvas');
 c.width=Math.round(w);c.height=Math.round(h);
 return c.getContext('2d',{willReadFrequently:true});
}
function fit(canvas,w,h){
 const d=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 const ctx=canvas.getContext('2d');
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 return ctx;
}
function samplePhoto(img,side){
 const step=Math.max(1.85,side/149);
 const n=Math.ceil(side/step),ctx=surface(n,n);
 // Reuse the exact silhouette and crop of the live photo.
 const style=getComputedStyle(img),clip=style.clipPath;
 const [left,top,width,height]=[style.left,style.top,style.width,style.height].map(v=>parseFloat(v)*n/side);
 if(!clip.startsWith('polygon('))throw Error('Portrait clip is not ready');
 ctx.beginPath();
 for(const pair of clip.slice(8,-1).split(',')){
   const [x,y]=pair.trim().split(/\s+/).map(parseFloat);
   ctx.lineTo(left+width*x/100,top+height*y/100);
 }
 ctx.clip();
 ctx.drawImage(img,left,top,width,height);
 const pixels=ctx.getImageData(0,0,n,n).data,cloud=[];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=4*(x+y*n);
   if(pixels[k+3]<120)continue;
   const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
   cloud.push({x:(x+.5)*side/n,y:(y+.5)*side/n,tone:.21*r+.72*g+.07*b});
 }
 return {cloud,step:side/n};
}
function sampleTitle(stage,card,photo){
 const title=stage.querySelector('.pv-type'),style=getComputedStyle(title);
 const w=stage.clientWidth,h=stage.clientHeight,side=card.offsetWidth;
 const cell=Math.max(3,Math.sqrt(w*h/39000));
 const ctx=surface(Math.ceil(w/cell),Math.ceil(h/cell));
 ctx.scale(1/cell,1/cell);
 ctx.translate(w/2,title.offsetTop);
 ctx.rotate(radians);ctx.scale(1,1.19);
 const font=parseFloat(style.fontSize);
 ctx.font='900 '+font+'px Archivo, sans-serif';
 if('letterSpacing' in ctx)ctx.letterSpacing=style.letterSpacing;
 const text=title.textContent;
 const marker=document.createElement('i');
 marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';
 title.append(marker);
 const baseline=marker.offsetTop-title.offsetHeight/2;
 marker.remove();
 const start=-title.offsetWidth/2;
 ctx.fillText(text,start,baseline,title.offsetWidth);
 const cols=ctx.canvas.width,rows=ctx.canvas.height;
 const data=ctx.getImageData(0,0,cols,rows).data;
 const points=[];
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(data[(y*cols+x)*4+3]<120)continue;
   const px=(x+.5)*cell,py=(y+.5)*cell,u=px-w/2,v=py-card.offsetTop;
   if(Math.abs(u*cos+v*sin)<side/2&&Math.abs(v*cos-u*sin)<side/2)continue;
   points.push({x:px,y:py,tone:9,size:cell*.44});
 }
 for(const dot of photo.cloud){
   const u=dot.x-side/2,v=dot.y-side/2;
   points.push({x:w/2+u*cos-v*sin,y:card.offsetTop+u*sin+v*cos,
     tone:dot.tone,size:photo.step*.51});
 }
 return points;
}

// Mirror two almond-shaped fields, leaving space for the pupils and highlights.
function eyeLocation(){
 const side=Math.random()<.5?-1:1;
 const u=Math.random()*2-1;
 const envelope=Math.pow(1-u*u,.77);
 const center=-.08*u;
 const upper=center-.44*envelope,lower=center+.34*envelope;
 const p=Math.random();
 let x=u,y,light;
 if(p<.27){
   y=(p<.16?upper:lower)+(Math.random()-.5)*.034;
   light=249;
 }else if(p<.34){
   y=upper-.12*envelope-.062+Math.random()*.016;
   light=120;
 }else if(p<.45){
   const a=Math.random()*tau,r=Math.sqrt(Math.random())*.063;
   x=-.13*side+r*Math.cos(a);y=-.18+r*Math.sin(a);light=255;
 }else{
   y=mix(upper,lower,Math.random());
   const r=Math.hypot(x,y+.044);
   if(r<.18||r>.323&&r<.36)return null;
   light=r<.323?95+Math.random()*90:210+Math.random()*45;
 }
 return {x:side*(1.56+x),y,light};
}

function intro(stage,card,photo,end){
 const layer=document.querySelector('#dot-intro'),canvas=layer.querySelector('canvas');
 const w=innerWidth,h=innerHeight;
 const ctx=fit(canvas,w,h),span=Math.min(w*.157,h*.25,178);
 const points=sampleTitle(stage,card,photo);
 const radius=Math.min(1.42,Math.max(.62,span/104));
 const groups=Array.from({length:32},()=>[]);
 for(const point of points){
   let eye;
   do{eye=eyeLocation()}while(!eye);
   const a=Math.random()*tau,dist=(.15+Math.random()*.58)*Math.max(w,h);
   Object.assign(point,{ex:eye.x*span,ey:eye.y*span,
     sx:dist*Math.cos(a),sy:dist*Math.sin(a),brightness:eye.light,
     lag:Math.random(),arc:(Math.random()-.5)*Math.min(h*.53,350)});
 }
 // Draw a representative subset while the eyes are small to keep individual
 // dots visible. The rest unfold from the same two fields during the morph.
 const stride=Math.max(1,Math.round(points.length/Math.max(1600,span*span*.23)));
 let start,frame;
 function draw(now){
   start??=now;
   const t=(now-start)/1000;
   if(t>4.65||Math.abs(innerWidth-w)>1||Math.abs(innerHeight-h)>55){end();return}
   const opening=ease((t-1.94)/1.64);
   const blink=1-.91*Math.exp(-(((t-1.54)/.089)**2));
   const bg=Math.round(mix(14,209,opening));
   ctx.fillStyle='rgb('+bg+','+bg+','+bg+')';ctx.fillRect(0,0,w,h);
   for(const batch of groups)batch.length=0;
   for(let i=0;i<points.length;i++){
     const p=points[i],extra=i%stride!==0;
     if(extra&&t<1.87)continue;
     const a=ease((t-p.lag*.42)/.72),b=ease((t-1.86-p.lag*.55)/1.51);
     const bend=b*(1-b)*4*p.arc;
     p.px=mix(w/2+mix(p.sx,p.ex,a),p.x,b)+bend*.47;
     p.py=mix(h/2+mix(p.sy,p.ey*blink,a),p.y,b)+bend;
     p.r=mix(radius*(extra?ease(b*4):.68+.32*a),p.size,b);
     if(p.r<.22)continue;
     const tone=mix(p.brightness,p.tone,b);
     groups[Math.min(31,Math.floor(tone/8))].push(p);
   }
   groups.forEach((batch,i)=>{
     if(!batch.length)return;
     ctx.fillStyle='rgb('+[i*8+4,i*8+4,i*8+4]+')';
     ctx.beginPath();
     for(const p of batch){ctx.moveTo(p.px+p.r,p.py);ctx.arc(p.px,p.py,p.r,0,tau)}
     ctx.fill();
   });
   if(t>=3.9){
     document.documentElement.classList.remove('waiting-for-dots');
     layer.style.opacity=1-ease((t-3.9)/.74);
   }
   frame=requestAnimationFrame(draw);
 }
 frame=requestAnimationFrame(draw);
 return ()=>cancelAnimationFrame(frame);
}

export function startIntro(stage,motion){
 if(!document.documentElement.classList.contains('waiting-for-dots'))return ()=>{};
 const card=stage.querySelector('.portrait-card'),img=card.querySelector('img');
 const layer=document.querySelector('#dot-intro');
 const root=document.documentElement,button=layer.querySelector('button');
 let active=true,stop,timeout;
 function skip(e){if(e.key==='Escape')finish()}
 function finish(){
   if(!active)return;
   active=false;clearTimeout(timeout);stop?.();
   layer.hidden=true;root.classList.remove('waiting-for-dots');
   removeEventListener('keydown',skip);removeEventListener('scroll',finish);
   layer.querySelector('canvas').width=0;
 }
 layer.hidden=false;button.onclick=finish;
 addEventListener('keydown',skip);
 addEventListener('scroll',finish,{passive:true});
 timeout=setTimeout(finish,6100);
 Promise.all([img.decode(),document.fonts.load('900 96px Archivo')]).then(()=>{
   if(!active||scrollY>3||motion.paused||!card.offsetWidth)return finish();
   stop=intro(stage,card,samplePhoto(img,card.offsetWidth),finish);
 }).catch(finish);
 return finish;
}
