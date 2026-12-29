"use client";
import Link from "next/link";
import {useState} from "react";
import Form from "next/form";
import {PendingButton} from "./pending-button";
import {completeEntry} from "@/app/actions/entry";
import {launchCountries,businessTypes} from "@/lib/entry";
import {TradePicker} from "./trade-picker";

const TERMS=["TT","LC","DP","DA"];

export function SignupWizard({next,trial=false,buyer=false,initialCodes=[]}:{next:string;trial?:boolean;buyer?:boolean;initialCodes?:string[]}){
 const [role,setRole]=useState(buyer?"buyer":"seller");
 const [country,setCountry]=useState(launchCountries(buyer?"buyer":"seller")[0]);
 const [markets,setMarkets]=useState<string[]>(launchCountries("seller").filter(c=>c!==launchCountries(buyer?"buyer":"seller")[0]));
 const [terms,setTerms]=useState<string[]>(["TT","LC"]);
 const [codes,setCodes]=useState<string[]>(initialCodes);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);

 function pickRole(r:string){
   setRole(r);
   const first=launchCountries(r)[0];
   setCountry(first);
   setMarkets(launchCountries(r).filter(c=>c!==first));
 }
 function pickCountry(c:string){
   setCountry(c);
   setMarkets(prev=>prev.filter(m=>m!==c));
 }
 function toggle(list:string[],v:string,set:(x:string[])=>void){
   set(list.includes(v)?list.filter(x=>x!==v):[...list,v]);
 }

 if(trial) return <Form className="wizard" action="/needs">
   <Link className="mb-3 inline-block underline" href={next?"/login?next="+encodeURIComponent(next):"/login"}>Back</Link>
   <ol className="funnel-steps" aria-label="Signup progress">
     <li aria-current="step"><span>1</span> Preview</li>
     <li><span>2</span> Sign in</li>
     <li><span>3</span> Basic details</li>
   </ol>
   <h1 className="text-2xl font-bold">Preview your matches</h1>
   <p>Browse masked founding cohort listings now. Sign in only when you open a listing.</p>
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
   <PendingButton className="primary w-full" label="See matches" busyLabel="Opening..."/>
 </Form>;

 return <form className="wizard" onSubmit={async e=>{
   e.preventDefault();
   if(busy)return;
   if(!markets.length){setError("Pick at least one country you trade with.");return;}
   if(role==="seller"&&!terms.length){setError("Pick at least one payment term you accept.");return;}
   const data=new FormData(e.currentTarget);
   codes.forEach(code=>data.append("codes",code));
   markets.forEach(m=>data.append("markets",m));
   data.set("terms",terms.join(","));
   setError("");setBusy(true);
   try{
     const result=await completeEntry(data);
     if(result.error){setError(result.error);setBusy(false);}
     else location.assign(next||(role==="buyer"?"/buyer/post":"/seller/dashboard"));
   }catch{setError("Could not finish signup. Please retry.");setBusy(false);}
 }}>
 <ol className="funnel-steps" aria-label="Signup progress">
   <li><span>1</span> Sign in</li>
   <li aria-current="step"><span>2</span> Basic details</li>
   <li><span>3</span> Browse matches</li>
 </ol>
 <p className="funnel-note">Step 2 of 2. About 60 seconds. No documents now.</p>
 <div aria-hidden="true" className="my-2 h-2 rounded bg-[var(--wash)]"><div className="h-2 w-full rounded bg-[var(--accent)]" /></div>
 <h1 className="text-2xl font-bold">What brings you here?</h1>
 <p>Start at Tier 0 and browse matches now. Business documents come later, only when you publish or unlock.</p>
 <input type="hidden" name="role" value={role}/>
 <div className="role-cards my-3">
   <button type="button" aria-pressed={role==="seller"} onClick={()=>pickRole("seller")}>
     <strong>Sell to the world</strong>
     <span>I export, or I hold stock to export. Find buyers.</span>
   </button>
   <button type="button" aria-pressed={role==="buyer"} onClick={()=>pickRole("buyer")}>
     <strong>Buy from the world</strong>
     <span>I import, or I buy for my market. Post a need free.</span>
   </button>
 </div>
 <label>Your name<input name="name" autoComplete="name" maxLength={100} placeholder="Your full name"/></label>
 <label>Company name<input name="company" autoComplete="organization" maxLength={100} placeholder="Business name"/></label>
 <label>Your country
   <select name="country" value={country} onChange={e=>pickCountry(e.target.value)}>
     {launchCountries(role).map(c=><option key={c}>{c}</option>)}
   </select>
 </label>
 <p className="funnel-note">Beta countries only, China is waitlist only. Matches are cross-border only, so your own country is excluded below.</p>
 <fieldset className="my-4"><legend>{role==="seller"?"Countries you ship to":"Countries you buy from"}</legend>
   <div className="check-grid">
     {launchCountries(role).filter(c=>c!==country).map(c=>
       <label key={c} className="check-chip">
         <input type="checkbox" checked={markets.includes(c)} onChange={()=>toggle(markets,c,setMarkets)}/>{c}
       </label>)}
   </div>
 </fieldset>
 {role==="seller"&&<>
   <fieldset className="my-4"><legend>Payment terms you accept</legend>
     <div className="check-grid">
       {TERMS.map(t=><label key={t} className="check-chip">
         <input type="checkbox" checked={terms.includes(t)} onChange={()=>toggle(terms,t,setTerms)}/>{t}
       </label>)}
     </div>
   </fieldset>
   <label>Monthly volume (optional)<input name="volume" maxLength={100} placeholder="e.g. 20 tons"/></label>
 </>}
 <details className="my-4" open><summary>What do you trade? (optional)</summary>
   <label>Business type<select name="business" key={role}><option value="">Choose later</option>{businessTypes(role).map(t=><option key={t}>{t}</option>)}</select></label>
   {role==="seller"&&<label>Experience<select name="level"><option value="newbie">New to exporting</option><option value="trader">I already export</option></select></label>}
   {role==="buyer"&&<label>Experience<select name="level"><option value="newbie">New to importing</option><option value="trader">I already import</option></select></label>}
   <TradePicker value={codes} onChange={setCodes}/>
 </details>
 {error&&<p role="alert">{error}</p>}
 <button className="primary w-full" disabled={busy} aria-busy={busy}>{busy?"Opening...":next?"Continue to listing":role==="buyer"?"Post a need for free":"Find buyers"}</button>
 <p className="funnel-note">Next, only if you publish or unlock: verification documents for your country, format checks plus operations manual review.</p>
 </form>;
}
