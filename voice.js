import {narrate} from './projects/orbit/bella.js?v=7.5.1';
// Voice interaction is opt-in. No system text-to-speech fallback.
export function initVoice({input,send,isBusy,getLanguage=()=>'en'}){
 const $=id=>document.getElementById(id), dialog=$('chatDialog'), panel=$('voiceConsole'), canvas=$('voiceCanvas'), ctx=canvas.getContext('2d');
 const mic=$('voiceMic'), toggle=$('voiceToggle'), stopButton=$('voiceStop'), note=$('voiceNote'), status=$('voiceState'), auto=$('voiceAuto');
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 let state='idle', enabled=false, recognition=null, generation=0, request=null, audio=null, finishAudio=null, ac=null, analyser=null, source=null, wave=null, raf=0;
 let playBlocked=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('reduce-motion');
 const messages={idle:'Ready to listen',listening:'Listening…',thinking:'Finding an answer…',loading:'Preparing neural voice…',speaking:'Speaking…',error:'Voice unavailable'};
 function setState(next,detail){state=next;panel.dataset.state=next;status.textContent=messages[next];if(detail!==undefined)note.textContent=detail;stopButton.disabled=!['listening','loading','speaking'].includes(next);mic.setAttribute('aria-pressed',String(next==='listening'));mic.textContent=next==='listening'?'■ Stop listening':'🎙 Speak';}
 function clearAudio(){if(audio){audio.onended=audio.onerror=audio.onplaying=null;audio.pause();audio.removeAttribute('src');audio.load();audio=null;}try{source?.disconnect();analyser?.disconnect()}catch{}source=analyser=wave=null;if(finishAudio){const finish=finishAudio;finishAudio=null;finish()}}
 function stop(){generation++;request?.abort();request=null;const r=recognition;recognition=null;if(r)try{r.abort()}catch{}clearAudio();setState('idle');}
 function warmAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){ac??=new AC();if(ac.state!=='running')ac.resume().catch(()=>{})}}catch{}}
 function enable(on){enabled=on;toggle.textContent=on?'Voice on':'Voice off';toggle.setAttribute('aria-pressed',String(on));if(!on&&['speaking','loading'].includes(state))stop();if(on){warmAudio();note.textContent='Bella will read English answers aloud.'}}
 dialog.addEventListener('pointerdown',warmAudio,{passive:true});dialog.addEventListener('keydown',warmAudio);toggle.onclick=()=>enable(!enabled);stopButton.onclick=()=>stop();
 function listen(){if(recognition){try{recognition.stop()}catch{}return}if(isBusy()){note.textContent='Finish the current answer before using the microphone.';return}if(!Recognition){setState('error','Speech recognition is not supported in this browser. Type your question instead.');return}if(!window.isSecureContext){setState('error','Microphone recognition requires HTTPS or localhost.');return}stop();const token=generation;let r;try{r=new Recognition()}catch{setState('error','Could not initialize browser speech recognition.');return}recognition=r;r.lang=getLanguage()==='ta'?'ta-IN':'en-IN';r.continuous=false;r.interimResults=true;r.maxAlternatives=1;let final='',failed=false;
 r.onstart=()=>{if(token===generation)setState('listening','Speak your question. Browser speech recognition may process audio through its provider.')};
 r.onresult=e=>{if(token!==generation)return;let interim='';final='';for(let i=0;i<e.results.length;i++){const result=e.results[i];if(result.isFinal)final+=result[0].transcript+' ';else interim+=result[0].transcript+' ';}input.value=(final+interim).trim().slice(0,500)};
 r.onerror=e=>{if(token!==generation)return;failed=true;recognition=null;setState('error',e.error==='not-allowed'?'Microphone access denied. Allow microphone access or type your question.':`Recognition unavailable (${e.error}). You can still type your question.`)};
 r.onend=()=>{if(token!==generation||failed)return;recognition=null;const q=final.trim().slice(0,500);setState('idle',q?'Transcript ready. Edit it or press Send.':'No final speech recognized. Try again or type.');if(q&&auto.checked&&!isBusy())send(q);else input.focus()};
 try{setState('listening','Starting microphone…');r.start()}catch{recognition=null;setState('error','Could not start the microphone. Type your question instead.')}
 }
 mic.onclick=listen;if(!Recognition)mic.title='Speech recognition is not supported by this browser';
 function playURL(url,token){return new Promise((resolve,reject)=>{if(token!==generation){resolve();return}clearAudio();finishAudio=resolve;const a=new Audio();audio=a;a.preload='auto';a.src=url;
 // Only route through Web Audio after the user has unlocked the context.
 if(ac?.state==='running'){try{source=ac.createMediaElementSource(a);analyser=ac.createAnalyser();analyser.fftSize=128;wave=new Uint8Array(analyser.fftSize);source.connect(analyser);analyser.connect(ac.destination)}catch{try{source?.connect(ac.destination)}catch{}}}
 a.onplaying=()=>{if(token===generation)setState('speaking','Bella · English · Stop audio at any time.')};a.onended=()=>resolve();a.onerror=()=>reject(Error('Audio could not play'));a.play().catch(e=>{if(e?.name==='NotAllowedError')playBlocked=true;reject(e)});
 })}
 async function speak(text,manual=false){if(/[\u0B80-\u0BFF]/.test(text)){stop();setState('idle','Tamil text is available. Bella supports English only.');return;}if(!text||!dialog.open||(!enabled&&!manual))return;if(manual){enable(true);warmAudio()}stop();playBlocked=false;const token=generation;const ctrl=new AbortController();request=ctrl;setState('loading','Preparing Bella…');try{
   const played=await narrate(text,ctrl.signal,url=>playURL(url,token));
   if(token===generation){
     clearAudio();
     setState('idle',played?'Narration complete.':'Text only. Select Listen to try again.');
     if(!played)enable(false);
   }
 }catch{
   if(token===generation){
     clearAudio();
     setState('error',playBlocked?'Select Listen again to allow playback.':'Bella unavailable. Check your connection or read the answer here.');
   }
 }finally{if(token===generation)request=null}
 }
 function thinking(){stop();setState('thinking','Searching portfolio knowledge or the connected local model…')}
 function answer(text){if(enabled)speak(text);else setState('idle','Answer ready. Turn on voice or select Listen to hear supported neural audio.')}
 // Actual audio amplitude controls the particle radius when Web Audio is available.
 const dots=Array.from({length:420},(_,i)=>{const a=i*2.3999632297,b=Math.acos(1-2*(i+.5)/420);return [Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)]});
 function draw(ms){raf=requestAnimationFrame(draw);if(!dialog.open||document.hidden)return;const t=reduced?0:ms/1000;let amplitude=0;if(analyser&&wave&&state==='speaking'){analyser.getByteTimeDomainData(wave);amplitude=Math.sqrt(wave.reduce((sum,v)=>sum+((v-128)/128)**2,0)/wave.length)}const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const col=state==='listening'?'112,235,207':state==='thinking'?'182,159,255':state==='loading'?'237,183,116':state==='error'?'206,139,139':state==='speaking'?'139,220,255':'155,198,255';const g=ctx.createRadialGradient(w/2,h/2,5,w/2,h/2,w/2);g.addColorStop(0,`rgba(${col},.20)`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);const r=48*(1+(reduced?0:state==='speaking'?Math.min(.35,amplitude*1.7)+.035*Math.sin(t*9):state==='listening'?.08*Math.sin(t*6):.025*Math.sin(t*2)));if(!reduced&&['listening','thinking','loading','speaking'].includes(state)){ctx.save();ctx.strokeStyle=`rgba(${col},.36)`;ctx.lineWidth=1;for(let i=0;i<3;i++){ctx.beginPath();const phase=t*(state==='thinking'?1.4:.6)+i*2.094;ctx.ellipse(w/2,h/2,r*1.18,r*.48,phase,0,Math.PI*2);ctx.stroke()}ctx.restore()}const a=t*(state==='thinking'?.9:.24);for(const p of dots){const x=p[0]*Math.cos(a)-p[2]*Math.sin(a),z=p[0]*Math.sin(a)+p[2]*Math.cos(a),pers=3/(3-z);ctx.fillStyle=`rgba(${col},${.25+.65*(z+1)/2})`;ctx.beginPath();ctx.arc(w/2+x*r*pers,h/2+p[1]*r*pers,.75+.55*(z+1)/2,0,Math.PI*2);ctx.fill()}}
 raf=requestAnimationFrame(draw);dialog.addEventListener('close',stop);dialog.addEventListener('cancel',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 enable(false);
 return {stop,thinking,answer,speak,activate:warmAudio};
}
