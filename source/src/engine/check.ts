// Answer checking and mistake explanations.
export interface Verdict { alt?:boolean; ok:boolean; grade:'exact'|'close'|'wrong'; notes:string[]; expected:string; diff?:{w:string;ok:boolean}[] }
const CONTR:[RegExp,string][]=[[/\bcan't\b/g,'can not'],[/\bcannot\b/g,'can not'],[/\bwon't\b/g,'will not'],[/\bshan't\b/g,'shall not'],[/n't\b/g,' not'],[/\bi'm\b/g,'i am'],[/\blet's\b/g,'let us'],[/'re\b/g,' are'],[/'ve\b/g,' have'],[/'ll\b/g,' will'],[/\b(i|you|he|she|it|we|they)'d\b/g,'$1 would'],[/\b(he|she|it|that|there|what|who|where|how)'s\b/g,'$1 is'],[/'s\b/g,'s']];
const SYN:[RegExp,string][]=[[/\bapartment\b/g,'flat'],[/\bmovies?\b/g,'film'],[/\bcinema\b/g,'film'],[/\bpackage\b/g,'parcel'],[/\bvacation\b/g,'holiday'],[/\belevator\b/g,'lift'],[/\bpants\b/g,'trousers'],[/\bmom\b/g,'mum'],[/\bneighbor/g,'neighbour'],[/\bcolor/g,'colour'],[/\bfavorite/g,'favourite'],[/\bnobody\b/g,'no one'],[/\beverybody\b/g,'everyone'],[/\bphone\b/g,'call'],[/\btelephone\b/g,'call'],[/\bbicycle\b/g,'bike'],[/\btv\b/g,'television'],[/\bkids\b/g,'children'],[/\btraveling\b/g,'travelling'],[/\bcanceled\b/g,'cancelled'],[/\brubbish\b|\btrash\b|\bgarbage\b/g,'waste'],[/\bo'clock\b/g,''],[/\bok\b/g,'okay']];
export const stripPunct=(s:string)=>s.replace(/[„“”"»«]/g,'').replace(/[’‘`´]/g,"'").replace(/[.,!?;:…–—()]/g,' ').replace(/\s+/g,' ').trim();
export function normEn(s:string){let x=stripPunct(s).toLowerCase();for(const[a,b]of CONTR)x=x.replace(a,b);for(const[a,b]of SYN)x=x.replace(a,b);return x.replace(/\s+/g,' ').trim()}
/** Everyday variants of the same German words count as the same: gerne/gern, geht's/geht es, zuhause/zu Hause, zu dem/zum. */
const DE_SAME:[RegExp,string][]=[[/\bgerne\b/g,'gern'],[/(\p{L})'s(?=\s|$)/gu,'$1 es'],[/\bzuhause\b/g,'zu hause'],[/\bnachhause\b/g,'nach hause'],[/\bzu dem\b/g,'zum'],[/\bzu der\b/g,'zur'],[/\bbei dem\b/g,'beim'],[/\bvon dem\b/g,'vom'],[/\bwieviel\b/g,'wie viel']];
export const normDe=(s:string)=>stripPunct(s).toLowerCase();
const same=(s:string)=>{let x=normDe(s);for(const[a,b]of DE_SAME)x=x.replace(a,b);return x};
export const foldDe=(s:string)=>s.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss');
const bare=(s:string)=>s.replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss');
export function lev(a:string,b:string){const d=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[j]=Math.min(d[j],p+1);p=t}}return d[b.length]}
let known:(w:string)=>boolean=()=>false;
/** Real German words are never treated as typos of another word (konnte / könnte, Bruder / Brüder). */
export const setKnownWords=(f:(w:string)=>boolean)=>{known=f};
const spell=(got:string,right:string)=>bare(got)===bare(right)?`Watch the umlaut or ß: “${right}”, not “${got}”.`:`Check the spelling: “${right}”, not “${got}”.`;
/** A slip of the finger, not a wrong form: same ending, long word, one letter out. */
const slip=(a:string,b:string)=>a!==b&&!known(a)&&b.length>=5&&lev(a,b)===1&&a.slice(-2)===b.slice(-2)&&a[0]===b[0];
const ARTS=new Set('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner keines mein meine meinen meinem meiner meines dein deine deinen deinem deiner sein seine seinen seinem seiner ihr ihre ihren ihrem ihrer unser unsere unseren unserem unserer'.split(' '));
const PRON=new Set('ich du er sie es wir ihr mich dich ihn uns euch mir dir ihm ihnen sich'.split(' '));
export function align(got:string[],want:string[]){ // LCS alignment
  const n=got.length,m=want.length,t=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)t[i][j]=got[i]===want[j]?t[i+1][j+1]+1:Math.max(t[i+1][j],t[i][j+1]);
  const g=new Array(n).fill(false),w=new Array(m).fill(false);let i=0,j=0;while(i<n&&j<m){if(got[i]===want[j]){g[i]=w[j]=true;i++;j++}else if(t[i+1][j]>=t[i][j+1])i++;else j++}
  return{g,w,len:t[0][0]}}
export function explainDe(given:string,want:string):string[]{
  const a=normDe(given).split(' ').filter(Boolean),b=normDe(want).split(' ');const out:string[]=[];
  if(!a.length)return['You left this one empty.'];
  if([...a].sort().join(' ')===[...b].sort().join(' '))return['All the words are right, but the order is not. Check where the verb stands.'];
  const{g,w}=align(a,b);const ga=a.filter((_,i)=>!g[i]),wb=b.filter((_,i)=>!w[i]);const used=new Set<number>();
  for(const x of wb){let k=ga.findIndex((y,i)=>!used.has(i)&&ARTS.has(x)&&ARTS.has(y));
    if(k>=0){used.add(k);out.push(`You wrote “${ga[k]}”, but this needs “${x}”. The form depends on gender and case.`);continue}
    k=ga.findIndex((y,i)=>!used.has(i)&&PRON.has(x)&&PRON.has(y));
    if(k>=0){used.add(k);out.push(`The pronoun should be “${x}”, not “${ga[k]}”.`);continue}
    k=ga.findIndex((y,i)=>!used.has(i)&&x.length>3&&y.slice(0,3)===x.slice(0,3));
    if(k>=0){used.add(k);const y=ga[k];if(bare(y)===bare(x))out.push(`Watch the umlaut or ß: “${x}”, not “${y}”.`);else if(lev(y,x)<=3&&y.slice(0,-3)===x.slice(0,-3))out.push(`Check the ending: “${x}”, not “${y}”.`);else out.push(`“${y}” should be “${x}”.`);continue}
    if(b.includes(x)&&a.includes(x)){out.push(`“${x}” is in the wrong place.`);continue}
    k=ga.findIndex((_,i)=>!used.has(i));if(k>=0&&wb.length===ga.length){used.add(k);out.push(`Use “${x}” here instead of “${ga[k]}”.`)}else out.push(`“${x}” is missing.`)}
  ga.forEach((y,i)=>{if(!used.has(i)&&!wb.includes(y)&&out.length<4)out.push(`“${y}” is not needed.`)});
  return out.slice(0,3)}
const diffOf=(got:string,want:string)=>{const a=normDe(got).split(' '),b=want.split(' ');const{w}=align(a,b.map(x=>normDe(x)));return b.map((x,i)=>({w:x,ok:w[i]||!normDe(x)}))};
export function checkDe(given:string,answers:string[],opt:{word?:boolean;art?:string;also?:string[];written?:boolean}={}):Verdict{
  const first=checkOne(given,answers,opt);if(first.ok||!opt.also?.length)return first;
  const alt=checkOne(given,opt.also,opt);if(alt.ok)return{ok:true,grade:'close',alt:true,notes:[...(alt.notes.length?[`Your version is right too, with one correction. ${alt.notes.join(' ')}`]:[`“${alt.expected}” is right too. Above is the version from the course.`])],expected:answers[0]};
  return first}
const SUB=new Set('weil dass wenn ob obwohl als bevor nachdem während bis damit falls sobald seit solange aber sondern denn'.split(' '));
/** Commas that the course sentence has and the typed answer doesn’t. Never makes an answer wrong. */
function commaNotes(given:string,a:string){const at=(s:string)=>{const out:string[][]=[];const p=s.replace(/[„“”"»«]/g,'').split(',').map(x=>stripPunct(x).split(' ').filter(Boolean));let n=0;for(let i=0;i<p.length-1;i++){n+=p[i].length;out.push([String(n),p[i].at(-1)||'',p[i+1][0]||''])}return out};
  const have=new Set(at(given).map(x=>x[0]));const miss=at(a).filter(x=>!have.has(x[0])&&x[2].toLowerCase()!=='bitte');if(!miss.length)return[];
  const s=miss.find(x=>SUB.has(x[2]));const q=miss.map(x=>`“${x[1]}, ${x[2]}”`).join(' and ');return[s?`In writing, German needs a comma before “${s[2]}”: ${q}.`:`In writing, there is a comma here: ${q}.`]}
function checkOne(given:string,answers:string[],opt:{word?:boolean;art?:string;written?:boolean}={}):Verdict{
  const g=normDe(given);if(!opt.word)for(const a of answers)if(g!==normDe(a)&&g&&same(given)===same(a))return{ok:true,grade:'exact',notes:[],expected:a};let best=answers[0],score=1e9;
  for(const a of answers){const n=normDe(a);if(g===n){const notes:string[]=[];
      if(opt.word||given.trim().length>0){const gw=stripPunct(given).split(' '),aw=stripPunct(a).split(' ');const caps=aw.filter((w,i)=>i>0&&/^\p{Lu}/u.test(w)&&gw[i]&&!/^\p{Lu}/u.test(gw[i]));const first=opt.word&&/^\p{Lu}/u.test(aw[0])&&/^\p{Ll}/u.test(gw[0]);
        if(caps.length||first)notes.push(`German nouns start with a capital letter: ${(caps.length?caps:[aw[0]]).join(', ')}.`)}
      if(opt.written)notes.push(...commaNotes(given,a));
      return{ok:true,grade:'exact',notes,expected:a}}
    const d=lev(g,n);if(d<score){score=d;best=a}}
  for(const a of answers){const n=normDe(a);if(foldDe(g)===foldDe(n))return{ok:true,grade:'close',notes:['This spelling is accepted, but the version with the umlaut or ß is the usual one.'],expected:a};
    const x=g.split(' '),y=n.split(' ');if(x.length===y.length){let bad=false;const sl:string[]=[];const orig=stripPunct(a).split(' ');x.forEach((w,i)=>{if(w===y[i]||foldDe(w)===foldDe(y[i]))return;if(slip(w,y[i]))sl.push(spell(stripPunct(given).split(' ')[i]||w,orig[i]||y[i]));else bad=true});if(!bad&&sl.length<=1)return{ok:true,grade:'close',notes:sl,expected:a,diff:diffOf(given,a)}}}
  if(opt.art&&normDe(given)===normDe(answers[0]).replace(/^(der|die|das) /,''))return{ok:false,grade:'wrong',notes:[`The word is right, but learn it with its article: “${opt.art}”.`],expected:answers[0]};
  return{ok:false,grade:'wrong',notes:explainDe(given,best),expected:best,diff:diffOf(given,best)}}
export function checkEn(given:string,answers:string[],opt:{word?:boolean}={}):Verdict{
  const cl=(s:string)=>{let x=normEn(s);if(opt.word)x=x.replace(/^(to|the|a|an) /,'');return x};const g=cl(given);
  const loose=(s:string)=>s.replace(/\b(the|a|an|that)\b/g,'').replace(/\s+/g,' ').trim();
  for(const a of answers)if(g===cl(a))return{ok:true,grade:'exact',notes:[],expected:a};
  for(const a of answers){const n=cl(a);if(loose(g)&&loose(g)===loose(n))return{ok:true,grade:'close',notes:['Right. The wording above is a little more natural.'],expected:a};
    const x=g.split(' '),y=n.split(' ');if(x.length===y.length){const s:string[]=[];let bad=false;x.forEach((w,i)=>{if(w===y[i])return;if(y[i].length>=5&&lev(w,y[i])===1)s.push(`Check the spelling: “${y[i]}”, not “${w}”.`);else bad=true});if(!bad&&s.length<=1)return{ok:true,grade:'close',notes:s,expected:a}}}
  let best=answers[0],sc=1e9;for(const a of answers){const d=lev(g,cl(a));if(d<sc){sc=d;best=a}}
  const a=g.split(' '),b=cl(best).split(' ');const{w}=align(a,b);const miss=b.filter((_,i)=>!w[i]);
  return{ok:false,grade:'wrong',notes:[!g?'You left this one empty.':miss.length&&miss.length<=3?`Look again at: ${miss.join(', ')}.`:'This doesn’t match the translation here. Other wordings can be right too, so compare the two.'],expected:best}}
