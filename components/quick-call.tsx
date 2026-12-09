"use client";
import {useState} from "react";
import {usePathname} from "next/navigation";
import {quickCall} from "@/app/actions/founder";
import {countries} from "@/lib/catalog";
export function QuickCall(){
 const page=usePathname(),[open,O]=useState(false),[message,M]=useState(""),[busy,B]=useState(false),[country,setCountry]=useState(countries[0]);
 if(!["/","/needs","/seller/dashboard"].includes(page))return null;
 return <aside className="quick-call">{open&&<form className="call-panel" onSubmit={async event=>{event.preventDefault();const f=new FormData(event.currentTarget);B(true);try{M(await quickCall(f))}catch{M("Please retry.")}finally{B(false)}}}><h2>Talk to the founder</h2><p>Use fictional details for this demo.</p>
 {([["name","Name"],["company","Company"],["mobile","Mobile or WhatsApp (+00)"],["trade","What you trade"],["time","Preferred time"]] as const).map(([k,label])=><label key={k}>{label}<input required name={k}/></label>)}<label>Country<select name="country" value={country} onChange={e=>setCountry(e.target.value)}>{countries.map(c=><option key={c}>{c}</option>)}</select></label><button disabled={busy}>Request call</button><p role="status">{message}</p></form>}
 <button aria-expanded={open} onClick={()=>O(!open)}>☎ Quick call for onboarding</button></aside>;
}
