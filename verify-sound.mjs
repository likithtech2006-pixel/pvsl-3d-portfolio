import assert from 'node:assert/strict';
import {setupSound} from './sound.js';

// Exercise the scheduling and preferences independently of the audio device.
const events=[],listeners={},prefs=new Map();
function param(){
 const record=(...args)=>{assert.ok(args.every(Number.isFinite));events.push(args)};
 return {value:0,setValueAtTime:record,linearRampToValueAtTime:record,
   exponentialRampToValueAtTime:record,setTargetAtTime:record};
}
function node(){return {connect(){},disconnect(){},frequency:param(),delayTime:param(),gain:param(),
 start(at){events.push(['start',at])},stop(at){events.push(['stop',at])}}}
class Audio {
 currentTime=1;state='running';destination=node();
 createGain=node;createBiquadFilter=node;createOscillator=node;createDelay=node;
 suspend(){this.state='suspended';return Promise.resolve()}
 resume(){this.state='running';return Promise.resolve()}
}
const button=()=>({setAttribute(k,v){this[k]=v},querySelector(){return this}});
const music=[button(),button(),button()],fx=button();
music[2].dataset={music:'game'};
globalThis.window={AudioContext:Audio,addEventListener(k,cb){listeners[k]=cb}};
globalThis.document={getElementById:()=>fx,querySelectorAll:()=>music,
 addEventListener(k,cb){listeners[k]=cb},removeEventListener(){}};
globalThis.localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
const sound=setupSound();
try{
 assert.equal(events.length,0);
 listeners.click({target:{}});
 assert.ok(events.filter(e=>e[0]==='start').length>10);
 assert.ok(music.every(b=>b['aria-pressed']==='true'));
 music[0].onclick();
 assert.ok(music.slice(0,2).every(b=>b['aria-pressed']==='false'));
 assert.equal(music[2]['aria-pressed'],'true');
 assert.equal(prefs.get('island-music'),'off');
 sound.game(true);
 music[2].onclick();
 assert.equal(prefs.get('island-game'),'off');
 music[2].onclick();
 sound.game(false);
 music[0].onclick();
 const clicks=events.length;
 sound.keyClick();
 assert.ok(events.length>clicks);
 sound.game(true);
 for(const type of ['stamp','jump','boost','finish','bump','pop','lift','splash','clack','land','blast']){
   const n=events.length;sound.effect(type);assert.ok(events.length>n);
 }
 const day=events.length;sound.wildlife(0);assert.ok(events.length>day);
 const dusk=events.length;sound.wildlife(1);assert.ok(events.length>dusk);
 fx.onclick();
 const n=events.length;sound.effect('jump');assert.equal(events.length,n);
 sound.motor(17,true);assert.ok(events.length>n);
 sound.motor(0,false);
 assert.equal(prefs.get('island-fx'),'off');
 console.log('Passed both music tracks, skill clicks, eleven game effects, engine parameters and independent mute controls with a simulated Web Audio context.');
}finally{listeners.pagehide()}
