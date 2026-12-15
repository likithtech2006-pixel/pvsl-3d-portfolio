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
// World units are metres. Keep car, jump and pickup sizes independent of road scale.
export const worldScale=2, coastRadius=121, districtRadius=93, limit=380;
export const innerRing=28, outerRing=80, circuit=68, bridgeWidth=14;
export const letters=[...'PV SAI LIKITH'].flatMap((char,i)=>char===' '?[]:[{char,x:(i-6)*2.12,z:-10}]);
export function darkness(t){
 const u=t%150;
 const v=clamp(Math.min((u-50)/20,(135-u)/20));
 return v*v*(3-2*v);
}
const tau=2*Math.PI;
export const point=(a,r,x=0,z=0)=>({x:x+Math.sin(a)*r,z:z-Math.cos(a)*r,a});
export const islands=['Sunset Mesa','Neon City','Glacier Run','Palm Bay','Turbo Park'].map((label,i)=>({
 ...point(.32+i*tau/5,260),label,tint:[0xff9148,0xbba7ff,0x85edff,0xffdb5b,0xcaf745][i],
 ground:[0xeda65a,0x73819b,0xc4ebfe,0x99d171,0xa2b866][i]
}));
export const links=islands.flatMap((b,i)=>[{a:{x:0,z:0},b,main:true},{a:b,b:islands[(i+1)%5]}]).map(({a,b,main})=>{
 const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
 return {x:a.x,z:a.z,ux:dx/length,uz:dz/length,a:Math.atan2(dx,-dz),length,main};
});
export function onRoad(x,z,width=bridgeWidth/2){
 return links.some(l=>{
   const u=x-l.x,v=z-l.z,d=u*l.ux+v*l.uz;
   return d>=(l.main?outerRing:0)&&d<l.length&&Math.abs(u*l.uz-v*l.ux)<width;
 });
}
export function land(x,z){
 return Math.hypot(x,z)<=coastRadius||islands.some(i=>Math.hypot(x-i.x,z-i.z)<=districtRadius)||onRoad(x,z);
}
export const ramps=[],crates=[],gates=[];
for(let i=0;i<5;i++){
 const a=tau*i/5,o=islands[i];
 ramps.push(point(a,34),point(o.a,142),point(o.a,210),point(o.a,288));
 if(i!==0)crates.push(point(a,15));
 crates.push(point(a+.082,56),point(o.a,106),point(o.a,184),point(o.a,236));
 gates.push({...point(o.a,162),height:7},{...point(o.a,254),height:16});
 for(let j=0;j<4;j++){
   const b=o.a+tau*j/4,c=point(b,circuit,o.x,o.z);
   ramps.push({...c,a:b+Math.PI/2});
   crates.push(point(b+.51,circuit,o.x,o.z));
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
 p.x=clamp(p.x+Math.sin(p.a)*dt*p.v,-limit,limit);
 p.z=clamp(p.z-Math.cos(p.a)*dt*p.v,-limit,limit);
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
       p.collected.add(i);p.burst={...c,t:p.clock};p.vy=13+Math.min(3,Math.abs(p.v)*.11);p.boost=.65;
       p.v+=p.v<0?-5:5;p.slip+=p.x<c.x?-4:4;
       p.y=Math.max(.08,p.y);p.rampY=0;
       launchRoll(p,Math.sign(p.slip)||1,true);
       award('TNT blast',125,'blast');break;
     }
   }
 }
 if(p.jump&&p.y<=0){
   const metres=Math.hypot(p.x-p.jump.x,p.z-p.jump.z);
   if(metres>2)award('Jump · '+Math.round(metres)+' m',Math.round(metres)*5,'stamp');
   p.jump=null;
 }
 if(p.y>0||p.jump||p.recover>0)return;
 for(const r of ramps){
   const dx=p.x-r.x,dz=p.z-r.z;
   if(Math.abs(dx)>4||Math.abs(dz)>4)continue;
   const d=dx*Math.sin(r.a)-dz*Math.cos(r.a);
   if(Math.abs(d)>2.6||Math.abs(dx*Math.cos(r.a)+dz*Math.sin(r.a))>2.18)continue;
   const speed=p.v*Math.cos(p.a-r.a);
   p.rampY=Math.max(0,1.05+d*.42);
   if(d>=2.04&&speed>4){
     p.jump={x:p.x,z:p.z};p.vy=7.4+Math.min(speed,32)*.2;
     p.y=p.rampY;p.rampY=0;if(speed>13)launchRoll(p,p.turn<0?-1:1,false);award('Takeoff',50,'jump');
   }
   return;
 }
 p.rampY=0;
}

// Angular velocity is set at takeoff. An incomplete roll can land on the roof.
export function launchRoll(p,direction,blast){
 const duration=(p.vy+Math.sqrt(p.vy**2+40*p.y))/20;
 p.spin=direction*(blast||Math.abs(p.turn)>.72?Math.PI*1.21:tau)/duration;
 p.roll=0;p.recover=0;
}
export function attitude(p,dt,cue){
 if(p.recover>0){
   p.recover=Math.max(0,p.recover-dt);
   if(p.recover===0){p.roll=0;p.vy=5.6;p.y=.04;cue('pop')}
   return;
 }
 if(p.spin){
   p.roll+=p.spin*dt;
   if(p.y<=0&&p.vy<=0){
     p.spin=0;
     if(Math.cos(p.roll)<-.2){
       p.recover=.64;p.roll=Math.PI;p.v*=.22;p.slip=0;p.boost=0;cue('bump');
     }else{p.roll=0;cue('land')}
   }
 }
}
export function topple(p,dt,award){
 for(const [i,letter] of letters.entries()){
   let body=p.letters[i];
   if(!body){
     if(p.y>2.4||p.flying||p.landing||Math.abs(p.v)<1||Math.hypot(p.x-letter.x,p.z-letter.z)>2.15)continue;
     const force=clamp(Math.abs(p.v)*.66,4,16),sign=Math.sign(p.v);
     body=p.letters[i]={...letter,y:0,vx:Math.sin(p.a)*sign*force+(letter.x-p.x)*1.9,
       vz:-Math.cos(p.a)*sign*force,vy:force*.44,tilt:0,yaw:0,spin:(letter.x-p.x)*1.6,age:0,
       direction:Math.sign(p.z-letter.z)||1};
     award('Letter '+letter.char,25,'clack');
   }
   if(body.age>2.6)continue;
   body.age+=dt;body.x+=body.vx*dt;body.z+=body.vz*dt;
   body.y+=body.vy*dt;body.vy-=19*dt;
   if(body.y<0){body.y=0;body.vy=Math.abs(body.vy)>.8?-body.vy*.31:0}
   const friction=Math.exp(-(body.y>0?.85:5)*dt);
   body.vx*=friction;body.vz*=friction;body.spin*=friction;
   body.yaw+=body.spin*dt;
   body.tilt=-body.direction*Math.min(1,body.age*2.2)*Math.PI/2;
 }
}
