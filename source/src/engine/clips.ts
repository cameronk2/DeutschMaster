// Recorded voice: Thorsten-Voice (CC0). Clips are MP3s joined into packs; index.json says where each text starts.
import { sentences } from './split';
export const key=(s:string)=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
interface Index{packs:Record<string,[string,number]>;clips:Record<string,[string,number,number]>}
const CACHE='dm-audio-v1';let idx:Index|null=null,idxP:Promise<Index|null>|null=null;const mem=new Map<string,ArrayBuffer>(),pend=new Map<string,Promise<ArrayBuffer>>();const at=(f:string)=>new URL('audio/'+f,document.baseURI).href;
export const loadIndex=()=>idxP??=fetch(at('index.json')).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{idx=j;prune();return j as Index}).catch(()=>{idxP=null;return null});
async function prune(){try{const c=await caches.open(CACHE);const ok=new Set(Object.values(idx!.packs).map(p=>at(p[0])));for(const r of await c.keys())if(!ok.has(r.url))await c.delete(r)}catch{}}
async function pack(p:string):Promise<ArrayBuffer>{const m=mem.get(p);if(m)return m;let q=pend.get(p);if(!q){q=(async()=>{const u=at(idx!.packs[p][0]);let c:Cache|null=null;try{c=await caches.open(CACHE)}catch{}let r=await c?.match(u);if(!r){r=await fetch(u);if(!r.ok)throw new Error('audio');try{await c?.put(u,r.clone())}catch{}}const b=await r.arrayBuffer();mem.set(p,b);if(mem.size>6)mem.delete(mem.keys().next().value!);return b})();pend.set(p,q);q.finally(()=>pend.delete(p)).catch(()=>{})}return q}
/** Fetches the recordings of a unit ahead of time, so the first sentence plays without a pause. */
export const preload=async(p:string)=>{const i=await loadIndex();if(i?.packs[p])await pack(p).catch(()=>{})};
export const audioSize=async(ps:string[])=>{const i=await loadIndex();return i?ps.reduce((a,p)=>a+(i.packs[p]?.[1]||0),0):0};
export async function downloadAudio(ps:string[]){const i=await loadIndex();if(!i)throw new Error('The recordings could not be downloaded. Check your connection and try again.');for(const p of ps)if(i.packs[p])await pack(p)}
export async function removeAudio(ps:string[]){const i=await loadIndex();if(!i)return;const c=await caches.open(CACHE);await Promise.all(ps.map(p=>i.packs[p]&&c.delete(at(i.packs[p][0]))))}
export const WORD_PACKS=Array.from({length:16},(_,i)=>'w'+i);
const find=(i:Index,t:string)=>{t=t.trim();for(const x of[t,t.toLowerCase(),t[0]?.toUpperCase()+t.slice(1)]){const c=i.clips[key(x)];if(c)return c}};
/** All recordings needed for a text, or null if any part is missing. */
export async function clipsFor(text:string):Promise<Blob[]|null>{const i=await loadIndex();if(!i)return null;const one=find(i,text);const cs=one?[one]:sentences(text.trim()).map(s=>find(i,s));if(!cs.length||cs.some(c=>!c))return null;try{return await Promise.all(cs.map(async c=>new Blob([(await pack(c![0])).slice(c![1],c![1]+c![2])],{type:'audio/mpeg'})))}catch{return null}}
export async function audioCached():Promise<Set<string>>{const i=await loadIndex();if(!i||!('caches'in window))return new Set();try{const u=new Set((await(await caches.open(CACHE)).keys()).map(r=>r.url));return new Set(Object.entries(i.packs).filter(([,p])=>u.has(at(p[0]))).map(([k])=>k))}catch{return new Set()}}
