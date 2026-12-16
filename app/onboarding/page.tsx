import {HsField,ShippingCountries} from "@/components/market-fields";
import {ExperienceChoice} from "@/components/experience-choice";
import Link from "next/link";
import {PageShell} from "@/components/page-shell";
import {requireProfile} from "@/lib/auth";
import {markets} from "@/lib/markets";
import {steps} from "@/lib/onboarding";
import {savePath} from "./actions";
export default async function Onboarding({searchParams}:{searchParams:Promise<{change?:string;error?:string}>}){
 const p=await requireProfile(),query=await searchParams;
 const market=markets[p.country];
 const checklist=p.country==="India"||!market?steps:{registry:market.registry,tax:market.tax,trade:market.trade,authority:"Confirm operator authority",Bank:"Match the registered business name"};
 return <PageShell><h1>Set up your export profile</h1>{query.error==="save" && <p role="alert">Your changes could not be saved. Please try again.</p>}{!p.experience_level||query.change?<ExperienceChoice/>:
 p.experience_level==="newbie"?<form action={savePath}><h2>Export checklist</h2><progress max={5} value={p.checklist?.length??0}/> {p.checklist?.length??0} of 5 done
 {Object.entries(checklist).map(([k,desc])=><label className="block py-2" key={k}><input type="checkbox" name="done" value={k} defaultChecked={p.checklist?.includes(k)}/> {k==="Bank"?"Bank account":k} · {desc}</label>)}
 <button>Save progress</button><button name="finish" value="yes">See your first matched leads</button> <Link href="/talk-to-founder">Talk to the founder</Link></form>:
 <form action={savePath}><h2>Trading preferences</h2>{query.error==="1" && <p role="alert">Enter HS codes, shipping countries, TT, LC, DP or DA terms, and monthly volume.</p>}
 {([["hs","HS codes",p.seller_hs_codes],["countries","Ship countries",p.ship_countries],["terms","Payment terms",p.accepted_terms],["volume","Monthly volume",p.monthly_volume??""]] as const).map(([k,label,v])=>k==="hs"?<HsField key={k} name={k} value={p.seller_hs_codes}/>:k==="countries"?<ShippingCountries key={k} value={p.ship_countries}/>:<label key={k} className="block py-2">{label}<input required name={k} defaultValue={typeof v==="string"?v:v.join(", ")} className="block border p-2"/></label>)}
 <button name="finish" value="yes">Save and view dashboard</button></form>}</PageShell>;
}
