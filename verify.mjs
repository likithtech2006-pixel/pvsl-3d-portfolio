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
const {stops,island}=await import('./island.js');
const {route,newCar}=await import('./drive.js');
const game=island(null,{shadowMap:{},setPixelRatio(){},setSize(){},render(scene){let count=0;scene.traverseVisible(o=>{if(o.isMesh)count++});assert.ok(count>25)}});
game.draw(newCar(),1,'preview',true);
for(const a of [newCar(),...stops])for(const b of stops)assert.equal(route(a,b,game.obstacles).at(-1),b);
assert.deepEqual(stops.map(s=>s.key),['profile',...projectKeys]);
for(const stop of stops)assert.equal(route(newCar(),stop,[]).at(-1),stop);
assert.ok(route(newCar(),stops[0],[[0,-6,1]]).length>1);
const portable=readFileSync('portfolio.html','utf8');
const {imports}=JSON.parse(portable.match(/<script type="importmap">(.+?)<\/script>/)[1]);
assert.ok(imports['sl-app']);
for(const uri of Object.values(imports)){
 const code=Buffer.from(uri.split(',')[1],'base64').toString();
 for(const [,name] of code.matchAll(/(?:from\s*|import\()['"]((?:sl-|\.\/)[^'"]+)['"]/g))assert.ok(imports[name],name);
}
assert.ok(!portable.includes('src="assets/'));
console.log('Verified script syntax, build assets, portable imports, chapter bounds, skill links, project data, island geometry and routes to all five stops.');

execFileSync(process.execPath,['verify-sound.mjs'],{stdio:'inherit'});

const {fly,stunts,fleet,links,land,ramps,crates,gates,outerRing,bridgeWidth,darkness,letters,topple}=await import('./arcade.js');
assert.equal(fleet.length,8);
game.size(1024,768);
for(const spec of fleet)for(const mode of ['garage','drive','map']){
 game.draw({...newCar(),vehicle:spec.id},2,mode,true);
}
for(const l of links){
 for(let d=l.main?outerRing:0;d<l.length;d+=.25){
   const x=l.x+l.ux*d,z=l.z+l.uz*d;
   assert.ok(land(x,z));
   assert.ok(game.obstacles.every(([a,b,r])=>Math.hypot(x-a,z-b)>r+bridgeWidth/2));
 }
}
for(const modifier of ['ShiftLeft','ShiftRight','ShiftModifier','Forward']){
 const car={...newCar(),flying:true,y:5,targetY:5};
 const step=keys=>{for(let i=0;i<100;i++)fly(car,new Set(keys),.01)};
 step(['ArrowUp']);assert.equal(car.z,0);assert.ok(car.y>15);
 const height=car.targetY;
 step(modifier==='Forward'?[modifier]:['ArrowUp',modifier]);
 assert.equal(height,car.targetY);assert.ok(car.z<-25);
 step(['ArrowDown']);assert.ok(car.y<8);
 for(let k=0;k<6;k++)step(['ArrowUp']);
 assert.equal(car.targetY,52);
}
const car=newCar(),prizes=[];
function trigger(props){Object.assign(car,props);stunts(car,.01,(tag,n)=>prizes.push(n))}
trigger({...ramps[0],z:ramps[0].z-2.2,v:15});
assert.ok(car.vy>0);
trigger({z:car.z-10,y:0});
trigger(crates[0]);trigger(crates[0]);
trigger({...gates[0],y:gates[0].height,flying:true});trigger(gates[0]);
assert.deepEqual(prizes,[50,50,125,300]);
console.log('Verified all vehicles, bridges, flight modifiers, climb limits, jump points and unique pickup rewards.');

for(const page of ['index.html','resume.html']){
 const content=readFileSync('dist/'+page,'utf8');
 assert.ok(content.includes('src="page-controls.js"'));
 assert.doesNotMatch(content,/\+91[- ]?\d{10}/);
}
assert.throws(()=>accessSync('dist/assets/portrait.png'));
assert.ok(!portable.includes('src="page-controls.js"'));

const {groundStep}=await import('./drive.js');
const events=[];
const testCar={...newCar(),...crates[0],v:9};
stunts(testCar,.01,()=>{});
assert.ok(testCar.vy>12);
for(let i=0;i<340;i++)groundStep(testCar,new Set(),.01,[],cue=>events.push(cue));
assert.deepEqual(events,['bump','pop']);
assert.equal(testCar.roll,0);
assert.equal(testCar.y,0);
const {launchRoll}=await import('./arcade.js');
for(const turn of [0,1,-1]){
 const stuntCar={...newCar(),vy:9,v:14,turn},sounds=[];
 launchRoll(stuntCar,turn<0?-1:1,false);
 for(let i=0;i<300;i++)groundStep(stuntCar,new Set(),.01,[],cue=>sounds.push(cue));
 assert.deepEqual(sounds,turn?['bump','pop']:['land']);
 assert.equal(stuntCar.roll,0);
 assert.equal(stuntCar.y,0);
}
const signCar={...newCar(),...letters[0],v:15};
for(let i=0;i<300;i++)topple(signCar,.01,()=>{});
assert.ok(Math.abs(signCar.letters[0].tilt)>1.5);
assert.ok(signCar.letters[0].z<letters[0].z);
assert.deepEqual([0,60,90,145].map(darkness),[0,.5,1,0]);
const boat={...newCar(),x:360,z:40,wet:true};
for(let j=0;j<200;j++)groundStep(boat,new Set(['ArrowUp']),.01,game.obstacles,()=>{});
assert.ok(!land(boat.x,boat.z)&&boat.z<25);
game.draw({...boat,clock:92},92,'drive',true);
console.log('Verified night cycle, water traversal, full-width road clearance, knockdowns and blast recovery.');
