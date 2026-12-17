import {readFile,writeFile} from 'node:fs/promises';
const read=file=>readFile(file,'utf8');
const data=async(file,mime)=>'data:'+mime+';base64,'+(await readFile(file)).toString('base64');
let html=(await read('index.html')).replace(/\s*<link rel="preload"[^>]+>/g,'');
for(const name of ['assets/vendor/lenis.css','styles.css','cinematic.css','frames.css']){
 let css=await read(name);
 for(const font of ['mona-sans','brier-bold','inter','archivo','anton','newsreader'])css=css.replaceAll('assets/fonts/'+font+'.woff2',await data('assets/fonts/'+font+'.woff2','font/woff2'));
 html=html.replace('<link rel="stylesheet" href="'+name+'">',()=>'<style>'+css+'</style>');
}
for(const name of ['gsap','ScrollTrigger','lenis']){
 const file='assets/vendor/'+name+'.min.js';
 html=html.replace('<script defer src="'+file+'"></script>','<script defer src="'+await data(file,'text/javascript')+'"></script>');
}
html=html.replace('src="page-controls.js"','src="'+await data('page-controls.js','text/javascript')+'"');
const imports={};
const files=['app','dots','journey','experience-model','portfolio-data','spotlight','name','drive','arcade','assets/vendor/GLTFLoader','assets/vendor/SkeletonUtils','assets/vendor/BufferGeometryUtils','countries','rankings','vehicles','showroom','sound','hardware','particles','scene','assets/vendor/react','assets/vendor/three.core','assets/vendor/three.module'];
for(const file of files){
 let script=await read(file+'.js');
 for(const dep of files)script=script.replaceAll("'./"+dep+".js'","'sl-"+dep+"'");
 for(const dep of ['three.module','BufferGeometryUtils','SkeletonUtils'])script=script.replaceAll("'./"+dep+".js'","'sl-assets/vendor/"+dep+"'");
 script=script.replaceAll("'./three.core.js'","'sl-assets/vendor/three.core'");
 imports['sl-'+file]='data:text/javascript;base64,'+Buffer.from(script).toString('base64');
}
html=html.replace('<script type="module" src="app.js"></script>',()=>'<script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "sl-app"</script>');
for(const [path,type] of [...['about-1','about-2','about-3'].map(file=>['assets/editorial/'+file+'.jpg','image/jpeg']),['assets/sai-likith.webp','image/webp'],['assets/favicon.svg','image/svg+xml'],['assets/vendor/vanta.net.min.js','text/javascript']]){
 if(html.includes(path))html=html.replace(path,await data(path,type));
}
await writeFile('portfolio.html',html);
console.log('Created portfolio.html');
