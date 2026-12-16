"use client";
import Link from "next/link";
import {useState} from "react";
import Form from "next/form";
import {PendingButton} from "./pending-button";
import {completeEntry} from "@/app/actions/entry";
import {launchCountries,businessTypes} from "@/lib/entry";
import {TradePicker} from "./trade-picker";

export function SignupWizard({next,trial=false,buyer=false,initialCodes=[]}:{next:string;trial?:boolean;buyer?:boolean;initialCodes?:string[]}){
 const [role,setRole]=useState(buyer?"buyer":"seller");
 const [codes,setCodes]=useState<string[]>(initialCodes);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 if(trial) return <Form className="wizard" action="/needs">
   <Link className="mb-3 inline-block underline" href={next?"/login?next="+encodeURIComponent(next):"/login"}>Back</Link>
   <p>Step 1 of 2</p>
   <h1 className="text-2xl font-bold">Preview your matches</h1>
   <p>Browse masked listings now. Sign in to view details.</p>
   <input type="hidden" name="trial" value="1"/>
   {next && <input type="hidden" name="next" value={next}/>}
   <input type="hidden" name="hs" value={codes.join(",")}/>
   <label>What brings you here?
     <select name="view" defaultValue={buyer?"suppliers":"buyers"}>
       <option value="buyers">Find buyers</option><option value="suppliers">Find suppliers</option>
     </select>
   </label>
   <details open className="my-4"><summary>Personalise my matches (optional)</summary>
     <TradePicker value={codes} onChange={setCodes}/>
   </details>
   <PendingButton className="primary w-full" label="Continue" busyLabel="Opening…"/>
 </Form>;
 return <form className="wizard" onSubmit={async e=>{
   e.preventDefault();
   if(busy)return;
   const data=new FormData(e.currentTarget);
   codes.forEach(code=>data.append("codes",code));
   setError("");setBusy(true);
   try{
     const result=await completeEntry(data);
     if(result.error){setError(result.error);setBusy(false);}
     else location.assign(next||(role==="buyer"?"/buyer/post":"/seller/dashboard"));
   }catch{setError("Could not finish signup. Please retry.");setBusy(false);}

 }}>
 <small>Step 2 of 2 · About 60 seconds · No documents needed now</small><div aria-hidden="true" className="my-2 h-2 rounded bg-[var(--wash)]"><div className="h-2 w-2/3 rounded bg-[var(--accent)]" /></div>
 <h1 className="text-2xl font-bold">What brings you here?</h1>
 <p>Start at Tier 0 and browse matches now. Business checks come later, only when you publish or unlock.</p>
 <input type="hidden" name="role" value={role}/>
 <div className="trade-picker my-3 flex gap-2">
 {["seller","buyer"].map(r=><button key={r} type="button" aria-pressed={role===r} onClick={()=>setRole(r)}>{r==="seller"?"Sell to the world":"Buy from the world"}</button>)}
 </div>
 <label>Country<select key={role} name="country">{launchCountries(role).map(c=><option key={c}>{c}</option>)}</select></label>
 <p className="text-sm">Only cross-border matches are shown. You can update these choices in Profile.</p>
 <fieldset key={role+"markets"} className="my-4"><legend>{role==="seller"?"Shipping countries":"Allowed supplier countries"}</legend>
 <div className="grid grid-cols-2 gap-2">{launchCountries(role).map(c=><label key={c} style={{display:"flex",alignItems:"center"}}><input style={{width:"auto"}} type="checkbox" name="markets" value={c} defaultChecked/>{c}</label>)}</div></fieldset>
 {role==="seller"&&<><label>Accepted payment terms<input name="terms" defaultValue="TT, LC"/></label><label>Monthly volume (optional)<input name="volume" maxLength={100} placeholder="e.g. 20 tons"/></label></>}
 <details className="my-4" open><summary>Personalise my matches (optional)</summary>
 <label>Fictional company<input name="company" maxLength={100}/></label>
 <label>Business type<select name="business" key={role}><option value="">Choose later</option>{businessTypes(role).map(t=><option key={t}>{t}</option>)}</select></label>
 {role==="seller"&&<label>Experience<select name="level"><option value="newbie">New to exporting</option><option value="trader">I already export</option></select></label>}
 <TradePicker value={codes} onChange={setCodes}/></details>
 {error&&<p role="alert">{error}</p>}
 <button className="primary w-full" disabled={busy} aria-busy={busy}>{busy?"Opening…":next?"Continue to listing":role==="buyer"?"Post a need for free":"Find buyers"}</button>
 </form>;
}
