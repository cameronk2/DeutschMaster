import * as S from '../store';import * as db from '../db';import { loadUnit, topicOf, UNITS } from '../content';import { currentEx } from './exercises';
/** Saved mistakes hold a copy of the exercise. Replace each copy with today's version, so corrections to the course reach them too. */
export async function refreshMistakes(){const m=new Map(S.get().mistakes);if(!m.size)return;const ids=[...new Set([...m.values()].map(r=>r.ex.unit).filter((u):u is string=>!!u&&UNITS.some(x=>x.id===u)))];
  let changed=false;for(const id of ids){let u;try{u=await loadUnit(id)}catch{continue}const now=currentEx(u,topicOf(u.topic)!);
    for(const r of [...m.values()].filter(r=>r.ex.unit===id)){const ex=now.get(r.id)||now.get(r.id.replace(/:spot$/,':fix'));changed=true;if(ex)m.set(r.id,{...r,ex:{...ex,id:r.id}});else{m.delete(r.id);db.del('mistakes',r.id).catch(()=>{})}}}
  if(changed){const cur=S.get().mistakes;for(const k of [...m.keys()])if(!cur.has(k))m.delete(k);for(const[k,r]of cur)if(!m.has(k)&&r.ex.unit&&!ids.includes(r.ex.unit))m.set(k,r);S.replaceMistakes(m)}}
