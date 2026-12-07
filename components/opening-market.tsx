import Link from "next/link";
import {catalog,category,countries,inCountry,liveNeeds} from "@/lib/catalog";
import {ProductPhoto} from "./product-photo";
import {NeedPreview} from "./need-preview";
import type {DemoStore,Profile} from "@/lib/types";
export function OpeningMarket({store,profile}:{store:DemoStore;profile:Profile|null}){
 const now=new Date().getTime(),needs=liveNeeds(store.leads,now);
 const preferred=(hs:string)=>Number(profile?.role==="seller" && profile.seller_hs_codes.some(s=>s.startsWith(hs)));
 const suppliers=store.leads.filter(l=>l.supplier_profile_id && l.status==="Open" && l.country.toLowerCase()==="india");
 return <>
 <section><h2>Countries we serve now</h2><div className="market-grid">{[...countries].sort((a,b)=>Number(profile?.role==="buyer"&&b===profile.country)-Number(profile?.role==="buyer"&&a===profile.country)).map(c=>{
 const matches=needs.filter(l=>inCountry(l,c));const top=catalog.map(cat=>({name:cat.name,n:matches.filter(l=>l.hs_code.startsWith(cat.hs)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,3);
 return <Link className="country-tile" key={c} href={`/needs?country=${c}`}><strong>{c}</strong><p>{c==="India"?"Sellers":"Buyers"} · {matches.length} live needs</p><small>{top.map(x=>x.name).join(", ")||"No active categories"}</small></Link>})}</div></section>
 <section><h2>Category catalog</h2><div className="market-grid">{[...catalog].sort((a,b)=>preferred(b.hs)-preferred(a.hs)).map(c=>{
 const rows=needs.filter(l=>l.hs_code.startsWith(c.hs));return <article key={c.hs} className="market-card"><ProductPhoto hs={c.hs}/><div><h3>{c.name}</h3><p>{rows.length} live needs · HS {[...new Set([c.hs,...rows.map(l=>l.hs_code)])].slice(0,3).join(", ")}</p><Link href={`/needs?hs=${c.hs}`}>View needs</Link></div></article>})}</div></section>
 <section><h2>Trusted buyers</h2><div className="market-grid">{needs.slice(0,6).map(l=><NeedPreview key={l.id} lead={l} store={store} profile={profile} now={now}/>)}</div>{!needs.length&&<p>No live needs yet.</p>}</section>
 <section><h2>Trusted supplier sourcing</h2><div className="market-grid">{suppliers.map(l=>{
 const codes=l.hs_code.split(",").map(x=>x.trim()),checks=store.verification_checks.filter(c=>c.profile_id===l.supplier_profile_id&&c.result==="Pass");
 const threads=store.unlocks.filter(u=>u.seller_id===l.supplier_profile_id && u.stripe_meter_event_id);
 const responses=threads.filter(u=>store.messages.some(m=>m.unlock_id===u.id&&m.sender_profile_id===u.seller_id));
 return <article className="market-card" key={l.id}><ProductPhoto hs={codes[0]}/><div><h3>{l.buyer_company}</h3><p>{[...new Set(codes.map(c=>category(c)?.name??c))].join(", ")} · HS {codes.join(", ")}</p><p>{checks.map(c=>c.check_name).join(", ")||"Verified demo listing; no recorded check history."}</p><p>{threads.length?`Responded in ${responses.length} of ${threads.length} threads`:"No response history yet"}</p></div></article>})}</div><Link href="/talk-to-founder">Request sourcing help</Link></section></>;
}
