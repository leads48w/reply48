import Link from "next/link";
import {SEED_PROFILE_IDS} from "@/lib/seed";
import {ShippingCountries,HsField} from "@/components/market-fields";
import { redirect } from "next/navigation";
import { verifyBusiness } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";
import { getStore } from "@/lib/store";
import { requireProfile } from "@/lib/auth";
import { markets,sample } from "@/lib/markets";
import { launchCountries } from "@/lib/entry";

export default async function VerifyPage({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const profile=await requireProfile();
 if(!profile.role)redirect("/login");
 const buyer=profile.role==="buyer",country=profile.country;
 if(!launchCountries(profile.role).includes(country))return <PageShell>We need to check your account country. <a href="/support">Contact support</a></PageShell>;
 const m=markets[country],demo=sample(country);
 const checks=(await getStore()).verification_checks.filter(c=>c.profile_id===profile.id);
 const india=country==="India";
 const sandbox=profile.email.endsWith("@demo.test");
 const fields=[
   ["company","Registered name",demo.company],
   ["registry",m.registry,demo.registry],
   ["bank_name","Business bank account name",demo.company],
   ...(india?[
     ["pan","PAN",demo.tax],["gstin","GSTIN","00ABCDE0000A0Z0"],["iec","IEC",demo.trade],
     ["bank_account","Bank last four","0000"],["ifsc","IFSC","DEMO0000000"]
   ]:[["tax",m.tax,demo.tax],["trade",country==="USA"&&!buyer?"Export trade identifier":m.trade,demo.trade]]),
   ...(buyer?[
     ["business_email","Business email","company@demo.test"],["website","Company website","https://buyer.demo.test"],["phone","Phone","+00 111 000 0000"]
   ]:[])
 ];
 return <PageShell><div className="wizard">
   <small>{country} · {buyer?"Importer":"Lead purchaser"} · Beta verification</small>
   <h1 className="text-2xl font-bold">Business checks</h1>
   <p>Prototype checks only. Use fictional details. Registry, tax, trade authority and bank ownership require manual confirmation. Allow 24 to 48 hours for review.</p>
   <p className="my-3 font-semibold" role="status">Tier {profile.tier} · {profile.verified_status}</p>
   {(await searchParams).error&&<p role="alert">Could not save these checks. Please retry.</p>}
   <ul>{checks.map(c=><li key={c.id} className={c.result==="Pass"?"text-green-800":"text-red-800"}>{c.check_name} · {c.result}{c.result!=="Pass" && " · "+c.detail}</li>)}</ul>
   {profile.id===SEED_PROFILE_IDS.sellerTier0?<p>This shared desk stays at Tier 0. Sign out and choose the Tier 1 seller desk to test unlocking, or try an instant account to run checks.</p>:profile.tier===1?<a className="primary my-3" href={buyer?"/buyer/post":"/seller/dashboard"}>{buyer?"Post a need":"See matched leads"}</a>:
   <form action={verifyBusiness}>
     <input type="hidden" name="country" value={country}/>
     {fields.map(([name,label,value])=><label key={name}>{label}<input name={name} defaultValue={sandbox?value:""} required={name!=="tax"||country!=="Singapore"} autoComplete="off"/></label>)}
     {buyer&&<><label><input type="checkbox" name="first_time" value="yes"/> First time importing (no trade history yet)</label><label>Reference (bank, supplier, or freight forwarder)<input name="reference" autoComplete="off"/></label><p>First-time importers are welcome. Add one reference, take a 15-minute ops call, and your first need runs at a trial quantity we agree together.</p></>}
     {!buyer&&<><HsField name="catalog" value={profile.seller_hs_codes.length?profile.seller_hs_codes:["0910","091030"]}/>
       <ShippingCountries value={profile.ship_countries}/><label>Accepted terms<input name="terms" defaultValue={profile.accepted_terms.join(", ")} required/></label></>}
     <label><input name="authority" type="checkbox" required/> I am authorised to represent this business.</label>
     {india&&<label><input name="consent" type="checkbox" required/> I consent to processing these details for business verification. <Link href="/policy/privacy" target="_blank" className="underline">Privacy policy</Link></label>}
     <button className="primary w-full">Submit for verification</button>
   </form>}
   <a className="block mt-3 underline" href="/support">Different business documents? Ask for review</a>
 </div></PageShell>;
}
