import * as T from './assets/vendor/three.module.js';
import {morphWindow, smooth, forms} from './experience-model.js';
const {sin,cos,PI}=Math;
export async function particleField(){
 const count=innerWidth<750?4000:9200;
 let seed=451;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const make=fn=>{
   const points=new Float32Array(count*3);
   for(let i=0;i<count;i++)points.set(fn(i,i/count),3*i);
   return new T.BufferAttribute(points,3);
 };
 function type(text){
   const c=document.createElement('canvas');c.width=1200;c.height=500;
   const ctx=c.getContext('2d');
   ctx.font='920 422px Mona,Arial';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(text,600,240,1100);
   const pixels=ctx.getImageData(0,0,1200,500).data,xy=[];
   for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>130)xy.push(i/4);
   const size=text.length===1?.012:.0077;
   return make((i,f)=>{
     const pixel=xy[Math.floor(f*xy.length)];
     return [(pixel%1200-600)*size,(250-Math.floor(pixel/1200))*size,(rand()-.5)*.38];
   });
 }
 const shapes=forms.map(([value])=>type(value));
 shapes.push(make((i,f)=>{
   const a=f*2*PI,b=i*2.39996,r=1.55+.68*cos(a*3)+.28*cos(b);
   return [r*cos(2*a),r*sin(2*a),1.15*sin(a*3)+.28*sin(b)];
 }),type('LET’S BUILD'));
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',shapes[0]);
 geo.setAttribute('seed',new T.BufferAttribute(Float32Array.from({length:count},rand),1));
 const uniforms={amount:{value:0},clock:{value:0},cursor:{value:new T.Vector2(8,8)},ratio:{value:1},size:{value:2},finale:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
 vertexShader:`
 attribute vec3 nextPoint;
 attribute float seed;
 uniform float amount,clock,ratio,size;
 uniform vec2 cursor;
 varying float glow;
 void main(){
   float t=amount;
   float swirl=sin(3.14159*t);
   vec3 p=mix(position,nextPoint,t);
   float angle=seed*113.+t*4.;
   p+=vec3(cos(angle),sin(angle),sin(seed*53.))*swirl*(.35+seed*1.3);
   p.y+=.022*sin(clock*1.6+seed*45.);
   vec4 v=projectionMatrix*modelViewMatrix*vec4(p,1.);
   vec2 d=(v.xy/v.w-cursor)*vec2(ratio,1.);
   float r=length(d);
   glow=exp(-r*6.);
   v.xy+=d/(r+.005)*glow*(.2+.09*sin(27.*r-clock*6.))*v.w/vec2(ratio,1.);
   gl_Position=v;
   gl_PointSize=size*(.68+seed*.55+glow)*9./max(4.,v.w);
   glow+=.45*seed;
 }`,
 fragmentShader:`
 varying float glow;
 uniform float finale;
 void main(){
   float a=1.-smoothstep(.24,.5,length(gl_PointCoord-.5));
   vec3 color=mix(vec3(.70,.97,.24),vec3(.97,1.,.92),min(glow,1.));
   gl_FragColor=vec4(mix(color,vec3(.05,.14,.09),finale),a*.94);
 }`});
 const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;
 return function draw(root,progress,t,pointer,aspect,dpr,end){
   if(cloud.parent!==root)root.add(cloud);
   const {from,to,mix}=morphWindow(progress,shapes.length);
   geo.setAttribute('position',shapes[from]);geo.setAttribute('nextPoint',shapes[to]);
   uniforms.amount.value=smooth((mix-.155)/.69);uniforms.clock.value=t;
   uniforms.ratio.value=aspect;uniforms.cursor.value.copy(pointer);
   uniforms.finale.value=Number(end);uniforms.size.value=(innerWidth<750?1.65:2.3)*dpr;
   const width=[9,5,9,7,5.4,9];
   cloud.scale.setScalar(Math.min(end?.79:1,aspect*5.75/T.MathUtils.lerp(width[from],width[to],smooth(mix))));
   cloud.rotation.y=.15*sin(progress*PI)+.04*sin(t*.37);

 };
}
