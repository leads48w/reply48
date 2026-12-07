import Link from "next/link";
import {PageShell} from "@/components/page-shell";
import {NeedPreview} from "@/components/need-preview";
import {getStore} from "@/lib/store";
import {getSessionProfile} from "@/lib/auth";
import {liveNeeds,inCountry,category} from "@/lib/catalog";
export default async function Needs({searchParams}:{searchParams:Promise<{country?:string;hs?:string}>}){
 const [store,profile,q]=await Promise.all([getStore(),getSessionProfile(),searchParams]),now=new Date().getTime();
 const needs=liveNeeds(store.leads,now).filter(l=>(!q.country||inCountry(l,q.country))&&(!q.hs||l.hs_code.startsWith(q.hs)));
 return <PageShell><h1>Buyer needs</h1><p>{q.country} {q.hs && (category(q.hs)?.name??q.hs)} · {needs.length} live needs</p><Link href="/needs">All needs</Link><div className="market-grid">{needs.map(l=><NeedPreview key={l.id} lead={l} store={store} profile={profile} now={now}/>)}</div>{!needs.length&&<p>No live needs match this selection.</p>}</PageShell>;
}
