import Link from "next/link";
import {ProductPhoto} from "./product-photo";
import {buyerHistory} from "@/lib/beta-metrics";
import {passesHardFilters,scoreLead} from "@/lib/matching";
import type {DemoStore,Lead,Profile} from "@/lib/types";
export function NeedPreview({lead:l,store,profile,now}:{lead:Lead;store:DemoStore;profile:Profile|null;now:number}){
 const checks=store.verification_checks.filter(c=>c.profile_id===l.buyer_profile_id && c.result==="Pass");
 const matched=profile?.role==="seller" && passesHardFilters(l,profile);
 return <article className="market-card"><ProductPhoto hs={l.hs_code}/><div><h3>{l.product}</h3><p>{l.quantity} {l.unit} · {l.country} · {l.payment_terms}</p>
 <p>HS {l.hs_code} · Contact masked</p>{profile?.role==="seller" && <p>{matched?`Match ${scoreLead(l,profile,store.unlocks.filter(u=>u.seller_id===profile.id).length)}%`:"Outside your matching preferences"}</p>}
 <p className="response-badge">{buyerHistory(l.buyer_profile_id,store.leads,store.unlocks,now)}</p><details><summary>Verification details</summary>{checks.length?checks.map(c=><p key={c.id}>{c.check_name} · {c.created_at.slice(0,10)}</p>):<p>Demo need. No dated check results are available.</p>}</details>
 {matched && <Link href={`/leads/${l.id}`}>View need</Link>}</div></article>;
}
