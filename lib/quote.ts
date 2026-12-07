export type Quote={price:number;currency:string;quantity:number;unit:string;incoterm:string;terms:string;days:number};
export const incoterms=["EXW","FCA","FAS","FOB","CFR","CIF","CPT","CIP","DAP","DPU","DDP"];
export function readQuote(form:FormData):Quote|null {
 const field=(k:string)=>String(form.get(k)??"").trim();
 const q={price:Number(field("price")),currency:field("currency"),quantity:Number(field("quantity")),unit:field("unit"),incoterm:field("incoterm"),terms:field("terms"),days:Number(field("days"))};
 if(![q.price,q.quantity].every(n=>Number.isFinite(n)&&n>0&&n<=1e9) || !Number.isInteger(q.days)||q.days<1||q.days>365||
 !["USD","INR","EUR"].includes(q.currency)||!["kg","ton","unit"].includes(q.unit)||!incoterms.includes(q.incoterm)||!["TT","LC"].includes(q.terms))return null;
 return q;
}
