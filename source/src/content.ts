import unitsJ from './generated/units.json';import topicsJ from './generated/topics.json';import scJ from './generated/scenarios.json';import vJ from './generated/verbs.json';import tJ from './generated/tutor.json';
import type { UnitMeta, Topic, Scenario, Verb, TutorEntry, Unit, Level } from './types';
export const UNITS=unitsJ as UnitMeta[],TOPICS=topicsJ as unknown as Topic[],SCENARIOS=scJ as unknown as Scenario[],VERBS=vJ as Verb[],TUTOR=tJ as TutorEntry[];
export const topicOf=(id?:string)=>TOPICS.find(t=>t.id===id);export const unitOf=(id:string)=>UNITS.find(u=>u.id===id)!;export const unitsAt=(l:Level)=>UNITS.filter(u=>u.level===l);
const PACK='dm-packs-v1';const mem=new Map<string,Unit>();const url=(id:string)=>new URL(`content/${id}.json`,document.baseURI).href;
export class OfflineError extends Error{constructor(){super('This unit is not downloaded, and you are offline. Download it when you are back online, or choose a downloaded unit.')}}
export async function loadUnit(id:string):Promise<Unit>{const m=mem.get(id);if(m)return m;let r:Response|undefined;if('caches'in window)try{r=await(await caches.open(PACK)).match(url(id))}catch{}
  if(!r){try{r=await fetch(url(id))}catch{throw new OfflineError()}if(!r.ok)throw new Error('This unit could not be loaded. Try again.')}
  const u=await r.json() as Unit;mem.set(id,u);return u}
export async function loadUnits(ids:string[]):Promise<Unit[]>{const r=await Promise.allSettled(ids.map(loadUnit));const ok=r.flatMap(x=>x.status==='fulfilled'?[x.value]:[]);if(!ok.length)throw new OfflineError();return ok}
export async function downloaded():Promise<Set<string>>{if(!('caches'in window))return new Set();try{const k=await(await caches.open(PACK)).keys();return new Set(k.map(r=>r.url.match(/content\/(.+)\.json/)?.[1]||''))}catch{return new Set()}}
export async function download(ids:string[]){if(!('caches'in window))throw new Error('This browser cannot store lessons. Open the app from an https address.');const c=await caches.open(PACK);await Promise.all(ids.map(async id=>{const r=await fetch(url(id),{cache:'reload'});if(!r.ok)throw new Error('Download failed. Check your connection and try again.');await c.put(url(id),r)}))}
export async function removePack(ids:string[]){const c=await caches.open(PACK);await Promise.all(ids.map(id=>c.delete(url(id))))}
