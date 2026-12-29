import {DetailDoor} from "./detail-door";
import Link from "next/link";
import { catalog, category, countries, waitlistCountries, inCountry, liveNeeds, marketName } from "@/lib/catalog";
import { database } from "@/lib/supabase/admin";
import { ProductPhoto } from "./product-photo";
import { NeedPreview } from "./need-preview";
import type { DemoStore, Profile } from "@/lib/types";

export async function OpeningMarket({store,profile}:{store:DemoStore;profile:Profile|null}) {
  const now = new Date().getTime();
  const seedIds=new Set(store.profiles.filter(p=>p.email.endsWith("@demo.test")).map(p=>p.id));
  const realLeads=store.leads.filter(l=>!seedIds.has(l.buyer_profile_id??"")&&!(l.supplier_profile_id&&seedIds.has(l.supplier_profile_id))&&!/^demo\b/i.test(l.buyer_company)&&!/\(demo\)/i.test(l.product));
  const needs = liveNeeds(realLeads, now);
  const preferred = (hs:string) => Number(profile?.role === "seller" && profile.seller_hs_codes.some(code=>code.startsWith(hs)));
  const preferredCountry = (name:string) => Number(profile?.role === "buyer" && name === marketName(profile.country));
  const marketOrder = [...countries].sort((a,b)=>preferredCountry(b)-preferredCountry(a));
  const categoryOrder = [...catalog].sort((a,b)=>preferred(b.hs)-preferred(a.hs));
  const listings = realLeads.filter(l=>l.supplier_profile_id && l.status==="Open");
  const ids = [...new Set([...needs.map(l=>l.buyer_profile_id), ...listings.map(l=>l.supplier_profile_id)].filter((id):id is string=>Boolean(id)))];
  const db = database();
  const profiles = db && ids.length ? (await db.from("profiles").select("id,role,verified_status,tier").in("id",ids)).data ?? [] : store.profiles;
  const verified = profiles.filter(p=>p.verified_status==="Verified" && p.tier===1);
  const buyerIds = new Set(verified.filter(p=>p.role==="buyer").map(p=>p.id));
  const sellerIds = new Set(verified.filter(p=>p.role==="seller").map(p=>p.id));
  const buyers = needs.filter(l=>buyerIds.has(l.buyer_profile_id)).slice(0,6);
  const suppliers = listings.filter(l=>sellerIds.has(l.supplier_profile_id));

  return <>
    <section><h2>Countries we serve now</h2><div className="market-grid country-grid">{marketOrder.map(country=>{
      const matches=needs.filter(l=>inCountry(l,country));
      const top=catalog.map(cat=>({name:cat.name,count:matches.filter(l=>l.hs_code.startsWith(cat.hs)).length}))
        .filter(c=>c.count).sort((a,b)=>b.count-a.count).slice(0,3);
      return <Link className="country-tile" key={country} href={`/needs?country=${country}`}>
        <small>Import and export</small><strong>{country}</strong>
        <p>{matches.length?`${matches.length} founding cohort ${matches.length===1?"need":"needs"} open`:"Founding cohort opening"}</p>
        <small>{top.map(c=>c.name).join(", ")||"No active categories"}</small></Link>;
    })}{waitlistCountries.map(country=><div className="country-tile" key={country}><small>Waitlist only</small><strong>{country}</strong><p>Join the waitlist. Matching is not open yet.</p><small>Manual review when opened</small></div>)}</div></section>
    <section id="categories"><h2>Category catalog</h2><div className="market-grid">{categoryOrder.map(cat=>{
      const rows=needs.filter(l=>l.hs_code.startsWith(cat.hs));
      const counts=new Map<string,number>();
      for(const row of rows) counts.set(row.hs_code,(counts.get(row.hs_code)??0)+1);
      const codes=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([code])=>code);
      return <article key={cat.hs} className="market-card"><ProductPhoto hs={cat.hs}/><div><h3>{cat.name}</h3>
        <p>{rows.length?`${rows.length} founding cohort ${rows.length===1?"need":"needs"} open`:"Founding cohort opening"} · HS {codes.length?codes.join(", "):cat.hs}</p>
        <Link aria-label={`View needs for ${cat.name}`} href={`/needs?hs=${cat.hs}`}>View needs</Link></div></article>;
    })}</div></section>
    <section><h2>Founding cohort importer needs</h2><p className="section-note">Beta founding cohort. Verified importer needs appear here as importers onboard.</p><div className="market-grid">{buyers.map(lead=>
      <NeedPreview key={lead.id} lead={lead} store={store} profile={profile} now={now}/>)}</div>
      {!buyers.length&&<div className="cue-card block-card"><h3>Beta founding cohort opening</h3><p>No verified importer needs are live yet. Post the first need free, or join the waitlist.</p><Link href="/buyer/post">Post a Need</Link></div>}</section>
    <section><h2>Founding cohort supplier listings</h2><p className="section-note">Beta founding cohort. Verification is format checks plus operations manual review, not a full registry check.</p>
      {catalog.map(cat=>{
        const group=suppliers.filter(l=>l.hs_code.split(",").some(code=>code.trim().startsWith(cat.hs)));
        if(!group.length)return null;
        return <div key={cat.hs}><h3>{cat.name}</h3><div className="market-grid supplier-grid">{group.map(l=>{
          const codes=l.hs_code.split(",").map(x=>x.trim());
          const checks=store.verification_checks.filter(c=>c.profile_id===l.supplier_profile_id && c.result==="Pass");
          const threads=store.unlocks.filter(u=>u.seller_id===l.supplier_profile_id && u.stripe_meter_event_id);
          const responses=threads.filter(u=>store.messages.some(m=>m.unlock_id===u.id && m.sender_profile_id===u.seller_id));
          return <article className="market-card" key={l.id}><ProductPhoto hs={cat.hs}/><div><h4>{l.buyer_company}</h4><p>{l.country} · Ships to {l.port}</p>
            <p>{[...new Set(codes.map(c=>category(c)?.name??c))].join(", ")} · HS {codes.join(", ")}</p>
            <p>{checks.length?`Passed: ${checks.map(c=>c.check_name).join(", ")}`:"Check history unavailable yet."}</p>
            <span className="response-badge">{threads.length?`Responded in ${responses.length} of ${threads.length} threads`:"No response history yet"}</span><DetailDoor id={l.id} signed={!!profile?.role} supplier/></div></article>;
        })}</div></div>;
      })}
      {!suppliers.length && <div className="cue-card block-card"><h3>Beta founding cohort opening</h3><p>No verified supplier listings are live yet. List your supply free, or join the waitlist.</p><Link href="/login">List supply</Link></div>}
      <Link className="market-action" href="/talk-to-founder">Request sourcing help</Link>
    </section>
  </>;
}
