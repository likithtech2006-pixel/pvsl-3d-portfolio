export const clamp=(value,min=0,max=1)=>Math.min(max,Math.max(min,value));
export const smooth=value=>{const x=clamp(value);return x*x*(3-2*x);};
export function morphWindow(progress,length){const q=clamp(progress,0,length-1);const from=Math.min(Math.floor(q),length-2);return {from,to:from+1,mix:q-from};}
export const projectKeys=['rfq','shuttle','dsa','agent'];
export const projectNames={rfq:'RFQ Intelligence',shuttle:'VIT Shuttle Tracker',dsa:'DSA Dependency Mapper',agent:'Smart College Assistant'};
export const galleryCopy=[['AI + FULL STACK','Intelligence for every quotation.','An AI procurement platform that turns supplier documents into clear comparisons.'],['MOBILE + REAL TIME','A smarter way around campus.','Live shuttle locations, predicted arrivals, and connected campus routes.'],['INTERACTIVE LEARNING','See the path. Connect the dots.','A visual map of the prerequisites behind Data Structures and Algorithms.'],['AGENTIC AI','Small tasks. Smarter agents.','A tool-calling assistant for attendance, fees, results, and everyday campus tasks.']];
export const forms=[
 ['1,447','Unit tests across 49 suites','I tested quotation parsing, supplier comparisons and access controls for my manufacturing procurement platform.','RFQ platform','rfq','Testing'],
 ['5','Tools in one AI assistant','I connected LangChain and Ollama to five campus tools covering attendance, results, fee balances, hostel fees and library fines.','College assistant','agent','AI tools'],
 ['200+','LeetCode problems solved','I practise data structures and algorithms on LeetCode. I also built a visual map that shows which topics to learn first.','Dependency mapper','dsa','Practice'],
 ['8.9','CGPA out of 10','I study Computer Science with a specialisation in Information Security at VIT Vellore. My B.Tech runs from 2024 to 2028.','Education and research','#journey','Education']
];
export const layers={
 rfq:[['INTERFACE','React + Three.js','Buyer, vendor, and admin workflows with an interactive STEP/CAD viewer.'],['SERVICES','Node.js + Express','93 REST endpoints, authentication, audit trails, and quotation workflows.'],['DATA','MongoDB + OCR','15 data models with document parsing, email ingestion, and deterministic validation.'],['INTELLIGENCE','LLM analyst','Account-scoped analysis and AI-assisted negotiation; deployed on AWS EC2.']],
 shuttle:[['INTERFACE','Flutter','A mobile interface for shuttle locations, stops, routes, and status.'],['MAP','Google Maps API','Live vehicle positions, route information, and ETA presentation.'],['SYNC','Firebase','Real-time data synchronisation across the campus application.'],['INFORMATION','Routes + arrivals','Stop information, route management, and arrival estimates.']],
 dsa:[['INTERFACE','HTML + CSS','An interactive browser-based learning map.'],['LOGIC','JavaScript','Topic navigation and multiple prerequisite paths.'],['DATA','JSON import / export','Portable topic descriptions and learning-path definitions.'],['STRUCTURE','Dependency graph','Relationships between DSA topics, with administration tools.']],
 agent:[['INTERFACE','Natural-language requests','A college assistant built around practical campus questions.'],['ORCHESTRATION','LangChain AgentExecutor','Tool-calling architecture selects and invokes relevant functions.'],['TOOLS','Five campus tool types','Attendance, results, fee balance, hostel fees, and library fines.'],['MODEL','Ollama + Python','LLM interaction and prompt engineering connect requests to tools.']]
};
export const pipelines={rfq:['INGEST','EXTRACT','VALIDATE','COMPARE','ANALYSE'],shuttle:['LOCATE','SYNC','MAP','ESTIMATE','DISPLAY'],dsa:['IMPORT','CONNECT','VALIDATE','NAVIGATE','EXPORT'],agent:['REQUEST','PLAN','SELECT TOOL','EXECUTE','RESPOND']};
export const skillGroups=[
 {name:'Languages',description:'Languages I use to turn ideas into working software.',skills:['Python','JavaScript','Java','C / C++','SQL']},
 {name:'AI & Intelligence',description:'Agents, language models, and document intelligence connected to practical tasks.',skills:['LangChain','Ollama','LLMs','OCR']},
 {name:'Web & Mobile',description:'Interfaces, APIs, mobile experiences, and interactive 3D.',skills:['React','Node.js','Three.js','Flutter','HTML / CSS']},
 {name:'Cloud & Data',description:'Deployment, persistence, and real-time data synchronisation.',skills:['AWS','MongoDB','Firebase','MySQL']}
];
export const skillProjects={Python:['agent'],JavaScript:['rfq','dsa'],Java:[],'C / C++':[],SQL:[],LangChain:['agent'],Ollama:['agent'],LLMs:['rfq','agent'],OCR:['rfq'],React:['rfq'],'Node.js':['rfq'],'Three.js':['rfq'],Flutter:['shuttle'],'HTML / CSS':['dsa'],AWS:['rfq'],MongoDB:['rfq'],Firebase:['shuttle'],MySQL:[]};
export const milestones=[['2024','VIT Vellore'],['2025','Cybersecurity research'],['2026','IBM Agentic AI'],['2028','Expected graduation']];
export function chapterProgress(rectTop,height,viewport){return clamp(-rectTop/Math.max(1,height-viewport));}

export const skillNotes={
 Python:'I wrote the five campus tools that the college assistant calls.',
 JavaScript:'I used JavaScript for the procurement API and the interactive DSA graph.',
 LangChain:'AgentExecutor selects and calls the right campus tool for each request.',
 Ollama:'Ollama runs the language model behind the college assistant.',
 LLMs:'I connected language models to supplier comparisons and campus records.',
 OCR:'I extract line items from supplier quotations for validation and comparison.',
 React:'I built buyer, vendor and admin interfaces for the quotation platform.',
 'Node.js':'I built the Express API for quotation intake and supplier comparison.',
 'Three.js':'I built a 3D viewer for STEP and CAD files in the procurement workflow.',
 Flutter:'I built the mobile interface for live bus locations, routes and arrivals.',
 'HTML / CSS':'I built the interface for exploring prerequisites between DSA topics.',
 AWS:'I deployed the manufacturing RFQ platform on EC2.',
 MongoDB:'I used 15 data models to organise the procurement platform.',
 Firebase:'I synchronised live shuttle locations across the mobile app.'
};
