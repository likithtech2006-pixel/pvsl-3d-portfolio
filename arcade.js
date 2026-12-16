// The vehicle IDs persist across sessions. The ninth entry is the supplied stock model.
export const fleet=[
 ['Summit XL','Expedition 4×4',0xff922a,0x903150,1.04,1.14,1.09,1.13],
 ['Pulse','Rally hatchback',0xc1f337,0x257958,.91,.93,1.02,.98],
 ['Ember','GT coupe',0xf33d68,0x701050,1.1,.61,1.04,.96],
 ['Hauler','Trail pickup',0x39c5ce,0x234888,1.16,.98,1.03,1.08],
 ['Vector','Track special',0x457aff,0x30246c,1.12,.48,.93,1.01],
 ['Daytrip','Camper van',0xfbd478,0xc05b4d,1.12,1.32,1.04,1],
 ['Comet','Dune buggy',0xd384ff,0x542b99,.88,.73,.94,1.1],
 ['Titan','Monster truck',0x53e391,0x126065,1.04,1.05,1.18,1.47],
 ['Folio 4×4','Original circuit car',0xff3a3a,0x721551,1,1,1,1]
].map(([name,type,color,shade,length,height,width,tire],id)=>({name,type,color,shade,length,height,width,tire,id}));

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function fly(p,keys,dt){
 const throttle=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
 const shift=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('ShiftModifier');
 const thrust=keys.has('Forward')?1:shift?throttle:0;
 const turn=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
 const ease=k=>1-Math.exp(-k*dt);
 p.turn+=((p.landing?0:turn)-p.turn)*ease(6);
 p.a+=p.turn*dt*1.42;
 p.targetY=p.landing?0:clamp(p.targetY+(shift?0:throttle)*dt*3.5,1.6,15);
 p.vy+=(clamp((p.targetY-p.y)*3,-3.6,3.6)-p.vy)*ease(7);
 p.y=Math.max(0,p.y+p.vy*dt);
 p.v+=((p.landing?0:thrust*10)-p.v)*ease(p.landing?5:3);
 p.x=clamp(p.x+Math.sin(p.a)*dt*p.v,-94,94);
 p.z=clamp(p.z-Math.cos(p.a)*dt*p.v,-94,94);
}
