import {mkdir,cp,rm} from 'node:fs/promises';
import './vendor.mjs';
await rm('dist',{recursive:true,force:true});
await mkdir('dist');
for(const name of ['index.html','page-controls.js','styles.css','cinematic.css','frames.css','app.js','dots.js','journey.js','experience-model.js','portfolio-data.js','scene.js','name.js','drive.js','arcade.js','countries.js','rankings.js','vehicles.js','showroom.js','sound.js','hardware.js','particles.js','spotlight.js','resume.html','assets'])await cp(name,'dist/'+name,{recursive:true,filter:path=>!path.endsWith('portrait.png')&&!path.endsWith('.DS_Store')});
console.log('Static production site built in dist/');
