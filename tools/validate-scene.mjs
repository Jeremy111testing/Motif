import { readFileSync } from 'fs';
const s = JSON.parse(readFileSync(process.argv[2],'utf8'));
const errs=[]; const ids=new Set();
const isHex=c=>typeof c==='string'&&/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(c);
function ck(e,p){ if(!e.id)errs.push(p+':no id'); if(ids.has(e.id))errs.push(p+':dup id '+e.id); else ids.add(e.id);
  if(!e.name)errs.push((e.id||p)+':no name'); if(!e.type)errs.push((e.id||p)+':no type');
  for(const tr of e.animations||[]){ let last=-1; for(const k of tr.keyframes||[]){ if(typeof k.t!=='number'||k.t<0||k.t>s.duration+0.001)errs.push(e.id+'/'+tr.property+':t '+k.t+' OOR'); if(k.t<last)errs.push(e.id+'/'+tr.property+':kf not sorted'); last=k.t; if(k.ease==='linear'&&!['progress','dashOffset'].includes(tr.property))errs.push(e.id+'/'+tr.property+':linear entrance?'); } }
  for(const c of e.children||[])ck(c,(e.id||p)+'>c'); }
for(const e of s.entities)ck(e,'root');
for(const t of (s.entities.flatMap(e=>e.type==='text'||e.type==='dottext'?[e.text]:[]))) if(t&&/[—–]/.test(t))errs.push('DASH in text: '+t);
if(s.deck){ const sl=s.deck.slides||[]; for(const x of sl){ if(x.start<0||x.start+x.duration>s.duration+0.6)errs.push('deck '+x.id+' OOR'); } }
console.log(JSON.stringify({name:s.name,duration:s.duration,fps:s.fps,entities:s.entities.length,slides:(s.deck&&s.deck.slides.length)||0,errors:errs},null,2));
