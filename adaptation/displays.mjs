import sharp from 'sharp';
import fs from 'node:fs/promises';
const root='../../assets/folio/';
const items=[
 ['RFQ Intelligence','Supplier comparison','React • Node.js • MongoDB','93 REST endpoints','1,447 tests','#dbff50'],
 ['VIT Shuttle Tracker','Live campus routes','Flutter • Firebase • Maps','Live GPS','Arrival times','#77f4e6'],
 ['DSA Mapper','Prerequisite graph','JavaScript • HTML • CSS','Learning paths','JSON export','#ffb675'],
 ['College Assistant','AI for campus services','Python • LangChain • Ollama','5 tools','IBM education','#cfbaff']
];
const url='pvsl-portfolio.vercel.app';
const projects=[],lab=[];
async function write(file,svg){
 await fs.mkdir(root+file.slice(0,file.lastIndexOf('/')),{recursive:true});
 await sharp(Buffer.from(svg)).png().toFile(root+file);
}
for(const [i,[title,sub,stack,a,b,color]] of items.entries()){
 const images=[];
 for(const [j,[headline,detail]] of [[title,sub],[a,b],[sub,stack]].entries()){
   const name=i+'-'+j+'.png';
   images.push(name);
   let shapes='';
   for(let k=0;k<16;k++){
     const x=814+Math.cos(k*.393)*144,y=305+Math.sin(k*.393)*144;
     shapes+='<path stroke="'+color+'" stroke-width="3" opacity=".35" d="M814 305 L'+x+' '+y+'"/><circle fill="'+color+'" cx="'+x+'" cy="'+y+'" r="'+(5+(k*i+k+j)%6*2)+'"/>';
   }
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="576"><rect width="1024" height="576" fill="#0d2322"/>'+shapes+'<g fill="'+color+'" font-family="Arial" font-weight="bold"><text x="54" y="78" font-size="28">PV SAI LIKITH    /    PROJECT 0'+(i+1)+'</text><text x="54" y="278" font-size="55" fill="white">'+headline+'</text><text x="54" y="348" font-size="32">'+detail+'</text><text x="54" y="510" font-size="23">'+stack+'</text></g></svg>';
   await write('projects/images/'+name,svg);

   if(i===0&&j<2)await write('timeMachine/timeMachineScreen'+(j?'MGS':'Folio')+'.png',svg);
 }
 projects.push({title,titleSmall:title.split(' '),url:'Open case study',attributes:{role:['developer'],with:stack.split(' • ')},distinctions:[],images});

}
for(const [name,txt] of Object.entries({Hetic:'VIT VELLORE',Uzik:'DSA MAPPER',ImmersiveGarden:'VIT SHUTTLE',Freelancer:'RFQ INTELLIGENCE',IRLTeacher:'AWS CLOUD',OnlineTeacher:'AI AGENTS'})){
 await write('career/career'+name+'.png','<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="180"><rect width="100%" height="100%" fill="black"/><text x="512" y="126" fill="red" font-family="Arial" text-anchor="middle" font-weight="bold" font-size="102">'+txt+'</text></svg>');
}
lab.length=0;
const entries=[['Glint','glint','macOS • Swift'],['LR Parser Visualizer','LR-Parser-Visualizer','Compiler design'],['PII Sanitization Gateway','pii-sanitization-gateway','Document privacy'],['SkillBench','skillbench','Claude Code skill'],['Launch Lab','launch-lab','Claude Code skill']];
for(const [i,[title,slug,tag]] of entries.entries()){
 const image='oss-'+i+'.png';
 lab.push({title,url:'https://github.com/likithtech2006-pixel/'+slug,image,imageMini:image});
 const bars=Array.from({length:9},(_,j)=>'<path stroke="#daff58" stroke-width="6" opacity="'+(.2+j*.09)+'" d="M'+(645+j*32)+' 65 v'+(35+Math.abs(Math.sin(i+j*.6))*85)+'"/>').join('');
 await write('lab/images/'+image,'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="576"><rect width="1024" height="576" fill="#112721"/>'+bars+'<g font-family="Arial" font-weight="bold" fill="#dcff48"><text x="56" y="103" font-size="32">OPEN SOURCE    /    0'+(i+1)+'</text><text x="56" y="309" fill="white" font-size="65">'+title+'</text><text x="56" y="386" font-size="40">'+tag+'</text><text x="56" y="501" font-size="25">PV SAI LIKITH    /    GITHUB</text></g></svg>');
}
const social=['GitHub','LinkedIn','LeetCode','Email'].map((name,i)=>({name,url:['https://github.com/likithtech2006-pixel','https://www.linkedin.com/in/sai-likith-16568b374/','https://leetcode.com/u/sailikith_11/','mailto:likithtech2006@gmail.com'][i],align:i<2?'right':'left'}));
for(const [name,data] of Object.entries({social,projects,lab}))await fs.writeFile('custom/data/'+name+'.js','export default '+JSON.stringify(data));
