// Explains a wrong typed answer: which word is wrong, what it means or which form it is, and why the other one belongs there.
import type { Lex } from './lookup';
export interface Explained { notes:string[]; rule?:string }
let L:Lex|null=null;const PART=new Map<string,{inf:string;aux:string}>();
export const setExplain=(lex:Lex,verbs:{inf:string;part:string;aux:string}[])=>{L=lex;verbs.forEach(v=>PART.set(v.part,{inf:v.inf,aux:v.aux}))};
type E=[string,string,number,string,string,string];
const ent=(w:string):E[]=>(L&&Object.hasOwn(L.w,w)?L.w[w]:[]) as E[];
const first=(s:string)=>s.split(/[;,]/)[0].replace(/\s*\([^)]*\)/g,'').trim();
const GEN={der:'m',die:'f',das:'n'} as Record<string,'m'|'f'|'n'>;const GN={m:'masculine',f:'feminine',n:'neuter',p:'plural'};
const DEF:Record<string,Record<string,string>>={nominative:{m:'der',f:'die',n:'das',p:'die'},accusative:{m:'den',f:'die',n:'das',p:'die'},dative:{m:'dem',f:'der',n:'dem',p:'den'},genitive:{m:'des',f:'der',n:'des',p:'der'}};
const END:Record<string,Record<string,string>>={nominative:{m:'',f:'e',n:'',p:'e'},accusative:{m:'en',f:'e',n:'',p:'e'},dative:{m:'em',f:'er',n:'em',p:'en'},genitive:{m:'es',f:'er',n:'es',p:'er'}};
const EIN=/^(k?ein|mein|dein|sein|ihr|unser)(e|en|em|er|es)?$/;const isArt=(w:string)=>/^(der|die|das|den|dem|des)$/.test(w)||EIN.test(w);
const PREP:Record<string,string>={};'mit bei zu von aus nach seit gegenüber'.split(' ').forEach(p=>PREP[p]='dative');'für durch gegen ohne um'.split(' ').forEach(p=>PREP[p]='accusative');'wegen trotz während statt anstatt außerhalb innerhalb aufgrund'.split(' ').forEach(p=>PREP[p]='genitive');
const TWO=new Set('an auf hinter in neben über unter vor zwischen'.split(' '));
const SEIN=new Set('bin bist ist sind seid war warst waren wart'.split(' ')),HAB=new Set('habe hast hat haben habt hatte hattest hatten hattet'.split(' '));
const SUBJ=new Set('ich du er sie es wir ihr man'.split(' '));const SUBC=/^(weil|dass|ob|wenn|obwohl|als|bevor|nachdem|während|bis|damit|falls|sobald)$/;
const PRO:Record<string,string>={ich:'“I”, the subject',du:'“you”, the subject',er:'“he”, the subject',wir:'“we”, the subject',mich:'“me” in the accusative',dich:'“you” in the accusative',ihn:'“him” in the accusative',mir:'“me” or “to me” in the dative',dir:'“you” or “to you” in the dative',ihm:'“him” or “to him” in the dative',ihnen:'“them” or “to them” in the dative',sich:'the pronoun that points back to er, sie, es or Sie'};
const isPart=(w:string,e?:E)=>PART.has(w)||!!e&&!e[2]&&/n$/.test(e[0])&&w!==e[0]&&(e[4]==='past participle'||(!e[4]&&/(^|\p{L}{2,5})ge\p{L}+(t|en)$|^(be|ver|er|ent|zer)\p{L}+(t|en)$|iert$/u.test(w)));
const PERS:[RegExp,string][]=[[/ich/,'ich'],[/du/,'du'],[/er \/ sie/,'er/sie/es'],[/ihr/,'ihr'],[/wir/,'wir']];
const form=(w:string,e:E)=>e[2]?(e[4]==='plural'?'the plural':'the singular'):isPart(w,e)?'the past form':e[4]==='simple past'?'the simple past':e[4].startsWith('present')?`the ${PERS.filter(([r])=>r.test(e[4])).map(x=>x[1]).join(' or ')} form`:w===e[0]&&/n$/.test(w)&&/^to /.test(e[1])?'the basic form':'';
const FUNC=new Set('als wie auf an in zu für um mit von bei nach aus vor über unter ab ein mich dich sich es da'.split(' '));const bareU=(s:string)=>s.replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss');
const DATV=new Set('helfen danken gehören gefallen schmecken antworten vertrauen zustimmen folgen fehlen passen glauben'.split(' '));const TIME=/(tag|woche|monat|jahr|abend|morgen|moment|stunde|minute|mal|sommer|winter)$|^(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)$/i;
const mean=(w:string,e?:E)=>{if(!e||isArt(w))return'';return first(e[1])};
const PLUR=new Set('eltern großeltern ferien leute möbel kosten geschwister schmerzen medien lebensmittel unterlagen süßigkeiten'.split(' '));
const GOTO=new Set('gehen fahren fliegen reisen stellen legen setzen hängen kommen bringen stecken ziehen werfen laufen rennen hinfahren umziehen'.split(' ')),AT=new Set('sein stehen liegen sitzen hängen wohnen leben arbeiten bleiben spielen singen befinden'.split(' '));
const FIXED:[string,string,string,string][]=[['freuen','auf','accusative','sich freuen auf'],['freuen','über','accusative','sich freuen über'],['warten','auf','accusative','warten auf'],['denken','an','accusative','denken an'],['erinnern','an','accusative','sich erinnern an'],['vorbereiten','auf','accusative','sich vorbereiten auf'],['vorbereitet','auf','accusative','sich vorbereiten auf'],['gewöhnen','an','accusative','sich gewöhnen an'],['sprechen','über','accusative','sprechen über'],['reden','über','accusative','reden über'],['teilnehmen','an','dative','teilnehmen an'],['gewöhnt','an','accusative','sich gewöhnen an'],['üben','an','dative','Kritik üben an']];
const has=(W:string[],inf:string)=>W.some(z=>{const l=z.toLowerCase();return l===inf||ent(l).some(e=>e[0]===inf||e[0]==='sich '+inf)});
/** Two-way prepositions: only call it movement or a place when the verb proves it. */
const why2=(p:string,cs:string,W:string[],N:string)=>{const es=W.some(z=>/^es$/i.test(z));if(es&&p==='auf'&&has(W,'kommen')&&W.at(-1)==='an')return'“es kommt auf … an” (it depends on) takes the accusative.';const plain=es&&(has(W,'gehen')||has(W,'liegen'));const f=FIXED.find(f=>f[1]===p&&f[2]===cs&&has(W,f[0]));if(f)return`“${f[3]}” always takes the ${cs}, so learn the verb and its preposition together.`;
  if(plain)return`“${p}” takes the ${cs} here.`;if(cs==='accusative'&&([...GOTO].some(v=>has(W,v))||W.some(z=>/^stell(e|st|t)?$/.test(z))))return`After “${p}”, movement to a place (Wohin?) takes the accusative.`;if(cs==='dative'&&!TIME.test(N)&&N!=='Stelle'&&[...AT].some(v=>has(W,v)))return`After “${p}”, a location (Wo?) takes the dative.`;return`“${p}” takes the ${cs} here.`};
/** Which case and gender does this article show, and what asks for it? Says nothing it can’t be sure of. */
function article(x:string,i:number,W:string[],got:string):{t:string;rule?:string}|null{
  let k=i+1;while(k<W.length&&k<i+4&&!/^\p{Lu}/u.test(W[k])){const z=W[k];if(!/(e|en|em|er|es)$/.test(z)||isArt(z)||SUBJ.has(z)||PRO[z]||ent(z).some(e=>/^to /.test(e[1])&&!isPart(z,e)))return null;k++}const N=W[k];if(!N||!/^\p{Lu}/u.test(N))return null;const nl=N.toLowerCase();const es=ent(nl).filter(e=>e[2]);if(!es.length||new Set(es.map(e=>e[0])).size>1)return null;const e=es[0];const lem=e[0].split(' / ')[0];const g=GEN[lem.slice(0,3)];if(!g)return null;
  const m=x.match(EIN);const isDef=!m;const fits=(c:string,q:string)=>isDef?DEF[c][q]===x:END[c][q]===(m![2]||'');
  const samePl=e[5]&&e[5].toLowerCase()===N.toLowerCase();const qs=(PLUR.has(nl)||/(kosten|schmerzen|leute|eltern|bauarbeiten|forschenden|teilnehmenden|daten)$/.test(nl)||e[4]==='plural'&&(g==='f'||!/n$/.test(N))?['p']:e[4]==='plural'||samePl?[g,'p']:[g]) as ('m'|'f'|'n'|'p')[];
  let c:[string,'m'|'f'|'n'|'p'][]=[];for(const cs of Object.keys(DEF))for(const q of qs)if(fits(cs,q))c.push([cs,q]);
  let p=W[i-1]?.toLowerCase();const afterNoun=i>0&&/^\p{Lu}/u.test(W[i-1])&&i>1;const need=PREP[p||''];if(need)c=c.filter(a=>a[0]===need);else if(TWO.has(p||''))c=c.filter(a=>a[0]==='accusative'||a[0]==='dative');else if(!/^(des|.+es)$/.test(x))c=c.filter(a=>a[0]!=='genitive');
  if(p==='vor'&&c.every(a=>a[0]==='accusative'))p='';
  if(!c.length)return null;const gens=new Set(c.map(a=>a[1])),cases=new Set(c.map(a=>a[0]));const q=gens.size===1?c[0][1]:null;
  const head=q==='p'?`“${N}” is plural here`:`“${lem.slice(4)}” is ${GN[g]} (${lem})`;let t=`“${got}” should be “${x}”. `;
  const unsure=!need&&!TWO.has(p||'')&&afterNoun&&/^(der|.+er)$/.test(x)&&q!=='m';
  if(cases.size!==1||unsure)return{t:t+(q?`${head}.`:'The form follows the gender and case of the noun.'),rule:'articles'};const cs=c[0][0];
  if(need)return{t:`${t}${head}, and “${p}” always takes the ${cs}.`,rule:cs};
  if(TWO.has(p||''))return{t:`${t}${head}. ${why2(p!,cs,W,N)}`,rule:FIXED.some(f=>f[1]===p&&f[2]===cs&&has(W,f[0]))?'verbprep':'twoway'};
  const dv=cs==='dative'?W.map(z=>ent(z.toLowerCase()).find(e=>DATV.has(e[0]))?.[0]).find(Boolean):'';
  if(dv)return{t:`${t}${head}, and “${dv}” takes the dative.`,rule:cs};if(cs==='accusative'&&!TIME.test(N))return{t:`${t}${head}, and it is the object here, so it takes the accusative.`,rule:cs};
  if(cs==='genitive')return{t:`${t}${head}. “of the …” is the genitive, so it is “${x}”.`,rule:cs};
  return{t:`${t}${head}, and here it is in the ${cs}.`,rule:cs==='nominative'?'nominative':cs}}
export function explain(a:string[],b:string[],W:string[],align:(a:string[],b:string[])=>{g:boolean[];w:boolean[]},G:string[]=a):Explained{
  const own=(y:string)=>G[a.indexOf(y)]||y;const count=(l:string[],x:string)=>l.filter(y=>y===x).length;
  const out:string[]=[];let rule:string|undefined;const say=(t:string,r?:string)=>{if(!out.includes(t))out.push(t);rule??=r};
  // word order, judged on the wanted sentence
  const same=[...a].sort().join(' ')===[...b].sort().join(' ');const sub=b.findIndex(w=>SUBC.test(w));const verb2=b.length>2&&SUBJ.has(b[2])&&!SUBJ.has(b[0])&&!SUBC.test(b[0])&&!!ent(b[1]).find(e=>!e[2]&&/n$/.test(e[0]));
  if(verb2&&a[0]===b[0]&&a[1]===b[2]){say(`Word order: “${W[0]}” takes first place, so the verb must come next and “${b[2]}” after it: “${W.slice(0,3).join(' ')} …”.`,'v2')}
  else if(same&&sub>=0&&a.at(-1)!==b.at(-1)&&ent(b.at(-1)!).some(e=>!e[2]))say(`Word order: “${b[sub]}” sends the verb to the end of its part of the sentence, so “${b.at(-1)}” comes last.`,'subordinate');
  else if(same){const i=b.findIndex((w,k)=>w!==a[k]);const end=b.at(-1)!;const pe=ent(end).find(e=>!e[2]);if(isPart(end,pe)&&a.at(-1)!==end)say(`All the words are right, but not the order: the past form “${end}” goes to the very end.`,'perfekt');
    else if(pe&&end===pe[0]&&a.at(-1)!==end)say(`All the words are right, but not the order: the second verb “${end}” goes to the very end.`,'modal');
    else say(i<=0?`All the words are right, but not the order. The sentence starts with “${W[0]}”.`:`All the words are right, but not the order. After “${W.slice(Math.max(0,i-2),i).join(' ')}” comes “${W[i]}”, not “${a[i]}”.`)}
  if(same)return{notes:out,rule};
  const{g,w}=align(a,b);let ga=a.filter((x,i)=>!g[i]&&!(b.includes(x)&&a.filter(y=>y===x).length<=b.filter(y=>y===x).length));const wb=b.map((x,i)=>({x,i})).filter(o=>!w[o.i]&&!(a.includes(o.x)&&b.filter(y=>y===o.x).length<=a.filter(y=>y===o.x).length));
  const moved=b.some((x,i)=>!w[i]&&a.includes(x)&&count(b,x)<=count(a,x));const take=(y:string)=>{const k=ga.indexOf(y);if(k>=0)ga.splice(k,1)};const left:typeof wb=[];
  const ptc=b.find(x=>isPart(x,ent(x).find(e=>!e[2])));
  for(const o of wb){const{x,i}=o;const X=W[i]||x;const ex=ent(x);
    if(SEIN.has(x)||HAB.has(x)){const y=ga.find(y=>SEIN.has(y)||HAB.has(y));if(y){take(y);const s=SEIN.has(x);const subj=[b[i-1],b[i+1]].find(z=>SUBJ.has(z))||b.slice(0,i).reverse().find(z=>SUBJ.has(z))||b.find(z=>SUBJ.has(z));
      if(s===SEIN.has(y))say(subj?`Wrong form of “${s?'sein':'haben'}”: with “${subj}” it is “${x}”, not “${y}”.`:`Wrong form of “${s?'sein':'haben'}”: here it is “${x}”, not “${y}”.`,'praesens');
      else if(ptc){const inf=PART.get(ptc)?.inf||ent(ptc).find(e=>!e[2])?.[0]||ptc;say(s?`Helper verb: “${inf}” forms its past with “sein”, not “haben”: ${subj?`${subj} ${x} … ${ptc}`:`${x} … ${ptc}`}. ${/^(bleiben|sein|passieren|geschehen)$/.test(inf)?`“${inf}” simply belongs to the small group that always takes “sein”.`:'Verbs of going somewhere or changing state take “sein”.'}`:`Helper verb: “${inf}” forms its past with “haben”, not “sein”: ${subj?`${subj} ${x} … ${ptc}`:`${x} … ${ptc}`}. “sein” is only for going somewhere or changing state.`,'perfekt')}
      else say(`“${y}” comes from “${s?'haben':'sein'}” (to ${s?'have':'be'}). Here you need “${x}” from “${s?'sein':'haben'}” (to ${s?'be':'have'}).`,'praesens');continue}}
    if(isArt(x)){const y=ga.find(isArt);if(y){take(y);const r=article(x,i,W,y);r?say(r.t,r.rule):say(`“${y}” should be “${x}”. The form follows the gender and case of the noun.`,'articles');continue}}
    if(x==='als'&&ga.includes('wie')){take('wie');say('Two different things are compared with “als”. “wie” is for equal things: so groß wie.','comparative');continue}
    if(x==='wie'&&ga.includes('als')){take('als');say('Equal things are compared with “wie”: so groß wie. “als” is for differences.','comparative');continue}
    if(x==='ihr'&&ga.includes('sie')&&b.some(z=>z!=='ihr'&&SUBJ.has(z))){take('sie');say('“sie” is the subject or the accusative. “to her” is the dative: “ihr”.','dative');continue}
    if(PRO[x]){const y=ga.find(y=>PRO[y]&&y!==x);if(y){take(y);say(`Pronoun: “${y}” is ${PRO[y]}. Here you need “${x}”, ${PRO[x]}.`);continue}}
    // another form of the same word
    let hit:[string,E,E]|null=null;for(const y of ga){for(const e of ex){const f=ent(y).find(f=>f[0]===e[0]);if(f){hit=[y,f,e];break}}if(hit)break}
    if(hit){const[y,f,e]=hit;take(y);const fy=form(y,f),fx=x===e[0]&&(b[i-1]==='wir'||b[i+1]==='wir')?'the wir form':form(x,e);const Y=own(y);const N=[W[i+1],W[i+2]].find(z=>z&&/^\p{Lu}/u.test(z));const ns=N?ent(N.toLowerCase()).filter(q=>q[2]):[];const end=(s:string)=>s.replace(/(e|en|em|er|es)$/,'');
      if(fy&&fx&&fy!==fx)say(`Right word, wrong form: “${Y}” is ${fy}${y===e[0]?'':` of “${e[0]}”`} (${first(e[1])}). Here you need ${fx}: “${X}”.`,isPart(x,e)&&b.some(z=>SEIN.has(z)||HAB.has(z))?'perfekt':undefined);
      else if(!e[2]&&!/^to /.test(e[1])&&N&&ns.length===1&&end(x)===end(y))say(`Check the ending: “${X} ${N}”, not “${Y}”. The ending follows the noun, and “${ns[0][0].slice(4)}” is ${ns[0][4]==='plural'?'plural here':GN[GEN[ns[0][0].slice(0,3)]]}.`,/^(jed|dies|all)/.test(x)?undefined:'adjective');
      else say(`Right word, wrong form: it is “${X}” here, not “${Y}”.`);continue}
    left.push(o)}
  if(left.length>3&&!ga.length||left.length>4){say(`A lot is missing or different here: ${left.map(o=>`“${W[o.i]}”`).join(', ')}. Open “Every word in this sentence” below to see what each one means.`);return{notes:out.slice(0,6),rule}}
  for(const{x,i}of left){const X=W[i]||x;const e=ent(x)[0];const near=ga.find(y=>x.length>3&&y.length>2&&(y.slice(0,3)===x.slice(0,3)||y.slice(-4)===x.slice(-4)));const y=near??(left.length===ga.length&&!PRO[x]&&!FUNC.has(x)?ga[0]:undefined);const mx=FUNC.has(x)?'':mean(x,e);const Y=y?own(y):'';
    if(y){take(y);const ey=ent(y)[0];const my=mean(y,ey);if(bareU(y)===bareU(x))say(`Watch the umlaut or ß: “${X}”, not “${Y}”.`);
      else if(ey&&e&&my&&mx&&my!==mx)say(`Different word: “${Y}” means “${my}”. Here you need “${X}”${isPart(x,e)&&e[0]!==x?`, the past form of “${e[0]}”`:''} (${mx}).`);
      else if(!ey&&isPart(x,e)){const pre=x.match(/^(be|ver|er|ent|zer)/)?.[0];say(`“${Y}” is not a German form. The past form of “${e?.[0]||x}” is “${X}”.${pre&&/ge/.test(y)?` Verbs with ${pre}- have no “ge”.`:/\p{L}{2,5}ge/u.test(x)&&!/^ge/.test(x)&&/^ge/.test(y)?' “ge” goes in the middle, after the first part.':''}`,'perfekt')}
      else say(`“${Y}” should be “${X}”${mx?` (${mx})`:''}.`)}
    else say(`“${X}” is missing${mx?e&&/^to /.test(e[1])&&e[0]!==x?`. It is a form of “${e[0]}” (${mx})`:`. It means “${mx}”`:x==='sich'||x==='mich'&&b.includes('ich')||x==='dich'&&b.includes('du')?'. This verb needs its reflexive pronoun':''}.`)}
  if(moved&&!out.some(t=>t.startsWith('Word order')))say(`Check the order too: “${W.join(' ')}”.`);
  ga.slice(0,2).forEach(y=>say(`“${own(y)}” is not needed here.`));
  return{notes:out.slice(0,6),rule}}
const T=(w:string)=>w.toLowerCase();
/** What a German option on its own means, for the word questions. */
export const meaning=(s:string)=>{const p=s.split(' ');const w=isArt(T(p[0]))&&p[1]?p.slice(1).join(' '):s;const es=ent(T(w));const e=es.find(e=>e[0]===s)||es[0];return e?e[1].split(/[;,]/).slice(0,2).join(',').trim():''};
/** Which German word an English meaning belongs to. */
export const germanFor=(en:string)=>{if(!L)return'';for(const es of Object.values(L.w))for(const e of es as E[])if(e[3]&&e[1].split(', ')[0]===en)return e[0];return''};

export const _article=article;
