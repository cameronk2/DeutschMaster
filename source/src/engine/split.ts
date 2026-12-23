/** Splits a German text into sentences. Keeps dates such as "1. November" together. */
export const sentences=(t:string)=>t.split(/(?<=(?<!\d)[.!?]“?|\d{3,}\.)\s+(?=[\p{Lu}„])/u);
