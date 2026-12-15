import * as T from './assets/vendor/three.module.js';
import {islands,links,onRoad,point,ramps,crates,gates,circuit,outerRing,bridgeWidth} from './arcade.js';

export function buildDistricts({scene,ground,group,shape,box,cylinder,ring,stone,cone,pole,ink,white,glass,scarlet,obstacles,rnd}){
 const road=0x414c61,tau=Math.PI*2;
 const rampGeo=new T.BoxGeometry(4.4,.26,5.5);
 for(const [index,o] of islands.entries()){
   const base=group(ground,o.x,0,o.z);
   for(const [r,h,col] of [[100,-1.16,0x63d2cb],[97,-.81,0xfbe6a9],[95,-.46,0xc5845f],[94,-.23,o.ground]])
     cylinder(base,col,0,h-.33,0,r,.66);
   ring(base,white,0,-.185,0,74.6,13.2);
   ring(base,road,0,-.137,0,74,12);
   for(let j=0;j<85;j++){
     const t=tau*j/85;
     box(base,white,Math.sin(t)*circuit,-.083,-Math.cos(t)*circuit,1.12,.016,.13).rotation.y=-t;
   }
   cylinder(base,ink,0,-.155,0,9,.1);
   ring(base,o.tint,0,-.07,0,8.7,.35);
   for(let j=0;j<32;j++){
     const t=j*tau/32;
     box(base,j%2?o.tint:white,Math.sin(t)*7.88,-.064,-Math.cos(t)*7.88,.6,.018,.5).rotation.y=-t;
   }
   // A return lane through the far half of the circuit.
   const lane=group(base,0,-.11,0);lane.rotation.y=-o.a;
   box(lane,road,0,0,-34,12,.03,circuit);
   for(let j=10;j<62;j+=2.4)box(lane,white,0,.037,-j,.12,.014,1.05);
   for(let j=0;j<180;j++){
     const angle=rnd()*tau,r=j<90?18+rnd()*38:80+rnd()*10;
     const {x,z}=point(angle,r,o.x,o.z);
     if(onRoad(x,z,11)||Math.abs(Math.sin(angle-o.a)*r)<11||obstacles.some(([a,b,size])=>(x-a)**2+(z-b)**2<(size+9)**2))continue;
     const g=group(ground,x,-.23,z),scale=.63+rnd()*.69;
     g.scale.setScalar(scale);g.rotation.y=angle;
     obstacles.push([x,z,(index<=1?2.6:1.14)*scale]);
     if(index===0){
       const h=2.5+rnd()*6.8;
       for(let k=0;k<4;k++)cylinder(g,[0xb24d32,0xcf6d47,0xe18549,0xffbd6c][k],0,h*(k+.5)/4,0,2.8-.31*k,h*.255,pole);
     }else if(index===1){
       const h=3+Math.floor(rnd()*13);
       box(g,ink,0,h*.5,0,3.4,h,3.4);
       for(let n=1;n<=h;n+=2)box(g,j%2?0x51dbf5:0xff8ebd,0,n,0,3.51,.29,3.51);
       box(g,glass,0,h+.26,0,2.4,.5,2.4);
     }else if(index===2){
       if(j%2)shape(g,stone,0x86cde3,0,.6,0,1.3,1.7,1.3);
       else for(let n=0;n<4;n++)cylinder(g,n%2?white:0x3d898b,0,n*.96+1.1,0,1.86-n*.29,2.93,cone);
     }else if(index===3){
       cylinder(g,0x875334,0,2.31,0,.24,4.75,pole);
       for(let n=0;n<7;n++){
         const palm=group(g,0,4.52,0);palm.rotation.y=n*tau/7;
         box(palm,n%2?0x158567:0x43aa52,0,0,1.08,.86,.18,2.54).rotation.x=.25;
       }
     }else{
       if(j%3)for(let k=0;k<3;k++)cylinder(g,k%2?white:scarlet,0,.39+.78*k,0,1.13,.78,pole);
       else{
         cylinder(g,ink,0,2.74,0,.106,5.5,pole);
         for(let n=0;n<4;n++)for(let m=0;m<3;m++)box(g,(m+n)%2?white:ink,.22+n*.46,5.22-m*.46,0,.46,.46,.07);
       }
     }
   }
 }
 for(const l of links){
   const lane=group(ground,l.x,0,l.z);lane.rotation.y=-l.a;
   const start=l.main?outerRing:0,end=l.length,len=end-start;
   box(lane,white,0,-.23,-(start+end)/2,bridgeWidth+.85,.112,len);
   box(lane,road,0,-.167,-(start+end)/2,bridgeWidth,.1,len);
   for(let j=start+2;j<end-7;j+=2.5)box(lane,white,0,-.067,-j,.16,.025,1.19);
   const bank=l.main?121:93;
   for(const side of [-1,1]){
     box(lane,ink,side*7.44,-.07,-(bank+end-93)/2,.29,.83,end-bank-46);
     for(let j=bank;j<end-93;j+=4.1){
       box(lane,0xffc852,side*7.44,.41,-j,.33,.12,2);
       cylinder(lane,ink,side*7.44,-.7,-j,.23,2.18,pole);
     }
   }
 }
 // Jump slabs. The top surface matches the ramp height in the simulation.
 for(const r of ramps){
   const g=group(ground,r.x,0,r.z);g.rotation.y=-r.a;
   const slab=group(g,0,.82,0);slab.rotation.x=Math.atan(.42);
   shape(slab,rampGeo,ink,0,0,0);
   for(const side of [-1,1]){
     box(slab,0xff6134,side*2.08,.16,0,.23,.16,5.5);
     for(const z of [-1.58,0,1.58])box(slab,0xffea73,.87*side,.165,z,2.05,.05,.45).rotation.y=-side*.49;
   }
   box(g,ink,0,.89,-2.37,4.29,2.1,.17);
   for(let j=-3;j<=3;j++)box(g,0xf68649,j*.54,.92,-2.47,.24,1.12,.055).rotation.z=-.45;
 }
 // Red arcade pickups share one painted material and a pooled burst.
 let label;
 if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=256;cv.height=256;
   const c=cv.getContext('2d');c.fillStyle='#ff382c';c.fillRect(0,0,256,256);
   c.fillStyle='#851f24';for(const y of [16,220])c.fillRect(0,y,256,20);
   c.fillStyle='#fff5cd';c.fillRect(0,59,256,138);
   c.fillStyle='#32171b';c.font='900 106px Arial';c.textAlign='center';c.fillText('TNT',128,166);
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
   label=new T.MeshBasicMaterial({map});
 }
 const items=crates.map(c=>{
   const m=box(scene,scarlet,c.x,.75,c.z,1.65,1.65,1.65);
   m.castShadow=false;
   if(label)m.material=[label,label,label,m.material,label,label];return m;
 });
 const geo=new T.TorusGeometry(3.5,.24,8,40);
 const hoops=gates.map(g=>{
   const m=shape(scene,geo,0xffca23,g.x,g.height,g.z);
   m.rotation.y=-g.a;m.castShadow=false;return m;
 });
 const sparks=[0xff4929,0xffbe26,0xfff5be,0x49384c].map(color=>new T.MeshBasicMaterial({color}));
 const bits=Array.from({length:54},(_,i)=>{
   const m=new T.Mesh(i%3?stone:new T.BoxGeometry(),sparks[i%4]);scene.add(m);return m;
 });
 const flash=new T.PointLight(0xff8726,0,22);scene.add(flash);
 const shock=ring(scene,white,0,.06,0,1,.07);
 shock.material=new T.MeshBasicMaterial({color:0xffd781,transparent:true,depthWrite:false});
 return (p,motion)=>{
   items.forEach((m,i)=>m.visible=!p.collected.has(i));
   hoops.forEach((m,i)=>m.visible=!p.rings.has(i));
   const age=p.burst?p.clock-p.burst.t:2;
   shock.visible=age<.58;
   flash.intensity=motion?Math.max(0,1-age*3.4)*230:0;
   if(shock.visible){
     flash.position.set(p.burst.x,2,p.burst.z);
     shock.position.set(p.burst.x,.12,p.burst.z);
     shock.scale.setScalar(1+age*(motion?19:3));shock.material.opacity=1-age/.58;
   }
   bits.forEach((m,i)=>{
     const smoke=i%4===3;
     m.visible=motion&&age<(smoke?1.4:1.04);
     if(!m.visible)return;
     const r=age*(smoke?3:5+i%9),a=i*2.4;
     const y=smoke?1+age*(3+i%4):Math.max(.17,1+(5+i%8)*age-12*age*age);
     m.position.set(p.burst.x+r*Math.sin(a),y,p.burst.z+r*Math.cos(a));
     m.rotation.set(a+age*8,age*5,a);
     m.scale.setScalar(smoke?Math.sin(age/1.4*Math.PI)*1.36:(.23+i%5*.13)*(1-age/1.04));
   });
 };
}
