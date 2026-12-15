import {clamp} from './experience-model.js';

export const fleet=[
 // label, body, paint, top speed, acceleration, steering, dirt speed, tyre radius
 ['Summit XL','Off-road jeep',0xff922a,22,17,2.6,20,.59],
 ['Pulse','Rally hatchback',0xc1f337,26,20,2.92,16,.37],
 ['Ember','Sports coupe',0xf33d49,32,22,2.45,12,.37],
 ['Hauler','Pickup truck',0x39c5ce,23,16,2.35,19,.51],
 ['Vector','Formula racer',0x457aff,36,24,2.48,10,.4],
 ['Daytrip','Camper van',0xfbd478,19,13,2.36,13,.41],
 ['Comet','Dune buggy',0xd384ff,27,21,3.05,24,.48],
 ['Titan','Monster truck',0x53e391,24,18,2.16,22,.8]
].map(([name,type,color,speed,power,steering,dirt,radius],id)=>({name,type,color,speed,power,steering,dirt,radius,id}));
const tau=2*Math.PI;
export const point=(a,r,x=0,z=0)=>({x:x+Math.sin(a)*r,z:z-Math.cos(a)*r,a});
export const islands=['Sunset Mesa','Neon City','Glacier Run','Palm Bay','Turbo Park'].map((label,i)=>({
 ...point(.32+i*tau/5,130),label,tint:[0xff9148,0xbba7ff,0x85edff,0xffdb5b,0xcaf745][i],
 ground:[0xeda65a,0x73819b,0xc4ebfe,0x99d171,0xa2b866][i]
}));
export const links=islands.flatMap((b,i)=>[{a:{x:0,z:0},b,main:true},{a:b,b:islands[(i+1)%5]}]).map(({a,b,main})=>{
 const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
 return {x:a.x,z:a.z,ux:dx/length,uz:dz/length,a:Math.atan2(dx,-dz),length,main};
});
export function onRoad(x,z,width=3.45){
 return links.some(l=>{
   const u=x-l.x,v=z-l.z,d=u*l.ux+v*l.uz;
   return d>=(l.main?39:0)&&d<l.length&&Math.abs(u*l.uz-v*l.ux)<width;
 });
}
export function land(x,z){
 return Math.hypot(x,z)<=59||islands.some(i=>Math.hypot(x-i.x,z-i.z)<=45)||onRoad(x,z);
}
export const ramps=[],crates=[],gates=[];
for(let i=0;i<5;i++){
 const a=tau*i/5,o=islands[i];
 ramps.push(point(a,8.4),point(o.a,70),point(o.a,105),point(o.a,144));
 if(i!==0)crates.push(point(a,5));
 crates.push(point(a,17),point(o.a,53),point(o.a,89),point(o.a,117));
 gates.push({...point(o.a,79),height:7},{...point(o.a,128),height:16});
 for(let j=0;j<4;j++){
   const b=o.a+tau*j/4,c=point(b,34,o.x,o.z);
   ramps.push({...c,a:b+Math.PI/2});
   crates.push(point(b+.51,34,o.x,o.z));
 }
 const l=links[i*2+1];
 for(const d of [.38,.62])ramps.push(point(l.a,l.length*d,l.x,l.z));
 gates.push({...point(l.a,l.length/2,l.x,l.z),height:10});
}
export function fly(p,keys,dt){
 const up=keys.has('ArrowUp'),down=keys.has('ArrowDown');
 const shift=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('ShiftModifier');
 const throttle=Number(up)-Number(down);
 const thrust=keys.has('Forward')?1:shift?throttle:0;
 const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
 p.turn+=(turn-p.turn)*(1-Math.exp(-9*dt));
 p.a+=p.turn*dt*2.12;
 p.targetY=clamp(p.targetY+(shift?0:throttle)*dt*12,2,52);
 p.vy=clamp((p.targetY-p.y)*7,-15,15);p.y+=p.vy*dt;
 p.v+=(thrust*42-p.v)*(1-Math.exp(-5.5*dt));
 p.x=clamp(p.x+Math.sin(p.a)*dt*p.v,-192,192);
 p.z=clamp(p.z-Math.cos(p.a)*dt*p.v,-192,192);
}
export function stunts(p,dt,award){
 p.clock+=dt;
 if(p.flying){
   for(const [i,g] of gates.entries()){
     if(!p.rings.has(i)&&Math.hypot(p.x-g.x,p.z-g.z)<3.4&&Math.abs(p.y-g.height)<3.2){
       p.rings.add(i);award('Sky ring',300,'stamp');
     }
   }
   return;
 }
 if(p.landing)return;
 if(p.y<1.6){
   for(const [i,c] of crates.entries()){
     if(!p.collected.has(i)&&Math.hypot(c.x-p.x,c.z-p.z)<1.65){
       p.collected.add(i);p.burst={...c,t:p.clock};p.vy=7.5;p.boost=.45;
       award('TNT pop',125,'pop');break;
     }
   }
 }
 if(p.jump&&p.y<=0){
   const metres=Math.hypot(p.x-p.jump.x,p.z-p.jump.z);
   if(metres>2)award('Jump · '+Math.round(metres)+' m',Math.round(metres)*5,'stamp');
   p.jump=null;
 }
 if(p.y>0||p.jump)return;
 for(const r of ramps){
   const dx=p.x-r.x,dz=p.z-r.z;
   if(Math.abs(dx)>4||Math.abs(dz)>4)continue;
   const d=dx*Math.sin(r.a)-dz*Math.cos(r.a);
   if(Math.abs(d)>2.6||Math.abs(dx*Math.cos(r.a)+dz*Math.sin(r.a))>2.18)continue;
   const speed=p.v*Math.cos(p.a-r.a);
   p.rampY=Math.max(0,1.05+d*.42);
   if(d>=2.04&&speed>4){
     p.jump={x:p.x,z:p.z};p.vy=7.4+Math.min(speed,32)*.2;
     p.y=p.rampY;p.rampY=0;award('Takeoff',50,'jump');
   }
   return;
 }
 p.rampY=0;
}
