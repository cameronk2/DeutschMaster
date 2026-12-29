export type Level = 'A1'|'A2'|'B1'|'B2'|'C1'|'C2';
export const LEVELS: Level[] = ['A1','A2','B1','B2','C1','C2'];
export type Skill = 'vocab'|'grammar'|'listening'|'reading'|'writing'|'speaking';
export const SKILLS: Skill[] = ['vocab','grammar','listening','reading','writing','speaking'];
export const SKILL_NAME: Record<Skill,string> = {vocab:'Vocabulary',grammar:'Grammar',listening:'Listening',reading:'Reading',writing:'Writing',speaking:'Speaking'};
export interface Vocab { id:string; de:string; art?:string; pl?:string; en:string[]; unit:string; level:Level; ex?:{de:string;en:string}; also?:string[]; near?:string[] }
declare global{const __BUILT__:string}
export interface Sentence { id:string; de:string[]; en:string[]; also?:string[]; note?:string; unit:string }
export interface Combine { id:string; prompt:string; de:string[]; why:string; unit:string ; mean?:string }
export interface Line { who:string; de:string; en:string }
export interface Choice { q:string; options:string[] } // first option is correct
export interface GapItem { id:string; before:string; after:string; options:string[]; why:string; mean:string; no:Record<string,string> }
export interface Mistake { id:string; wrong:string; right:string; why:string; mean:string }
export interface Topic { id:string; title:string; area:string; level:Level; unit:string; what:string; when:string; how:string; table:string[][]; ex:{de:string;en:string}[]; mistakes:Mistake[]; exc?:string; tip:string; gaps:GapItem[] }
export interface UnitMeta { id:string; level:Level; title:string; de:string; can:string; topic:string; words:number }
export interface Unit extends UnitMeta { vocab:Vocab[]; sentences:Sentence[]; combine:Combine[]; dialogue:{title:string; lines:Line[]; qs:Choice[]}; reading:{title:string; text:string; en?:string[]; qs:Choice[]}; writing:{prompt:string; need:string[][]; model:string} }
export interface Turn { easy:{de:string;en:string}; hard:{de:string;en:string}; hint:string; samples:{de:string;en:string}[]; keys:string[]; react:{keys:string[];de:string;en:string}[] }
export interface Scenario { id:string; title:string; de:string; who:string; voice:'m'|'f'; cat:string; goal:string; turns:Turn[]; end:{de:string;en:string} }
export interface Verb { inf:string; er:string; past:string; part:string; aux:'h'|'s'; en:string }
export interface TutorEntry { keys:string[]; title:string; answer:string; ex:{de:string;en:string}[]; topic:string }
export type LessonKind = 'words1'|'words2'|'grammar'|'listening'|'reading'|'writing'|'conversation'|'review';
export const LESSON_KINDS: {kind:LessonKind; name:string; skill:Skill; min:number}[] = [
 {kind:'words1',name:'New words 1',skill:'vocab',min:5},{kind:'words2',name:'New words 2',skill:'vocab',min:5},
 {kind:'grammar',name:'Grammar',skill:'grammar',min:6},{kind:'listening',name:'Listening',skill:'listening',min:5},
 {kind:'reading',name:'Reading',skill:'reading',min:5},{kind:'conversation',name:'Conversation',skill:'speaking',min:5},
 {kind:'writing',name:'Writing',skill:'writing',min:6},{kind:'review',name:'Unit review',skill:'vocab',min:6}];
