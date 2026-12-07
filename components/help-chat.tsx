"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useState} from "react";
import {topicOf,replies,type Turn} from "@/lib/help";
const chips=["How do credits work?","48-hour refund","Verification help","Post a need"];
export function HelpChat({role,tier,walletBand}:{role:string;tier:number;walletBand:string}){
 const page=usePathname(),leadId=page.match(/^\/leads\/([^/]+)/)?.[1]??"",thread=page.match(/^\/chat\/([^/]+)/)?.[1]??"";
 const support="/support?"+new URLSearchParams({lead:leadId,thread,page,role,tier:String(tier),walletBand});
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[turns,setTurns]=useState<Turn[]>([]),[question,setQuestion]=useState("");
 async function send(raw:string){
  const content=raw.trim();if(!content||busy)return;
  const history:Turn[]=[...turns,{role:"user" as const,content}].slice(-10);
  setTurns(history);setQuestion("");setBusy(true);
  let answer=replies[topicOf(content)]+" A person can help in Support.";
  try{const r=await fetch("/api/chat",{method:"POST",signal:AbortSignal.timeout(18000),headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history,context:{page,role,tier,walletBand,leadId}})});
   const data=await r.json();if(typeof data.answer==="string")answer=data.answer;}catch{}
  setTurns([...history,{role:"assistant" as const,content:answer}].slice(-10));setBusy(false);
 }
 return <aside className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">{open&&<section aria-label="Reply48 help" className="w-[min(23rem,calc(100vw-2rem))] rounded-2xl border bg-white p-4 shadow-xl">
 <div className="flex justify-between"><strong>Reply48 Help</strong><button onClick={()=>setOpen(false)}>Close</button></div>
 <div className="my-2 flex flex-wrap gap-2">{chips.map(c=><button className="rounded border px-2 py-1 text-sm" key={c} disabled={busy} onClick={()=>send(c)}>{c}</button>)}</div>
 <div role="log" aria-live="polite" className="max-h-56 overflow-y-auto">{turns.map((m,i)=><p key={i} className="my-2"><strong>{m.role==="user"?"You":"Reply48"} · </strong>{m.content}</p>)}{busy&&<p>Typing…</p>}</div>
 <form className="my-3 flex gap-2" onSubmit={e=>{e.preventDefault();void send(question);}}><input aria-label="Question" className="w-full rounded border p-2" placeholder="Ask about Reply48" value={question} maxLength={1200} onChange={e=>setQuestion(e.target.value)}/><button disabled={busy||!question.trim()}>Send</button></form>
 <Link className="underline" href={support} onClick={()=>setOpen(false)}>Talk to a person</Link><p className="text-xs">Contact reports are reviewed within 24 hours. Other requests join the human support queue.</p></section>}
 <button className="rounded-full bg-[var(--accent)] px-5 py-3 text-white" aria-expanded={open} onClick={()=>setOpen(!open)}>Help</button></aside>;
}
