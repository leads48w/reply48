import Link from "next/link";
import {PageShell} from "@/components/page-shell";
import {NeedPreview} from "@/components/need-preview";
import {DiscoveryFilters} from "@/components/discovery-filters";
import {getStore} from "@/lib/store";
import {getSessionProfile} from "@/lib/auth";
import {liveNeeds} from "@/lib/catalog";
import {filterListings,type Filters} from "@/lib/discovery";
import {scoreLead,passesHardFilters} from "@/lib/matching";
export default async function Needs({searchParams}:{searchParams:Promise<Filters>}){
 const [store,profile,q]=await Promise.all([getStore(),getSessionProfile(),searchParams]),now=new Date().getTime(),suppliers=q.view==="suppliers";
 const rows=suppliers?store.leads.filter(l=>l.supplier_profile_id&&l.status==="Open"):liveNeeds(store.leads,now);
 const needs=filterListings(rows,q);
 if(profile&&q.sort!=="newest"){const rank=(l:typeof needs[number])=>passesHardFilters(l,profile)?scoreLead(l,profile,store.unlocks.filter(u=>u.seller_id===profile.id).length):0;needs.sort((a,b)=>rank(b)-rank(a))}
 return <PageShell><h1>{suppliers?"Find Sellers":"Find Buyers"}</h1><DiscoveryFilters query={q} suppliers={suppliers}/>
 <p>{needs.length} {suppliers?"suppliers":"buyer needs"}</p><div className="market-grid">{needs.map(l=><NeedPreview key={l.id} lead={l} store={store} profile={profile} now={now}/>)}</div>{!needs.length&&<p>No listings match. <Link href={suppliers?"/needs?view=suppliers":"/needs"}>Clear filters</Link></p>}</PageShell>;
}
