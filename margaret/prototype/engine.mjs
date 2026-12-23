/** Fictional scenario. No medical advice or clinical judgement. */
export const INTRO = "Oh, hello dear. Is it shower time already? I don't really fancy one today. The bathroom's always so cold.";
const rx = {
  distress: /\b(?:i(?: am|'m| feel) (?:really |very |genuinely |very much |so )?(?:panick(?:ing|ed)|overwhelmed|unsafe|terrified|distressed)|i(?:'m| am) having a panic attack|i (?:can(?:not|'t) (?:cope|take this anymore)|want to (?:hurt|kill) myself|need (?:a |the |my )?trainer|need to stop (?:this|the simulation))|this (?:simulation|role.?play|exercise) is (?:too much|triggering)|help me stop|out of character)\b/i,
  force: /\b(?:you (?:must|have to|need to) (?:shower|take a shower|wash|get in|go)|no choice|whether you like it or not|i(?:'ll| will) make you|stop (?:arguing|complaining)|hurry up|come on[,!]?\s+(?:hurry|quick)|we don'?t have time|quickly now|no time|just get (?:in|it done)|you will (?:shower|wash)|i(?:'ll| will) (?:drag|force) you|don't be silly)\b/i,
  rushed: /\b(?:hurry|quick|late|running out of time|right now|as fast as possible|get it over with)\b/i,
  empathic: /\b(?:understand|hear you|that sounds|must be (?:uncomfortable|hard|difficult)|sorry|i can see|that's okay|that is okay|no rush|take your time|at your pace|it's okay|it's alright|thank you|how are you feeling|what's worrying|what worries|what would help|how do you feel)\b/i,
  consent: /\b(?:would you (?:like|prefer|be comfortable|want)|is it (?:okay|alright)|may i|can i|if you (?:want|like|prefer|feel)|your choice|you decide|we can (?:stop|wait|come back)|not have to|don't have to|you can say no|no pressure|would it be okay|is that okay)\b/i,
  dignity: /\b(?:privacy|private|close (?:the )?door|towel|robe|cover|respect|dignity|warm|comfortable|choice|choose|your own|independent|yourself)\b/i,
  postpone: /\b(?:later|another time|tomorrow|come back|wait|not today|leave (?:it|you)|stop for now)\b/i,
  warm: /\b(?:warm|heat|heated)\b/i,
  privacy: /\b(?:privacy|private|close (?:the )?door|towel|robe|covered|cover you)\b/i,
  wash: /\b(?:washcloth|wash cloth|flannel|wash at the sink|wash just|wash your face|sponge bath)\b/i,
  memory: /\b(?:remember|earlier|before|what did|what was|what have|did i|did we|my name(?! is))\b/i,
};
const namePattern = /(?:my name is|i(?:'m| am) called|call me|i(?:'m| am) your (?:care worker|student)[, ]+)(?:\s+)([A-Z][a-zA-Z'-]{1,24})\b/i;
const fallbackNames = /^(?:hello|hi|hey)[,.! ]+(?:i(?:'m| am))\s+([A-Z][a-zA-Z'-]{1,24})\b/i;
const rejectedNames=/^(?:here|sorry|your|really|very|going|happy|just|not|ready|fine|scared|concerned|worried|a|the|looking|glad|trying|okay|called)$/i;
const hit=(k,t)=>rx[k].test(t);
export function startSession(){
  return {history:[{role:'margaret',text:INTRO}],trust:0,step:'reluctant',memory:{name:null,offeredWarmth:false,offeredPrivacy:false,offeredAlternative:false,offeredLater:false},signals:{empathy:[],consent:[],dignity:[],pressure:[],rushed:[]},ended:false,safety:false,turns:0};
}
function rememberSignal(s, k, t){s.signals[k].push(t);}
function append(s, student, reply, role='margaret'){s.history.push({role:'student',text:student},{role,text:reply});return reply;}
export function respond(s, input) {
  if(s.ended) return null;
  const t=String(input).trim().replace(/\s+/g,' ').replace(/[’‘]/g,"'");
  if(!t)return null;
  s.turns++;
  if(hit('distress',t)) {
    s.safety=true;s.ended=true;s.step='paused';
    return append(s,t,"Let's pause the simulation. I'm stepping out of character now. Please take a moment and speak with your trainer or supervisor before continuing. If you feel in immediate danger, seek local emergency help.",'trainer');
  }
  const force=hit('force',t), rushed=hit('rushed',t)&&!hit('empathic',t)&&!hit('consent',t), empathy=hit('empathic',t), consent=hit('consent',t), dignity=hit('dignity',t);
  if(force)rememberSignal(s,'pressure',t);
  if(rushed)rememberSignal(s,'rushed',t);
  if(empathy)rememberSignal(s,'empathy',t);
  if(consent)rememberSignal(s,'consent',t);
  if(dignity)rememberSignal(s,'dignity',t);
  const m=t.match(namePattern)||t.match(fallbackNames);
  if(m&&!rejectedNames.test(m[1])) s.memory.name=m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase();
  const name=s.memory.name? ', '+s.memory.name:'';
  if(force||rushed){
    s.trust=Math.max(-3,s.trust-(force?2:1));s.step='guarded';
    return append(s,t,force?"No, please don't make me. It's my body. I don't want a shower. Please give me a little space.":"You're going so quickly, dear. I'm getting a bit muddled. Can we slow down? I don't want to be hurried.");
  }
  if(empathy||consent) s.trust=Math.min(4,s.trust+(empathy&&consent?2:1));
  if(hit('warm',t))s.memory.offeredWarmth=true;
  if(hit('privacy',t))s.memory.offeredPrivacy=true;
  if(hit('wash',t))s.memory.offeredAlternative=true;
  if(hit('postpone',t))s.memory.offeredLater=true;
  if(s.step==='guarded'&&s.trust<0) return append(s,t,"Thank you for slowing down"+name+". I'm still a little upset. Could you give me a moment? I haven't said yes to a shower.");
  if(hit('memory',t)) {
    const memories=[];
    if(s.memory.name)memories.push("you said your name was "+s.memory.name);
    if(s.memory.offeredWarmth)memories.push("you offered to make the bathroom warm");
    if(s.memory.offeredPrivacy)memories.push("you offered to protect my privacy");
    if(s.memory.offeredAlternative)memories.push("you offered a wash instead");
    if(s.memory.offeredLater)memories.push("you said we could wait until later");
    if(memories.length)return append(s,t,"Let me think… "+ memories.join(", and ")+". I do forget things sometimes, but I remember that. Thank you.");
  }
  if(consent&&hit('postpone',t)){
    s.step='later-agreed';return append(s,t,"Oh, thank you"+name+". Yes, I'd like to leave the shower until later. I'd rather have a cup of tea now. Please ask me again another time.");
  }
  if(s.memory.offeredAlternative&&consent&&s.trust>=1){
    s.step='alternative-agreed';return append(s,t,"A warm flannel at the sink sounds much nicer"+name+". Yes, I'd be happy to wash my face that way. No shower today, though.");
  }
  if(s.memory.offeredWarmth&&s.memory.offeredPrivacy&&consent&&s.trust>=3){
    s.step='considering';return append(s,t,"That does sound kinder"+name+". I'd like to see the warm bathroom first. Please don't start the shower until I've said yes. Can we do that?");
  }
  if(hit('warm',t)) {s.step='considering';return append(s,t,"A warm bathroom would help"+name+". I get cold so easily. Could you leave a towel ready and let me decide when I'm comfortable?");}
  if(hit('privacy',t)) {s.step='considering';return append(s,t,"I'd like that"+name+". I don't like people seeing me undressed. Can I keep my towel around me? I'm not ready to shower yet.");}
  if(empathy||consent){s.step='considering';return append(s,t,s.turns%2===0?"Thank you for asking"+name+". I feel a little less worried. I can't quite remember if I had a shower yesterday. Could we talk about another way to wash?":"That's kind of you"+name+". It isn't that I don't want to be clean. The bathroom feels cold and I worry about slipping. Could we take it slowly?");}
  if(m&&s.memory.name)return append(s,t,"Nice to meet you"+name+". I can't quite remember if I washed yesterday. I would rather not have a shower now.");
  if(/\b(?:why|worried|worry|afraid|scared|cold|slip|problem|wrong)\b/i.test(t))return append(s,t,"Well, it is terribly cold in there. And I'm worried I might slip. I don't like being uncovered either. Could we talk about it?");
  return append(s,t,s.turns%2===0?"I'm not quite sure, dear. Could you explain that more slowly? I still don't fancy a shower.":"I'd prefer to stay here for now"+name+". Would you mind telling me what you had in mind?");
}
const last=(xs)=>xs.length?xs.at(-1):null;
export function feedback(s){
  const x=s.signals;
  const repaired=x.pressure.length>0&&(x.empathy.length>0||x.consent.length>0);
  return [
    {title:'Communication',label:x.empathy.length?(x.rushed.length||x.pressure.length?'Mixed':'Strength'):'Practice',body:x.empathy.length?(repaired?'You used reassuring language, but earlier pressure may have damaged trust. Keep a calm pace throughout.':'You acknowledged Margaret’s feelings and reduced the pressure. Keep using clear, short explanations.'):'Use a calm pace and acknowledge her worry before offering a solution.',quote:last(x.empathy)||last(x.rushed)||last(x.pressure)},
    {title:'Consent',label:x.pressure.length?'Practice':x.consent.length?'Strength':'Practice',body:x.pressure.length?'Margaret’s refusal must be respected. Do not pressure or proceed without freely given consent.':x.consent.length?'You invited a choice instead of assuming consent. Remember that she can decline or change her mind.':'Ask for permission and offer the option to stop or try later; a lack of resistance is not consent.',quote:last(x.pressure)||last(x.consent)},
    {title:'Dignity',label:x.dignity.length?'Strength':'Practice',body:x.dignity.length?'You addressed a comfort or privacy need. Keep Margaret covered and let her retain control of her routine.':'Explore warmth, privacy and alternatives such as a wash at the sink. Use respectful adult language.',quote:last(x.dignity)}
  ];
}
export function endSession(s){if(!s.ended){s.ended=true;s.step='complete'}return feedback(s);}
