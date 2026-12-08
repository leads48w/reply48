"use client";
import {useState} from "react";
import {completeEntry} from "@/app/actions/entry";
import {launchCountries,businessTypes} from "@/lib/entry";
import {TradePicker} from "./trade-picker";
export function SignupWizard({next}:{next:string}){
 const [step,S]=useState(2),[role,R]=useState("seller"),[codes,C]=useState<string[]>([]),[error,E]=useState(""),[busy,B]=useState(false);
 return <form className="wizard" onSubmit={async e=>{e.preventDefault();E("");if(step<4){S(step+1);return}const data=new FormData(e.currentTarget);codes.forEach(c=>data.append("codes",c));B(true);try{const res=await completeEntry(data);if(res.error){E(res.error);return}location.assign(next||"/seller/dashboard")}catch{E("Could not finish signup. Please retry.")}finally{B(false)}}}>
 <h1>Create your free account</h1><p>Step {step} of 4 · {["Basics","Country basics","What you trade"][step-2]}</p>
 <section hidden={step!==2}><label>Your name<input name="name" required={step===2}/></label><label>Company or proprietor name<input name="company" required={step===2}/></label>
 <label>Role<select name="role" value={role} onChange={e=>R(e.target.value)}><option value="seller">Seller</option><option value="buyer">Buyer</option></select></label>
 <label>Experience<select name="level"><option value="newbie">New to exporting</option><option value="trader">I already export</option></select></label><label>Country<select key={role} name="country">{launchCountries(role).map(c=><option key={c}>{c}</option>)}</select></label>{role==="seller"&&<small>More seller countries soon</small>}</section>
 <section hidden={step!==3}><label>City (optional)<input name="city"/></label><label>Mobile or WhatsApp (optional)<input name="phone" placeholder="+00 123 4567" pattern="\+00[0-9 ]+" /></label><label>Business type<select key={role} name="business">{businessTypes(role).map(t=><option key={t}>{t}</option>)}</select></label><p>Use fictional details. Business verification comes later.</p></section>
 <section hidden={step!==4}><TradePicker value={codes} onChange={C}/></section>
 {error&&<p role="alert">{error}</p>}{step>2&&<button type="button" onClick={()=>S(step-1)}>Back</button>} <button className="primary" disabled={busy}>{busy?"Saving…":step===4?"Finish signup":"Continue"}</button></form>;
}
