import {fleet,darkness} from './arcade.js';

// All models use the same axle convention. Forward points along negative Z.
export function makeVehicles({scene,group,box,cylinder,ink,white,glass,scarlet}){
 const car=group(scene,0,0,0),pivot=group(car,0,0,0);
 const models=fleet.map(({id,color,radius:r})=>{
   const model=group(pivot,0,-1,0),wheels=[],lamps=[];
   const tall=[0,3,7].includes(id),pickup=id===3||id===7,van=id===5,open=id===4||id===6;
   const base=group(model,0,r-.06+(tall?.22:0),0);
   const w=tall?2.05:van?1.94:1.67,len=tall||van?3.64:id===4?3.92:id===1?2.78:3.31;
   box(base,ink,0,-.02,0,open?1.03:w-.12,.26,len-.06);
   box(base,color,0,.25,0,open?.94:w,id===2?.31:.49,len);
   const cabZ=pickup?-.44:van?0:.18;
   const roof=van?1.98:tall?1.53:id===2?.99:1.23;
   const cabL=pickup?1.54:van?3.52:id===0?2.31:1.62;
   if(!open){
     box(base,glass,0,(.43+roof)/2,cabZ,w-.19,roof-.41,cabL);
     box(base,id===0?ink:van?white:color,0,roof,cabZ,w-.09,.14,cabL+.03);
     for(const s of [-1,1]){
       for(const offset of [-.48,.07,.48])box(base,color,s*(w/2-.076),(roof+.43)/2,cabZ+offset*cabL,.08,roof-.4,.089);
       box(base,ink,s*w*.53,.7,cabZ-cabL*.41,.25,.2,.17);
     }
     if(id===2||id===1){
       box(base,glass,0,.68,-.78,w-.16,.09,.89).rotation.x=-.78;
       for(const s of [-1,1]){
         box(base,ink,.52*s,.74,len/2-.12,.09,.48,.12);
         box(base,ink,.14*s,roof+.081,cabZ,.135,.021,cabL);
       }
       box(base,ink,0,1,len/2-.15,w+.26,.11,.39);
     }
     if(pickup){
       box(base,ink,0,.52,1.08,w-.25,.1,1.18);
       box(base,color,0,.7,1.74,w,.45,.12);
       for(const s of [-1,1])box(base,color,s*.97,.7,1.09,.12,.45,1.34);
     }
     if(id===0||van){
       for(const s of [-1,1])box(base,ink,s*.72,roof+.18,.22,.094,.14,1.91);
       for(let k=-2;k<=2;k++)box(base,ink,0,roof+.22,k*.4+.21,1.6,.12,.12);
       if(van){
         box(base,white,0,1.28,1.3,w-.17,1.31,.73);
         box(base,scarlet,0,roof+.32,.21,.6,.19,2.98);
       }else{
         for(let k=-2;k<=2;k++)box(base,0xffea88,k*.29,roof+.26,-.7,.22,.22,.19);
         cylinder(base,ink,0,.8,1.87,.56,.31).rotation.x=Math.PI/2;
         cylinder(base,color,0,.8,2.04,.29,.05).rotation.x=Math.PI/2;
         for(let k=-3;k<=3;k++)box(base,ink,k*.145,.29,-1.83,.087,.38,.05);
       }
     }
   }else{
     box(base,ink,0,.63,.33,.82,.46,.86);
     cylinder(base,white,0,.87,.26,.32,.27);
     box(base,glass,0,.91,-.015,.49,.135,.16);
     if(id===4){
       box(base,ink,0,.02,-1.95,2.16,.11,.46);
       box(base,color,0,.75,1.72,2.07,.12,.5);
       for(const s of [-1,1]){
         box(base,color,.66*s,.25,.35,.53,.51,1.47);
         box(base,ink,.85*s,.52,1.75,.08,.68,.57);
       }
     }else{
       for(const s of [-1,1]){
         for(const b of [-1,1])box(base,ink,s*.55,.87,b*.56,.11,1.2,.12).rotation.x=b*-.32;
         box(base,color,s*.55,1.43,0,.15,.1,1.15);
       }
       box(base,ink,0,1.43,0,1.12,.1,.17);
     }
   }
   for(const s of [-1,1]){
     const head=box(base,white,s*(open?.28:w*.36),.29,-len/2-.033,open?.2:.37,.19,.08);
     const tail=box(base,scarlet,s*(open?.28:w*.36),.27,len/2+.033,open?.2:.4,.19,.08);
     for(const lamp of [head,tail]){
       lamp.material=lamp.material.clone();lamp.material.emissive.copy(lamp.material.color);lamps.push(lamp);
     }
     for(const q of [-1,1]){
       const track=id===7?1.32:open?1.02:w*.49;
       const axle=group(model,s*track,r-.065,q*len*.319);
       const wheel=group(axle,0,0,0);wheels.push({wheel,axle,front:q<0});
       const depth=r*.85;
       cylinder(wheel,0x161e28,0,0,0,r,depth).rotation.z=Math.PI/2;
       cylinder(wheel,white,s*depth*.51,0,0,r*.55,.05).rotation.z=Math.PI/2;
       cylinder(wheel,ink,s*depth*.6,0,0,r*.33,.06).rotation.z=Math.PI/2;
       box(wheel,color,s*depth*.7,0,0,.04,r*.81,r*.14);
       if(tall||id===6)for(let t=0;t<10;t++){
         const a=t*Math.PI/5;
         box(wheel,ink,0,r*Math.cos(a),r*Math.sin(a),depth+.045,.098,r*.32).rotation.x=a;
       }
     }
   }
   return {model,wheels,r,lamps};
 });
 const wings=group(pivot,0,-.47,0);
 for(const s of [-1,1]){
   box(wings,ink,1.63*s,0,0,2.04,.135,.8).rotation.y=-s*.42;
   box(wings,0x52eaff,s*2.51,.1,.4,.2,.35,1.2);
   box(wings,white,s*2.51,.1,1.11,.13,.15,.5);
 }
 car.traverse(o=>o.castShadow=false);
 let last=0;
 return function animate(p,time,showroom,motion){
   const index=p.vehicle??0;
   car.position.set(p.x,p.y+(p.rampY||0)+(p.sink||0)+(p.bob||0),p.z);car.rotation.y=-p.a;
   pivot.position.y=1+(p.recover?.35:0);
   for(const lamp of models[index].lamps)lamp.material.emissiveIntensity=showroom?0:darkness(p.clock)*2.6;
   pivot.rotation.set(p.flying?p.vy*.015:p.rampY?.31:p.y>0?p.vy*.022:(p.pitch||0),0,(p.roll||0)-p.turn*(p.flying?.32:p.v*.009));
   wings.visible=!!p.flying;
   models.forEach(({model},i)=>model.visible=index===i);
   const {wheels,r}=models[index];
   for(const {wheel,axle,front} of wheels){
     if(motion)wheel.rotation.x-=p.v*Math.min(.08,time-last)/r;
     if(front)axle.rotation.y=-p.turn*.35;
   }
   last=time;
   if(showroom){car.position.set(0,0,0);car.rotation.y=2.48+(motion?.45*Math.sin(time*.73):0);pivot.position.y=1;pivot.rotation.set(0,0,0);wings.visible=false}
   return car;
 };
}
