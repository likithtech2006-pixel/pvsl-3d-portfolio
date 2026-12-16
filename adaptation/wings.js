import * as T from 'three/webgpu';

// Swept wings hinge at the side rails. The panels share each ride's paint shader.
export function flightKit(chassis,paints,trim,light){
 const wings=[];
 const panel=(points,thickness)=>{
   const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
   const geometry=new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelSize:.013,bevelThickness:.012,bevelSegments:2});
   geometry.rotateX(-Math.PI/2);
   const {uv,position}=geometry.attributes;
   for(let i=0;i<uv.count;i++)uv.setXY(i,position.getZ(i)/2.7,T.MathUtils.clamp(.35-position.getX(i)*.48,.02,.98));
   return geometry;
 };
 const main=panel([[.59,0],[.61,.42],[-.64,2.57],[-1.1,2.57],[-.91,1.09],[-1.05,0]],.1);
 const inset=panel([[.48,.41],[-.67,2.4],[-.86,2.4],[-.26,.57]],.02);
 const stripe=panel([[-.41,2.06],[-.48,2.19],[-1,2.19],[-.98,2.06]],.02);
 for(const side of [-1,1]){
   const root=new T.Group();chassis.add(root);
   const mesh=(geo,material,x,y,z)=>{
     const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m;
   };
   const foil=mesh(main,paints[8],0,0,0);
   mesh(inset,trim,0,.11,0);
   mesh(stripe,light,0,.115,0);
   mesh(new T.BoxGeometry(.49,.085,.091),light,-.87,.07,2.55);
   mesh(new T.BoxGeometry(.5,.42,.084),trim,-.89,.24,2.55).rotation.z=-.21;
   mesh(new T.BoxGeometry(.44,.056,.09),light,-.93,.45,2.55).rotation.z=-.21;
   const pod=mesh(new T.CylinderGeometry(.17,.135,.97,12),trim,-.49,.095,1.04);
   pod.rotation.z=Math.PI/2;
   mesh(new T.CylinderGeometry(.119,.119,.06,12),light,-.99,.095,1.04).rotation.z=Math.PI/2;
   wings.push({root,side,foil});
 }
 let amount=0;
 return (p,dt)=>{
   const target=p.flying||p.landing&&p.y>1.5?1:0;
   amount=T.MathUtils.clamp(amount+(target?1:-1)*dt*1.65,0,1);
   const u=amount*amount*(3-2*amount);
   for(const {root,side,foil} of wings){
     root.visible=amount>0;
     if(!root.visible)continue;
     foil.material=paints[p.vehicle];
     root.position.set(.05,.14,side*.49);
     root.scale.set(1,1,side*(.045+.955*u));
     root.rotation.x=side*(-1.04*(1-u)-.06)+p.turn*.085;
     root.rotation.y=side*(u-1)*.62;
   }
 };
}
