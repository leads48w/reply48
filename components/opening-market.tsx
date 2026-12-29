import Link from "next/link";
import { catalog, countries, waitlistCountries, marketName } from "@/lib/catalog";
import { ProductPhoto } from "./product-photo";
import type { Profile } from "@/lib/types";

export function OpeningMarket({profile}:{profile:Profile|null}) {
  const preferred = (hs:string) => Number(profile?.role === "seller" && profile.seller_hs_codes.some(code=>code.startsWith(hs)));
  const preferredCountry = (name:string) => Number(profile?.role === "buyer" && name === marketName(profile.country));
  const marketOrder = [...countries].sort((a,b)=>preferredCountry(b)-preferredCountry(a));
  const categoryOrder = [...catalog].sort((a,b)=>preferred(b.hs)-preferred(a.hs));
  return <>
    <section><h2>Countries we serve now</h2><div className="market-grid country-grid">{marketOrder.map(country=>
      <Link className="country-tile" key={country} href={`/needs?country=${country}`}>
        <small>Import and export</small><strong>{country}</strong>
        <p>Founding cohort opening</p>
        <small>Cross-border matches only</small></Link>
    )}{waitlistCountries.map(country=><div className="country-tile" key={country}><small>Waitlist only</small><strong>{country}</strong><p>Join the waitlist. Matching is not open yet.</p><small>Manual review when opened</small></div>)}</div></section>
    <section id="categories"><h2>Category catalog</h2><div className="market-grid">{categoryOrder.map(cat=>
      <article key={cat.hs} className="market-card"><ProductPhoto hs={cat.hs}/><div><h3>{cat.name}</h3>
        <p>Founding cohort opening · HS {cat.hs}</p>
        <Link aria-label={`View needs for ${cat.name}`} href={`/needs?hs=${cat.hs}`}>View needs</Link></div></article>
    )}</div></section>
  </>;
}
