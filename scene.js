import * as THREE from './assets/vendor/three.module.js';

// Local, self-contained WebGL scenes: no runtime CDN or external model requests.
function studioEnvironment(renderer) {
  const faces = Array.from({length:6}, (_, i) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0,0,256,256);
    gradient.addColorStop(0, i === 2 ? '#f4f7e8' : '#273b2c');
    gradient.addColorStop(.42,'#758775'); gradient.addColorStop(.48,'#eff5df');
    gradient.addColorStop(.58,'#b5c2a8'); gradient.addColorStop(.72,'#1c2c20'); gradient.addColorStop(1,'#0b160f');
    ctx.fillStyle=gradient; ctx.fillRect(0,0,256,256);
    ctx.fillStyle='#f6f9ef';ctx.fillRect(25,12,22,220);ctx.fillRect(172,35,54,170);
    return canvas;
  });
  const texture = new THREE.CubeTexture(faces); texture.needsUpdate=true;
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromCubemap(texture);
  texture.dispose(); generator.dispose();
  return target;
}

import {clamp, smooth, projectKeys, forms, milestones} from './experience-model.js';
import {buildHardware} from './hardware.js';
import {particleField} from './particles.js';
const V=(...args)=>new THREE.Vector3(...args),tau=Math.PI*2;
function child(parent,node,x=0,y=0,z=0){
 parent.add(node);node.position.set(x,y,z);return node;
}
const group=(p,...pos)=>child(p,new THREE.Group(),...pos);
const mesh=(p,g,m,...pos)=>child(p,new THREE.Mesh(g,m),...pos);
const box=(p,m,w,h,d,...pos)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,...pos);
const bead=(p,m,r,...pos)=>mesh(p,new THREE.SphereGeometry(r,16,12),m,...pos);
const ring=(p,m,r,d,...pos)=>mesh(p,new THREE.TorusGeometry(r,d,10,96),m,...pos);
const pipe=(p,m,curve,d)=>mesh(p,new THREE.TubeGeometry(curve,72,d,7,false),m);
const metal=new THREE.MeshStandardMaterial({color:0xb4c5c1,metalness:.86,roughness:.34});
const green=new THREE.MeshStandardMaterial({color:0xb7f337,roughness:.26,metalness:.22,emissive:0x283407});
const ink=new THREE.MeshStandardMaterial({color:0x14291f,metalness:.5,roughness:.32});
const white=new THREE.MeshStandardMaterial({color:0xeff7e5,roughness:.32});
const glass=new THREE.MeshPhysicalMaterial({color:0x719594,transmission:.47,thickness:.55,ior:1.45,roughness:.25,clearcoat:1});
const textures=new Map();
function texture(text,accent=false){
 const key=text+accent;
 if(!textures.has(key)){
   const c=document.createElement('canvas');c.width=768;c.height=128;
   const ctx=c.getContext('2d');ctx.fillStyle=accent?'#d5fc52':'#15261f';
   ctx.beginPath();ctx.roundRect(0,0,768,128,32);ctx.fill();
   ctx.fillStyle=accent?'#12221a':'#effadd';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold 79px Mona,Arial';ctx.fillText(text,384,66,688);
   const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;map.minFilter=THREE.LinearFilter;textures.set(key,map);
 }
 return textures.get(key);
}
function label(p,text,w,x,y,z,accent=false){
 const sprite=child(p,new THREE.Sprite(new THREE.SpriteMaterial({map:texture(text,accent),depthWrite:false,depthTest:false})),x,y,z);
 sprite.renderOrder=5;
 sprite.scale.set(w,w/6,1);return sprite;
}
function link(p,a,b,color=0xc0ec6f){
 const g=new THREE.BufferGeometry().setFromPoints([a,b]);
 const line=child(p,new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.75})));
 line.frustumCulled=false;return line;
}
// Four small working diagrams. All moving parts use local coordinates.
function model(parent,key){
 const root=group(parent);root.userData.project=key;
 const stage=mesh(root,new THREE.CylinderGeometry(2.52,2.34,.24,112),ink,0,-1.25,0);
 mesh(root,new THREE.CylinderGeometry(2.31,2.23,.07,96),metal,0,-1.41,0);
 for(const r of [1.6,2.22])ring(stage,metal,r,.009,0,.128,0).rotation.x=Math.PI/2;
 const dial=group(stage);
 for(let i=0;i<48;i++){
   const a=i*tau/48;
   box(dial,i%6?metal:green,.021,.014,i%6?.062:.15,Math.sin(a)*2.33,.13,Math.cos(a)*2.33).rotation.y=a;
 }
 ring(stage,green,2.46,.034,0,.12,0).rotation.x=Math.PI/2;
 let animate;
 if(key==='rfq'){
   const panel=group(root,.43,.36,0);panel.rotation.y=-.21;
   box(panel,metal,3.38,2.44,.21);
   box(panel,ink,3.23,2.27,.15,0,0,.12);
   label(panel,'SUPPLIER  /  SCORE',2.3,0,.78,.24,true);
   const bars=[.72,1.08,.52,1.39,.9].map((h,i)=>box(panel,i===3?green:white,.31,h,.16,-1+i*.5,-.88+h/2,.26));
   const docs=['PDF','XLSX','MAIL'].map((name,i)=>{
     const page=group(root);box(page,white,1.12,1.43,.05);
     label(page,name,.94,0,.42,.04);
     for(let j=0;j<4;j++)box(page,j===0?green:ink,.76-j*.07,.045,.03,0,.12-j*.18,.04);
     return page;
   });
   animate=(t,s)=>{
     docs.forEach((page,i)=>{
       const f=(t*.18+i/3+s)%1;
       page.position.set(-2.14+1.97*f,.12+Math.sin(f*Math.PI)*.85,1.2-.7*f);
       page.rotation.z=.45-f*.78;page.scale.setScalar(Math.pow(1-f,.55));
     });
     bars.forEach((b,i)=>{b.scale.y=.85+.15*Math.sin(t*2+i);b.position.y=-.88+b.geometry.parameters.height*b.scale.y/2});
   };
 }else if(key==='shuttle'){
   const route=new THREE.CatmullRomCurve3([[-1.94,0],[-1,-1.64],[1.5,-1.21],[1.83,.6],[.6,1.64],[-1.45,1.08]].map(([x,z])=>V(x,-1.04,z)),true);
   pipe(root,green,route,.064);
   for(let i=0;i<6;i++){
     const x=(i%3-1)*.82,z=i<3?-.46:.44,h=.54+(i*7%5)*.32;
     box(root,i===1?glass:white,.62,h,.62,x,-1.11+h/2,z);
     for(let j=0;j<h-.25;j+=.25)box(root,ink,.49,.08,.04,x,-.91+j,z+.31);
     bead(root,white,.1,...route.getPoint(i/6).toArray());
   }
   const bus=group(root);box(bus,green,.51,.47,.91);box(bus,ink,.53,.19,.92,0,.07,0);
   for(const x of [-.26,.26])for(const z of [-.26,.26])bead(bus,ink,.107,x,-.2,z);
   label(root,'VIT   /   LIVE ETA',2.34,0,1.31,0);
   animate=(t,s)=>{
     const f=(t*.074+s)%1;
     bus.position.copy(route.getPointAt(f));bus.position.y+=.31;
     bus.quaternion.setFromUnitVectors(V(0,0,1),route.getTangentAt(f));
   };
 }else if(key==='dsa'){
   const points=[[0,1.85,0],[-1.37,.75,.42],[1.37,.75,-.42],[-1.64,-.59,-.5],[0,-.53,1],[1.64,-.59,.5]].map(a=>V(...a));
   const nodes=points.map((p,i)=>{
     const n=bead(root,i%2?metal:green,.24,...p.toArray());
     label(root,['ARRAYS','STACKS','TREES','QUEUES','GRAPHS','HEAPS'][i],1.23,p.x,p.y+.36,p.z);return n;
   });
   const paths=[[0,1],[0,2],[1,3],[1,4],[2,4],[2,5]].map(([i,j])=>{
     const path=new THREE.LineCurve3(points[i],points[j]);pipe(root,metal,path,.035);
     return [path,bead(root,green,.089)];
   });
   animate=(t,s)=>{
     paths.forEach(([curve,b],i)=>b.position.copy(curve.getPoint((s+t*.46+i*.18)%1)));
     nodes.forEach((n,i)=>n.scale.setScalar(1+.16*Math.sin(t*2+i)));
   };
 }else{
   const mind=mesh(root,new THREE.IcosahedronGeometry(.75,0),metal,0,.52,0);
   const arc=ring(root,green,.99,.048,0,.52,0);
   const tools=['ATTENDANCE','RESULTS','FEES','HOSTEL','LIBRARY'].map((name,i)=>{
     const a=tau*i/5,n=group(root,1.86*Math.sin(a),.62+1.46*Math.cos(a),Math.sin(2*a));
     bead(n,green,.2);label(n,name,1.45,0,.3,.16);
     link(root,mind.position,n.position);return [n,bead(root,white,.065)];
   });
   animate=(t,s)=>{
     mind.rotation.set(.35,t*.38+s,0);arc.rotation.set(.72,t*.46,.2);
     tools.forEach(([n,b],i)=>b.position.lerpVectors(mind.position,n.position,(t*.41+i/5+s)%1));
   };
 }
 const labels=[];root.traverse(o=>{if(o.isSprite)labels.push(o)});
 return {root,animate(t,s,focus=1){
   dial.rotation.y=t*.09+s;
   labels.forEach(o=>{o.visible=focus>.6;o.material.opacity=clamp((focus-.6)*3.2)});
   animate(t,s);
 }};
}
function buildWorlds(roots,state,particles){
 const {about,gallery,journey,contact}=roots;
 const hardware=buildHardware(roots,state);
 // An orbital instrument with a machined centre and four moving telemetry tracks.
 const axis=group(about),hub=group(axis);
 const signal=new THREE.MeshBasicMaterial({color:0xd6ff52});
 const etch=new THREE.MeshBasicMaterial({color:0x8cd2b4,transparent:true,opacity:.38});
 for(const [r,z,mat] of [[1.08,0,metal],[1.02,.115,ink],[.92,.19,signal],[.89,.21,ink]]){
   mesh(hub,new THREE.CylinderGeometry(r,r,.15,96),mat,0,0,z).rotation.x=Math.PI/2;
 }
 const crest=document.createElement('canvas');crest.width=crest.height=512;
 const pen=crest.getContext('2d');pen.textAlign='center';pen.fillStyle='#dbff60';
 pen.font='900 161px Mona, Arial';pen.fillText('SL',256,307);
 pen.font='bold 26px monospace';pen.fillStyle='#b1cebc';pen.fillText('PV  /  2028',256,367);
 for(let i=0;i<72;i++){
   pen.save();pen.translate(256,256);pen.rotate(tau*i/72);pen.fillRect(-2,218,4,i%6?9:21);pen.restore();
 }
 const badge=new THREE.CanvasTexture(crest);badge.colorSpace=THREE.SRGBColorSpace;badge.anisotropy=8;
 mesh(hub,new THREE.PlaneGeometry(1.79,1.79),new THREE.MeshBasicMaterial({map:badge,transparent:true}),0,0,.29);
 const tracks=['VIT  /  CSE','AI  AGENTS','SECURITY','AWS'].map((name,i)=>{
   const orbit=group(axis),r=1.42+i*.34;
   ring(orbit,i%2?metal:signal,r,i%2?.034:.018);
   ring(orbit,etch,r+.09,.008);
   const sat=group(orbit);
   bead(sat,signal,.085);ring(sat,metal,.145,.018);
   const tag=label(sat,name,1.25,0,.23,.07,i===0);
   for(let j=0;j<12;j++){
     const a=j*tau/12;
     box(orbit,metal,.04,.105,.035,Math.sin(a)*r,Math.cos(a)*r,0).rotation.z=-a;
   }
   return {orbit,sat,r,tag};
 });
 const dust=new THREE.BufferGeometry(),stars=[];
 for(let j=0;j<720;j++){
   const a=j*2.39996,b=Math.acos(1-2*(j+.5)/720),r=2.76+.13*Math.sin(j*4);
   stars.push(r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a));
 }
 dust.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
 const field=child(about,new THREE.Points(dust,new THREE.PointsMaterial({color:0xbafdb1,size:.019,transparent:true,opacity:.55})));
 const models=projectKeys.map(k=>model(gallery,k));
 const finalModels=projectKeys.map(k=>model(contact,k));
 const caseModels=projectKeys.map(k=>model(roots.case,k));
 const path=new THREE.CatmullRomCurve3([V(-2.35,-1,-.25),V(-.83,.68,.9),V(.83,-.05,-.6),V(2.35,1.01,.2)]);
 pipe(journey,metal,path,.06);
 const marker=bead(journey,green,.16);
 milestones.forEach(([year,milestone],i)=>{
   const n=group(journey,...path.getPoint(i/3).toArray());
   bead(n,ink,.14);label(n,year,1.2,0,.31,0,true);
   label(n,milestone,1.92,0,-.36,.02);
 });
 return {
   ...hardware,
   particles:(t,...args)=>particles(roots.particles,state.forms,t,...args,false),
   about(t){
     field.rotation.set(t*.04,state.about*2+t*.083,.2);
     hub.rotation.set(.12*Math.cos(t*.6),.18*Math.sin(t*.54),-.11);
     tracks.forEach(({orbit,sat,r,tag},i)=>{
       const a=i*tau/4+.66+state.about*1.18+t*.096;
       orbit.rotation.set(.3+.54*Math.sin(t*.3+i*2),.49*Math.cos(t*.32+i+state.about*4),i*.12);
       sat.position.set(Math.cos(a)*r,Math.sin(a)*r,0);
       tag.position.y=Math.sin(a)>.1?.23:-.23;
     });
   },
   gallery(t){
     models.forEach(({root,animate},i)=>{
       const a=(i-state.gallery)*tau/4,w=(1+Math.cos(a))/2;
       root.position.set(3.65*Math.sin(a),2.05-w*2.2,-5*(1-w));
       root.scale.setScalar(.22+w*w*.91);root.rotation.y=-.29+.28*Math.sin(a+t*.45);
       animate(t,state.gallery,w);
     });
   },
   journey(){marker.position.copy(path.getPoint(state.journey));marker.position.z+=.13},
   contact(t,...args){
     particles(contact,forms.length+state.contact,t,...args,true);
     finalModels.forEach(({root,animate},i)=>{
       const a=t*.15+tau*i/4+.54;
       root.position.set(Math.cos(a)*4.92,Math.sin(a)*2.16,-.9);
       root.scale.setScalar(.28);root.rotation.y=a;animate(t,state.contact,0);
     });
   },
   case(t){
     const progress=document.querySelector('#project-dialog').scrollTop/420;
     caseModels.forEach(({root,animate},i)=>{
       root.visible=projectKeys[i]===state.caseProject;
       if(root.visible){root.rotation.y=-.3+.3*Math.cos(t*.31)+progress;root.scale.setScalar(1.22);animate(t,progress)}
     });
   }
 };
}
export async function initScenes(state,actions){
 const canvas=document.querySelector('#experience-canvas');
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.autoClear=false;renderer.setClearColor(0,0);renderer.transmissionResolutionScale=.85;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(39,1,.1,32);
 scene.environment=studioEnvironment(renderer).texture;
 scene.add(new THREE.HemisphereLight(0xeaf3ff,0x2e403a,1.47));
 child(scene,new THREE.DirectionalLight(0xfffefa,1.74),-5,7,5);
 const views=[...document.querySelectorAll('.world-view')];
 const roots=Object.fromEntries(views.map((view,i)=>[view.dataset.world,group(scene,Math.sin(i)*4,0,-i*36)]));
 const draw=buildWorlds(roots,state,await particleField());
 const mouse=new THREE.Vector2(-100,-100),pointer=new THREE.Vector2(),ray=new THREE.Raycaster();
 let modal=false,frame=0,prev=0,t=0,click=null,lost=false;
 const caseView=document.querySelector('[data-world=case]');
 function invalidate(){if(!frame&&!document.hidden&&!lost)frame=requestAnimationFrame(render)}
 function render(ms){
   frame=0;
   if(document.hidden||lost)return;
   const pause=state.motion.paused;
   if(!pause)t+=Math.min(.05,(ms-prev)/1000);prev=ms;
   const dpr=Math.min(devicePixelRatio,innerWidth<780?1.75:2);
   const width=modal?caseView.clientWidth:innerWidth,height=modal?caseView.clientHeight:innerHeight;
   if(!width||!height)return;
   if(renderer.getPixelRatio()!==dpr||canvas.width!==Math.floor(width*dpr)||canvas.height!==Math.floor(height*dpr)){
     renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
   }
   renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
   let visible=false;
   for(const view of views){
     const key=view.dataset.world;
     if(modal!==(key==='case'))continue;
     const rect=view.getBoundingClientRect();
     if(rect.bottom<=0||rect.top>=innerHeight||!rect.width||!rect.height)continue;
     visible=true;
     const w=modal?width:Math.round(rect.width),h=modal?height:Math.round(rect.height);
     const x=modal?0:Math.round(rect.left),y=modal?0:Math.round(height-rect.bottom);
     renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);
     const root=roots[key],center=root.position;
     for(const r of Object.values(roots))r.visible=r===root;
     pointer.set(2*(mouse.x-rect.left)/rect.width-1,1-2*(mouse.y-rect.top)/rect.height);
     const over=Math.max(Math.abs(pointer.x),Math.abs(pointer.y))<=1;
     const px=!pause&&over?pointer.x:0,py=!pause&&over?pointer.y:0;
     camera.aspect=w/h;camera.updateProjectionMatrix();
     const travel=state[key]||0;
     const yaw={gallery:.12*Math.sin(travel*Math.PI),architecture:-.49+travel*.8,skills:.16*Math.sin(travel*Math.PI)-.16,about:travel-.54,journey:(travel-.5)*.5}[key]||0;
     const tilt={architecture:.56,skills:.18,gallery:.29,case:.26,hero:.05}[key]||0;
     const dist=key==='gallery'?9+.9*Math.sin(Math.PI*travel)**2:9;
     const angle=yaw+px*(key==='case'?.31:.09);
     camera.position.set(Math.sin(angle)*dist,(tilt+py*.06)*dist,Math.cos(angle)*dist).add(center);
     camera.lookAt(center);camera.updateMatrixWorld();
     const span={about:6.52,skills:7.25,journey:7.34,architecture:6.4,gallery:6.8,case:6.6}[key];
     root.scale.setScalar(span?Math.min(1,6.05*camera.aspect/span):1);
     if(pause)pointer.set(-10,-10);
     draw[key](t,pointer,camera.aspect,dpr);
     renderer.render(scene,camera);
     if(key==='skills'||key==='gallery'){
       view.style.cursor='';
       if(over){
         pointer.set(2*(mouse.x-rect.left)/rect.width-1,1-2*(mouse.y-rect.top)/rect.height);
         ray.setFromCamera(pointer,camera);
         const hit=ray.intersectObjects(root.children.filter(n=>n.visible),true)[0];
         let target=hit?.object;
         while(target&&!target.userData.skill&&!target.userData.project)target=target.parent;
         if(target){
           view.style.cursor='pointer';
           const {skill,project}=target.userData;
           if(skill){actions.selectSkill(skill);if(click===view)actions.keyClick()}
           if(click===view&&project){
             const i=projectKeys.indexOf(project);
             if(key==='gallery'&&i!==Math.round(state.gallery))actions.selectProject(i);
             else actions.openProject(project,key==='gallery'?undefined:document.querySelector('[data-skill][aria-pressed=true]'));
           }
         }
       }
     }
   }
   click=null;
   if(visible&&!pause)invalidate();
 }
 function track(e){mouse.set(e.clientX,e.clientY);invalidate()}
 addEventListener('pointermove',track,{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{mouse.set(-100,-100);invalidate()});
 for(const view of views)view.addEventListener('click',e=>{click=view;track(e)});
 document.addEventListener('visibilitychange',invalidate);
 document.querySelector('#project-dialog').addEventListener('scroll',invalidate);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;document.body.classList.remove('world-ready')});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;document.body.classList.add('world-ready');invalidate()});
 function setDialog(value){modal=value;(modal?caseView:document.body).prepend(canvas);invalidate()}
 if(document.querySelector('#project-dialog').open)setDialog(true);
 render(performance.now());
 document.body.classList.add('world-ready');
 return {invalidate,setDialog};
}
// Load the optional NET layer independently. The primary point cloud works offline.
export function setupBackground(el){
 let requested=false,active=false,effect=null,disposeTimer;
 function start(){
   if(!active||effect||!window.VANTA?.NET)return;
   try{
     effect=window.VANTA.NET({THREE:{...THREE,VertexColors:true},el,backgroundColor:0x0c1511,color:0x98bc60,points:8,
       maxDistance:17,spacing:18,showDots:false,mouseControls:true,touchControls:false,
       gyroControls:false,scale:1.7,scaleMobile:2});
   }catch{el.replaceChildren()}
 }
 return on=>{
   active=on;
   clearTimeout(disposeTimer);
   if(!on){
     disposeTimer=setTimeout(()=>{effect?.destroy();effect=null;el.replaceChildren()},120);
   }else if(!requested){
     requested=true;
     const script=document.createElement('script');
     script.src=document.querySelector('meta[name=vanta-net]').content;
     script.onload=start;script.referrerPolicy='no-referrer';document.head.append(script);
   }else start();
 };
}
