import Link from "next/link";
import {destination} from "@/lib/entry";
import {PageShell} from "@/components/page-shell";
import {NeedPreview} from "@/components/need-preview";
import {DiscoveryFilters} from "@/components/discovery-filters";
import {getStore} from "@/lib/store";
import {getSessionProfile} from "@/lib/auth";
import {liveNeeds} from "@/lib/catalog";
import {filterListings,type Filters} from "@/lib/discovery";
import {scoreLead,passesHardFilters} from "@/lib/matching";
export default async function Needs({searchParams}:{searchParams:Promise<Filters & {trial?:string; next?:string}>}){
 const [store,profile,q]=await Promise.all([getStore(),getSessionProfile(),searchParams]),now=new Date().getTime(),suppliers=q.view==="suppliers";
 const rows=suppliers?store.leads.filter(l=>l.supplier_profile_id&&l.status==="Open"):liveNeeds(store.leads,now);
 const needs=filterListings(rows,q);
 if(profile&&q.sort!=="newest"){const rank=(l:typeof needs[number])=>passesHardFilters(l,profile)?scoreLead(l,profile,store.unlocks.filter(u=>u.seller_id===profile.id).length):0;needs.sort((a,b)=>rank(b)-rank(a))}
 const next=destination(q.next);
 const signIn=next?"/login?next="+encodeURIComponent(next):"/login";
 const preview=new URLSearchParams({trial:"1",view:suppliers?"suppliers":"buyers",hs:q.hs||"",next});
 return <PageShell>
 {q.trial==="1" && !profile && <div className="mb-4">
   <p>Step 2 of 2 · Match preview</p>
   <Link className="underline" href={"/login?"+preview.toString()}>Back</Link>
   <Link className="primary ml-4" href={signIn}>Sign in or join free</Link>
 </div>}
 <h1>{suppliers?"Find Sellers":"Find Buyers"}</h1><DiscoveryFilters query={q} suppliers={suppliers}/>
 <p>{needs.length} demo {suppliers?"supplier listings":"buyer needs"} open. Demo data for the beta sandbox.</p><div className="market-grid">{needs.map(l=><NeedPreview key={l.id} lead={l} store={store} profile={profile} now={now}/>)}</div>{!needs.length&&<p>No listings match. <Link href={suppliers?"/needs?view=suppliers":"/needs"}>Clear filters</Link></p>}</PageShell>;
}
