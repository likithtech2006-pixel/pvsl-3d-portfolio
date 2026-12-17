// Sample a twisted ribbon in 3D, project its ribs, and depth-sort the
// strokes. Draw only when the scroll position or canvas size changes.
export function journey(canvas){
 const ctx=canvas.getContext('2d'),tau=2*Math.PI;
 const stops=[[.075,'2024','VIT Vellore'],[.48,'2025','Research'],[.89,'2026','AI agents']];
 let progress=.48;
 function draw(value=progress){
   progress=value;
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const dpr=Math.min(2,devicePixelRatio||1);
   if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
     canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   }
   ctx.setTransform(dpr,0,0,dpr,0,0);
   ctx.clearRect(0,0,w,h);
   const scale=Math.min(w/550,h/520);
   const project=([x,y,z])=>{
     const k=scale*840/(840-z);
     return {x:w*.48+x*k,y:h*.5+y*k,z,k};
   };
   function path(t,v){
     const a=t*tau*1.26+progress*1.75-.93,twist=2*a+.53;
     const radius=131+v*46*Math.cos(twist);
     return project([radius*Math.cos(a),192-384*t+v*32*Math.sin(twist)+29*Math.sin(a),radius*Math.sin(a)]);
   }
   const ribs=[];
   for(let i=0;i<=168;i++){
     const t=i/168,a=path(t,-1),b=path(t,1),m=path(t,0);
     const shade=Math.min(255,Math.round(92+m.z*.49+115*Math.pow(Math.abs(Math.cos(t*12+progress*3)),6)));
     ribs.push({a,b,z:m.z,shade,t});
   }
   ctx.lineCap='round';
   ribs.sort((a,b)=>a.z-b.z);
   for(const {a,b,shade,t} of ribs){
     ctx.strokeStyle=Math.abs(t-progress)<.015?'#e3ff67':'rgb('+[shade,shade,shade]+')';
     ctx.lineWidth=2.25*a.k;
     ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
   }
   for(const [t,year,name] of stops){
     const m=path(t,0),r=10*scale;
     const labelX=m.x<w*.48?w*.68:w*.08;
     const y=Math.min(h-35,Math.max(30,m.y));
     const end=labelX>m.x?labelX:labelX+Math.min(106,scale*100);
     ctx.strokeStyle='#eee9';ctx.lineWidth=1;
     ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(end,y);ctx.stroke();
     const gradient=ctx.createRadialGradient(m.x-r*.32,m.y-r*.4,0,m.x,m.y,r);
     gradient.addColorStop(0,'#fff');gradient.addColorStop(.36,'#e5ff6c');gradient.addColorStop(1,'#7d9922');
     ctx.fillStyle=gradient;
     ctx.beginPath();ctx.arc(m.x,m.y,r,0,tau);ctx.fill();
     const size=Math.min(17,Math.max(12,scale*14));
     ctx.font='600 '+size+'px Inter, sans-serif';
     ctx.fillStyle='#101010ee';ctx.fillRect(labelX-7,y-size*1.6,ctx.measureText(name).width+18,size*3.2);
     ctx.fillStyle='#e3ff67';ctx.fillText(year,labelX,y-4);
     ctx.fillStyle='white';ctx.fillText(name,labelX,y+size+2);
   }
 }
 new ResizeObserver(()=>draw()).observe(canvas);
 draw();
 return draw;
}
