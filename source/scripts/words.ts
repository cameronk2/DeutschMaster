// Lists every German word form shown in the app with one context, minus those already explained.
import fs from 'node:fs';import type { Unit, Topic, Scenario } from '../src/types';
export function texts(){const units=fs.readdirSync('public/content').sort().map(f=>JSON.parse(fs.readFileSync('public/content/'+f,'utf8')) as Unit);const G=(f:string)=>JSON.parse(fs.readFileSync(`src/generated/${f}.json`,'utf8'));const topics=G('topics') as Topic[],sc=G('scenarios') as Scenario[],tu=G('tutor');const t:string[]=[];
 for(const u of units){t.push(u.de,u.dialogue.title,u.reading.title,u.writing.model,...u.reading.text.split(/(?<=[.!?“])\s+/));for(const s of u.sentences)t.push(...s.de);for(const c of u.combine)t.push(c.prompt.replace(/\([^)]*\)\s*$/,''),...c.de);for(const l of u.dialogue.lines)t.push(l.de)}
 for(const x of topics){t.push(...x.ex.map(e=>e.de),...x.mistakes.map(m=>m.right),...x.gaps.map(g=>g.before+g.options[0]+g.after))}
 for(const z of sc){t.push(z.de,z.end.de);for(const n of z.turns)t.push(n.easy.de,n.hard.de,...n.samples.map(s=>s.de),...n.react.map(r=>r.de))}
 for(const e of tu)t.push(...e.ex.map((x:any)=>x.de));
 const talk=fs.readFileSync('src/engine/talk.ts','utf8');for(const m of talk.matchAll(/\b(?:de|f):'((?:[^'\\]|\\.)*)'/g))t.push(m[1]);
 return{t,units}}
export const tok=(s:string)=>s.match(/[\p{L}]+(?:-[\p{L}]+)*/gu)||[];
if(process.argv[1].endsWith('words.ts')){const{t}=texts();const m=new Map<string,number>();for(const s of t)for(const w of tok(s))m.set(w,(m.get(w)||0)+1);const low=new Map<string,Set<string>>();for(const w of m.keys()){const l=w.toLowerCase();low.set(l,(low.get(l)||new Set()).add(w))}console.log(t.length,'texts',m.size,'forms',low.size,'case-insensitive');fs.writeFileSync('/tmp/forms.txt',[...low].map(([l,s])=>[...s].find(x=>x!==l&&![...s].includes(l))||l).sort((a,b)=>a.localeCompare(b,'de')).join('\n'))}
