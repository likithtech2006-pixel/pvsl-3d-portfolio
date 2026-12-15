import * as T from './assets/vendor/three.module.js';

import {makeVehicles} from './vehicles.js';
import {buildDistricts} from './districts.js';
import {onRoad,worldScale as S,darkness,letters,coastRadius,outerRing} from './arcade.js';
const tau=Math.PI*2;
export const loop=outerRing,coast=coastRadius;
export const stops=['profile','rfq','shuttle','dsa','agent'].map((key,i)=>{
 const angle=tau*i/5;
 return {key,angle,x:loop*Math.sin(angle),z:-loop*Math.cos(angle),
   label:['Sai Likith','RFQ Lab','VIT Shuttle','DSA Map','AI Assistant'][i],
   tint:[0xe2fc54,0xff9060,0xffcb42,0xbf9aff,0x65e6ee][i]};
});
export function island(canvas,renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})){
 const loop=outerRing/S;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-20,20,20,-20,.1,950);

 renderer.shadowMap.enabled=true;
 // Bake the static landscape once. The car uses a separate moving contact shadow.
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFShadowMap;
 const sun=new T.DirectionalLight(0xffedce,2.35);
 sun.position.set(-260,490,245);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-380,right:380,bottom:-380,top:380,near:1,far:1150});
 sun.shadow.normalBias=.026;sun.shadow.bias=-.00015;
 const sky=new T.HemisphereLight(0xfff8ff,0x9daac3,1.77);
 scene.add(sun,sky);
 const daylight=new T.Color(0xffedce),moon=new T.Color(0x748bff),blue=new T.Color(0x749fff),warm=new T.Color(0xfff8ff);
 const water=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshStandardMaterial({color:0x259dae,roughness:.45}));
 water.rotation.x=-Math.PI/2;water.position.y=-1.41;scene.add(water);
 const ground=new T.Group();scene.add(ground);
 // Only the central site plan is authored in half-scale units.
 const campus=new T.Group();campus.scale.set(S,1,S);ground.add(campus);
 const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,32),
 cone=new T.ConeGeometry(1,1,8),stone=new T.DodecahedronGeometry(1),pole=new T.CylinderGeometry(1,1,1,10);
 const mats=new Map(),ink=0x192337,white=0xfff4d8,scarlet=0xf45135,lime=0xc5ef24,glass=0x28465c;
 function shape(parent,geo,color,x,y,z,w=1,h=1,d=1){
   if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.76,flatShading:true}));
   const o=new T.Mesh(geo,mats.get(color));
   o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
 }
 const box=(p,c,...args)=>shape(p,cube,c,...args);
 const cylinder=(p,c,x,y,z,r,h,geo=disc)=>shape(p,geo,c,x,y,z,r,h,r);
 function group(p,x,y,z){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
 function ring(p,c,x,y,z,r,w){
   const m=shape(p,new T.RingGeometry(r-w,r,112),c,x,y,z);m.rotation.x=-Math.PI/2;m.castShadow=false;return m;
 }
 let seed=311;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Shoreline terraces and the loop road
 for(const [r,y,c] of [[26.9,-1.34,0x60c7c4],[25.5,-1.26,0x9ddccd],[24.8,-1.16,0xfef2c2],[24.1,-.82,0xeab071],[23.5,-.39,0xde935a],[23.45,-.25,0x75bb65]]){
   cylinder(campus,c,0,y-.24,0,r*2.6,.5,new T.CylinderGeometry(1,1,1,112));
 }
 for(let i=0;i<1600;i++){
   const a=rnd()*tau,r=61+rnd()*210;
   box(campus,i%3?0x5fbdbd:0xb6eee2,r*Math.sin(a),-1.37,r*Math.cos(a),.25+rnd()*1.6,.03,.07+rnd()*.11).castShadow=false;
 }
 const turbines=[];
 const road=0x414c61;
 for(const [y,c,w] of [[-.19,white,5.4],[-.13,road,5]]){
   ring(campus,c,0,y,0,14+w/2,w);
   ring(campus,c,0,y,0,loop+w/2,w);
   for(const {angle} of stops){
     const lane=group(campus,0,y+.007,0);lane.rotation.y=-angle;
     box(lane,c,0,0,-loop*.5,w,.016,loop).castShadow=false;
   }
   cylinder(campus,c,0,y+.023,0,w*.87,.02);
 }
 for(let i=0;i<180;i++){
   const a=i*tau/180;
   if(Math.min(i%36,36-i%36)<3)continue;
   box(campus,white,loop*Math.sin(a),-.095,-loop*Math.cos(a),.79,.015,.105).rotation.y=-a;
 }
 for(let i=0;i<80;i++){
   const a=i*tau/80;
   if(Math.min(i%16,16-i%16)<3)continue;
   box(campus,white,14*Math.sin(a),-.095,-14*Math.cos(a),.57,.015,.09).rotation.y=-a;
 }
 ring(campus,white,0,-.077,0,3.4,.11);ring(campus,0xfacf53,0,-.076,0,3,.11);
 const rings=[],obstacles=[];
 for(const [i,s] of stops.entries()){
   const g=group(campus,0,0,0);g.rotation.y=-s.angle;
   for(let j=4;j<=11;j++)box(g,white,0,-.09,-j,.105,.015,.52);
   for(let j=-3;j<=3;j++)box(g,white,j*.5,-.09,-11.35,.31,.02,.75);
   for(let j=17;j<loop-3;j+=1.4)box(g,white,0,-.09,-j,.11,.02,.76);
   for(let j=-3;j<=3;j++)box(g,white,j*.5,-.09,-loop+2.76,.31,.02,.75);
   // Illuminated boost strips face outward from the centre.
   for(let j=0;j<3;j++)for(const sign of [-1,1]){
     box(g,s.tint,sign*.78,-.065,-20-j*1.18,1.85,.035,.39).rotation.y=-sign*.52;
   }
   const pad=group(g,0,0,-48);
   pad.scale.setScalar(1.7);pad.scale.x=pad.scale.z=1.7/S;
   const px=s.x*48/outerRing,pz=s.z*48/outerRing;
   obstacles.push([px,pz,5.45]);
   // Turn façades toward the camera, including the two southern stops.
   pad.rotation.y=s.angle+(i===2?-.45:i===3?.45:0);
   cylinder(pad,ink,0,-.11,0,3.25,.45);
   cylinder(pad,s.tint,0,.13,0,3.14,.15);
   cylinder(pad,white,0,.235,0,2.87,.10);
   ring(ground,ink,s.x,-.06,s.z,2.02,.55);
   rings.push(ring(scene,s.tint,s.x,-.04,s.z,1.85,.22));
   rings[i].material=rings[i].material.clone();
   for(const sign of [-1,1]){
     cylinder(g,ink,sign*3.2,.28,-15.45,.135,.69,pole);
     cylinder(g,s.tint,sign*3.2,.72,-15.45,.15,.2,pole);
   }
   if(i===0){
     // Campus clock tower and library
     box(pad,0xc58753,0,1.29,0,4.65,2,2.1);
     box(pad,ink,0,2.4,0,5,.25,2.5);
     for(const k of [-2,-1,1,2]){
       box(pad,glass,k*.88,1.29,1.06,.62,1.55,.09);
       box(pad,white,k,1.29,1.19,.19,2,.26);
     }
     box(pad,white,0,2.08,0,1.58,3.6,2.34);
     box(pad,ink,0,1.02,1.2,.89,1.5,.1);
     cylinder(pad,scarlet,0,4.52,0,1.53,1.43,new T.ConeGeometry(1,1,4)).rotation.y=Math.PI/4;
     for(const [r,c,z] of [[.59,ink,1.2],[.49,white,1.29]])cylinder(pad,c,0,3.12,z,r,.1).rotation.x=Math.PI/2;
     box(pad,ink,0,3.23,1.35,.07,.29,.04);
     box(pad,ink,.12,3.12,1.35,.28,.075,.04);
     cylinder(pad,ink,0,5.51,0,.04,1,pole);box(pad,lime,.39,5.83,0,.79,.36,.08);
   }else if(i===1){
     // Manufacturing hall
     box(pad,0x486998,0,1.24,0,4.28,1.91,2.68);
     for(const k of [-1,0,1]){
       box(pad,glass,k*1.39,2.29,0,1.3,.92,2.67);
       box(pad,white,k*1.39,2.72,0,1.53,.18,2.9).rotation.z=.32;
       box(pad,s.tint,k*1.39,1.13,1.35,1.08,1.55,.08);
       for(let j=0;j<4;j++)box(pad,ink,k*1.39,.58+j*.31,1.41,1.07,.045,.06);
     }
     for(const k of [-1,1])for(let j=0;j<7;j++)cylinder(pad,j%2?white:scarlet,k*1.24,2.03+j*.44,-.93,.35,.45,pole);
   }else if(i===2){
     const bus=group(pad,0,.35,0);
     box(bus,ink,0,.51,0,4.52,.51,1.87);
     box(bus,s.tint,0,1.41,0,4.8,1.78,1.99);
     box(bus,white,0,2.36,0,4.76,.16,2.01);
     box(bus,glass,-2.42,1.65,0,.07,.89,1.74);
     for(const k of [-1,1]){
       for(let j=-2;j<=2;j++)box(bus,glass,j*.9,1.68,k,.79,.86,.05);
       box(bus,white,-2.42,.89,.69*k,.11,.24,.4);
       for(const l of [-1,1])for(const [r,c,z] of [[.49,ink,.95],[.24,white,1.1]])cylinder(bus,c,l*1.48,.44,z*k,r,.18).rotation.x=Math.PI/2;
     }
   }else if(i===3){
     const nodes=[[0,4],[-1.32,2.55],[1.32,2.55],[-2,1.12],[-.6,1.12],[1.45,1.12]];
     nodes.forEach(([x,y],j)=>{
       const [u,v]=nodes[[0,0,0,1,1,2][j]];
       if(j)box(pad,ink,(x+u)/2,(y+v)/2,0,.18,Math.hypot(x-u,y-v),.18).rotation.z=Math.atan2(x-u,v-y);
       box(pad,j===0?0x7445d3:j<3?s.tint:0x9e75fa,x,y,0,.93,.93,.93).rotation.y=.48;
       if(j>2)box(pad,ink,x,.61,0,.16,.67,.16);
     });
   }else{
     box(pad,glass,0,1.05,0,2.6,1.52,1.5);
     box(pad,s.tint,0,2.98,0,3.83,2.47,2.5);
     box(pad,ink,0,3,1.25,3.29,1.62,.16);
     for(const k of [-1,1]){
       box(pad,lime,.76*k,3,1.35,.29,.74,.12);
       box(pad,white,2*k,2.93,0,.46,1.22,1.31);
     }
     cylinder(pad,ink,0,4.65,0,.072,.94,pole);shape(pad,stone,scarlet,0,5.12,0,.32,.32,.32);
   }
   for(const sign of [-1,1]){
     const lamp=group(g,sign*3.12,0,-9.7);
     cylinder(lamp,ink,0,.89,0,.063,2.4,pole);box(lamp,ink,-sign*.27,2.08,0,.67,.12,.15);
     box(lamp,white,-sign*.5,2,0,.48,.13,.27);
   }
 }
 // Five working districts between the roads. Keep the approaches clear.
 function reserve(x,z,r){
   obstacles.push([x,z,r]);
   const g=group(campus,x,-.23,z);g.scale.set(1/S,1,1/S);return g;
 }
 function home(x,z,facade,roof,height){
   const h=reserve(x,z,2.9);
   box(h,facade,0,height/2,0,4.3,height,3.4);
   for(const side of [-1,1]){
     box(h,roof,side*1.19,height+.52,0,2.76,.25,3.94).rotation.z=-side*.47;
     for(let j=1.32;j<height;j+=2.18){
       box(h,ink,side*1.25,j,1.72,.97,1.19,.12);
       box(h,0x88d3e0,side*1.25,j+.06,1.8,.75,.87,.08);
     }
   }
   box(h,ink,0,.94,1.71,.93,1.91,.12);
   box(h,white,-1.38,height+.84,-.88,.43,1.35,.57);
 }
 for(let i=0;i<5;i++){
   const a=tau*(i+.5)/5;
   const pt=(r,d=0)=>[r*Math.sin(a)+d*Math.cos(a),-r*Math.cos(a)+d*Math.sin(a)];
   if(i===0){
     // University courtyards
     for(let j=-1;j<=1;j++)for(const r of [22,32])home(...pt(r,j*6.75),white,0xda6140,3.4+(j===0?2.2:0));
   }else if(i===1){
     // Coastal wind farm
     for(const [r,d] of [[24,-7],[28,0],[31,8]]){
       const [x,z]=pt(r,d),mill=reserve(x,z,1.22);
       cylinder(mill,white,0,4.2,0,.38,8.5,pole);
       cylinder(mill,ink,0,.44,0,1,.83,pole);
       const hub=group(scene,x*S,8,z*S+.43);turbines.push(hub);
       for(let j=0;j<3;j++){
         const blade=group(hub,0,0,0);blade.rotation.z=tau*j/3;
         box(blade,white,0,2.2,0,.41,4.38,.18);
         box(blade,scarlet,0,4.23,0,.42,.38,.19);
       }
       shape(hub,stone,0x43789a,0,0,.17,.72,.72,.71);
     }
   }else if(i===2){
     // Miniature station and striped platforms
     for(let j=0;j<3;j++)home(-8+j*8,30,[0xffcb54,0x70b5ca,0xe9815e][j],ink,3.7);
     const train=reserve(0,23,3.65);
     for(let j=-1;j<=1;j++){
       box(train,j?0xe77741:0xffbf2a,j*5.35,1.32,0,5.23,2.31,2);
       box(train,white,j*5.35,2.56,0,5.26,.26,2.15);
       for(let k=-2;k<=2;k++)box(train,glass,j*5.35+k,1.75,1,.71,.83,.1);
       if(j)obstacles.push([j*5.35/S,23,2.6]);
     }
   }else if(i===3){
     for(let j=0;j<5;j++){
       const [x,z]=pt(22+rnd()*10,rnd()*18-9),r=2+rnd()*3,height=r*(1.4+rnd());
       if(obstacles.some(([a,b,d])=>Math.hypot(x-a,z-b)*S<d+r+5))continue;
       const mountain=reserve(x,z,r*.8);
       cylinder(mountain,0x708895,0,height/2,0,r,height,cone);
       cylinder(mountain,white,0,height*.87,0,r*.31,height*.31,cone);
     }
   }else{
     for(let j=-1;j<=1;j++){
       const [x,z]=pt(29,j*6.2);
       const tower=reserve(x,z,2.65),height=j===0?11:6;
       box(tower,glass,0,height*.5,0,3.8,height,3.8);
       for(let k=1;k<=height;k++)box(tower,k%3?0x6fcae4:white,0,k,0,3.97,.16,3.97);
       box(tower,ink,0,height+.35,0,2.3,.53,1.52);
     }
   }
   // Coastal navigation beacons
   const beacon=reserve(...pt(56),2.35);
   for(let j=0;j<5;j++)cylinder(beacon,j%2?scarlet:white,0,.8+1.6*j,0,1.83-j*.17,1.61,pole);
   cylinder(beacon,ink,0,8,0,1.62,.35,pole);
   cylinder(beacon,0xffd453,0,8.81,0,.93,1.39,pole);
   cylinder(beacon,scarlet,0,10,0,1.43,1.23,cone);
 }
 // Illustrated project signs use each project’s own figures and stack.
 const signData=[
   ['SAI LIKITH','VIT VELLORE','CSE  /  INFO SECURITY','8.9 CGPA'],
   ['RFQ LAB','SUPPLIER ANALYSIS','REACT  /  NODE.JS','1,447 TESTS'],
   ['VIT SHUTTLE','CAMPUS TRANSIT','FLUTTER  /  FIREBASE','LIVE ETA'],
   ['DSA MAP','PREREQUISITES','JAVASCRIPT  /  JSON','LEARNING PATHS'],
   ['CAMPUS AI','COLLEGE ASSISTANT','LANGCHAIN  /  OLLAMA','5 TOOLS']
 ];
 for(const [i,s] of stops.entries()){
   const x=48*Math.sin(s.angle-.205),z=-48*Math.cos(s.angle-.205);
   const sign=reserve(x,z,4.1);
   for(const k of [-1,1])box(sign,ink,k*2.23,1.6,0,.29,3.4,.29);
   const frame=group(sign,0,3.65,0);frame.rotation.x=-.57;
   box(frame,ink,0,0,0,8.05,4.42,.34);
   const [title,sub,tech,stat]=signData[i];
   if(typeof document==='undefined')continue;
   const panel=document.createElement('canvas');panel.width=800;panel.height=430;
   const c=panel.getContext('2d'),color='#'+s.tint.toString(16);
   c.fillStyle='#132824';c.fillRect(0,0,800,430);
   c.fillStyle=color;c.fillRect(0,0,800,14);c.font='bold 33px monospace';c.fillText('0'+(i+1)+'  /  '+sub,38,81);
   c.fillStyle='white';c.font='900 95px Arial';c.fillText(title,32,193,730);
   c.font='bold 38px monospace';c.fillText(tech,38,262);
   c.fillStyle=color;c.fillRect(0,311,800,119);c.fillStyle='#10221c';c.font='900 58px Arial';c.fillText(stat,35,391,720);
   const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
   const front=new T.Mesh(new T.PlaneGeometry(7.89,4.26),new T.MeshBasicMaterial({map}));
   front.position.z=.18;frame.add(front);
 }
 // Keep the five approach roads and the coastal loop clear.
 for(let i=0;i<740;i++){
   const a=rnd()*tau,r=i<445?19+rnd()*16:45+rnd()*14;
   if(r*Math.abs(Math.sin(a%(tau/5)))<4.5||r*Math.abs(Math.sin(a%(tau/5)-tau/5))<4.5)continue;
   const x=Math.sin(a)*r,z=Math.cos(a)*-r;
   if(onRoad(x*S,z*S,10))continue;
   if(obstacles.some(([u,v,d])=>Math.hypot(u-x,v-z)*S<d+6.5))continue;
   const tree=group(campus,x,-.24,z),k=.58+rnd()*(r>18?1.15:.59);
   if(i%4===0){shape(tree,stone,0x91a99e,0,.13,0,k*.8,k*.52,k*.65);continue}
   obstacles.push([x,z,.47*k]);
   cylinder(tree,0x885139,0,.59,0,.16,1.26,pole);
   if(i%3){
     for(let j=0;j<3;j++)cylinder(tree,[0x167566,0x1c8e67,0x4ab363][j],0,1.31+j*.56,0,1.07-j*.18,1.63,cone);
   }else shape(tree,stone,i%2?0xffa23c:0xf57946,0,1.8,0,1,1.24,1);
   tree.scale.set(k/S,k,k/S);
 }
 for(const o of obstacles){o[0]*=S;o[1]*=S}
 const kit={scene,ground,group,shape,box,cylinder,ring,stone,cone,pole,ink,white,glass,scarlet,obstacles,rnd};
 const pickups=buildDistricts(kit);
 // Batch static pieces by geometry and colour.
 scene.updateMatrixWorld(true);
 const batches=new Map();
 ground.traverse(o=>{
   if(!o.isMesh)return;
   const key=o.geometry.uuid+o.material.uuid+o.castShadow;
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push(o);
 });
 for(const meshes of batches.values()){
   const first=meshes[0],batch=new T.InstancedMesh(first.geometry,first.material,meshes.length);
   batch.castShadow=first.castShadow;batch.receiveShadow=true;
   meshes.forEach((m,j)=>batch.setMatrixAt(j,m.matrixWorld));scene.add(batch);
 }
 scene.remove(ground);
 const animateCar=makeVehicles(kit);
 const blocks=buildSign(kit);
 const beams=[-1,1].map(side=>{
   const light=new T.SpotLight(0xffedac,0,26,.39,.65,1.25);
   scene.add(light,light.target);return {light,side};
 });
 const nightMaterials=[0xffd453,0x51dbf5,0xff8ebd,0x6fcae4,0x88d3e0,0xffc852,0xffea73].map(c=>mats.get(c)).filter(Boolean);
 const wake=Array.from({length:12},()=>{const m=ring(scene,0xafefff,0,-1.38,0,1,.1);m.visible=false;return m});
 const studio=new T.Scene();
 const keyLight=new T.DirectionalLight(0xfff3e5,2.55);keyLight.position.set(3,6,5);
 studio.add(keyLight,new T.HemisphereLight(0xffffff,0xa8bec2,1.87));
 cylinder(studio,0x244139,0,-.2,0,3.48,.23);
 ring(studio,0xd5fc52,0,-.077,0,3.33,.039);
 cylinder(studio,0x12251f,0,-.068,0,1.46,.01).scale.z=1.4;
 for(const rotor of turbines)rotor.traverse(obj=>{obj.castShadow=false});
 const shade=cylinder(scene,0x283240,0,-.048,0,1,.015);shade.scale.z=1.54;shade.castShadow=false;
 const trail=Array.from({length:18},()=>shape(scene,stone,white,0,-8,0));
 let w=0,h=0;
 function size(width,height){
   w=width;h=height;renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.65));renderer.setSize(w,h,false);
 }
 function draw(p,time,mode,motion){
   const showroom=mode==='garage';
   const car=animateCar(p,time,showroom,motion);
   car.scale.setScalar(showroom?1:1+Math.min(1.3,p.y*.029));
   const root=showroom?studio:scene;
   if(car.parent!==root)root.add(car);
   if(showroom){
     const span=Math.max(5.8,8.2*h/w);
     camera.top=span/2;camera.bottom=-camera.top;camera.right=span*w/h/2;camera.left=-camera.right;
     camera.position.set(0,5.6,11);camera.lookAt(0,.95,0);camera.updateProjectionMatrix();
     renderer.render(studio,camera);return;
   }
   pickups(p,motion);
   const night=mode==='preview'?0:darkness(p.clock);
   sun.color.copy(daylight).lerp(moon,night);sun.intensity=2.35-1.59*night;
   sky.color.copy(warm).lerp(blue,night);sky.intensity=1.77-1.11*night;
   for(const mat of nightMaterials){mat.emissive.copy(mat.color);mat.emissiveIntensity=night*.94}
   for(const {light,side} of beams){
     light.intensity=night*135;
     const u=Math.sin(p.a),v=Math.cos(p.a);
     light.position.set(p.x+u*1.9+side*v*.68,1.2+p.y+(p.sink||0),p.z-v*1.9+side*u*.68);
     light.target.position.set(p.x+u*10+side*v*1.4,-.9,p.z-v*10+side*u*1.4);
   }
   blocks.forEach((g,i)=>{
     const b=p.letters[i]||letters[i];
     g.position.set(b.x,(b.y||0)+.24*Math.abs(Math.sin(b.tilt||0)),b.z);
     g.rotation.set(b.tilt||0,b.yaw||0,0,'YXZ');
   });
   wake.forEach((m,i)=>{
     const age=(p.clock*1.4+i/12)%1,side=i%2?1:-1;
     m.visible=!!p.wet&&p.y<.1&&motion;
     m.position.set(p.x-Math.sin(p.a)*p.v*age*.6+side*Math.cos(p.a)*(1+age*2),-1.37,p.z+Math.cos(p.a)*p.v*age*.6+side*Math.sin(p.a)*(1+age*2));
     m.scale.setScalar(.28+age*.95);
   });
   const preview=mode==='preview',overview=mode!=='drive',ratio=w/h;
   const span=preview?Math.max(310,411/ratio)*S:overview?Math.max(366,414/ratio)*S:Math.max(38,32/ratio)+(motion?Math.abs(p.v)*.21:0)+p.y*1.37;
   const yaw=preview?.58+(motion?Math.sin(time*.24)*.24:0):0;
   const kick=p.burst&&motion&&!overview?Math.max(0,1-(p.clock-p.burst.t)*2.9)**2:0;
   const ahead=motion?p.v*.18:0;
   const x=overview?0:p.x+Math.sin(p.a)*ahead+kick*Math.sin(time*82)*.46,z=overview?0:p.z-Math.cos(p.a)*ahead+kick*Math.cos(time*66)*.38;
   camera.top=span/2;camera.bottom=-camera.top;camera.right=span*ratio/2;camera.left=-camera.right;
   camera.updateProjectionMatrix();
   const height=overview?0:p.y*.85;
   camera.position.set(x+Math.sin(yaw)*310,height+(overview&&!preview?447:307),z+Math.cos(yaw)*310);camera.lookAt(x,height,z);
   shade.visible=!p.wet;shade.scale.set(1.18,1,1.82);
   shade.position.set(p.x,-.047,p.z);shade.rotation.y=-p.a;
   rings.forEach((m,i)=>{
     const found=p.visited.has(i);
     m.material.color.setHex(found?0x65ff95:stops[i].tint);
     m.scale.setScalar(motion&&!found?.99+.07*Math.sin(time*3):1);
   });
   trail.forEach((o,i)=>{
     const t=(time*1.6+i/trail.length)%1;
     o.visible=motion&&Math.abs(p.v)>4&&p.y<.12&&!preview;
     if(o.visible){
       o.position.set(p.x-Math.sin(p.a)*p.v*t*.55+Math.cos(p.a)*(i%2?.72:-.72),(p.sink||0)+.12+t*.44,p.z+Math.cos(p.a)*p.v*t*.55+Math.sin(p.a)*(i%2?.72:-.72));
       o.scale.setScalar(.15*(1-t));
     }
   });
   if(motion)for(const rotor of turbines)rotor.rotation.z=time*.95;
   renderer.render(scene,camera);
 }
 function screen(x,z){
   const v=new T.Vector3(x,0,z).project(camera);
   return [(v.x+1)*w*.5,(1-v.y)*h*.5];
 }
 return {draw,size,screen,obstacles};
}

// Bevelled stencil letters, each with its own pivot at the base.
function buildSign({scene,group}){
 const font={P:[30,17,17,30,16,16,16],V:[17,17,17,17,17,10,4],S:[15,16,16,14,1,1,30],
 A:[14,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],
 K:[17,18,20,24,20,18,17],T:[31,4,4,4,4,4,4],H:[17,17,17,31,17,17,17]};
 const face=new T.MeshStandardMaterial({color:0xfaffdc,roughness:.39});
 const side=new T.MeshStandardMaterial({color:0x145465,roughness:.55});
 const lime=new T.MeshStandardMaterial({color:0xd5ff39,roughness:.28});
 const geometry=new T.BoxGeometry(.353,.38,.48);
 return letters.map(({char,x,z},i)=>{
   const pivot=group(scene,x,0,z);
   const material=[side,side,side,side,i<2?lime:face,side];
   const pixels=new T.InstancedMesh(geometry,material,35);
   let count=0;pivot.add(pixels);
   font[char].forEach((row,j)=>{
     for(let k=0;k<5;k++)if(row&(16>>k)){
       pixels.setMatrixAt(count++,new T.Matrix4().makeTranslation((k-2)*.35,(6.5-j)*.375,0));
     }
   });
   pixels.count=count;return pivot;
 });
}
