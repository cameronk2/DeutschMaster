import fs from 'node:fs';import type { Unit, Verb } from '../src/types';import { conjugate } from '../src/engine/conj';import { texts, tok } from './words';import { find } from '../src/engine/lookup';
const R=(f:string)=>fs.readFileSync(`content/${f}.txt`,'utf8').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'));const errs:string[]=[];
type E=[string,string,0|1,string,string,string];// lemma, English, noun?, course word id, form note, plural
const W:Record<string,E[]>={};const add=(k:string,e:E,over=false)=>{const l=k.toLowerCase();const a=W[l]||(W[l]=[]);const i=a.findIndex(x=>x[2]===e[2]);if(i<0)a.push(e);else if(over)a[i]=[e[0],e[1],e[2],e[3]||(a[i][0]===e[0]?a[i][3]:''),e[4],e[5]||(a[i][0]===e[0]?a[i][5]:'')]};
const{t,units}=texts();const verbs=JSON.parse(fs.readFileSync('src/generated/verbs.json','utf8')) as Verb[];
const V=new Map<string,[string,string,string]>();const sep:Record<string,string>={};const ph:[string,string,0|1][]=[];
for(const u of units as Unit[])for(const v of u.vocab){const lem=(v.art?v.art+' ':'')+v.de;const en=v.en.slice(0,3).join(', ');if(!V.has(lem))V.set(lem,[en,v.id,v.pl||'']);const bare=v.de.replace(/^sich /,'');if(bare!==v.de&&!V.has(bare))V.set(bare,[en,v.id,'']);
 if(bare.includes(' ')){const verb=bare.match(/^(\S+) (um|an|auf)$/);if(verb){add(verb[1],[lem,en,0,v.id,'','']);V.set('sich '+verb[1],[en,v.id,'']);continue}if(!bare.includes('...'))ph.push([bare,en,0]);continue}
 add(bare,[lem,en,v.art?1:0,v.id,'',v.pl||'']);if(v.pl)add(v.pl,[lem,en,1,v.id,v.pl===v.de?'':'plural',v.pl])}
const P=['ich','du','er / sie / es','wir','ihr','sie / Sie'];
for(const v of verbs){const c=conjugate(v.inf,verbs)!;const en=v.en;const id=V.get(v.inf)?.[1]||'';if(!V.has(v.inf))V.set(v.inf,[en,'','']);add(v.inf,[v.inf,en,0,id,'',''],true);const n=new Map<string,string[]>();c.table.slice(1).forEach((r,i)=>{n.set(r[1],[...(n.get(r[1])||[]),P[i]]);});c.table.slice(1).forEach((r,i)=>{if(!n.has(r[2]))n.set(r[2],[]);if(!n.get(r[2])!.includes('past'))n.get(r[2])!.push('past')});for(const[f,x]of n)if(f!==v.inf)add(f,[v.inf,en,0,id,x.includes('past')?(x.length>1?'present or simple past':'simple past'):`present, ${x.join(', ')}`,'']);add(v.part,[v.inf,en,0,id,'past participle',''])}
for(const l of R('phrases')){const m=l.match(/^([SPG]) (.+?) \| (.+)$/);if(!m){errs.push('phrase '+l);continue}if(m[1]==='S'){sep[m[2]]=m[3];if(!V.has(m[2]))V.set(m[2],[m[3],'',''])}else ph.push([m[2],m[3],m[1]==='G'?1:0])}
for(const l of R('glossary')){const p=l.split('|').map(x=>x.trim());if(p.length!==3){errs.push('gloss '+l);continue}const f=p[0].split(',').map(x=>x.trim());const art=/^(der|die|das|der\/die) (?!.*,)/.test(p[1]);const noun=art||(/^\p{Lu}/u.test(f[0])&&!p[1]&&false);let lem=p[1]||(f[0]);let g=p[2],id='',pl='';
 const base=lem.replace(/ \(.*\)$/,'').replace(/^\(sich\) /,'');const k=V.get(base)||V.get(base.replace(/^sich /,''));if(g==='='){if(!k){errs.push('no course word for '+l);continue}g=k[0]}if(k){id=k[1];pl=k[2]}
 if(!p[1]&&/^\p{Lu}/u.test(lem)&&!/^(England|Irland|Italien|Spanien|Wales|Schottland|Polen|Österreich|Deutschland|Schweden|Japan|Kanada|China|Indien|Holland|Äthiopien|Kolumbien|Bangladesch|Niedersachsen|Lissabon|Rom|Wien)$/.test(lem))lem=lem.toLowerCase();
 for(const x of f)add(x,[lem,g,noun?1:0,id,'',pl],true)}
const names=new Set(R('names').join(' ').split(' '));const lex={w:W,sep,ph};fs.writeFileSync('src/generated/lexicon.json',JSON.stringify(lex));
const miss=new Map<string,string>();for(const s of t)for(const w of tok(s))if(!W[w.toLowerCase()]&&!names.has(w)&&w.length>1)miss.set(w,s);
if(miss.size)errs.push('no definition for: '+[...miss].map(([w,s])=>`${w} (${s.slice(0,50)})`).join('; '));
if(errs.length){console.error(errs.join('\n'));process.exit(1)}
console.log(`lexicon: ${Object.keys(W).length} forms, ${Object.keys(sep).length} separable verbs, ${ph.length} expressions, every word in ${t.length} German texts covered`);void find;
