// Adapted from React Bits SpotlightCard by David Haz, 2026.
// https://github.com/DavidHDev/react-bits/tree/main/src/content/Components/SpotlightCard
import {createRoot,createElement as h,useRef} from './assets/vendor/react.js';
import {projectNames,skillNotes} from './experience-model.js';

function SpotlightCard({name,keys}){
 const surface=useRef(null);
 function light(event){
   if(document.body.classList.contains('motion-paused')||event.pointerType==='touch')return;
   const box=surface.current.getBoundingClientRect();
   surface.current.style.setProperty('--spot', (event.clientX-box.x)+'px '+(event.clientY-box.y)+'px');
 }
 return h('div',{className:'spotlight',ref:surface,onPointerMove:light},
   h('span',{className:'eyebrow'},keys.length?'IN PRACTICE':'ADDITIONAL SKILL'),
   h('h3',null,name),
   skillNotes[name]&&h('p',null,skillNotes[name]),
   h('div',{id:'skill-proof-links'},keys.length?keys.map(id=>h('button',{key:id,'data-open-project':id},projectNames[id]+' ↗')):h('a',{href:'resume.html'},'See résumé ↗')));
}
export function mount(element){
 const root=createRoot(element);
 return (name,keys)=>root.render(h(SpotlightCard,{name,keys}));
}
