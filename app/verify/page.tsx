import {DocumentFields} from "./document-fields";
import {SEED_PROFILE_IDS} from "@/lib/seed";
import {ShippingCountries,HsField} from "@/components/market-fields";
import { redirect } from "next/navigation";
import { verifyBusiness } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";
import { getStore } from "@/lib/store";
import { requireProfile } from "@/lib/auth";

import { launchCountries } from "@/lib/entry";

export default async function VerifyPage({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const profile=await requireProfile();
 if(!profile.role)redirect("/login");
 const buyer=profile.role==="buyer",country=profile.country;
 if(!launchCountries(profile.role).includes(country))return <PageShell>We need to check your account country. <a href="/support">Contact support</a></PageShell>;

 const checks=(await getStore()).verification_checks.filter(c=>c.profile_id===profile.id);
 return <PageShell><div className="wizard">
   <small>{buyer?"Importer":"Lead purchaser"} · Beta verification</small>
   <h1 className="text-2xl font-bold">Business checks</h1>
   <p>Use your real business details. Beta verification is format checks first, then operations manual review within 24 to 48 hours. Trusted badge only after review.</p>
   <p className="my-3 font-semibold" role="status">Tier {profile.tier} · {profile.verified_status}</p>
   {(await searchParams).error&&<p role="alert">Could not save these checks. Please retry.</p>}
   <ul>{checks.map(c=><li key={c.id} className={c.result==="Pass"?"text-green-800":"text-red-800"}>{c.check_name} · {c.result}{c.result!=="Pass" && " · "+c.detail}</li>)}</ul>
   {profile.id===SEED_PROFILE_IDS.sellerTier0?<p>This shared desk stays at Tier 0. Sign out and choose the Tier 1 seller desk to test unlocking, or try an instant account to run checks.</p>:profile.tier===1?<a className="primary my-3" href={buyer?"/buyer/post":"/seller/dashboard"}>{buyer?"Post a need":"See matched leads"}</a>:
   <form action={verifyBusiness}>
     <DocumentFields buyer={buyer} initial={country} sandbox={profile.email.endsWith("@demo.test")}/>
     {buyer&&<><label><input type="checkbox" name="first_time" value="yes"/> First time importing (no trade history yet)</label><label>Reference (bank, supplier, or freight forwarder)<input name="reference" autoComplete="off"/></label><p>First-time importers are welcome. Add one reference, take a 15-minute ops call, and your first need runs at a trial quantity we agree together.</p></>}
     {!buyer&&<><HsField name="catalog" value={profile.seller_hs_codes.length?profile.seller_hs_codes:["0910","091030"]}/>
       <ShippingCountries value={profile.ship_countries}/><label>Accepted terms<input name="terms" defaultValue={profile.accepted_terms.join(", ")} required/></label></>}
     <label><input name="authority" type="checkbox" required/> I am authorised to represent this business.</label>
     <button className="primary w-full">Submit for manual review</button>
   </form>}
   <a className="block mt-3 underline" href="/support">Different business documents? Ask for review</a>
 </div></PageShell>;
}
