import type { Unit, Vocab, Sentence, Topic, GapItem, Mistake, LessonKind, Skill, Choice, Line } from '../types';
import { stripPunct } from './check';
export type ExType='teach'|'mc'|'mcRev'|'typeWord'|'article'|'match'|'matchAudio'|'toEn'|'toDe'|'listenPick'|'dictation'|'gap'|'cloze'|'order'|'spot'|'fix'|'combine'|'comp'|'write'|'speak'|'repeat';
export interface Ex { id:string; type:ExType; skill:Skill; ref?:string; topic?:string; unit:string; hard?:boolean;
  prompt?:string; de?:string; en?:string; options?:string[]; answer?:string; answers?:string[]; also?:string[]; art?:string; pairs?:[string,string][]; tokens?:string[]; before?:string; after?:string; why?:string; mean?:string; no?:Record<string,string>; ex?:{de:string;en:string};
  text?:{title:string;body:string;en?:string[]}; lines?:Line[]; need?:string[][]; model?:string; bad?:number[]; vocab?:Vocab }
export const shuffle=<T,>(a:T[],r=Math.random):T[]=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
export const pick=<T,>(a:T[],n:number)=>shuffle(a).slice(0,n);
export const full=(v:Vocab)=>v.art?`${v.art} ${v.de}`:v.de;
const ptag=(v:Vocab)=>({ref:v.id,unit:v.unit,vocab:v});
const kindOf=(v:Vocab)=>v.art?'n':/^to /.test(v.en[0])?'v':'o';
const clean=(s:string)=>s.replace(/\s*\([^)]*\)\s*$/,'');
function distract(v:Vocab,pool:Vocab[],f:(x:Vocab)=>string){const own=new Set(v.en.map(e=>e.toLowerCase()));const c=pool.filter(x=>x.id!==v.id&&!v.near?.includes(x.de)&&!v.also?.includes(full(x))&&!x.en.some(e=>own.has(e.toLowerCase()))&&f(x)!==f(v));const same=c.filter(x=>kindOf(x)===kindOf(v));const out=new Set<string>();for(const x of [...shuffle(same),...shuffle(c)]){out.add(f(x));if(out.size===3)break}return[...out]}
export const X={
 teach:(v:Vocab):Ex=>({id:v.id+':teach',type:'teach',skill:'vocab',...ptag(v)}),
 mc:(v:Vocab,pool:Vocab[]):Ex=>({id:v.id+':mc',type:'mc',skill:'vocab',...ptag(v),de:full(v),answer:v.en[0],options:shuffle([v.en[0],...distract(v,pool,x=>x.en[0])]),ex:v.ex}),
 mcRev:(v:Vocab,pool:Vocab[]):Ex=>({id:v.id+':mcr',type:'mcRev',skill:'vocab',...ptag(v),en:v.en[0],answer:full(v),options:shuffle([full(v),...distract(v,pool,full)]),ex:v.ex}),
 typeWord:(v:Vocab):Ex=>({id:v.id+':type',type:'typeWord',skill:'vocab',hard:true,...ptag(v),en:v.en.slice(0,2).join(' / '),answers:[full(v)],also:v.also,art:v.art,ex:v.ex}),
 article:(v:Vocab):Ex=>({id:v.id+':art',type:'article',skill:'grammar',topic:'articles',...ptag(v),de:v.de,en:v.en[0],answer:v.art!,options:['der','die','das'],why:articleWhy(v),ex:v.ex}),
 match:(vs:Vocab[]):Ex=>({id:'match:'+vs.map(v=>v.id).join(','),type:'match',skill:'vocab',unit:vs[0].unit,pairs:vs.map(v=>[full(v),v.en[0]])}),
 matchAudio:(ss:string[],unit:string):Ex=>({id:'ma:'+unit+ss[0],type:'matchAudio',skill:'listening',unit,pairs:ss.map(s=>[s,s])}),
 toEn:(s:Sentence,topic?:string):Ex=>({id:s.id+':en',type:'toEn',skill:'reading',unit:s.unit,topic,de:s.de[0],answers:s.en,why:s.note}),
 toDe:(s:Sentence,topic?:string):Ex=>({id:s.id+':de',type:'toDe',skill:'writing',hard:true,unit:s.unit,topic,en:s.en[0],answers:s.de,also:s.also,why:s.note}),
 listenPick:(s:Sentence,pool:Sentence[]):Ex=>({id:s.id+':lp',type:'listenPick',skill:'listening',unit:s.unit,de:s.de[0],en:s.en[0],answer:s.de[0],options:shuffle([s.de[0],...shuffle(pool.filter(x=>x.id!==s.id)).sort((a,b)=>Math.abs(a.de[0].length-s.de[0].length)-Math.abs(b.de[0].length-s.de[0].length)).slice(0,2).map(x=>x.de[0])])}),
 dictation:(s:{id:string;de:string;en:string;unit:string}):Ex=>({id:s.id+':dict',type:'dictation',skill:'listening',hard:true,unit:s.unit,de:s.de,en:s.en,answers:[s.de]}),
 gap:(g:GapItem,t:Topic):Ex=>({id:g.id,type:'gap',skill:'grammar',ref:'t:'+t.id,topic:t.id,unit:t.unit,before:g.before,after:g.after,answer:g.options[0],options:shuffle(g.options),why:g.why,mean:g.mean,no:g.no}),
 order:(s:Sentence,topic?:string):Ex=>{const w=stripPunct(s.de[0]).split(' ');return{id:s.id+':ord',type:'order',skill:'grammar',unit:s.unit,topic,en:s.en[0],answers:s.de,also:s.also,tokens:shuffle(w),why:s.note}},
 spot:(m:Mistake,t:Topic):Ex|null=>{const a=clean(m.wrong).split(' '),b=clean(m.right).split(' ');if(a.length!==b.length)return null;const bad=a.map((w,i)=>w!==b[i]?i:-1).filter(i=>i>=0);if(bad.length!==1)return null;return{id:m.id+':spot',type:'spot',skill:'grammar',ref:'t:'+t.id,topic:t.id,unit:t.unit,tokens:a,bad,answer:clean(m.right),why:m.why,mean:m.mean}},
 fix:(m:Mistake,t:Topic):Ex=>({id:m.id+':fix',type:'fix',skill:'grammar',hard:true,ref:'t:'+t.id,topic:t.id,unit:t.unit,de:m.wrong,answers:[clean(m.right)],why:m.why,mean:m.mean}),
 combine:(c:Unit['combine'][0],topic?:string):Ex=>({id:c.id,type:'combine',skill:'writing',hard:true,unit:c.unit,topic,prompt:c.prompt,answers:c.de,why:c.why,mean:c.mean}),
 comp:(c:Choice,i:number,u:Unit,src:'d'|'r'):Ex=>({id:`${u.id}:${src}q${i}`,type:'comp',skill:src==='d'?'listening':'reading',unit:u.id,prompt:c.q,answer:c.options[0],options:shuffle(c.options),...(src==='d'?{lines:u.dialogue.lines}:{text:{title:u.reading.title,body:u.reading.text,en:u.reading.en}})}),
 write:(u:Unit):Ex=>({id:u.id+':write',type:'write',skill:'writing',hard:true,unit:u.id,topic:u.topic,prompt:u.writing.prompt,need:u.writing.need,model:u.writing.model}),
 speak:(s:{id:string;de:string;en:string;unit:string}):Ex=>({id:s.id+':speak',type:'speak',skill:'speaking',hard:true,unit:s.unit,de:s.de,en:s.en,answers:[s.de]}),
 repeat:(s:{id:string;de:string;en:string;unit:string}):Ex=>({id:s.id+':rep',type:'repeat',skill:'speaking',hard:true,unit:s.unit,de:s.de,en:s.en,answers:[s.de]}),
 cloze:(v:Vocab,u:Unit):Ex|null=>{for(const s of u.sentences){const i=s.de[0].split(' ').findIndex(w=>stripPunct(w)===v.de);if(i>=0){const w=s.de[0].split(' ');const p=w[i].match(/[.,!?;:]+$/)?.[0]||'';return{id:v.id+':cloze',type:'cloze',skill:'vocab',hard:true,...ptag(v),before:w.slice(0,i).join(' '),after:p+' '+w.slice(i+1).join(' '),en:s.en[0],answers:[v.de],ex:undefined}}}return null}
};
export function articleWhy(v:Vocab){const e=v.de.toLowerCase();if(!v.pl&&['großeltern','möbel','schmerzen'].includes(e))return'This noun is only used in the plural, and every plural takes “die”.';
 if(v.art==='die'&&/(ung|heit|keit|schaft|tät|ion|ik)$/.test(e))return`Nouns ending in -${e.match(/(ung|heit|keit|schaft|tät|ion|ik)$/)![1]} are almost always feminine: die.`;
 if(v.art==='die'&&/e$/.test(e))return'Many nouns ending in -e are feminine, as here: die.';if(v.art==='das'&&/(chen|lein)$/.test(e))return'Nouns ending in -chen or -lein are always neuter: das.';if(v.art==='das'&&/^ge/.test(e))return'Many nouns starting with Ge- are neuter, as here: das. There are exceptions, such as der Geschmack.';
 if(v.art==='der'&&/er$/.test(e))return'Many nouns ending in -er are masculine, as here: der.';return`There is no safe rule for this noun. Learn it as one unit: ${v.art} ${v.de}.`}
const sline=(l:Line,i:number,u:Unit)=>({id:`${u.id}:d${i}`,de:l.de,en:l.en,unit:u.id});
const sent=(s:Sentence)=>({id:s.id,de:s.de[0],en:s.en[0],unit:s.unit});
const some=<T,>(a:(T|null|undefined)[])=>a.filter(Boolean) as T[];
/** Mix types so the same format never appears twice in a row if avoidable. Items marked as an intro keep their position. */
export function interleave(a:Ex[]){const out:Ex[]=[],rest=[...a];while(rest.length){let i=rest.findIndex(x=>x.type!==out.at(-1)?.type);if(i<0)i=0;out.push(rest.splice(i,1)[0])}return out}
const wordsLesson=(vs:Vocab[],u:Unit,ss:Sentence[])=>{const out:Ex[]=[];const groups=[vs.slice(0,3),vs.slice(3,6),vs.slice(6)].filter(g=>g.length);
  groups.forEach((g,k)=>{out.push(...g.map(X.teach));const q=g.flatMap((v,i)=>[(i+k)%2?X.mcRev(v,u.vocab):X.mc(v,u.vocab)]);if(g.find(v=>v.art))q.push(X.article(shuffle(g.filter(v=>v.art))[0]));out.push(...interleave(shuffle(q)));if(ss[k])out.push(k%2?X.toEn(ss[k],u.topic):X.order(ss[k],u.topic))});
  out.push(X.match(pick(vs,Math.min(5,vs.length))));const t=shuffle(vs);const tail:Ex[]=[];t.slice(0,4).forEach((v,i)=>{const c=i%2?X.cloze(v,u):null;tail.push(c||X.typeWord(v))});if(ss[0])tail.push(X.listenPick(ss[0],u.sentences));if(ss[1])tail.push(X.repeat(sent(ss[1])));return[...out,...interleave(tail)]};
export function buildLesson(u:Unit,t:Topic,kind:LessonKind):Ex[]{
  const h=Math.ceil(u.vocab.length/2),S=u.sentences,T=u.topic;
  switch(kind){
    case'words1':return wordsLesson(u.vocab.slice(0,h),u,S.slice(0,3));
    case'words2':return wordsLesson(u.vocab.slice(h),u,S.slice(3,6));
    case'grammar':return interleave([...t.gaps.slice(0,6).map(g=>X.gap(g,t)),...some(t.mistakes.map((m,i)=>i<2?X.spot(m,t)||X.fix(m,t):X.fix(m,t))),...pick(S,2).map(s=>X.order(s,T)),...u.combine.slice(0,1).map(c=>X.combine(c,T))].reduce<Ex[]>((a,x,i)=>{i%2?a.push(x):a.unshift(x);return a},[]));
    case'listening':return[...interleave([X.listenPick(S[0],S),X.listenPick(S[1],S),X.matchAudio(pick(S,4).map(s=>s.de[0]),u.id),X.dictation(sent(S[2]))]),...u.dialogue.qs.map((q,i)=>X.comp(q,i,u,'d')),...pick(u.dialogue.lines.filter(l=>l.de.length<75),2).map((l,i)=>X.dictation(sline(l,u.dialogue.lines.indexOf(l),u))),X.repeat(sline(u.dialogue.lines[1],1,u))];
    case'reading':return[...u.reading.qs.map((q,i)=>X.comp(q,i,u,'r')),...interleave([...S.slice(4,7).map(s=>X.toEn(s,T)),...pick(u.vocab,2).map(v=>X.mc(v,u.vocab)),...some(pick(u.vocab,8).map(v=>X.cloze(v,u))).slice(0,2)])];
    case'conversation':return interleave([X.repeat(sline(u.dialogue.lines[0],0,u)),X.toDe(S[0],T),X.repeat(sline(u.dialogue.lines[2],2,u)),X.order(S[6]||S[1],T),X.speak(sent(S[3])),X.toDe(S[4],T),X.speak(sent(S[5])),X.listenPick(S[6],S),X.speak(sent(S[7]))]);
    case'writing':return[...interleave([...u.combine.map(c=>X.combine(c,T)),...pick(S,3).map(s=>X.toDe(s,T)),X.order(S[7],T)]),X.write(u)];
    case'review':return interleave(shuffle([...pick(u.vocab,4).map(v=>X.typeWord(v)),...pick(u.vocab.filter(v=>v.art),2).map(X.article),X.match(pick(u.vocab,5)),...t.gaps.slice(6).map(g=>X.gap(g,t)),...pick(S,2).map(s=>X.toDe(s,T)),X.dictation(sent(pick(S,1)[0])),X.speak(sent(pick(S,1)[0])),...u.combine.slice(-1).map(c=>X.combine(c,T))]));
  }}
/** Every exercise this unit can currently produce, by id. */
export function currentEx(u:Unit,t:Topic):Map<string,Ex>{const S=u.sentences,V=u.vocab;const L=[...S.map(sent),...u.dialogue.lines.map((l,i)=>sline(l,i,u))];
  return new Map(some([...t.gaps.map(g=>X.gap(g,t)),...t.mistakes.flatMap(m=>[X.spot(m,t),X.fix(m,t)]),...S.flatMap(s=>[X.toEn(s,t.id),X.toDe(s,t.id),X.order(s,t.id),X.listenPick(s,S)]),...L.flatMap(l=>[X.dictation(l),X.speak(l),X.repeat(l)]),...u.combine.map(c=>X.combine(c,t.id)),...u.dialogue.qs.map((q,i)=>X.comp(q,i,u,'d')),...u.reading.qs.map((q,i)=>X.comp(q,i,u,'r')),...V.flatMap(v=>[X.typeWord(v),X.mc(v,V),X.mcRev(v,V),v.art?X.article(v):null,X.cloze(v,u)])]).map(x=>[x.id,x]))}
export type PracticeMode='vocab'|'grammar'|'listening'|'translation'|'building'|'speaking'|'mixed';
export function buildPractice(mode:PracticeMode,units:Unit[],topics:Topic[],n=12):Ex[]{
  const S=units.flatMap(u=>u.sentences),V=units.flatMap(u=>u.vocab),L=units.flatMap(u=>u.dialogue.lines.map((l,i)=>sline(l,i,u))).filter(l=>l.de.length<80);const T=(s:{unit:string})=>units.find(u=>u.id===s.unit)?.topic;
  const g=()=>shuffle(topics.flatMap(t=>[...t.gaps.map(x=>X.gap(x,t)),...some(t.mistakes.flatMap(m=>[X.spot(m,t),X.fix(m,t)]))]));
  const m:Record<PracticeMode,()=>Ex[]>={vocab:()=>[...pick(V,n).map((v,i)=>[X.typeWord(v),X.mc(v,V),X.mcRev(v,V)][i%3])],grammar:g,
    listening:()=>shuffle([...pick(S,4).map(s=>X.listenPick(s,S)),...pick([...S.map(sent),...L],5).map(X.dictation),X.matchAudio(pick(S,4).map(s=>s.de[0]),units[0].id)]).concat((u=>u.dialogue.qs.map((q,i)=>X.comp(q,i,u,'d')))(pick(units,1)[0])),
    translation:()=>pick(S,n).map((s,i)=>i%2?X.toEn(s,T(s)):X.toDe(s,T(s))),building:()=>shuffle([...pick(S,n-4).map(s=>X.order(s,T(s))),...pick(units.flatMap(u=>u.combine),5).map(c=>X.combine(c,T(c)))]),
    speaking:()=>pick([...S.map(sent),...L],8).map((s,i)=>i%2?X.speak(s):X.repeat(s)),
    mixed:()=>[...m.vocab().slice(0,4),...g().slice(0,3),...pick(S,2).map(s=>X.toDe(s,T(s))),...pick(S,2).map(s=>X.dictation(sent(s))),...pick(S,1).map(s=>X.speak(sent(s)))]};
  return interleave(m[mode]()).slice(0,n)}
/** Level test: 24 items across skills, drawn from the whole level. Speech is left out so a device without recognition can still pass. */
export function buildMastery(units:Unit[],topics:Topic[]):Ex[]{const S=units.flatMap(u=>u.sentences),V=units.flatMap(u=>u.vocab),T=(s:{unit:string})=>units.find(u=>u.id===s.unit)?.topic;const rd=pick(units,2),li=pick(units,1)[0];
  const gaps=shuffle(topics.flatMap(t=>pick(t.gaps,3).map(x=>X.gap(x,t)))).slice(0,6);
  return[...interleave(shuffle([...pick(V,5).map((v,i)=>i<3?X.typeWord(v):X.mc(v,V)),...gaps,...pick(S,3).map(s=>X.toDe(s,T(s))),...pick(units.flatMap(u=>u.combine),1).map(c=>X.combine(c,T(c))),...pick(S,3).map(s=>X.dictation(sent(s)))])),...rd.flatMap(u=>X.comp(u.reading.qs[0],0,u,'r')),...rd.flatMap(u=>X.comp(u.reading.qs[1],1,u,'r')),...li.dialogue.qs.map((q,i)=>X.comp(q,i,li,'d'))]}
/** Placement: one question for every A1 and A2 grammar topic, plus words, listening and reading. */
export function buildPlacement(units:Unit[],topics:Topic[]):Ex[]{const a1=units.filter(u=>u.level==='A1'),a2=units.filter(u=>u.level==='A2');const gp=(us:Unit[])=>us.map(u=>{const t=topics.find(t=>t.id===u.topic)!;return X.gap(t.gaps[0],t)});const v=(us:Unit[],n:number)=>{const V=us.flatMap(u=>u.vocab);return pick(us,n).map((u,i)=>{const w=pick(u.vocab.filter(x=>!x.de.includes(' ')),1)[0];return i%2?X.mc(w,V):X.typeWord(w)})};const s=(us:Unit[],i:number)=>us[i].sentences;
  return[...interleave([...gp(a1),...v(a1,3),X.listenPick(s(a1,4)[0],s(a1,4))]),...interleave([...gp(a2),...v(a2,3),X.dictation(sent(s(a2,3)[0])),X.toDe(s(a2,1)[0]),X.comp(a2[8].reading.qs[0],0,a2[8],'r')])]}
