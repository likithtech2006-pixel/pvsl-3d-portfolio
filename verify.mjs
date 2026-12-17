import assert from 'node:assert/strict';
import {readFileSync,accessSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {projectKeys,skillGroups,skillProjects,pipelines,layers,forms,chapterProgress,morphWindow} from './experience-model.js';
import {projects} from './portfolio-data.js';
for(const file of readdirSync('.').filter(name=>/\.m?js$/.test(name)))execFileSync(process.execPath,['--check',file]);
await import('./scene.js');
await import('./spotlight.js');
const html=readFileSync('dist/index.html','utf8');
for(const [,file] of html.matchAll(/(?:href|src)="(?!https:|mailto:|#)([^"]+)"/g))accessSync('dist/'+file);
assert.deepEqual(Array.from(html.matchAll(/data-project-select="(\w+)"/g),m=>m[1]),projectKeys);
assert.equal((html.match(/data-form="/g)||[]).length,forms.length);
for(const key of projectKeys){
 assert.ok(projects[key].bullets.length);
 assert.equal(layers[key].length,4);
 assert.equal(pipelines[key].length,5);
}
for(const group of skillGroups)for(const skill of group.skills)for(const key of skillProjects[skill])assert.ok(projects[key]);
assert.equal(chapterProgress(500,3500,700),0);
assert.equal(chapterProgress(-1400,3500,700),.5);
assert.equal(chapterProgress(-3300,3500,700),1);
for(const [,,,,link] of forms)assert.ok(projects[link]||html.includes('id="'+link.slice(1)+'"'));
assert.deepEqual(morphWindow(forms.length+1,forms.length+2),{from:forms.length,to:forms.length+1,mix:1});
const portable=readFileSync('portfolio.html','utf8');
const {imports}=JSON.parse(portable.match(/<script type="importmap">(.+?)<\/script>/)[1]);
assert.ok(imports['sl-app']);
for(const uri of Object.values(imports)){
 const code=Buffer.from(uri.split(',')[1],'base64').toString();
 for(const [,name] of code.matchAll(/(?:from\s*|import\()['"]((?:sl-|\.\/)[^'"]+)['"]/g))assert.ok(imports[name],name);
}
assert.ok(!portable.includes('src="assets/'));
execFileSync(process.execPath,['verify-sound.mjs'],{stdio:'inherit'});


for(const page of ['index.html','resume.html']){
 const content=readFileSync('dist/'+page,'utf8');
 assert.ok(content.includes('src="page-controls.js"'));
 assert.doesNotMatch(content,/\+91[- ]?\d{10}/);
}
assert.throws(()=>accessSync('dist/assets/portrait.png'));
assert.ok(!portable.includes('src="page-controls.js"'));
const {codes}=await import('./countries.js');
const {ranked}=await import('./rankings.js');
assert.equal(new Set(codes).size,250);
assert.equal(ranked({},'india')[0].code,'IN');
assert.equal(ranked({},'UK')[0].code,'GB');
assert.equal(ranked({BR:30,IN:150},'br')[0].rank,2);
const {record}=await import('./api/scores.js');
let shared={},version=0;
const mock={
 async read(){return {scores:{...shared},etag:String(version)}},
 async write(scores,etag){
   if(String(version)!==etag)throw Object.assign(new Error(),{name:'BlobPreconditionFailedError'});
   shared=scores;version++;
 }
};
await Promise.all([record(mock,'IN',120),record(mock,'US',165),record(mock,'IN',220)]);
await record(mock,'IN',110);
assert.deepEqual(shared,{IN:220,US:165});
await assert.rejects(record(mock,'XX',20));
await assert.rejects(record(mock,'IN',-20));
await record(mock,'IN',51007,true);
await record(mock,'IN',61008,true);
await record(mock,'US',48123,true);
await record(mock,'IN',49003,true);
assert.deepEqual(shared.laps,{IN:49003,US:48123});
assert.equal(ranked(shared.laps,'',true)[0].code,'US');
assert.equal((await import('./countries.js')).formatLap(61123),'1:01.123');
await assert.rejects(record(mock,'IN',1,true));
const {fly,fleet}=await import('./arcade.js');
assert.equal(fleet.length,9);
for(const hz of [30,60,144]){
 const p={x:0,y:0,z:0,a:0,v:0,vy:0,turn:0,targetY:3.6};
 const run=(sec,...keys)=>{for(let i=0;i<sec*hz;i++)fly(p,new Set(keys),1/hz)};
 run(6,'ArrowUp');assert.ok(p.y<=15.01&&p.y>14.9);
 run(2,'ArrowUp','ShiftLeft');assert.ok(p.z< -27&&p.z> -31&&p.v>16.9&&p.v<=17);
 p.landing=true;run(6);assert.ok(p.y<.18);
}
const {returnToCircuit,advancePodium}=await import('./adaptation/race.js');
for(const forced of [false,true]){
 let done=0,recorded=0,confetti=0,cheers=0,restored=0,terrain=false,road=true,player={state:2};
 const noop=()=>{},copy={copy:noop},filters=new Set(['racing']);
 const race={game:{player,view:{focusPoint:{isTracking:false,position:copy,smoothedPosition:copy}},inputs:{filters},
   world:{floor:{physical:{body:{setEnabled:b=>terrain=b}}},explosiveCrates:{reset:noop}},
   respawns:{getByName:()=>({})},physicalVehicle:{moveTo:()=>restored++},weather:{override:{end:noop}},
   dayCycles:{override:{end:noop}},overlay:{hide:noop},achievements:{setProgress:noop}},
   state:3,frustum:{},timer:{end:noop,group:{position:copy},elapsedTime:31.745},startAnimation:{timeline:{pause:noop}},
   checkpoints:{doorTarget:{mesh:{}},doorReached:{mesh:{}}},startingLights:{reset:noop},
   rails:{deactivate:noop},roadBody:{setEnabled:b=>road=b},bounds:{},menu:{racingButtons:{classList:{remove:noop}}},
   podium:{show:()=>{race.game.view.focusPoint.isTracking=false;confetti++},hide:noop,popConfetti:()=>confetti++},
   interactivePoint:{show:noop},sounds:{finish:{play:noop},applause:{play:()=>cheers++}}};
 returnToCircuit(race,forced,{player:1,pending:1,locked:2},(event,ms)=>{if(event==='lap')recorded=ms;else done=ms});
 if(!forced){
   assert.equal(done,0);assert.equal(recorded,31745);assert.equal(player.state,2);
   assert.equal(confetti,1);assert.equal(race.game.view.focusPoint.isTracking,false);
   advancePodium(race,2.1);assert.equal(confetti,2);assert.equal(cheers,1);
   advancePodium(race,3.5);assert.equal(race.celebration,null);
 }else assert.equal(confetti,0);
 assert.ok(terrain&&!road&&race.game.view.focusPoint.isTracking);
 assert.deepEqual([...filters],['wandering']);assert.equal(player.state,1);assert.equal(restored,forced?1:2);
 assert.equal(done,forced?0:31745);
}
assert.doesNotMatch(html,/Iron Man|Circuit City/i);
assert.equal(html.match(/<article data-repo=/g).length,5);
assert.doesNotMatch(readFileSync('drive.js','utf8'),/dialog\.close\(['"]|location\.hash/);
assert.ok(readdirSync('dist/assets/folio/sounds',{recursive:true}).filter(s=>s.endsWith('.mp3')).length>=80);
console.log('Verified nine rides, flight and descent, race cleanup, local times, country standings and project links.');
