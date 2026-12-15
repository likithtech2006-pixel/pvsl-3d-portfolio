import * as T from './assets/vendor/three.module.js';
import {smooth,skillGroups,layers} from './experience-model.js';

const alloy=new T.MeshStandardMaterial({color:0x839890,roughness:.34,metalness:.84});
const recess=new T.MeshStandardMaterial({color:0x0b110e,roughness:.88});
const shell=new T.MeshStandardMaterial({color:0x33443e,roughness:.53,metalness:.6});
const neon=new T.MeshBasicMaterial({color:0xd5fc52});
const white=new T.MeshStandardMaterial({color:0xc7cfc3,roughness:.38,metalness:.22});
const acid=new T.MeshStandardMaterial({color:0xadd338,roughness:.4,metalness:.18});
const geometry=new Map();
function add(parent,shape,material,x=0,y=0,z=0){
 const obj=shape?new T.Mesh(shape,material):new T.Group();
 parent.add(obj);obj.position.set(x,y,z);return obj;
}
// Chamfered housings with rounded corners. Local +Z is the printed face.
function plate(parent,mat,w,h,depth,r,x=0,y=0,z=0){
 const id=[w,h,depth,r].join('/');
 if(!geometry.has(id)){
   const path=new T.Shape(),a=w/2,b=h/2;
   path.moveTo(-a+r,-b);path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);
   path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);path.lineTo(-a+r,b);
   path.quadraticCurveTo(-a,b,-a,b-r);path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);
   const bevel=Math.min(.052,depth*.25,r*.55);
   const g=new T.ExtrudeGeometry(path,{depth:depth-2*bevel,bevelSegments:4,curveSegments:7,bevelSize:bevel,bevelThickness:bevel});
   g.translate(0,0,bevel-depth/2);geometry.set(id,g);
 }
 return add(parent,geometry.get(id),mat,x,y,z);
}
function print(w,h,paint){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');paint(ctx,w,h);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}
function face(parent,map,w,h,x,y,z){
 return add(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
}
function fasteners(parent,w,h,z){
 for(const x of [-w,w])for(const y of [-h,h]){
   add(parent,new T.CircleGeometry(.064,20),recess,x,y,z);
   add(parent,new T.CircleGeometry(.049,20),alloy,x,y,z+.006);
   add(parent,new T.BoxGeometry(.066,.014,.006),recess,x,y,z+.01).rotation.z=x*y;
 }
}
function keyPrint(name,i,selected){
 return print(384,300,(ctx,w,h)=>{
   ctx.fillStyle=selected?'#152118':'#ecf2e8';
   ctx.font='bold 29px monospace';ctx.fillText('0'+(i+1),16,39);
   ctx.fillRect(w-61,21,44,7);
   ctx.font='700 67px Mona,Arial';ctx.textAlign='center';
   ctx.fillText(name,w/2,h*.68,w-16);
 });
}
function keypad(parent,state){
 const deck=add(parent);
 plate(deck,recess,6.06,4.05,.56,.36,0,0,-.18);
 plate(deck,alloy,6.09,4.07,.23,.35,0,0,.025);
 plate(deck,shell,5.95,3.94,.12,.31,0,0,.13);
 plate(deck,recess,5.56,3.14,.1,.18,0,-.19,.2);
 fasteners(deck,2.8,1.8,.2);
 face(deck,print(900,80,c=>{
   c.fillStyle='#c2d1cc';c.font='bold 50px monospace';c.fillText('SL   /   TOOLKIT',12,54);
 }),3.5,.31,-.76,1.65,.205);
 const lights=skillGroups.map((_,i)=>plate(deck,alloy,.18,.052,.025,.024,1.51+i*.28,1.65,.206));
 const caps=[];
 for(let i=0;i<6;i++){
   const unit=add(deck,null,null,(i%3-1)*1.81,i<3?.57:-.95,.26);
   const key=plate(unit,shell,1.54,1.26,.38,.143);
   const top=plate(unit,shell,1.46,1.18,.11,.119,0,0,.18);
   const panel=face(unit,null,1.4,1.11,0,0,.242);
   const maps=skillGroups.map(group=>{
     const name=group.skills[i];
     if(!name)return [print(384,300,(c,w,h)=>{
       c.fillStyle='#394e40';
       for(let j=0;j<10;j++)c.fillRect(70+26*j,75,10,h/2);
     })];
     return [keyPrint(name,i,false),keyPrint(name,i,true)];
   });
   caps.push({key,top,panel,unit,maps});
 }
 return t=>{
   const cat=state.selectedCategory;
   const swing=Math.sin(state.skills*Math.PI);
   deck.rotation.set(-.32+.045*Math.cos(t*.55),.21+.27*swing,-.095+.06*swing);
   deck.position.y=.07*Math.sin(t*.88);
   lights.forEach((light,i)=>light.material=i===cat?neon:alloy);
   caps.forEach(({key,top,panel,unit,maps},i)=>{
     const skill=skillGroups[cat].skills[i],selected=skill===state.selectedSkill;
     unit.userData.skill=skill;
     key.material=selected?acid:skill?shell:alloy;
     top.material=selected?neon:skill?shell:white;
     panel.material.map=maps[cat][Number(selected)];
     const z=(selected?.32:.48)+.22*Math.sin(Math.PI*(state.skills+i*.055))**2*Math.abs(swing);
     unit.position.z+=(z-unit.position.z)*(state.motion.paused?1:.21);
   });
 };
}
function boardArt(i,active){
 return print(800,500,(c,w,h)=>{
   const accent=active?'#d6ff60':'#90aca3';
   c.strokeStyle=accent;c.lineWidth=3;
   c.globalAlpha=.65;
   for(let row=0;row<2;row++)for(let col=0;col<2;col++){
     c.save();c.translate(col*w,row*h);c.scale(col?-1:1,row?-1:1);
     for(let j=0;j<9;j++){
       const y=64+j*19,x=63+((j*7+i*17)%41)*4;
       c.beginPath();c.moveTo(x,y);c.lineTo(207+j*8,y);c.lineTo(247+j*8,y+38);c.lineTo(385,y+38);c.stroke();
       c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fillStyle=accent;c.fill();
     }
     c.restore();
   }
   c.globalAlpha=1;
   c.fillStyle='#162820';c.fillRect(288,132,224,236);
   c.strokeStyle=accent;c.lineWidth=4;c.strokeRect(295,139,210,222);
   c.fillStyle=accent;c.textAlign='center';c.font='800 98px Mona,Arial';c.fillText('0'+(i+1),400,285);
   for(let j=0;j<11;j++)for(const y of [115,369])c.fillRect(303+j*18,y,11,16);
 });
}
function motherboard(root,state){
 const plates=Array.from({length:4},(_,i)=>{
   const part=add(root);
   const casing=plate(part,shell,4.56,2.78,.26,.17);casing.rotation.x=-Math.PI/2;
   const trim=plate(part,alloy,4.52,2.74,.048,.17,0,-.107);trim.rotation.x=-Math.PI/2;
   const art=[boardArt(i,false),boardArt(i,true)];
   for(const sign of [-1,1]){
     for(let k=0;k<3;k++){
       const chip=add(part,new T.BoxGeometry(.38,.07,.24),recess,sign*1.45,.181,(k-1)*.58);
       for(let pin=-2;pin<=2;pin++)add(chip,new T.BoxGeometry(.024,.02,.32),alloy,pin*.065,-.012,0);
     }
     for(let k=0;k<5;k++)add(part,new T.BoxGeometry(.1,.045,.22),neon,sign*1.9,.168,(k-2)*.37);
   }
   const top=face(part,art[0],4.23,2.63,0,.136,0);top.rotation.x=-Math.PI/2;
   const front=add(part,null,null,0,0,1.452);
   const status=plate(front,neon,.23,.05,.018,.02,-1.87,0,0);
   const legends=Object.values(layers).map(values=>values[i][0]);
   const maps=new Map(legends.map(name=>[name,print(864,80,c=>{
     c.fillStyle='#e9f5ed';c.font='bold 64px monospace';c.fillText('0'+(i+1)+'   '+name,5,62,845);
   })]));
   const tag=face(front,null,2.49,.215,-.3,0,.006);
   for(let j=0;j<9;j++)add(front,new T.BoxGeometry(.028,.102,.012),alloy,1.31+j*.073,0,0);
   return {part,trim,status,art,top,maps,tag};
 });
 const streams=[];
 for(const x of [-1.96,1.96])for(const z of [-1.15,1.15]){
   const wire=add(root,new T.CylinderGeometry(.012,.012,1,8),alloy,x,0,z);
   const data=add(root,new T.CylinderGeometry(.034,.034,.14,12),neon,x,0,z);
   streams.push({wire,data});
 }
 return t=>{
   const f=state.architecture,space=state.motion.paused?1.16:.72+.66*smooth(f);
   const current=Math.min(3,Math.floor(f*4));
   plates.forEach(({part,trim,status,art,top,maps,tag},i)=>{
     const active=current===i;
     part.position.y=(1.5-i)*space;
     part.position.z=active?.32:0;
     part.position.x=active?-.27:.06;
     part.rotation.y=.09*Math.sin(i+f*3);
     trim.material=status.material=active?neon:alloy;
     top.material.map=art[Number(active)];tag.material.map=maps.get(layers[state.selectedArchitecture][i][0]);
   });
   streams.forEach(({wire,data},i)=>{
     wire.scale.y=space*3;
     data.position.y=space*(1.5-3*((t*.29+i/4+f)%1));
   });
 };
}
export function buildHardware(roots,state){
 return {skills:keypad(roots.skills,state),architecture:motherboard(roots.architecture,state)};
}
