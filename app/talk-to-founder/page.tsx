import {RoleCountry} from "@/components/market-fields";
import {launchCountries} from "@/lib/entry";
import {redirect} from "next/navigation";
import {PageShell} from "@/components/page-shell";
import {requireProfile} from "@/lib/auth";
import {database} from "@/lib/supabase/admin";
import {mutate} from "@/lib/store";
async function requestCall(f:FormData){
 "use server";
 const p=await requireProfile(),field=(k:string)=>String(f.get(k)??"").trim().slice(0,160);
 const row={id:crypto.randomUUID(),profile_id:p.id,name:field("name"),company:field("company"),country:field("country"),role:field("role"),trade:field("trade"),preferred_time:field("time"),created_at:new Date().toISOString()};
 if(!launchCountries(row.role).includes(row.country)||!Object.values(row).every(Boolean)||!["seller","buyer"].includes(row.role))redirect("/talk-to-founder?error=1");
 const db=database();
 try {if(db){const {error}=await db.from("founder_call_requests").insert(row);if(error)throw error;}else await mutate(s=>{(s.founder_calls??=[]).push(row)});}catch{redirect("/talk-to-founder?error=1");}
 redirect("/talk-to-founder?saved=1");
}
export default async function Founder({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 const p=await requireProfile(),q=await searchParams;
 return <PageShell><section className="founder-panel"><small>Reply48 · Onboarding</small><h1>Talk to the founder</h1>{q.saved?<p>Request received. Expect a response within 24 hours.</p>:<form action={requestCall}><p>Use your real business details. We reply within 24 hours.</p>{q.error&&<p role="alert">Check the details and try again.</p>}
 {([["name","Name",""],["company","Company",p.company_name],["trade","What you trade",""],["time","Preferred time and time zone",""]] as const).map(([k,label,v])=><label key={k} className="block my-2">{label}<input className="block border p-2" required maxLength={160} name={k} defaultValue={v}/></label>)}
 <RoleCountry role={p.role??"buyer"} country={p.country}/><button className="primary w-full">Request a call</button></form>}</section></PageShell>;
}
