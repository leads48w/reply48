"use client";
import {useState} from "react";
import {completeEntry} from "@/app/actions/entry";
import {launchCountries,businessTypes} from "@/lib/entry";
import {TradePicker} from "./trade-picker";

export function SignupWizard({next,trial=false,buyer=false}:{next:string;trial?:boolean;buyer?:boolean}){
 const [role,setRole]=useState(buyer?"buyer":"seller");
 const [codes,setCodes]=useState<string[]>([]);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 return <form className="wizard" onSubmit={async e=>{
   e.preventDefault();
   if(busy)return;
   const data=new FormData(e.currentTarget);
   codes.forEach(code=>data.append("codes",code));
   setError("");setBusy(true);
   try{
     const result=await completeEntry(data);
     if(result.error)setError(result.error);
     else location.assign(next||(role==="buyer"?"/buyer/post":"/seller/dashboard"));
   }catch{setError("Could not finish signup. Please retry.")}
   finally{setBusy(false)}
 }}>
 <small>{trial?"Temporary demo · Sign out to end this session":"Step 2 of 2 · About 60 seconds · No documents needed now"}</small><div aria-hidden="true" className="my-2 h-2 rounded bg-[var(--wash)]"><div className="h-2 w-2/3 rounded bg-[var(--accent)]" /></div>
 <h1 className="text-2xl font-bold">What brings you here?</h1>
 <p>Start at Tier 0 and browse matches now. Business checks come later, only when you publish or unlock.</p>
 {trial&&<input type="hidden" name="trial" value="yes"/>}
 <input type="hidden" name="role" value={role}/>
 <div className="trade-picker my-3 flex gap-2">
 {["seller","buyer"].map(r=><button key={r} type="button" aria-pressed={role===r} onClick={()=>setRole(r)}>{r==="seller"?"Sell from India":"Buy from India"}</button>)}
 </div>
 <label>Country<select key={role} name="country">{launchCountries(role).map(c=><option key={c}>{c}</option>)}</select></label>
 {role==="seller"&&<small>More seller countries soon</small>}
 <details className="my-4" open><summary>Personalise my matches (optional)</summary>
 <label>Fictional company<input name="company" maxLength={100}/></label>
 <label>Business type<select name="business" key={role}><option value="">Choose later</option>{businessTypes(role).map(t=><option key={t}>{t}</option>)}</select></label>
 {role==="seller"&&<label>Experience<select name="level"><option value="newbie">New to exporting</option><option value="trader">I already export</option></select></label>}
 <TradePicker value={codes} onChange={setCodes}/></details>
 {error&&<p role="alert">{error}</p>}
 <button className="primary w-full" disabled={busy}>{busy?"Opening…":next?"Continue to listing":role==="buyer"?"Post a need for free":"Find buyers"}</button>
 </form>;
}
