import {notFound,redirect} from "next/navigation";
import {PageShell} from "@/components/page-shell";
import {requireProfile} from "@/lib/auth";
import {getStore} from "@/lib/store";
import {createReport,paidBrief} from "@/lib/brief";
import {buyBrief} from "../actions";

export default async function Brief({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string}>}){
 const p=await requireProfile();
 if(p.role!=="buyer")redirect("/needs");
 const {id}=await params,{status}=await searchParams;
 const {leads}=await getStore();
 const lead=leads.find(l=>l.id===id&&l.buyer_profile_id===p.id);
 if(!lead)notFound();
 const report=await paidBrief(id,p.id).catch(()=>false as const);
 const count=createReport(lead,leads).suppliers.length;
 return <PageShell><article className="wizard space-y-4">
 <small>Sourcing for {lead.country} · Stripe test mode</small>
 <h1 className="text-2xl font-bold">Sourcing brief</h1>
 <p>{lead.product} · HS {lead.hs_code} · {lead.quantity} {lead.unit} · {lead.port}</p>
 {report?<><p role="status">Test payment confirmed</p>
 <h2>Supplier shortlist</h2>
 {report.suppliers.map((s,i)=><div key={i} className="border rounded-xl p-3"><strong>{s.company}</strong><p>HS {s.codes} · {s.terms} · Ships to {lead.country}</p></div>)}
 {!report.suppliers.length&&<p>Availability changed. Contact support for a manual shortlist.</p>}
 <h2>Request for quotation</h2><p>{report.rfq}</p>
 <p>Confirm current documents, minimum order and delivery dates directly with suppliers.</p></>:
 <><p>Posting stays free. This optional digital report includes up to three matching overseas suppliers and a ready-to-send quote request. Beta founding cohort. No payment for goods.</p>
 {report===false||status==="offline"?<p role="alert">Test billing is unavailable. Please try again later.</p>:
 status==="waiting"?<p role="status">Waiting for Stripe confirmation. <a className="underline" href={"?status=waiting"}>Check again</a></p>:
 !count?<p>No matching suppliers yet. Check back later.</p>:
 p.tier!==1?<a href="/verify">Verify your business first</a>:
 <form action={buyBrief}><input type="hidden" name="lead" value={id}/><p>{count} matching supplier{count===1?"":"s"} · Stripe test checkout. No real money moves in beta.</p><button className="primary">Review price in Stripe test checkout</button></form>}</>}
 <a className="block underline" href="/my-leads">My needs and conversations</a></article></PageShell>;
}
