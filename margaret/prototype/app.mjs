import {startSession,respond,endSession} from './engine.mjs';
import audioAssets from './voice-assets.mjs';
import {voiceKey} from './voice-key.mjs';
const $=id=>document.getElementById(id);
let session=startSession(), recognition=null, listening=false, speaking=false, sound=true, generation=0, activeAudio=null, voiceTimer=null;
const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
const synth=window.speechSynthesis;
function status(text,active=false){$('statusText').textContent=text;document.querySelector('.status-dot').classList.toggle('active',active)}
function renderTranscript(){
  const root=$('transcript'); root.replaceChildren();
  for(const msg of session.history){
    const card=document.createElement('div');card.className='msg '+msg.role;
    const speaker=document.createElement('span');speaker.className='speaker';speaker.textContent=msg.role==='student'?'Student':msg.role==='trainer'?'Trainer guidance · out of character':'Margaret · resident';
    const bubble=document.createElement('div');bubble.className='bubble';bubble.textContent=msg.text;card.append(speaker,bubble);root.append(card);
  }
  $('turnCount').textContent=session.turns+' '+(session.turns===1?'turn':'turns');
  root.scrollTop=root.scrollHeight;
}
function stopSpeech(){ generation++;if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null; if(activeAudio){activeAudio.pause();activeAudio=null;}if(synth)synth.cancel();speaking=false;}
function localAudio(text,g){
  if(g!==generation||!sound)return; if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null;
  const key=voiceKey(text,session.memory.name); const exact=audioAssets[key];
  if(typeof Audio==='undefined'){speaking=false;status('Voice playback unavailable. Read the on-screen reply.');return;}
  try {
    const a=new Audio(exact||audioAssets['Please read my full response on the screen.']);activeAudio=a;speaking=true;
    status(exact?(key===text?'Speaking · local audio fallback':'Speaking · name-neutral local audio; full reply shown'):'Local audio unavailable for this reply; read full transcript.',true);
    a.onended=()=>{if(g!==generation)return;activeAudio=null;speaking=false;status(session.ended?'Session ended':'Ready for your response')};
    a.onerror=()=>{if(g!==generation)return;activeAudio=null;speaking=false;$('replayBtn').hidden=false;status('Audio unavailable. Select Replay or read the on-screen reply.')};
    a.play().catch(()=>{if(g!==generation)return;activeAudio=null;speaking=false;$('replayBtn').hidden=false;status('Audio was blocked. Select Replay to listen.')});
  }catch{speaking=false;status('Audio unavailable. Read the on-screen reply.');}
}
function stopCapture(){const r=recognition;recognition=null; if(r){try{r.abort()}catch{}} listening=false;$('micBtn').classList.remove('listening');$('micLabel').textContent='Speak';}
function say(text, role='margaret'){
  if(!sound){status(session.ended?'Session ended':'Ready for your response');return;}
  $('replayBtn').hidden=true;stopSpeech(); const g=generation;
  if(!synth||!window.SpeechSynthesisUtterance){localAudio(text,g);return;}
  const u=new SpeechSynthesisUtterance(text);
  // A selectable browser voice is an accessibility convenience, not an impersonation.
  const voices=synth.getVoices();
  const voice=voices.find(v=>/^en-GB$/i.test(v.lang)&&/female|susan|hazel|serena|kate|libby/i.test(v.name))||voices.find(v=>/^en-GB$/i.test(v.lang))||voices.find(v=>/^en/i.test(v.lang));
  if(voice)u.voice=voice;
  u.lang=voice?.lang||'en-GB';u.rate=role==='trainer'?0.96:0.87;u.pitch=0.96;
  speaking=true;status(role==='trainer'?'Trainer guidance speaking':'Margaret is speaking…',true);
  let switched=false; const fallback=()=>{if(g!==generation||switched)return;switched=true;if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null;try{synth.cancel()}catch{}localAudio(text,g)};
  u.onstart=()=>{if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null};
  u.onend=()=>{if(g!==generation||switched)return;if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null;speaking=false;status(session.ended?'Session ended':'Ready for your response')};
  u.onerror=fallback;
  try{voiceTimer=setTimeout(fallback,2500);synth.speak(u)}catch{fallback()}
}
function send(value){
  const t=String(value).trim();if(!t||session.ended)return;
  stopCapture();stopSpeech();const reply=respond(session,t);if(!reply)return;
  $('studentInput').value='';renderTranscript();
  if(session.safety){showFeedback();say(reply,'trainer')}else say(reply);
}
function showFeedback(){
  const cards=endSession(session);
  $('composer').hidden=true;$('endBtn').disabled=true;
  $('feedbackPanel').hidden=false;
  $('feedbackTitle').textContent=session.safety?'Session paused — talk to your trainer':'Your reflection';
  $('feedbackContext').textContent=session.safety?'Your wellbeing comes first. Please speak with your trainer before resuming. This reflection describes the practice conversation only.':'A short, rule-based reflection on your communication. This is not a competency score.';
  const root=$('feedbackCards');root.replaceChildren();
  for (const item of cards){
    const c=document.createElement('section');c.className='feedback-card';
    const head=document.createElement('div');head.className='review-head';
    const title=document.createElement('strong');title.textContent=item.title;
    const tag=document.createElement('span');tag.textContent=item.label;head.append(title,tag);
    const p=document.createElement('p');p.textContent=item.body;c.append(head,p);
    if(item.quote){const q=document.createElement('blockquote');q.textContent='“'+item.quote+'”';c.append(q)}root.append(c);
  }
  $('feedbackPanel').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function reset(){
  $('replayBtn').hidden=true;stopCapture();stopSpeech();session=startSession();$('composer').hidden=false;$('feedbackPanel').hidden=true;$('endBtn').disabled=false;$('studentInput').value='';renderTranscript();status('Ready to begin');
}
$('replayBtn').addEventListener('click',()=>{const last=session.history.filter(m=>m.role!=='student').at(-1);if(!last||!sound)return;$('replayBtn').hidden=true;stopSpeech();localAudio(last.text,generation);});
$('resetBtn').addEventListener('click',reset);$('againBtn').addEventListener('click',reset);
$('endBtn').addEventListener('click',()=>{stopCapture();stopSpeech();showFeedback();status('Session ended — review below')});
$('audioToggle').addEventListener('click',()=>{
 sound=!sound;$('audioToggle').setAttribute('aria-pressed',String(sound));$('audioToggle').textContent=sound?'Sound on':'Sound off';
 if(!sound){stopSpeech();status(session.ended?'Session ended':'Sound muted')}else status('Sound enabled');
});
$('textForm').addEventListener('submit',e=>{e.preventDefault();send($('studentInput').value)});
for(const b of document.querySelectorAll('[data-sample]'))b.addEventListener('click',()=>send(b.dataset.sample));
$('micBtn').addEventListener('click',()=>{
 if(session.ended)return;
 if(listening){stopCapture();status('Microphone stopped');return}
 if(!Rec){status('Speech recognition unsupported here — use text or Chrome/Edge.');return}
 stopSpeech();const r=new Rec();recognition=r;r.lang='en-GB';r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
 r.onstart=()=>{if(recognition!==r)return;listening=true;$('micBtn').classList.add('listening');$('micLabel').textContent='Stop';status('Listening…',true)};
 r.onresult=e=>{if(recognition!==r)return;const result=e.results[e.resultIndex];if(result?.isFinal!==false&&result?.[0]?.transcript){recognition=null;listening=false;$('micBtn').classList.remove('listening');$('micLabel').textContent='Speak';send(result[0].transcript)}};
 r.onerror=e=>{if(recognition!==r)return;stopCapture();const msg=e.error==='not-allowed'?'Microphone permission denied. Allow it in browser settings or type.':e.error==='no-speech'?'No speech heard. Try again or type.':e.error==='network'?'Speech service unavailable. Try again or type.':'Speech capture unavailable. Use text or retry.';status(msg)};
 r.onend=()=>{if(recognition!==r)return;stopCapture();status('Listening ended. Try speaking again or type.')};
 try{r.start();status('Starting microphone…',true)}catch{stopCapture();status('Microphone could not start. Please type instead.')}
});
if(!Rec)$('speechHint').textContent='Microphone unavailable in this browser. Use typed messages.';
else if(!window.isSecureContext)$('speechHint').textContent='Microphone needs HTTPS or localhost. Typed messages are available.';
else $('speechHint').textContent='Press to speak; Margaret responds aloud. Chrome or Edge recommended.';
// Browser synthesis is preferred; bundled audio remains available if it is absent.
renderTranscript();status('Ready to begin');
window.addEventListener('pagehide',()=>{stopCapture();stopSpeech()});
