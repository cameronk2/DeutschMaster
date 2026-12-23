export interface Hit { word:string; lemma:string; en:string; id:string; note:string; plural:string; noun:boolean }
export interface Found { phrase?:{text:string;en:string;idx:number[]}; hits:Hit[] }
export interface Lex { w:Record<string,[string,string,number,string,string,string][]>; sep:Record<string,string>; ph:[string,string,number][] }
export interface Tok { t:string; word:boolean; i:number; start:boolean; clause:number }
export function tokens(s:string):Tok[]{const out:Tok[]=[];let i=0,c=0,start=true;for(const m of s.matchAll(/\p{L}+(?:[-']\p{L}+)*|[^\p{L}]+/gu)){const t=m[0];if(/\p{L}/u.test(t)){if(/^(und|oder|aber|denn)$/.test(t))c++;out.push({t,word:true,i:i++,start,clause:c});start=false}else{if(/[.,!?;:„“]/.test(t))c++;if(/[.!?:„]/.test(t))start=true;out.push({t,word:false,i:-1,start:false,clause:c})}}return out}
const cache=new WeakMap<Lex,[string[],string,string,number][]>();
/** Finds the meaning of word n: first a fixed expression or split verb it belongs to, then the word itself. */
export function find(lex:Lex,s:string,n:number):Found|null{const W=tokens(s).filter(t=>t.word);const w=W[n];if(!w)return null;const low=W.map(x=>x.t.toLowerCase());const es=lex.w[low[n]]||[];const cap=/^\p{Lu}/u.test(w.t);
  let e=es;if(es.length>1){const pick=es.filter(x=>cap&&!w.start?x[2]===1:!cap?x[2]===0:true);if(pick.length)e=pick}else if(es.length===1&&es[0][2]===1&&!cap)e=es;
  const hits=e.map(x=>({word:w.t,lemma:x[0],en:x[1],id:x[3],note:x[4],plural:x[5],noun:!!x[2]}));let phrase:Found['phrase'];
  // separable verb: the prefix closes the clause, the verb stands earlier in it
  const cl=W.map((x,i)=>({x,i})).filter(o=>o.x.clause===w.clause);const last=cl.at(-1)!;const pre=low[last.i];const isPre=/^(ab|an|auf|aus|bei|ein|fest|her|heraus|herum|hin|los|mit|nach|raus|stand|teil|um|vor|voraus|vorbei|weg|weh|wieder|zu|zurück|fern|da)$/.test(pre);
  if(isPre&&cl.length>1)for(const inf of Object.keys(lex.sep)){if(!inf.startsWith(pre))continue;const base=inf.slice(pre.length);const st=base.replace(/e?n$/,'');const v=cl.find(o=>o.i<last.i&&o.i-cl[0].i<8&&((lex.w[low[o.i]]||[]).some(x=>x[0]===base||x[0].replace(/ \(.*/,'')===inf||x[0].replace(/ \(.*/,'')==='sich '+inf)||(st.length>=3&&new RegExp(`^${st}(e|st|est|t|et|en|n|te|ten|test|tet)?$`).test(low[o.i]))));
    if(v&&(n===v.i||n===last.i)){phrase={text:inf,en:lex.sep[inf],idx:[v.i,last.i]};break}}
  let P=cache.get(lex);if(!P){P=lex.ph.map(p=>[p[0].toLowerCase().split(' '),p[0],p[1],p[2]] as [string[],string,string,number]).sort((a,b)=>b[0].length-a[0].length);cache.set(lex,P)}
  if(!phrase)for(const[ws,text,en,gap]of P){if(!ws.includes(low[n]))continue;const tries=low.map((x,i)=>x===ws[0]?i:-1).filter(i=>i>=0);for(const a of tries){const idx=[a];if(gap){for(const x of ws.slice(1)){const k=low.indexOf(x,idx.at(-1)!+1);if(k<0||(W[k].start&&ws.length<4))break;idx.push(k)}
        if(/ zu$/.test(text)&&idx.length===2){const nx=low[idx[1]+1]||'';if(idx[1]-a<2&&ws[0]==='um'&&/^\d/.test(low[a+1]||''))continue;if(!/e?n$/.test(nx)||/^(hause|den|einen|meinen)$/.test(nx)||(W[a].clause!==W[idx[1]].clause)||(a>0&&W[a-1].clause===W[a].clause))continue}}
      else for(let k=1;k<ws.length;k++){if(low[a+k]!==ws[k])break;idx.push(a+k)}
      if(idx.length===ws.length&&idx.includes(n)){phrase={text,en,idx};break}}if(phrase)break}
  return hits.length||phrase?{phrase,hits}:null}
