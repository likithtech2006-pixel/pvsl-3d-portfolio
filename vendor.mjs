import {readFile, writeFile, copyFile} from 'node:fs/promises';
const dest='assets/vendor/';
await copyFile('node_modules/@vercel/analytics/dist/index.mjs',dest+'analytics.js');
for (const file of ['gsap/dist/gsap.min.js','gsap/dist/ScrollTrigger.min.js','lenis/dist/lenis.min.js','lenis/dist/lenis.css']) {
  await copyFile('node_modules/'+file,dest+file.split('/').pop());
}
for(const dep of ['react','react-dom','scheduler','lenis'])await copyFile('node_modules/'+dep+'/LICENSE',dest+dep+'-LICENSE.txt');
// These four production modules have only synchronous, package-name imports.
let source='const packages = Object.create(null);\n';
for (const [name,file] of Object.entries({react:'react',scheduler:'scheduler','react-dom':'react-dom',client:'react-dom-client'})) {
  const code=await readFile('node_modules/'+(name==='client'?'react-dom':name)+'/cjs/'+file+'.production.js','utf8');
  source+='((exports,require)=>{\n'+code+'\n})(packages["'+name+'"]={}, name=>packages[name]);\n';
}
await writeFile(dest+'react.js', source+'export const {createElement, useRef}=packages.react, {createRoot}=packages.client;\n');
try {await copyFile('node_modules/vanta/dist/vanta.net.min.js',dest+'vanta.net.min.js')}
catch(e){if(e.code!=='ENOENT')throw e}

const html=await readFile('index.html','utf8');
const url=await readFile(dest+'vanta.net.min.js').then(()=>dest+'vanta.net.min.js',()=> 'https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.net.min.js');
const revised=html.replace(/<meta name="vanta-net" content="[^"]+">/,'<meta name="vanta-net" content="'+url+'">');
if(html!==revised)await writeFile('index.html',revised);
for(const file of ['loaders/GLTFLoader.js','utils/BufferGeometryUtils.js','utils/SkeletonUtils.js']){
 const code=(await readFile('node_modules/three/examples/jsm/'+file,'utf8')).replaceAll("'three'","'./three.module.js'").replaceAll("'../utils/","'./");
 await writeFile(dest+file.split('/').pop(),code);
}
