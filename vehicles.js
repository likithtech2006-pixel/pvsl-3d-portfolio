import * as T from './assets/vendor/three.module.js';
import {fleet} from './arcade.js';

// Work on the actual chassis instead of layering a second car over its wheels.
// Material arguments come from the game's palette in play and the GLB in the showroom.
export function bodyKits(chassis,wheels,paints,trim,lamp){
 const shell=chassis.children.filter(child=>!wheels.includes(child));
 const parts=shell.map(o=>({o,scale:o.scale.clone(),pos:o.position.clone()}));
 const kits=[];
 let current=-1;
 function build(spec){
   const group=new T.Group(),paint=paints[spec.id];
   function bar(m,x,y,z,l,h,w,angle=0){
     const mesh=new T.Mesh(new T.BoxGeometry(l,h,w),m);
     mesh.position.set(x,y,z);mesh.rotation.z=angle;
     mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
   }
   const roof=.72*spec.height;
   function rack(){
     for(const z of [-.42,.42])bar(trim,-.17,roof+.05,z,1.24,.06,.06);
     for(let i=-2;i<=2;i++)bar(trim,i*.24-.17,roof+.09,0,.055,.045,.98);
   }
   function wing(x,y,width){
     for(const z of [-.48,.48])bar(trim,x,y-.17,z,.08,.36,.06);
     bar(trim,x,y,0,.31,.065,width,-.13);
     for(const z of [-1,1])bar(paint,x,y,z*width/2,.4,.19,.046);
   }
   switch(spec.id){
     case 0:
       rack();
       bar(trim,-.27,roof+.21,0,.78,.23,.73);
       for(const z of [-.24,.24])bar(paint,-.27,roof+.212,z,.8,.243,.065);
       for(let j=-2;j<=2;j++)bar(lamp,.44,roof+.16,j*.18,.084,.114,.13);
       break;
     case 1:
       wing(-1,.57,1.47);
       bar(trim,.02,roof,0,.32,.13,.37,.17);
       for(const z of [-.7,.7])bar(paint,0,-.38,z,1.35,.09,.11);
       break;
     case 2:
       wing(-1.35,.43,1.65);
       bar(trim,1.51,-.31,0,.49,.06,1.82);
       for(let i=0;i<4;i++)bar(trim,-.76-.11*i,.42-.035*i,0,.07,.04,.91,-.25);
       break;
     case 3:
       bar(trim,-1.1,.08,0,.99,.15,1.33);
       for(const z of [-.66,.66])bar(paint,-1.08,.2,z,1.03,.28,.11);
       bar(paint,-1.56,.21,0,.09,.31,1.31);
       for(let j=-3;j<=3;j++)bar(trim,-1.13,.18,j*.15,.79,.055,.08);
       break;
     case 4:
       wing(-1.43,.39,1.93);
       bar(trim,1.64,-.37,0,.47,.07,2.03);
       for(const z of [-1,1])bar(paint,1.62,-.28,z,.54,.21,.06);
       bar(paint,.87,.15,0,1.62,.12,.33,-.11);
       break;
     case 5:
       bar(paint,-.36,.47,0,2.06,1.19,1.36);
       bar(trim,-.36,1.085,0,2.09,.055,1.4);
       for(const z of [-.69,.69]){
         for(let i=0;i<3;i++)bar(trim,-1.02+i*.65,.71,z,.54,.44,.032);
         bar(trim,-.36,.23,z,2.07,.1,.032);
       }
       bar(trim,.68,.68,0,.06,.55,1.26,.09);
       bar(trim,-1.4,.69,0,.06,.44,1.1);
       break;
     case 6:
       for(const z of [-.52,.52]){
         bar(trim,0,.55,z,1.26,.075,.075);
         for(const i of [-1,1])bar(trim,i*.75,.31,z,.078,.65,.08,i*.52);
       }
       wing(-1.07,.66,1.32);break;
     case 7:
       rack();
       for(const z of [-.69,.69]){
         bar(trim,-.66,.47,z,.11,.99,.11);
         bar(paint,-.66,.91,z,.14,.09,.14);
         bar(trim,0,-.49,z,1.66,.15,.17);
       }
       for(let i=-2;i<=2;i++)bar(lamp,1.56,.01,i*.19,.085,.16,.14);
   }
   chassis.add(group);return group;
 }
 return id=>{
   if(current===id)return;
   if(kits[current])kits[current].visible=false;
   current=id;
   const spec=fleet[id];
   for(const {o,scale,pos} of parts){
     const h=spec.height,l=spec.length,w=spec.width;
     o.scale.copy(scale).multiply(new T.Vector3(l,h,w));
     o.position.set(pos.x*l,pos.y*h,pos.z*w);
     if(/^bodyPainted/.test(o.name))o.material=paints[id];
     if(o.isMesh&&/^(common|bodyPainted|headlights)/.test(o.name)){
       // Shorten the cab over the pickup bed and taper the coupe's windshield.
       o.userData.stock??=o.geometry;
       o.geometry=o.userData.stock;
       if([2,3,4,6].includes(id)){
         o.userData.shells??={};
         if(!o.userData.shells[id]){
           const geo=o.geometry.clone(),p=geo.attributes.position;
           for(let j=0;j<p.count;j++){
             const x=p.getX(j),y=p.getY(j),high=T.MathUtils.smoothstep(y,.23,.61);
             if(id===3&&x<0)p.setX(j,x*(1-.65*high));
             if(id!==3){p.setZ(j,p.getZ(j)*(1-high*(id===4?.5:.17)));p.setX(j,x-high*.1)}
           }
           geo.computeVertexNormals();geo.computeBoundingSphere();o.userData.shells[id]=geo;
         }
         o.geometry=o.userData.shells[id];
       }
     }
   }
   for(const wheel of wheels){
     wheel.scale.setScalar(spec.tire);
     wheel.traverse(o=>{if(/^wheelPainted/.test(o.name))o.material=paints[id]});
   }
   (kits[id]??=build(spec)).visible=true;
 };
}
