"use client";

import {useState} from "react";
import {usePathname} from "next/navigation";
import {quickCall} from "@/app/actions/founder";
import {countries} from "@/lib/catalog";

export function QuickCallForm({onRequest}: {onRequest?: () => void}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [country, setCountry] = useState(countries[0]);

  return <form className="quick-call-form" onSubmit={async event=>{
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    try {
      const result = await quickCall(data);
      setMessage(result);
      if (result.startsWith("Request received")) {
        form.reset();
        setCountry(countries[0]);
        onRequest?.();
      }
    } catch {
      setMessage("Could not save the request. Please try again.");
    } finally {
      setBusy(false);
    }
  }}>
    <h2>Talk to the founder</h2>
    <p>Use fictional details for this demo.</p>
    {([["name","Name"],["company","Company"],["mobile","Mobile or WhatsApp (+00)"],["trade","What you trade"],["time","Preferred time"]] as const).map(([field,label])=>
      <label key={field}>{label}<input required name={field} maxLength={120}/></label>)}
    <label>Country<select name="country" value={country} onChange={event=>setCountry(event.target.value)}>
      {countries.map(item=><option key={item}>{item}</option>)}
    </select></label>
    <button className="primary" disabled={busy}>{busy?"Sending…":"Request call"}</button>
    {message && <p role={message.startsWith("Request received")?"status":"alert"}>{message}</p>}
  </form>;
}

export function QuickCall() {
  const page = usePathname();
  const [open,setOpen] = useState(false);
  if (!["/","/needs","/seller/dashboard"].includes(page)) return null;
  return <aside className="quick-call">
    {open && <div className="call-panel"><QuickCallForm onRequest={()=>console.info("call_request")}/></div>}
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>☎ Quick call for onboarding</button>
  </aside>;
}
