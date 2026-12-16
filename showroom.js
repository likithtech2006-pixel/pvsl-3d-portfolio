import * as T from './assets/vendor/three.module.js';
import {GLTFLoader} from './assets/vendor/GLTFLoader.js';
import {fleet} from './arcade.js';
import {bodyKits} from './vehicles.js';

export async function showroom(host,motion){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 const {scene:model}=await new GLTFLoader().loadAsync('assets/folio/vehicle/default.glb');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,60);
 const chassis=model.children.find(o=>/^chassis/.test(o.name));
 const source=model.children.find(o=>/^wheelContainer/.test(o.name));
 const wheels=[];
 for(const i of [0,1,2,3]){
   const wheel=source.clone();
   wheel.rotation.y=i%2?0:Math.PI;
   wheel.children.find(o=>/^wheelSuspension/.test(o.name)).scale.y=.04;
   wheel.children.find(o=>/^wheelCylinder/.test(o.name)).position.set(0,0,0);
   chassis.add(wheel);wheels.push(wheel);
 }
 const trim=new T.MeshStandardMaterial({color:0x222032,roughness:.65});
 const glow=new T.MeshBasicMaterial({color:0xffe5ab});
 chassis.traverse(o=>{
   if(/^(blinker|backLights|stopLights)/.test(o.name))o.visible=false;
   if(o.isMesh&&o.material.name.startsWith('emissive'))o.material=o.material.name.includes('Orange')?glow:new T.MeshBasicMaterial({color:0xc28eff});
 });
 const paints=fleet.map(s=>new T.MeshStandardMaterial({color:s.color,roughness:.32,metalness:.14}));
 const select=bodyKits(chassis,wheels,paints,trim,glow);
 scene.add(chassis,new T.HemisphereLight(0xfff3f4,0xffc7ec,1.82));
 const sun=new T.DirectionalLight(0xffefd9,2.18);sun.position.set(3,6,-2);scene.add(sun);
 const rim=new T.DirectionalLight(0x91eaff,3);rim.position.set(-1,2,5);scene.add(rim);
 const pad=new T.Mesh(new T.CylinderGeometry(2.34,2.41,.09,96),new T.MeshStandardMaterial({color:0x213c38}));
 pad.position.y=-.048;scene.add(pad);
 const ring=new T.Mesh(new T.TorusGeometry(2.27,.012,8,96),new T.MeshBasicMaterial({color:0xd6ff53}));
 ring.rotation.x=Math.PI/2;scene.add(ring);
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.replaceChildren(renderer.domElement);
 let angle=.76,last=0,frame,drag=null;
 function draw(t){
   frame=0;
   const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
   if(!motion.paused&&drag===null)angle+=Math.min(.05,(t-last)/1000)*.32;
   last=t;
   if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
   const d=Math.max(6.25,8.9/camera.aspect);
   camera.position.set(Math.cos(angle)*d,1+d*.41,Math.sin(angle)*d);camera.lookAt(0,.84,0);
   renderer.render(scene,camera);
   if(!motion.paused)request();
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 new ResizeObserver(request).observe(host);
 host.onpointerdown=e=>{host.setPointerCapture(e.pointerId);drag=e.clientX};
 host.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.014;drag=e.clientX;request()}};
 host.onlostpointercapture=()=>drag=null;
 return id=>{
   select(id);const spec=fleet[id];
   chassis.position.set(0,.51+.43*spec.tire,0);
   wheels.forEach((o,i)=>o.position.set((i<2?.9:-.9)*spec.length,-.51,(i%2?-.75:.75)*spec.width));
   angle=.76;request();
 };
}
