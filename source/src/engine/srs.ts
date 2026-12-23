import { fsrs, createEmptyCard, Rating, State, type Card } from 'ts-fsrs';
export interface SrsCard { id:string; kind:'word'|'grammar'; first:number; last:number; ok:number; bad:number; card:Card; de?:string; en?:string; unit:string }
const f=fsrs({request_retention:0.9,maximum_interval:365,enable_fuzz:true});
const revive=(c:Card):Card=>({...c,due:new Date(c.due),last_review:c.last_review?new Date(c.last_review):undefined});
export const newCard=(id:string,kind:SrsCard['kind'],unit:string,de?:string,en?:string,now=new Date()):SrsCard=>({id,kind,unit,de,en,first:+now,last:0,ok:0,bad:0,card:createEmptyCard(now)});
export type Outcome='again'|'hard'|'good'|'easy';
export function review(s:SrsCard,o:Outcome,now=new Date()):SrsCard{const g={again:Rating.Again,hard:Rating.Hard,good:Rating.Good,easy:Rating.Easy}[o] as 1|2|3|4;const r=f.next(revive(s.card),now,g);return{...s,last:+now,ok:s.ok+(o==='again'?0:1),bad:s.bad+(o==='again'?1:0),card:r.card}}
export const due=(s:SrsCard)=>+new Date(s.card.due);
export const retention=(s:SrsCard,now=new Date())=>s.card.state===State.New?0:f.get_retrievability(revive(s.card),now,false);
/** Order: most likely forgotten first, with a push for words you often miss, hard cards and cards not seen for long. */
export function queue(cards:SrsCard[],now=new Date()){const t=+now;const p=(s:SrsCard)=>(1-retention(s,now))*2+Math.min(s.bad,6)*.15+s.card.difficulty*.04+Math.min((t-s.last)/864e5,60)*.002;return cards.filter(s=>due(s)<=t).sort((a,b)=>p(b)-p(a))}
export const strong=(s:SrsCard)=>s.card.stability>=21;
