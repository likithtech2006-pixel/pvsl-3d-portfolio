// Original generative score and synthesised driving sounds. No external audio requests.
export function setupSound(){
 const musicButtons=[...document.querySelectorAll('[data-music]')];
 const fxButton=document.getElementById('effects');
 const prefs={music:true,game:true,fx:true};
 for(const key of Object.keys(prefs)){
   try{prefs[key]=localStorage.getItem('island-'+key)!=='off'}catch{}
 }
 let externalTrack=false;
 let ctx,music,fx,engine,low,high,filter,echo,bar=0,next=0,loopId;
 let lastHit=-1,driving=false,portfolio,habitat,nextBird=0,nextCricket=0,nextOwl=0;
 const track=b=>b.dataset?.music==='game'?'game':'music';
 const activeTrack=()=>driving?'game':'music';
 function mix(){
   if(!ctx)return;
   const now=ctx.currentTime;
   portfolio.gain.setTargetAtTime(!driving&&prefs.music?.52:0,now,.05);
   music.gain.setTargetAtTime(driving&&!externalTrack&&prefs.game?.43:0,now,.05);
   fx.gain.setTargetAtTime(prefs.fx?.62:0,now,.04);
 }
 function game(on){
   if(on===driving)return;
   driving=on;nextBird=nextCricket=nextOwl=0;bar=next=0;mix();score();ui();
 }
 const hz=n=>440*2**((n-69)/12);
 function ui(){

   for(const b of musicButtons){
     const enabled=!!ctx&&prefs[track(b)];
     b.setAttribute('aria-pressed',String(enabled));
     b.setAttribute('aria-label',enabled?'Mute music':'Play music');
     b.title=enabled?'Mute music':'Play music';
     b.querySelector('span').textContent=enabled?'Music on':!ctx&&prefs[track(b)]?'Play music':'Music off';
   }
   fxButton.setAttribute('aria-pressed',String(prefs.fx));
   fxButton.textContent=prefs.fx?'SFX on':'SFX off';
   fxButton.title=prefs.fx?'Mute game sounds':'Enable game sounds';
 }
 function volume(to,value){
   const gain=ctx.createGain();gain.gain.value=value;gain.connect(to);return gain;
 }
 function osc(type,f,to,at){
   const o=ctx.createOscillator();o.type=type;o.frequency.value=f;
   o.connect(to);o.start(at);return o;
 }
 function note(bus,f,at,duration,strength,type='sine',attack=.025,end=null,wet=false){
   const g=volume(bus,0);
   if(wet)g.connect(echo);
   const env=g.gain;
   env.setValueAtTime(.00001,at);env.linearRampToValueAtTime(strength,at+attack);
   env.exponentialRampToValueAtTime(.00001,at+duration);
   const voice=osc(type,f,g,at);
   if(end)voice.frequency.exponentialRampToValueAtTime(end,at+duration*.85);
   voice.stop(at+duration+.02);
   voice.onended=()=>{voice.disconnect();g.disconnect()};
 }
 // A slow eight-bar progression with a changing upper melody.
 const chords=[[50,57,61,64,66],[45,52,59,61,64],[47,54,57,62,66],[43,50,57,59,62],
               [50,57,61,64,69],[49,56,59,64,68],[47,54,57,62,66],[43,50,57,59,66]];
 const rhythm=[[0,4,3,1],[2,3,4,2],[3,4,2,1],[1,2,4,3]];
 const beat=60/81;
 function score(){
   if(!ctx||ctx.state!=='running'||!prefs[activeTrack()])return;
   if(next<ctx.currentTime)next=ctx.currentTime+.055;
   while(next<ctx.currentTime+.26){
     if(!driving){
       // Felt keys, slow sustained strings and a sparse upper register in D major.
       const beat=60/72;
       const harmony=[
         [38,50,57,61,64,66],[33,52,57,59,61,64],[35,50,54,57,61,66],[31,50,55,57,59,62],
         [30,50,54,57,61,64],[31,50,55,59,62,69],[35,52,54,57,62,66],[33,52,57,59,62,64]
       ][bar%8];
       note(portfolio,hz(harmony[0]),next,5.3,.132,'sine',.29);
       for(const [i,n] of harmony.slice(1).entries()){
         const at=next+i*.042;
         note(portfolio,hz(n),at,5.6,.039,'sine',.82);
         note(portfolio,hz(n)*.9978,at,5.3,.018,'triangle',1.23);
       }
       const motif=[[73,76,78],[76,71],[69,73,74],[71],[69,66,64],[67,71],[69,66],[64,62]][bar%8];
       for(const [i,n] of motif.entries()){
         const at=next+[.12,1.57,2.61][i]*beat;
         const f=hz(n+(Math.floor(bar/8)%2&&i===1?12:0));
         note(portfolio,f,at,3.6,.103-i*.013,'sine',.027);
         note(portfolio,2.002*f,at,.86,.014,'sine',.016);
         note(portfolio,3.006*f,at,.34,.005,'sine',.009);
         note(portfolio,f,at+beat*.75,2.8,.018,'sine',.19);
       }
       next+=4*beat;bar++;continue;
     }
     const chord=chords[bar%8];
     chord.forEach((n,i)=>{
       note(music,hz(n),next+i*.046,5.9,.063,'sine',.66);
       note(music,hz(n)*1.002,next+i*.046,4.9,.032,'triangle',.56);
     });
     note(music,hz(chord[0]-12),next,3.05,.18,'sine',.13);
     const phrase=rhythm[(bar+Math.floor(bar/8))%4];
     for(const [i,t] of [0,1.5,2.25,3.5].entries()){
       if(i===3&&bar%2)continue;
       const f=hz(chord[phrase[i]]+12);
       note(music,f,next+t*beat,2.12,.105/(1+i*.21),'sine',.022,null,true);
       note(music,f*2,next+t*beat,.72,.013,'sine',.008);
     }
     for(const t of [0,2.5])note(music,108,next+beat*t,.36,.097,'sine',.012,43);
     next+=4*beat;bar++;
   }
 }
 function start(){
   if(!ctx){
     const Audio=window.AudioContext||window.webkitAudioContext;
     if(!Audio){prefs.music=prefs.fx=false;ui();return}
     ctx=new Audio();
     const master=volume(ctx.destination,.76);
     portfolio=volume(master,0);music=volume(master,0);fx=volume(master,prefs.fx?.62:0);
     echo=ctx.createDelay(1);echo.delayTime.value=beat*.75;
     const bounce=volume(music,.29);echo.connect(bounce);bounce.connect(echo);
     habitat=volume(fx,0);engine=volume(fx,0);filter=ctx.createBiquadFilter();filter.frequency.value=195;filter.connect(engine);
     low=osc('triangle',44,filter,ctx.currentTime);
     high=osc('sawtooth',88,volume(filter,.39),ctx.currentTime);
     mix();loopId=setInterval(score,175);
     ctx.onstatechange=score;ui();
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   score();
 }
 function toggle(key){
   prefs[key]=key!=='fx'&&!ctx?true:!prefs[key];
   try{localStorage.setItem('island-'+key,prefs[key]?'on':'off')}catch{}
   start();ui();
   mix();
 }
 for(const b of musicButtons)b.onclick=()=>toggle(track(b));
 fxButton.onclick=()=>toggle('fx');
 function unlock(e){
   if(e.target.closest?.('[data-music],#effects')||e.metaKey||e.ctrlKey||e.altKey)return;
   start();
   if(ctx){
     document.removeEventListener('click',unlock,true);
     document.removeEventListener('keydown',unlock,true);
   }
 }
 document.addEventListener('click',unlock,true);
 document.addEventListener('keydown',unlock,true);
 function pause(){if(ctx?.state==='running')ctx.suspend().catch(()=>{})}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(ctx)start()});
 window.addEventListener('pagehide',()=>{pause();clearInterval(loopId)});
 window.addEventListener('pageshow',e=>{if(e.persisted&&ctx){loopId=setInterval(score,175);start()}});
 ui();
 function motor(speed,active){
   if(!ctx)return;
   const t=ctx.currentTime,rpm=43+speed*3.65;
   low.frequency.setTargetAtTime(rpm,t,.077);
   high.frequency.setTargetAtTime(rpm*2.016,t,.085);
   filter.frequency.setTargetAtTime(153+speed*19,t,.085);
   habitat.gain.setTargetAtTime(active&&driving?1:0,t,.09);
   engine.gain.setTargetAtTime(active?.019+Math.min(speed/17,1)*.105:0,t,.085);
   if(driving&&!externalTrack)music.gain.setTargetAtTime(prefs.game?(active?.37:.43):0,t,.18);
 }
 function effect(type){
   if(!ctx||!prefs.fx)return;
   const t=ctx.currentTime;
   if(type==='blast'){
     note(fx,154,t,.88,.54,'triangle',.006,26);
     note(fx,70,t+.04,1.1,.28,'sine',.01,23);
     for(let i=0;i<13;i++)note(fx,280+i*65,t+i*.008,.17+i*.013,.041,'sawtooth',.003,37+i*4);
   }else if(type==='clack'||type==='land'){
     note(fx,type==='land'?89:292,t,.19,.19,'triangle',.004,47);
   }else if(type==='splash'){
     for(let i=0;i<9;i++)note(fx,240+i*59,t+.02*i,.24,.05,'sine',.009,790+i*49);
   }else if(type==='pop'){
     note(fx,210,t,.44,.38,'triangle',.012,36);
     for(let i=0;i<5;i++)note(fx,560+i*102,t+.022*i,.18,.068,'sine',.005,100+i*35);
   }else if(type==='lift'){
     note(fx,126,t,.92,.17,'triangle',.04,668);
     note(fx,190,t,.9,.09,'sine',.08,990);
   }else if(type==='bump'){
     if(t-lastHit<.35)return;
     lastHit=t;note(fx,145,t,.31,.28,'triangle',.008,35);
     note(fx,430,t,.09,.053,'square',.006,60);
   }else if(type==='jump'){
     note(fx,194,t,.41,.135,'sine',.018,721);
   }else if(type==='boost'){
     note(fx,77,t,.72,.21,'triangle',.085,350);
     note(fx,140,t+.04,.61,.09,'sine',.025,620);
   }else{
     const keys=type==='finish'?[62,66,69,74,76,81,86]:[74,81,86];
     keys.forEach((n,i)=>note(fx,hz(n),t+i*.107,.76,.165,'sine',.012));
   }
 }
 function keyClick(){
   if(!ctx||driving||!prefs.music)return;
   const t=ctx.currentTime;
   note(portfolio,1200,t,.046,.075,'square',.002,350);
   note(portfolio,305,t+.009,.086,.14,'triangle',.003,88);
 }
 // Brief call-and-response phrases. The habitat bus fades out when paused.
 function wildlife(night){
   if(!ctx||!driving||!prefs.fx)return;
   const t=ctx.currentTime+.01;
   if(night<.85&&t>=nextBird){
     const base=1480+Math.random()*1030,level=.05*(1-night);
     const song=Math.random()<.5?[1,1.35,1.16,1.21]:[1.2,.93,1.03];
     song.forEach((v,i)=>{
       const at=t+i*.164;
       note(habitat,base*v,at,.14,level,'sine',.026,base*v*(i%2?.73:1.51));
       note(habitat,base*v*2,at,.09,level*.12,'sine',.012,base*v*2.38);
     });
     nextBird=t+2.9+Math.random()*4.1;
   }
   if(night>.19&&t>=nextCricket){
     const pitch=3770+Math.random()*430;
     for(let i=0;i<5;i++)note(habitat,pitch,t+i*.043,.04,.017*night,'sine',.009,pitch*.95);
     nextCricket=t+.47+Math.random()*.44;
   }
   if(night>.68&&t>=nextOwl){
     note(habitat,528,t,.53,.042,'sine',.09,364);
     note(habitat,457,t+.59,1.08,.05,'sine',.12,333);
     nextOwl=t+9+Math.random()*10;
   }
 }
 return {effect,motor,game,keyClick,wildlife,prefs,external(on){externalTrack=on;motor(0,false);mix()}};
}
