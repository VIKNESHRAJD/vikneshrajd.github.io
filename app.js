import {MORPH_SECONDS,morphPoint,brainCloud} from './projects/orbit/metamorph.js?v=7.6.4';
import {initGitHub} from './github-sync.js?v=7.4.2';
import {buildScene,sceneOrder,sceneGroups,sceneNames,sceneTints,SCENE_SECONDS,nextScene,pose} from './scene-geometry.js?v=7.6.3';
import {initAssistant} from './assistant.js?v=7.5.1';
import {makeGPU,getLibraryStatus} from './graphics.js?v=7.6.4';
import {portraitPoints} from './portrait.js?v=3.1.1';
import {createUniverse} from './universe.js?v=7.5.0';
'use strict';
const $=id=>document.getElementById(id);
let prefs={};try{prefs=JSON.parse(localStorage.getItem('vd-experience-v3')||'{}')||{}}catch{}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||prefs.reduced===true;
if(reduced)document.documentElement.classList.add('reduce-motion');
const projects=[
  {
    "title": "DataPilot AI",
    "category": "AI Engineering",
    "status": "In development",
    "shape": "network",
    "desc": "An AI-powered research and data science platform integrating dataset discovery, automated preprocessing, LLM reasoning, multi-agent orchestration and research memory.",
    "focus": "Dataset discovery · automated preprocessing · multi-agent workflows · research memory. These are project objectives, not claims of finished functionality.",
    "tags": [
      "Python",
      "LLMs",
      "AI Agents",
      "Ollama",
      "RAG"
    ],
    "url": "https://github.com/VIKNESHRAJD/DataPilot-AI"
  },
  {
    "title": "DNA Variant Effect Prediction",
    "category": "Research",
    "status": "Ongoing research",
    "shape": "dna",
    "desc": "Hybrid CNN and Hidden Markov Model architecture for genetic variant pathogenicity prediction using ClinVar and GRCh38.",
    "focus": "Reference and alternate sequences, gene-disjoint evaluation, probability calibration and uncertainty. Research only; not a clinical diagnostic tool.",
    "tags": [
      "CNN",
      "HMM",
      "ClinVar",
      "GRCh38",
      "Bioinformatics"
    ],
    "url": "https://github.com/VIKNESHRAJD/DNA-Variant-HMM"
  },
  {
    "title": "Aquatic AI",
    "category": "Research",
    "status": "Academic project · ICRTEM 2025",
    "shape": "wave",
    "desc": "Aquatic mammal sound classification using CNN-GRU with Wav2Vec 2.0 for bioacoustic monitoring.",
    "focus": "Audio representations, temporal learning and aquatic species identification. A conference contribution is listed in the résumé.",
    "tags": [
      "CNN",
      "GRU",
      "Wav2Vec 2.0",
      "Audio"
    ],
    "url": "https://github.com/VIKNESHRAJD/AQUATIC-AI"
  },
  {
    "title": "Deepfake Detection",
    "category": "Deep Learning",
    "status": "Academic project",
    "shape": "grid",
    "desc": "Xception CNN-LSTM architecture for manipulated video detection using FaceForensics++.",
    "focus": "Video frame extraction, image preprocessing, augmentation and spatial-temporal classification.",
    "tags": [
      "Xception",
      "LSTM",
      "Computer Vision",
      "FaceForensics++"
    ]
  },
  {
    "title": "NeuroMath",
    "category": "Deep Learning",
    "status": "Experiments",
    "shape": "network",
    "desc": "Exploring the mathematical foundations of neural networks through practical implementations.",
    "focus": "Activation functions, loss functions, gradient flow and neural network experiments.",
    "tags": [
      "NumPy",
      "Jupyter",
      "Mathematics"
    ],
    "url": "https://github.com/VIKNESHRAJD/NeuroMath"
  },
  {
    "title": "Web Applications",
    "category": "Engineering",
    "status": "Selected development work",
    "shape": "grid",
    "desc": "Interactive AI-driven web applications and data visualization platforms.",
    "focus": "Responsive interfaces and practical applications built using web technologies and Python.",
    "tags": [
      "HTML",
      "CSS",
      "JavaScript",
      "Streamlit"
    ]
  },
  {
    "title": "IoT Wearable Safety",
    "category": "Engineering",
    "status": "Conference · NCRACE 2024",
    "shape": "sphere",
    "desc": "An IoT-integrated wearable device concept for enhanced fire detection and navigation assistance.",
    "focus": "Wearable technology, environmental safety and intelligent navigation assistance.",
    "tags": [
      "IoT",
      "Wearables",
      "Safety"
    ]
  }
];
const showcaseLinks={
  "DataPilot AI": "projects/datapilot-ai.html",
  "DNA Variant Effect Prediction": "projects/dna-variant-hmm.html",
  "Aquatic AI": "projects/aquatic-ai.html",
  "Deepfake Detection": "projects/deepfake-detection.html",
  "NeuroMath": "projects/neuromath.html",
  "Web Applications": "projects/web-applications.html",
  "IoT Wearable Safety": "projects/iot-wearable-safety.html"
};
const skills=[
  [
    "Languages",
    [
      "Python",
      "R",
      "C",
      "C++",
      "SQL",
      "PL/SQL"
    ]
  ],
  [
    "AI & deep learning",
    [
      "Machine Learning",
      "CNN",
      "LSTM",
      "GRU",
      "Transformers",
      "LLMs",
      "Agentic AI"
    ]
  ],
  [
    "Probabilistic research",
    [
      "HMM",
      "Bayesian Networks",
      "Kalman Filters",
      "DBN",
      "Calibration"
    ]
  ],
  [
    "Data science",
    [
      "NumPy",
      "Pandas",
      "SciPy",
      "scikit-learn",
      "Matplotlib",
      "Power BI",
      "KNIME",
      "JASP"
    ]
  ],
  [
    "Engineering",
    [
      "Docker",
      "Kubernetes",
      "Git",
      "GitHub",
      "HTML",
      "CSS",
      "JavaScript",
      "Streamlit"
    ]
  ],
  [
    "Tools & systems",
    [
      "Jupyter",
      "VS Code",
      "Anaconda",
      "Eclipse",
      "Android Studio",
      "Ollama",
      "macOS",
      "Linux",
      "Windows"
    ]
  ]
];
const topics=[{title:'About me',text:'I’m Vikneshraj Durairaj, pursuing M.Sc. Data Science at SASTRA University and MBA Systems, with a B.Sc. in Artificial Intelligence.',tags:['Education','Research','Engineering']},...projects,{title:'Conferences',text:'ICRTEM 2025 — Aquatic Mammal Classification Using Deep Learning-Driven Audio Analysis: A Bioacoustic Approach. NCRACE 2024 — Empowering Safety: An IoT-Integrated Wearable Device for Enhanced Fire Detection and Navigation Assistance.',tags:['2025','2024'],anchor:'#research'},{title:'Technical skills',text:'Python, R, C/C++, SQL, machine learning, deep learning, probabilistic models, data analytics and development tools. Some are ongoing learning areas.',tags:['AI','Data Science','Engineering'],anchor:'#skills'},{title:'Collaborate',text:'Open to conversations about AI, data science, scientific research and intelligent automation. Contact me at vikneshrajd@proton.me.',tags:['Contact'],anchor:'#contact'}];
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function tags(arr=[]){const wrap=el('div','tags');arr.forEach(t=>wrap.append(el('span','tag',t)));return wrap}
function link(text,url){const a=el('a','pill',text);a.href=url;if(url.startsWith('http')){a.target='_blank';a.rel='noopener noreferrer'}return a}
function showDetails(p){const c=$('detailContent');c.replaceChildren(el('p','eyebrow',p.status||'EXPLORE THE MIND'),el('h2','',p.title),el('p','lead',p.desc||p.text));if(p.focus)c.append(el('p','muted',p.focus));c.append(tags(p.tags));const actions=el('div','actions');if(showcaseLinks[p.title])actions.append(link('Explore full case study ↗',showcaseLinks[p.title]));if(p.url)actions.append(link('View repository ↗',p.url));if(p.anchor){const a=link('Go to section ↓',p.anchor);a.onclick=()=>$('detailDialog').close();actions.append(a)}if(actions.childNodes.length)c.append(actions);c.querySelector('h2').id='detailTitle';const photo=photoMap[p.title];if(photo){const image=el('img','prism-detail-photo');image.alt='';image.src='projects/orbit/'+photo[0]+'.webp';c.prepend(image)}$('detailDialog').classList.toggle('prism-project',Boolean(photo));$('detailDialog').showModal()}
for(const [name,list] of skills){const b=el('article','skill');b.append(el('h3','',name),tags(list));$('skillsGrid').append(b)}
// Seeded geometry: original point clouds, no external graphics dependencies.
let seed=123456;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}const tau=Math.PI*2;
function shape(name,n){if(name==='portrait')return portraitPoints(n);if(['brain','dna','mac','mainframe','blackhole'].includes(name))return buildScene(name,n);const out=[];for(let i=0;i<n;i++){let x,y,z;const a=rand()*tau,b=Math.acos(2*rand()-1),r=.8+rand()*.2;
 if(name==='wave'){x=(rand()-.5)*2.1;z=(rand()-.5)*1.2;y=Math.sin(x*10+z*6)*(.12+.36*Math.exp(-x*x*2))+(rand()-.5)*.12}
 else if(name==='grid'){x=(Math.floor(rand()*19)/18-.5)*1.8;y=(Math.floor(rand()*15)/14-.5)*1.5;z=Math.sin(x*6+y*5)*.25+(rand()-.5)*.1}
 else if(name==='network'){const hubs=[[0,0,0],[-.65,.35,.4],[.7,.4,-.2],[-.5,-.6,-.2],[.45,-.55,.5],[0,.6,.4]];const h=hubs[i%hubs.length];x=h[0]+Math.sin(b)*Math.cos(a)*r*.32;y=h[1]+Math.cos(b)*r*.32;z=h[2]+Math.sin(b)*Math.sin(a)*r*.32}
 else{x=Math.sin(b)*Math.cos(a)*r;y=Math.cos(b)*r;z=Math.sin(b)*Math.sin(a)*r}
 out.push([x,y,z,.35+rand()*.65,1])}return out}
function setup(canvas){const ctx=canvas.getContext('2d');let w=0,h=0,d=1;return {ctx,resize(){const nw=canvas.clientWidth,nh=canvas.clientHeight,nd=Math.min(devicePixelRatio||1,2);if(nw!==w||nh!==h||nd!==d){w=nw;h=nh;d=nd;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0)}return [w,h]}}}
function project(v,ang,tilt,scale,cx,cy){const co=Math.cos(ang),si=Math.sin(ang),ct=Math.cos(tilt),st=Math.sin(tilt),x=v[0]*co-v[2]*si,z=v[0]*si+v[2]*co,y=v[1]*ct-z*st,zz=v[1]*st+z*ct;const perspective=3.5/(3.5-zz);return [cx+x*scale*perspective,cy+y*scale*perspective,zz,perspective]}
function materiaColor(v,m){const [x,y,z,,tone=1]=v;let c;const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);if(m===1)c=mix([51,36,31],[232,176,140],Math.max(0,Math.min(1,(tone-.12)/.73)));else if(m===2)c=mix([4,48,168],[158,250,255],tone);else if(m===3)c=Math.hypot(x,z)>.24?[196,201,184]:Math.sin(y*34)>0?[61,163,145]:[224,122,64];else if(m===4)c=Math.abs(x)<.4&&y<-.02&&y>-.62&&z>.38?[60,105,80]:[201,186,153];else if(m===5)c=mix([255,227,156],[217,82,19],Math.min(1,Math.hypot(x,y,z)));else c=mix([71,87,102],[191,196,184],tone);return c.map(n=>Math.round(n)).join(',')}
function drawCloud(engine,points,angle,tilt=.12,offset=.5,zoom=1,portrait=false,tint=null,material=0){const [w,h]=engine.resize();if(!w||!h)return;const c=engine.ctx,scale=Math.min(w*.35,h*.41)*zoom;c.clearRect(0,0,w,h);const cx=w*.53,cy=h*offset,front=tint?tint.map(v=>Math.round(255*(v*.45+.55))).join(','):'210,228,255',back=tint?tint.map(v=>Math.round(255*(v*.78+.22))).join(','):'111,156,228';let lastRgb;for(const v of points){const [x,y,z,p]=project(v,angle,tilt,scale,cx,cy);const alpha=portrait?Math.min(1,(v[4]??1)*(.85+v[3]*.25)):Math.max(.09,Math.min(.95,(z+1.35)/2.5*v[3]*(tint?1.65:1)))*(v[4]??1);const rgb=z>0?front:back;const colour=material?materiaColor(v,material):portrait?(engine.ctx.canvas.id==='heroCanvas'?(x<cx&&y<cy?'213,235,255':x>cx?'178,191,255':'156,207,255'):'174,208,255'):rgb;if(colour!==lastRgb){c.fillStyle='rgb('+colour+')';lastRgb=colour}c.globalAlpha=alpha;const s=(portrait?(1.25+v[3]*.95):(.65+v[3]*.9))*p;c.fillRect(x,y,s,s)}c.globalAlpha=1}
function engine(id){const gpu=makeGPU($(id));return gpu&&!gpu.failed?{gpu}:setup($(id))}
// NEBULA shares the existing frame clock. No extra animation loop.
const efficient=prefs.quality==='eco';
const constrained=prefs.quality!=='high'&&((navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||navigator.connection?.saveData);
const dustCanvas=$('nebulaDust');
const dust=prefs.dust===true&&!reduced?dustCanvas.getContext('2d'):null;
const grains=Array.from({length:dust?(efficient||constrained?24:78):0},(_,i)=>[
 (i*.618034)%1,(i*.414214)%1,.3+(i*37%71)/100
]);
let lastDust=-1;
function atmosphere(t){
 if(!dust||t-lastDust<.04)return;
 lastDust=t;dustCanvas.hidden=false;
 const w=dustCanvas.clientWidth,h=dustCanvas.clientHeight;
 if(!w||!h)return;
 if(dustCanvas.width!==w||dustCanvas.height!==h){dustCanvas.width=w;dustCanvas.height=h}
 dust.clearRect(0,0,w,h);
 for(const [u,v,d] of grains){
  const x=u*w+Math.sin(t*.16+v*8)*7*d+sx*18*d,y=((v+1-t*.008*d%1)%1)*h;
  dust.globalAlpha=d*(.42+.18*Math.sin(t*.8+u*31))*Math.min(1,Math.abs(u-.53)*4);
  dust.fillStyle=u>.5?'#c0afff':'#a9deff';
  dust.beginPath();dust.arc(x,y,d*1.45,0,Math.PI*2);dust.fill();
 }
}
let dprCap=efficient?1:constrained?1.2:1.75,slowFrames=0;
function adaptResolution(elapsed){
 if(prefs.quality==='high'||efficient||constrained||elapsed>150)return;
 slowFrames=Math.max(0,slowFrames+(elapsed>29?1:-1));
 if(slowFrames>=32){dprCap=1.2;slowFrames=0}
}
const heroEngine=engine('heroCanvas'),heroShapes=['portrait','brain','dna','mac','blackhole','mainframe'],heroLabels=['IDENTITY','INTELLIGENCE','GENOMICS','SYSTEMS','DISCOVERY'],count=efficient?5000:prefs.quality==='high'?24000:constrained?8000:innerWidth<600?10500:24000;
const clouds=heroShapes.map(s=>shape(s,count)),heroTints=sceneTints;
// Surface models are loaded separately so the existing particle engine stays usable.
const surfaceCanvas=$('dimensionCanvas'),brainImage=$('brainReference');
let surface=null,surfaceIndex=-1,surfaceStart=0,previousSurface=-1,lastParticleGoal=null,brainReady=false,visibleSurface=-1,visibleBlend=0,departBlend=0;
if(brainImage)brainImage.decode().then(()=>{brainReady=true;try{clouds[1]=brainCloud(brainImage,count)}catch{}}).catch(()=>{});
if(surfaceCanvas&&!new URLSearchParams(location.search).has('renderer')){
 import('./projects/orbit/dimension.js?v=7.6.4').then(({createDimension})=>{
  surface=createDimension(surfaceCanvas,portraitPoints(24000));
  surfaceCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();surface=null;surfaceCanvas.style.opacity='0';$('heroCanvas').style.opacity='1'});
 }).catch(()=>{surface=null});
}
function renderSurface(index,time,angle,tilt,scale,paused,rebuilding){
 if(index!==surfaceIndex||rebuilding){previousSurface=visibleSurface;departBlend=visibleBlend;surfaceIndex=index;surfaceStart=time}
 const elapsed=time-surfaceStart,departing=!paused&&!rebuilding&&previousSurface>0&&elapsed<.30;
 const active=departing?previousSurface:index,available=active>0&&(active===1&&brainReady||surface);
 let blend=!available||rebuilding?0:departing?departBlend*Math.max(0,1-elapsed/.30):paused?1:Math.min(1,Math.max(0,(elapsed-1.65)/.70));
 try{
  const image=active===1&&brainReady;
  brainImage.style.opacity=String(image?blend:0);
  brainImage.style.transform=paused?'none':`perspective(900px) rotateY(${angle*5}deg) rotateX(${tilt*5}deg) scale(${1+.012*Math.sin(time*.6)})`;
  if(blend>0&&!image&&surface)surface.draw(active,{angle,tilt,scale,time,dpr:dprCap});
  surfaceCanvas.style.opacity=String(image?0:blend);
 }catch(e){console.warn('Surface fallback:',e.message);surface=null;blend=0;surfaceCanvas.style.opacity='0';brainImage.style.opacity='0'}
 visibleSurface=blend>0?active:-1;visibleBlend=blend;
 $('heroCanvas').style.opacity=String(1-blend);
 return departing?0:blend;
}

let canvasFrom=clouds[0],canvasTarget=clouds[0],canvasStart=0,heroPoints=clouds[0].map(v=>v.slice()),lastShape=0,selectedShape=null,paused=reduced,px=0,py=0,sx=0,sy=0,clock=0,heroClock=0,autoStart=0,autoOrigin=0,rebuildUntil=0;
const shapeControls=$('shapeControls');
function autoUI(){const enabled=selectedShape===null;$('autoMorph').setAttribute('aria-pressed',String(enabled));$('autoMorph').textContent=enabled?'Auto morph: on':'Auto morph: off'}
function syncShape(i){const group=sceneGroups[i];$('shapeLabel').textContent=` / 0${group+1} — ${heroLabels[group]} · ${sceneNames[i]}`; $('sceneName').textContent=sceneNames[i];$('systemVariant').hidden=group!==3;$('systemVariant').textContent=i===3?'Vintage':'Macintosh';[...shapeControls.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===group)));document.documentElement.dataset.heroScene=heroShapes[i]}
function selectShape(i){selectedShape=i;lastShape=i;rebuildUntil=0;syncShape(i);autoUI()}
heroLabels.forEach((label,i)=>{const b=el('button','shape-button','');b.type='button';b.setAttribute('aria-pressed',String(i===0));b.title=sceneNames[i];b.dataset.sceneCue=heroShapes[i];b.setAttribute('aria-label',sceneNames[i]);b.onclick=()=>selectShape(i);shapeControls.append(b)});
function moveScene(step){
 const idx=(sceneOrder.indexOf(lastShape)+step+sceneOrder.length)%sceneOrder.length;
 selectShape(sceneOrder[idx]);
}
$('previousShape').onclick=()=>moveScene(-1);
$('nextShape').onclick=()=>moveScene(1);
document.querySelector('.shape-dock').addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();$(e.key==='ArrowRight'?'nextShape':'previousShape').click()}
});
$('systemVariant').onclick=()=>selectShape(lastShape===3?5:3);
$('motionToggle').onclick=()=>{paused=!paused;if(!paused)heroPoints=heroPoints.map(v=>v.slice());$('motionToggle').textContent=paused?'Resume motion ▶':'Pause motion Ⅱ';$('motionToggle').setAttribute('aria-pressed',String(paused))};$('motionToggle').textContent=paused?'Resume motion ▶':'Pause motion Ⅱ';$('motionToggle').setAttribute('aria-pressed',String(paused));
$('autoMorph').onclick=()=>{if(selectedShape===null){selectedShape=lastShape}else{autoOrigin=lastShape;autoStart=heroClock;selectedShape=null;rebuildUntil=0}autoUI()};
$('reconstruct').onclick=()=>{if($('experienceSettings').open)$('experienceSettings').close();lastShape=0;autoOrigin=0;autoStart=heroClock;syncShape(0);if(selectedShape!==null)selectedShape=0;autoUI();if(paused){heroPoints=clouds[0].map(v=>v.slice());return}rebuildUntil=heroClock+1.1;};
const scatter=shape('sphere',count).map(p=>[p[0]*1.6,p[1]*1.35,p[2]*.65,p[3],.65]);autoUI();syncShape(0);
$('home').addEventListener('pointermove',e=>{const r=$('home').getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5});$('home').addEventListener('pointerleave',()=>{px=py=0});
// V2.3.1: cinematic chapter director with pre-rendered neural audio.
let storyIndex=0;
const storySlides=[
 {theme:'IDENTITY',title:'Beyond the known.',text:'Hi, I’m Vikneshraj Durairaj. Welcome to Beyond the Known, a space where artificial intelligence, scientific research, and engineering come together. My work explores how we can turn curiosity into meaningful technology.',form:0,duration:18},
 {theme:'INTELLIGENCE',title:'Curiosity is my operating system.',text:'With a background in artificial intelligence, I am pursuing a master’s in data science at SASTRA University and an MBA in Systems. I want to understand not only how models work, but why they work.',form:1,duration:17},
 {theme:'DISCOVERY',title:'From patterns to meaning.',text:'My research explores genetic variation using deep learning and Hidden Markov Models. I also work with aquatic mammal sounds, where neural networks can help us understand the living world.',form:2,duration:16},
 {theme:'ENGINEERING',title:'Ideas, made real.',text:'DataPilot AI is my ongoing exploration of autonomous agents, research memory and intelligent data science workflows. I build, experiment and learn from every iteration.',form:3,duration:14},
 {theme:'THE NEXT IDEA',title:'Imagine what comes next.',text:'The unknown is not a boundary. It is an invitation. Explore my projects, research and technical interests, and let us discover what we could build together.',form:4,duration:14}
];
const storyEngine=engine('storyCanvas');let storyCloud=clouds[0],storyPoints=storyCloud.map(v=>v.slice()),storyElapsed=0,filmTime=0,storyPlaying=true,storyAuto=!reduced,audio=true,track=null,speechEpoch=0,voiceState='silent',voiceEndedAt=0;
// No speechSynthesis fallback: avoid inconsistent robotic system voices.
function audioUI(){ $('soundToggle').textContent=`◖))  Narration ${audio?'on':'off'}`;$('storyAudio').textContent=`Voice ${audio?'on':'off'}`;for(const id of ['soundToggle','storyAudio'])$(id).setAttribute('aria-pressed',String(audio))}
function stopVoice(){speechEpoch++;if(track){track.pause();track.removeAttribute('src');track.load();track=null}voiceState='silent'}
function status(text){if($('storyStatus').textContent!==text)$('storyStatus').textContent=text}
function failVoice(epoch){if(epoch!==speechEpoch)return;stopVoice();voiceState='failed';status('Narration unavailable · Continuing with captions')}
function resumeTrack(){if(!track)return;const epoch=speechEpoch;try{track.play().catch(()=>{if(epoch===speechEpoch&&storyPlaying)failVoice(epoch)})}catch{failVoice(epoch)}}
function speak(){stopVoice();if(!audio||!$('storyDialog').open||!storyPlaying)return;const epoch=speechEpoch;const clip=new Audio(`audio/chapter-${String(storyIndex+1).padStart(2,'0')}.wav?v=3.6.1`);track=clip;clip.preload='auto';voiceState='waiting';status('Loading cinematic narration…');clip.onplaying=()=>{if(epoch!==speechEpoch)return;voiceState='speaking';status('Cinematic narration · Captions on')};clip.onwaiting=()=>{if(epoch===speechEpoch&&storyPlaying){voiceState='waiting';status('Buffering narration…')}};clip.onended=()=>{if(epoch!==speechEpoch)return;voiceState='ended';voiceEndedAt=storyElapsed;status('Chapter narration complete')};clip.onerror=()=>failVoice(epoch);resumeTrack()}
function toggleAudio(){audio=!audio;audioUI();if($('storyDialog').open){if(audio){storyElapsed=0;voiceEndedAt=0;speak()}else{stopVoice();status('Voice off · Captions on')}}}
$('soundToggle').onclick=$('storyAudio').onclick=toggleAudio;audioUI();
const chapterButtons=storySlides.map((slide,i)=>{const b=el('button','cinema-chapter');b.type='button';b.append(el('span','chapter-num',String(i+1).padStart(2,'0')),el('span','chapter-label',slide.theme));b.onclick=()=>setStory(i);$('storyChapters').append(b);return b});
function playUI(){$('storyPlay').textContent=storyPlaying?'Pause Ⅱ':'Resume ▶';$('storyPlay').setAttribute('aria-pressed',String(!storyPlaying));$('storyAuto').textContent=storyAuto?'Auto on':'Auto off';$('storyAuto').setAttribute('aria-pressed',String(storyAuto))}
function setStory(i){stopVoice();storyIndex=i;storyElapsed=0;voiceEndedAt=0;storyPlaying=true;const slide=storySlides[i];$('storyCounter').textContent=`${String(i+1).padStart(2,'0')} / ${String(storySlides.length).padStart(2,'0')}`;$('storyTheme').textContent=slide.theme;$('storyTitle').textContent=slide.title;$('storyText').textContent=slide.text;$('storyPrev').disabled=i===0;$('storyNext').textContent=i===storySlides.length-1?'Explore the mind ↓':'Next →';storyCloud=clouds[slide.form];$('storyProgress').value=0;$('storyTime').textContent='00:00';chapterButtons.forEach((b,j)=>{if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});if(!reduced){const caption=$('storyCaption');caption.classList.remove('scene-enter');void caption.offsetWidth;caption.classList.add('scene-enter')}status('Captions on · Voice optional · ← → chapters · Space pause · Esc exit');playUI();speak()}
function nextStory(){if(storyIndex===storySlides.length-1){$('storyDialog').close();location.hash='mind'}else setStory(storyIndex+1)}
function toggleStoryPlay(){storyPlaying=!storyPlaying;if(!storyPlaying){if(track)track.pause();status('Paused · Resume to continue')}else{if(audio&&track&&voiceState!=='ended'){resumeTrack()}else if(audio&&voiceState==='silent'){storyElapsed=0;speak()}else status('Playing · Captions on')}playUI()}
$('startStory').onclick=()=>{filmTime=0;storyPoints=clouds[0].map(v=>v.slice());$('storyDialog').showModal();setStory(0);$('storyPlay').focus()};$('storyPrev').onclick=()=>setStory(Math.max(0,storyIndex-1));$('storyNext').onclick=nextStory;$('skipStory').onclick=()=>$('storyDialog').close();$('storyReplay').onclick=()=>setStory(storyIndex);$('storyPlay').onclick=toggleStoryPlay;$('storyAuto').onclick=()=>{storyAuto=!storyAuto;playUI()};$('storyDialog').addEventListener('close',()=>{stopVoice();storyPlaying=false});$('storyDialog').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();nextStory()}else if(e.key==='ArrowLeft'){e.preventDefault();if(storyIndex>0)setStory(storyIndex-1)}else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggleStoryPlay()}});
function drawStory(dt){const slide=storySlides[storyIndex];if(storyPlaying){storyElapsed+=dt;filmTime+=dt}const duration=track&&Number.isFinite(track.duration)&&track.duration>0?track.duration:slide.duration;let fraction=Math.min(1,storyElapsed/duration);if(audio&&(voiceState==='waiting'||voiceState==='speaking')){if(track&&Number.isFinite(track.duration)&&track.duration>0){fraction=Math.min(.95,.95*track.currentTime/track.duration)}else fraction=Math.min(.95,fraction);if(storyElapsed>Math.max(45,duration*3)){failVoice(speechEpoch)}}const finished=voiceState==='ended'?storyElapsed>=voiceEndedAt+1.25:voiceState!=='waiting'&&voiceState!=='speaking'&&storyElapsed>=duration;if(voiceState==='ended')fraction=Math.min(1,.95+.05*(storyElapsed-voiceEndedAt)/1.25);$('storyProgress').value=fraction;const displayedTime=track&&voiceState!=='failed'?track.currentTime:storyElapsed;$('storyTime').textContent=`${String(Math.floor(displayedTime/60)).padStart(2,'0')}:${String(Math.floor(displayedTime%60)).padStart(2,'0')}`;
const motion=!reduced,phase=Math.min(1,storyElapsed/duration),form=slide.form===3&&fraction>=.5?5:slide.form;storyCloud=clouds[form];const {angle,tilt,scale:baseScale}=pose(form,filmTime,0,0,motion);const scale=baseScale*(motion?.86+.10*phase:.96);
if(storyEngine.gpu){storyEngine.gpu.cloud(storyCloud,{angle,tilt,offset:.37,t:filmTime,motion,tint:heroTints[form],size:innerWidth<600?2.7:3.2,scale,duration:1.8,centerX:.5})}else{if(!motion){storyPoints=storyCloud}else if(storyPlaying){for(let i=0;i<count;i++)for(const j of [0,1,2,4])storyPoints[i][j]+=(storyCloud[i][j]-storyPoints[i][j])*(1-Math.exp(-dt*3.5))}drawCloud(storyEngine,storyPoints,angle,tilt,.37,scale,form===0,heroTints[form])}
if(storyPlaying&&storyAuto&&finished){if(storyIndex===storySlides.length-1){storyPlaying=false;playUI();status('Film complete · Explore the mind or replay this chapter')}else nextStory()}}
document.addEventListener('visibilitychange',()=>{if(!track||!storyPlaying||!$('storyDialog').open||voiceState==='ended')return;if(document.hidden)track.pause();else resumeTrack()});
// V2.4.0: dedicated universe explorer; portfolio content remains the source of truth.
const universe=createUniverse({topics,engine,setup,project,el,tags,link,showDetails,reduced});
const photoMap={
 'DataPilot AI':['data','Intelligent automation'],
 'Aquatic AI':['aqua','Bioacoustics'],
 'DNA Variant Effect Prediction':['dna','Computational biology'],
 'Deepfake Detection':['film','Computer vision'],
 'NeuroMath':['blackboard','Neural networks'],
 'Web Applications':['code','Web development'],
 'IoT Wearable Safety':['chip','Embedded systems']
};
function renderProjects(filter='All'){
 const root=$('projects');
 root.replaceChildren();
 for(const title of Object.keys(photoMap)){
  const p=projects.find(item=>item.title===title);
  if(!p||(filter!=='All'&&p.category!==filter))continue;
  const b=el('button','project'); b.type='button';
  const [src,topic]=photoMap[title],img=el('img','project-photo');
  img.alt='';img.loading='lazy';img.decoding='async';img.src='projects/orbit/'+src+'.webp';
  const more=el('span','project-plus','+');more.setAttribute('aria-hidden','true');
  b.append(img,more,el('span','eyebrow',topic),el('h3','',p.title));
  b.onclick=()=>showDetails(p);root.append(b);
 }
}
const filterNames=['All',...new Set(projects.map(p=>p.category))];filterNames.forEach(f=>{const b=el('button','pill small',f);b.type='button';b.setAttribute('aria-pressed',String(f==='All'));b.onclick=()=>{[...$('filters').children].forEach(k=>k.setAttribute('aria-pressed',String(k===b)));renderProjects(f)};$('filters').append(b)});renderProjects();
initAssistant();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
initGitHub();
let heroVisible=true,mindVisible=false;const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.target.id==='home')heroVisible=e.isIntersecting;if(e.target.id==='mind')mindVisible=e.isIntersecting}));io.observe($('home'));io.observe($('mind'));
let last=0;function frame(ms){requestAnimationFrame(frame);if(document.hidden||(!heroVisible&&!mindVisible&&!$('storyDialog').open)){last=ms;return}if(ms-last<(paused?100:efficient?40:constrained?30:heroEngine.gpu?15:30))return;if(heroVisible&&heroEngine.gpu&&!paused&&!document.querySelector('dialog[open]'))adaptResolution(ms-last);const dt=Math.min(.08,(ms-last)/1000||0);last=ms;if(!paused)clock+=dt;const t=clock;if(heroVisible&&!document.querySelector('dialog[open]')){if(!paused)heroClock+=dt;const ht=heroClock;const index=selectedShape??nextScene(autoOrigin,ht-autoStart);if(index!==lastShape){lastShape=index;syncShape(index)}const ease=1-Math.exp(-dt*4.1);sx+=(px-sx)*ease;sy+=(py-sy)*ease;atmosphere(ht);const isPortrait=index===0,goal=ht<rebuildUntil?scatter:clouds[index],{angle,tilt,scale:zoom}=pose(index,ht,sx,sy,!paused);const progress=selectedShape===null?((ht-autoStart)%SCENE_SECONDS)/SCENE_SECONDS:1;$('sceneProgress').style.transform=`scaleX(${progress})`;const coverage=renderSurface(index,ht,angle,tilt,zoom,paused,ht<rebuildUntil);if(heroEngine.gpu){if(coverage<1||lastParticleGoal!==goal){lastParticleGoal=goal;heroEngine.gpu.cloud(goal,{material:isPortrait?0:index+1,transition:index+1,nebula:true,dprCap,angle,tilt,t:ht,motion:!paused,tint:heroTints[index],size:isPortrait?(innerWidth<600?3.0:3.8):(innerWidth<600?2.5:3.0),scale:zoom,duration:ht<rebuildUntil?.8:MORPH_SECONDS})}}else{if(canvasTarget!==goal){canvasFrom=heroPoints;canvasTarget=goal;canvasStart=ht}if(paused){heroPoints=goal.map(v=>v.slice())}else{const f=Math.min(1,(ht-canvasStart)/(ht<rebuildUntil?.8:MORPH_SECONDS));heroPoints=f>=1?goal:goal.map((v,i)=>morphPoint(canvasFrom[i],v,f,index))}if(coverage<1)drawCloud(heroEngine,heroPoints,angle,tilt,.5,zoom,isPortrait,heroTints[index],isPortrait?0:index+1)}}if(mindVisible&&!$('storyDialog').open){universe.draw(dt,t,paused)}if($('storyDialog').open)drawStory(dt);const mode=surface?'DIMENSION / Three.js':heroEngine.gpu?.mode||'Canvas 2D fallback';const status=mode+' · '+count.toLocaleString()+' points';if($('rendererStatus').textContent!==status)$('rendererStatus').textContent=status;$('rendererStatus').title=getLibraryStatus()==='unavailable'?'Three.js unavailable; using native WebGL.':mode;document.documentElement.dataset.graphics=mode}requestAnimationFrame(frame);window.addEventListener('resize',()=>universe.draw(0,clock,paused));universe.draw(0,clock,paused);
