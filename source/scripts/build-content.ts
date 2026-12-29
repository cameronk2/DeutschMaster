import fs from 'node:fs';
import { sentences } from '../src/engine/split';
import type { Level, Unit, Topic, Scenario, Verb, TutorEntry, Vocab } from '../src/types';
const R=(f:string)=>fs.readFileSync(`content/${f}.txt`,'utf8').split('\n').map(l=>l.trim()).filter(Boolean);
const errs:string[]=[]; const err=(m:string)=>errs.push(m);
const alts=(s:string)=>s.split(' / ').map(x=>x.trim());
const pair=(s:string)=>{const i=s.indexOf(' = '); if(i<0) err('no " = " in: '+s); return [s.slice(0,i).trim(),s.slice(i+3).trim()] as const};
const cut=(s:string,sep:string)=>{const i=s.indexOf(sep); return i<0?[s,'']:[s.slice(0,i).trim(),s.slice(i+sep.length).trim()]};
const units:Unit[]=[]; const topics:Topic[]=[];
for(const f of ['a1','a2','b1','b2','c1','c2']){
  const level=f.toUpperCase() as Level; let u!:Unit, t!:Topic, mode=''; let n=0;
  for(const l of R(f)){
    if(l.startsWith('U ')){const p=l.slice(2).split('|').map(x=>x.trim()); if(p.length!==5)err('unit '+l);
      u={id:p[0],level,title:p[1],de:p[2],can:p[3],topic:p[4],words:0,vocab:[],sentences:[],combine:[],dialogue:{title:'',lines:[],qs:[]},reading:{title:'',text:'',qs:[]},writing:{prompt:'',need:[],model:''}}; units.push(u); mode='u'; n=0; continue}
    const id=()=>`${u.id}:${n++}`;
    if(mode==='t'){
      const m=l.match(/^(what|when|how|table|ex|mis|exc): (.*)$/);
      if(m){const v=m[2]; const k=m[1];
        if(k==='table') t.table=v.split(' // ').map(r=>r.split('|').map(c=>c.trim()));
        else if(k==='ex'){const [de,en]=pair(v);t.ex.push({de,en})}
        else if(k==='mis'){const [a,why]=cut(v,' :: ');const [wrong,right]=cut(a,' => ');if(!why||!right)err('mis '+l);t.mistakes.push({id:`${t.id}:m${t.mistakes.length}`,wrong,right,why})}
        else (t as any)[k]=v; continue}
      if(l.startsWith('G ')){const [a,why]=cut(l.slice(2),' :: ');const g=a.match(/^(.*?)\{(.+?)\}(.*)$/);if(!g||!why){err('gap '+l);continue}
        const options=g[2].split('|'); if(new Set(options).size!==3)err('gap options '+l);
        t.gaps.push({id:`${t.id}:g${t.gaps.length}`,before:g[1],after:g[3],options,why});continue}
      err('topic line '+l);continue}
    const k=l.slice(0,2), v=l.slice(2).trim();
    if(k==='V '){const [de,en]=pair(v);const m=de.match(/^(der|die|das) ([^,]+)(?:, (.+))?$/);
      const o:Vocab={id:`${u.id}:v${u.vocab.length}`,de:m?m[2]:de,en:alts(en),unit:u.id,level}; if(m){o.art=m[1];if(m[3])o.pl=m[3]} u.vocab.push(o)}
    else if(k==='S '){const [a,note]=cut(v,' :: ');const [de,en]=pair(a);u.sentences.push({id:`${u.id}:s${u.sentences.length}`,de:alts(de),en:alts(en),...(note?{note}:{}),unit:u.id})}
    else if(k==='X '){const [a,why]=cut(v,' :: ');const [p,d]=cut(a,' => ');if(!d||!why)err('X '+l);u.combine.push({id:`${u.id}:x${u.combine.length}`,prompt:p,de:alts(d),why,unit:u.id})}
    else if(k==='D ')u.dialogue.title=v;
    else if(/^[A-C]: /.test(l)){const [de,en]=pair(l.slice(3));u.dialogue.lines.push({who:l[0],de,en})}
    else if(k==='Q '||k==='P '){const [q,...o]=v.split('|').map(x=>x.trim());if(o.length!==3||new Set(o).size!==3)err('Q '+l);(k==='Q '?u.dialogue:u.reading).qs.push({q,options:o})}
    else if(k==='R '){const [a,b]=cut(v,' ;; ');u.reading.title=a;u.reading.text=b;if(!b)err('R '+l)}
    else if(k==='W '){const [p,need,model]=v.split(' :: ');if(!model)err('W '+l);u.writing={prompt:p,need:need.split(' ; ').map(g=>g.split(',').map(x=>x.trim())),model};
      const low=model.toLowerCase(); for(const g of u.writing.need) if(!g.some(w=>low.includes(w))) err(`model answer of ${u.id} misses own checklist [${g}]`)}
    else if(k==='T '){const p=v.split('|').map(x=>x.trim());t={id:p[0],title:p[1],area:p[2],level,unit:u.id,what:'',when:'',how:'',table:[],ex:[],mistakes:[],gaps:[]};topics.push(t);mode='t';if(p[0]!==u.topic)err('topic id '+p[0])}
    else err('line '+l);
    void id;
  }
}
for(const u of units){u.words=u.vocab.length;
  for(const v of u.vocab){const stem=v.de.replace(/^sich /,'').split(' ')[0]; const base=stem.length>5&&/en$/.test(stem)&&!v.art?stem.slice(0,-2):stem;
    const rx=new RegExp(`(^|[^\\p{L}])${base}`,'iu');
    const s=u.sentences.find(s=>rx.test(s.de[0])); if(s)v.ex={de:s.de[0],en:s.en[0]}; else {const d=u.dialogue.lines.find(s=>rx.test(s.de)); if(d&&d.de.length<90)v.ex={de:d.de,en:d.en}}}
  if(u.vocab.length<14)err(u.id+' vocab '+u.vocab.length); if(u.sentences.length<8)err(u.id+' sentences'); if(u.dialogue.qs.length!==2||u.reading.qs.length<2||!u.writing.model||!u.combine.length)err(u.id+' incomplete');}
for(const t of topics){if(t.gaps.length!==10||t.mistakes.length!==3||t.ex.length!==3||!t.what||!t.when||!t.how||t.table.length<3||!t.exc)err('topic incomplete '+t.id);
  const w=t.table[0].length; if(t.table.some(r=>r.length!==w))err('table width '+t.id)}
const scen:Scenario[]=[]; let z!:Scenario;
for(const l of R('scenarios')){const v=l.slice(2);const L=(s:string)=>{const [de,en]=pair(s);return{de,en}};
  if(l.startsWith('Z ')){const p=v.split('|').map(x=>x.trim());if(p.length!==7)err('Z '+l);z={id:p[0],title:p[1],de:p[2],who:p[3],voice:p[4] as 'm',cat:p[5],goal:p[6],turns:[],end:{de:'',en:''}};scen.push(z)}
  else if(l.startsWith('T ')){const [a,b]=v.split(' || ');z.turns.push({easy:L(a),hard:L(b),hint:'',samples:[],keys:[],react:[]})}
  else{const t=z.turns.at(-1)!;if(l.startsWith('H ')){const [h,s]=cut(v,' :: ');t.hint=h;t.samples=s.split(' ; ').map(L)}
   else if(l.startsWith('K '))t.keys=v.split(',').map(x=>x.trim());
   else if(l.startsWith('Y ')){const [k,r]=cut(v,' => ');t.react.push({keys:k.split(','),...L(r)})}
   else if(l.startsWith('E '))z.end=L(v);else err('scen '+l)}}
const words=(s:string)=>s.toLowerCase().match(/[\p{L}]+/gu)||[];
for(const s of scen){if(!s.end.de)err('no end '+s.id);for(const t of s.turns){if(!t.samples.length||!t.keys.length)err('turn '+s.id+t.easy.de);for(const x of t.samples)if(!words(x.de).some(w=>t.keys.includes(w)))err(`sample not recognised: ${s.id}: ${x.de}`)}}
const verbs:Verb[]=R('verbs').map(l=>{const [inf,er,past,part,aux,en]=l.split('|');if(!en)err('verb '+l);return{inf,er,past,part,aux:aux as 'h',en}});
const tutor:TutorEntry[]=[];
for(const l of R('tutor')){const k=l[0],v=l.slice(2);if(k==='q'){const [a,b]=v.split(' | ');tutor.push({keys:a.split(' '),title:b,answer:'',ex:[],topic:''})}else{const e=tutor.at(-1)!;if(k==='a')e.answer=v;else if(k==='e')e.ex=v?v.split(' ; ').map(s=>{const [de,en]=pair(s);return{de,en}}):[];else if(k==='t'){e.topic=v;if(!topics.some(t=>t.id===v))err('tutor topic '+v)}}}
for(const l of R('readings-en')){const [id,...en]=l.split(' | ');const u=units.find(u=>u.id===id);if(!u){err('reading '+id);continue}const n=sentences(u.reading.text).length;if(n!==en.length)err(`reading ${id}: ${n} German, ${en.length} English sentences`);u.reading.en=en}
// hand-written explanations: the meaning of every question and why each wrong option is wrong
{const G=new Map<string,any>(),M=new Map<string,any>(),X=new Map<string,any>(),T=new Map<string,any>();for(const t of topics){T.set(t.id,t);for(const g of t.gaps)G.set(`${g.before}{${g.options.join('|')}}${g.after}`,g);for(const m of t.mistakes)M.set(m.wrong,m)}for(const u of units)for(const c of u.combine)X.set(c.prompt,c);
 for(const l of R('explain')){if(l[0]==='#')continue;const [k,v]=cut(l.slice(2),' => ');const o=({'!':T,g:G,m:M,x:X} as any)[l[0]]?.get(k);if(!o||!v){err('explain '+l);continue}
  if(l[0]==='!')o.tip=v;else if(l[0]==='g'){const p=v.split(' | ');if(p.length!==o.options.length)err('explain parts '+l);o.mean=p[0];o.no=Object.fromEntries(o.options.slice(1).map((w:string,i:number)=>[w,p[i+1]]))}else o.mean=v}
 for(const t of topics){if(!t.tip)err('no tip '+t.id);for(const x of [...t.gaps,...t.mistakes])if(!x.mean)err('no explanation '+x.id)}for(const c of X.values())if(!c.mean)err('no explanation '+c.id)}
// other correct answers, synonyms and words that must not appear as wrong options for each other
{const S=new Map(units.flatMap(u=>u.sentences).map(s=>[s.de[0],s]));const V=units.flatMap(u=>u.vocab);const fullOf=(v:Vocab)=>v.art?`${v.art} ${v.de}`:v.de;
 for(const l of R('alts')){if(l[0]==='#')continue;if(l[0]==='~'){const g=alts(l.slice(1));for(const a of g){const v=V.filter(v=>v.de===a);if(!v.length)err('alts group '+a);for(const x of v)x.near=[...new Set([...(x.near||[]),...g.filter(b=>b!==a)])]}continue}
  const w=l[0]==='@';const [k,a]=cut(w?l.slice(1).trim():l,' => ');if(!a)err('alts '+l);if(w){const v=V.find(v=>fullOf(v)===k);if(!v)err('alts word '+k);else v.also=alts(a)}else{const s=S.get(k);if(!s)err('alts sentence '+k);else s.also=alts(a)}}
 for(const v of V){const own=v.en.slice(0,2).map(e=>e.toLowerCase());const syn=V.filter(x=>x!==v&&!!x.art===!!v.art&&x.en.some(e=>own.includes(e.toLowerCase()))).map(fullOf);if(syn.length)v.also=[...new Set([...(v.also||[]),...syn])].filter(x=>x!==fullOf(v))}}
for(const u of units)if(!u.reading.en)err('no reading translation '+u.id);
if(errs.length){console.error(errs.join('\n'));process.exit(1)}
fs.rmSync('public/content',{recursive:true,force:true});fs.mkdirSync('public/content',{recursive:true});fs.mkdirSync('src/generated',{recursive:true});
for(const u of units)fs.writeFileSync(`public/content/${u.id}.json`,JSON.stringify(u));
const nouns:Record<string,[string,string]>={};for(const u of units)for(const v of u.vocab)if(v.art&&!/^die$/.test(v.pl?'':'x')&&!nouns[v.de])nouns[v.de]=[v.art,v.en[0]];
const w=(f:string,o:unknown)=>fs.writeFileSync(`src/generated/${f}.json`,JSON.stringify(o));
w('units',units.map(({id,level,title,de,can,topic,words})=>({id,level,title,de,can,topic,words})));w('topics',topics);w('scenarios',scen);w('verbs',verbs);w('tutor',tutor);w('nouns',nouns);
const sum=(f:(u:Unit)=>number)=>units.reduce((a,u)=>a+f(u),0);
console.log(`${units.length} units, ${units.length*8} lessons, ${sum(u=>u.vocab.length)} words, ${sum(u=>u.sentences.length)} sentences, ${topics.length} topics, ${topics.length*10} gap items, ${scen.length} scenarios, ${verbs.length} verbs, ${tutor.length} tutor entries`);
