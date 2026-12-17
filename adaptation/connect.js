import {flightKit} from './wings.js';
import {advancePodium} from './race.js';
import {Howler} from 'howler';
import {InteractivePoints} from './Game/InteractivePoints.js';
import {Player} from './Game/Player.js';
import * as T from 'three/webgpu';
import {TTFLoader} from 'three/addons/loaders/TTFLoader.js';
import {Font} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {bodyKits} from './vehicles.js';
import {fly,fleet} from './arcade.js';


function sign(game){
 const refs=game.world.areas.landing.references.items.get('letters').slice().sort((a,b)=>a.position.x-b.position.x);
 new TTFLoader().load('./fonts/Pally-Bold.ttf',data=>{
   const font=new Font(data);
   const letters='PVSAILIKITH',base=refs[0].position.clone();
   const dir=refs.at(-1).position.clone().sub(base);
   const material=new T.MeshStandardMaterial({color:0xebc7d4,emissive:0x321c35,roughness:.6});
   const last=new T.Mesh(refs[0].geometry,material);
   game.objects.add({model:last,updateMaterials:false},{
     type:'dynamic',position:base.clone().add(dir),rotation:refs[0].quaternion.clone(),sleeping:true,
     colliders:[{shape:'cuboid',mass:.2,parameters:[.5,.72,.225]}]
   });
   refs.push(last);
   refs.forEach((obj,i)=>{
     const geo=new TextGeometry(letters[i],{font,size:1.3,depth:.42,curveSegments:6,bevelSize:.022,bevelThickness:.025,bevelSegments:2});
     geo.center();geo.computeBoundingBox();
     const dims=geo.boundingBox.getSize(new T.Vector3());
     geo.scale(Math.min(.92/dims.x,1.45/dims.y),1.45/dims.y,1);
     const physics=obj.userData.object.physical;
     obj.geometry=geo;obj.material=material;obj.castShadow=true;
     const pos=base.clone().addScaledVector(dir,(i+(i>=2?.45:0)+(i>=5?.45:0))/11.55);
     Object.assign(physics.initialState.position,pos);physics.body.setTranslation(pos,false);obj.position.copy(pos);
     physics.colliders[0].setHalfExtents({x:Math.min(.46,.72*dims.x/dims.y),y:.72,z:.23});
     physics.body.sleep();
   });
 });
}

export function connect(g){
 const v=g.physicalVehicle,body=v.chassis.physical.body,original=g.world.visualVehicle.parts.chassis;
 const vehicle=g.world.visualVehicle;
 const paints=fleet.map(s=>s.id===8?vehicle.paints.choices.red:g.materials.createGradient('paint'+s.id,s.color,s.shade));
 const fit=bodyKits(original,vehicle.wheels.items.map(w=>w.container),paints,
   g.materials.createGradient('graphite',0x504962,0x181723),g.materials.getFromName('emissiveOrangeRadialGradient'));
 const wings=flightKit(original,paints,g.materials.getFromName('graphite'),g.materials.getFromName('emissiveBlueRadialGradient'));
 let model=-1,heading=0,rolling=0,airborne=false,blend=0;
 const rotation=new T.Quaternion(),axis=new T.Vector3(0,1,0),cameraOffset=new T.Vector3();
 function dynamic(){
   if(!airborne)return;
   airborne=false;
   body.setBodyType(g.RAPIER.RigidBodyType.Dynamic,true);
   body.setLinvel({x:0,y:-.4,z:0},true);
   body.setAngvel({x:0,y:0,z:0},true);
 }
 g.ticker.events.on('tick',()=>{
   if((!api.p?.overhead||airborne)&&!api.cinema&&!api.celebrating){g.fog.near.value=airborne?20:8;g.fog.far.value=airborne?50:32}
 },11);
 // Use the turnout outside the cookie stand, clear of its original prompt.
 const lookout=g.respawns.getByName('cookie').position.clone();
 lookout.y=1.55;
 g.interactivePoints.create(lookout,'Views',InteractivePoints.ALIGN_RIGHT,
   InteractivePoints.STATE_CONCEALED,()=>api.action('views'),
   ()=>g.inputs.interactiveButtons.addItems(['interact']),
   ()=>g.inputs.interactiveButtons.removeItems(['interact']),
   ()=>g.inputs.interactiveButtons.removeItems(['interact']));
 const race=g.world.areas.circuit;
 // The gate, keyboard, touch prompt and retry button all reach this method.
 const restart=race.restart.bind(race);
 race.restart=()=>{
   if(!api.ready||(!api.racing&&!api.action('race')))return;
   restart();
 };
 const api=window.circuit={
   fx:false,music:false,
   audio(enabled,fx,music){
     if(enabled!==api.enabled){api.enabled=enabled;Howler.mute(!enabled)}
     api.fx=fx;
     if(api.music!==music){
       api.music=music;
       const list=g.audio.playlist;
       if(music&&!list.current)list.play();
       else list.current?.sound.volume(music?.2:0);
     }
   },
   resume(){if(Howler.ctx?.state==='suspended')Howler.ctx.resume().catch(()=>{})},
   get cinema(){return g.inputs.filters.has('cinematic')},
   get racing(){return g.inputs.filters.has('racing')},
   get celebrating(){return !!race.celebration},
   get raceTime(){return race.timer.running?Math.round(race.timer.elapsedTime*1000):null},
   get prompt(){
     if(api.cinema)return 'Open';
     if(api.racing)return '';
     const point=g.interactivePoints.activeItem;
     if(point?.isIn)return point.text;
     if(api.p?.zone===6)return 'Contact';
     if([0,2,3,4,9].includes(api.p?.zone))return ['Profile','','Shuttle','DSA Mapper','College assistant','','','','','Project archive'][api.p.zone];
     return api.p?.zone===5?'Start race!':api.p?.zone===10?'Open Source':api.p?.zone===1?'Projects':'';
   },
   key(code){
     api.resume();
     if(race.celebration){
       if(code==='Escape'||code==='Enter')race.celebration.restore();
       return;
     }
     if(api.racing){
       if(code==='Escape')race.finish(true);
       else if(code==='KeyR'&&race.timer.running)race.restart();
       return;
     }
     if(code==='Enter'&&!api.cinema){
       const item=g.interactivePoints.activeItem;
       if(api.p?.flying||api.p?.landing)return;
       if(item?.isIn){item.interact();return}
       if(api.p?.zone===5){race.restart();return}
       if(api.p?.zone===10){g.world.areas.lab.open();return}
       if(api.p?.zone===1){g.world.areas.projects.open();return}
       const zone=api.p?.zone;
       if(zone===6)api.action('contact');
       if(zone===0)api.action('profile');
       if(zone===9)api.action('archive');
       if(zone>=2&&zone<=4)api.action('project',zone-1);
       return;
     }
     const id='Keyboard.'+code;
     g.inputs.start(id);g.inputs.end(id);
   },

   paused:false,ready:false,
   attach(p,keys,award,effect,action){Object.assign(api,{p,keys,award,effect,action});api.ready=true},
   restartRace(){if(!api.racing)race.restart()},
   times(rows,online){
     race.leaderboard.update(rows.map(([name,ms])=>[name,'',ms]));
     race.resetTime.draw(online?'Country bests':'Personal bests');
   },
   travel(name){
     dynamic();blend=0;g.view.focusPoint.isTracking=true;
     const r=g.respawns.getByName(name);
     if(r){
       v.moveTo(r.position,r.rotation);body.wakeUp();heading=Math.PI/2-r.rotation;
       const points=g.interactivePoints;
       if(points.activeItem){points.activeItem.isIn=false;points.activeItem.conceal();points.activeItem=null}
       points.needsTest=true;
       if(api.p){api.p.x=r.position.x;api.p.z=r.position.z;api.p.a=heading;api.p.zone=-1}
     }
   },
   reset(){dynamic();g.reset();api.travel('landing')},
   jump(){
     if(v.wheels.inContactCount>0&&g.player.state===Player.STATE_DEFAULT){
       const speed=body.linvel();speed.y=8;body.setLinvel(speed,true);api.effect('jump');
     }
   }
 };
 sign(g);
 v.events.on('rightSideUp',()=>{if(rolling>.3)api.effect?.('pop');rolling=0});
 g.ticker.events.on('tick',()=>{
   if(!api.ready||api.cinema||g.player.state!==Player.STATE_DEFAULT)return;
   const {p,keys}=api,dt=Math.min(.06,g.ticker.deltaScaled);
   if(model!==p.vehicle){
     model=p.vehicle;fit(model);
     const spec=fleet[model];
     Object.assign(v.wheels.settings.offset,{x:.9*spec.length,z:.75*spec.width});
     v.wheels.settings.radius=.4*spec.tire;v.wheels.updateSettings();
   }
   const gas=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
   const steering=Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight'));
   const shift=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('ShiftModifier');
   if(gas||steering||p.flying||p.landing)g.view.focusPoint.isTracking=true;
   if(p.flying||p.landing){
     if(!airborne){
       airborne=true;
       body.setBodyType(g.RAPIER.RigidBodyType.KinematicPositionBased,true);
       p.y=Math.max(0,v.position.y-.98);
     }
     fly(p,keys,g.ticker.delta);
     body.setNextKinematicTranslation({x:p.x,y:p.y+.98,z:p.z});
     body.setNextKinematicRotation(rotation.setFromAxisAngle(axis,Math.PI/2-p.a));
     if(p.landing&&p.y<.18){p.landing=false;dynamic()}
     return;
   }
   dynamic();
   g.player.braking=keys.has('KeyB')?1:0;
   g.player.accelerating=g.player.braking?0:gas;
   g.player.steering=steering;g.player.boosting=shift?1:0;
 },1);
 g.ticker.events.on('tick',()=>{
   if(!api.ready)return;
   const {p}=api,dt=g.ticker.delta;
   wings(p,dt);
   if(race.celebration){
     if(g.view.camera.fov!==25){g.view.camera.fov=25;g.view.camera.updateProjectionMatrix()}
     advancePodium(race,dt);
     return;
   }
   if(!airborne){
     p.x=v.position.x;p.z=v.position.z;p.y=Math.max(0,v.position.y-.98);
     p.a=Math.atan2(v.forward.x,-v.forward.z);
     p.v=v.forwardSpeed;p.turn=-g.player.steering;
     if(v.upsideDown.active){
       rolling+=dt;
       if(rolling>1.5&&v.speed<1){v.flip.jump();rolling=0;api.effect('pop')}
     }
   }
   api.night=g.dayCycles.intervalEvents.get('night').inInterval;
   const camera=g.view.camera;
   heading+=Math.atan2(Math.sin(p.a-heading),Math.cos(p.a-heading))*(1-Math.exp(-7*dt));
   blend+=((airborne?1:0)-blend)*(1-Math.exp(-5*dt));
   if(blend<.001)blend=0;
   if(!api.cinema){
     const s=Math.sin(heading),c=Math.cos(heading);
     if(!p.overhead){
       const rear=8+blend*4.1;
       camera.position.set(p.x-s*rear,v.position.y+6.4+blend*1.5,p.z+c*rear);
       camera.lookAt(p.x+s*3,v.position.y+.1-blend*2,p.z-c*3);
     }else if(blend){
       // Raise the entire overhead rig with the chassis, retaining a north-up horizon.
       cameraOffset.copy(g.view.spherical.offset).multiplyScalar(.8);
       cameraOffset.add(v.position);
       camera.position.lerp(cameraOffset,blend);
       camera.quaternion.slerp(rotation.setFromRotationMatrix(new T.Matrix4().lookAt(cameraOffset,v.position,camera.up)),blend);
     }
   }
   const fov=api.cinema?25:p.overhead?25+blend*7:55+blend*3;
   if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
   camera.updateMatrixWorld();
 },9);
}
