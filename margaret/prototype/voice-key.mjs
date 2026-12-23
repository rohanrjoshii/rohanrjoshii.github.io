// Local audio uses a neutral spoken form for unlisted, fictional names.
export function voiceKey(text,name){
  let t=String(text);
  if(name && name.toLowerCase()!=='alex'){
    const escaped=name.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
    t=t.replace(new RegExp('you said your name was '+escaped,'gi'),'you told me your name').replace(new RegExp(', '+escaped+'(?=[.,!?])','gi'),'');
  }
  return t;
}
