import {sendQuote} from "@/app/chat/actions";
import {incoterms,type Quote} from "@/lib/quote";
export function QuoteBuilder({thread}:{thread:string}) {
 return <details className="my-5 rounded-xl border p-4"><summary>Build a quote</summary><form action={sendQuote} className="mt-3 grid gap-3 sm:grid-cols-2">
 <input name="thread" type="hidden" value={thread}/>
 {[["price","Unit price"],["quantity","Quantity"],["days","Valid for (days)"]].map(([name,label])=><label key={name}>{label}<input className="block w-full rounded border p-2" name={name} type="number" min={name==="days"?1:0.0001} step={name==="days"?1:"any"} max={name==="days"?365:1e9} required/></label>)}
 {([["currency","Currency",["USD","INR","EUR"]],["unit","Unit",["kg","ton","unit"]],["incoterm","Incoterm",incoterms],["terms","Payment terms",["TT","LC"]]] as const).map(([name,label,options])=><label key={name}>{label}<select className="block w-full rounded border p-2" name={name}>{options.map(v=><option key={v}>{v}</option>)}</select></label>)}
 <button className="rounded border p-2">Send quote</button></form></details>;
}
export function QuoteCard({quote:q}:{quote:Quote}){
 return <section className="my-2 rounded-xl border p-4"><strong>Supplier quote</strong><p>{q.currency} {q.price} per {q.unit} · {q.quantity} {q.unit}</p>
 <p>{q.incoterm} · {q.terms} · Valid for {q.days} days from issue</p></section>;
}
