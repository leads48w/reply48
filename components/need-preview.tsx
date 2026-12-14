import {DetailDoor} from "./detail-door";
import {ProductPhoto} from "./product-photo";
import {buyerHistory} from "@/lib/beta-metrics";
import {passesHardFilters,scoreLead} from "@/lib/matching";
import type {DemoStore,Lead,Profile} from "@/lib/types";
export function NeedPreview({lead:l,store,profile,now}:{lead:Lead;store:DemoStore;profile:Profile|null;now:number}){
 const checks=store.verification_checks.filter(c=>c.profile_id===l.buyer_profile_id && c.result==="Pass");
 const matched=profile?.role==="seller" && passesHardFilters(l,profile);
 return <article className="market-card"><ProductPhoto hs={l.hs_code}/><div><h3>{l.supplier_profile_id?l.buyer_company:l.product}</h3><p>{[l.supplier_profile_id?"Supplier catalog":l.quantity+" "+l.unit, l.country?.trim() || l.buyer_country, l.payment_terms].filter(v=>v?.trim()).join(" · ")}</p>
 <p>HS {l.hs_code} · Contact masked</p>{profile?.role==="seller" && <p>{matched?<span className="score-ring" aria-label="Match score">{scoreLead(l,profile,store.unlocks.filter(u=>u.seller_id===profile.id).length)}%</span>:profile.seller_hs_codes.length?"Outside your matching preferences":"Select products to see your score"}</p>}
 <p className="response-badge">{buyerHistory(l.buyer_profile_id,store.leads,store.unlocks,now)}</p><details><summary>Verification details</summary>{checks.length?checks.map(c=><p key={c.id}>{c.check_name} · {c.created_at.slice(0,10)}</p>):<p>Demo need. No dated check results are available.</p>}</details>
 <p className="card-spots">{Math.max(0,3-(l.unlock_count??0))} of 3 unlock spots left</p><DetailDoor id={l.id} signed={!!profile?.role} supplier={!!l.supplier_profile_id}/></div></article>;
}
