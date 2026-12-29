import {connection} from "next/server";
import {PendingButton} from "@/components/pending-button";
import {confirmedUnlock} from "@/lib/types";
import {QuoteBuilder,QuoteCard} from "@/components/quote";
import Link from "next/link";
import {notFound} from "next/navigation";
import {PageShell} from "@/components/page-shell";
import {ReplyClock} from "@/components/reply-clock";
import {requireProfile} from "@/lib/auth";
import {getStore} from "@/lib/store";
import {returnUnanswered,replyWindowExpired} from "@/lib/thread";
import {sendMessage,advanceClock} from "../actions";
import {AiQuoteDraft} from "@/components/ai-quote-draft";

export default async function Thread({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string}>}) {
 await connection();
 const profile=await requireProfile(), {id}=await params;
 const store=await getStore();
 let u=store.unlocks.find(x=>x.id===id && confirmedUnlock(x));
 const lead=store.leads.find(x=>x.id===u?.lead_id);
 if(!u || !lead || (profile.id!==u.seller_id && profile.id!==lead.buyer_profile_id)) notFound();
 let error=(await searchParams).error;
 if(u.reply_status==="none" && replyWindowExpired(u)) {
   try {await returnUnanswered(u);u=(await getStore()).unlocks.find(row=>row.id===id) ?? u;} catch {error="billing";}
 }
 const contact=store.contacts.find(c=>c.lead_id===lead.id);
 return <PageShell><h1 className="font-serif text-3xl">{lead.product} chat</h1><p>{u.state}{u.demo_credit && " · Beta credit"}</p>
 <p>{lead.quantity} {lead.unit} · HS {lead.hs_code} · {lead.country} · {lead.port} · {lead.payment_terms}</p>
 <section className="my-4 rounded-xl border p-4" aria-label="Status timeline">
   <h2 className="font-semibold">Status timeline</h2>
   <ol className="ml-5 list-decimal">
     <li>Unlocked <time dateTime={u.unlocked_at}>{u.unlocked_at.slice(0,10)}</time></li>
     <li>Awaiting reply</li>
     {u.reply_status==="replied" && <li>Replied</li>}
     {u.reply_status==="refunded" && <li>{u.state==="Refunded invalid"?"Refunded invalid contact":"Refunded no-reply"}</li>}
   </ol>
   {u.reply_status==="refunded" && <p>One credit returned to the lead purchaser’s wallet.</p>}
   {u.reply_status==="refunded" && profile.id===u.seller_id && <Link className="primary mt-3" href="/seller/dashboard">Find another lead</Link>}
 </section>
 <p>{contact?.email} · {contact?.phone}</p>
 {u.reply_status==="none" && <ReplyClock deadline={u.reply_deadline!}/>}
 <ol className="my-5 space-y-3">{store.messages.filter(m=>m.unlock_id===id).sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(m=><li key={m.id}><strong>{m.sender_profile_id===profile.id?"You":m.sender_profile_id===u.seller_id?"Seller":"Buyer"}</strong>{m.quote ? <QuoteCard quote={m.quote}/> : <p>{m.body}</p>}<small>{m.created_at}</small></li>)}</ol>
 {profile.id===u.seller_id && !u.refund_pending && u.reply_status!=="refunded" && <><AiQuoteDraft thread={id} leadId={lead.id}/><QuoteBuilder thread={id}/></>}
 {error && <p role="alert">{error==="quote"?"Quote could not be sent. Check the amounts, terms and reply window.":error==="billing"?"Stripe credit return pending. Retry after billing is available.":"Message could not be delivered. Check the reply window."}</p>}
 {u.reply_status!=="refunded" && !u.refund_pending && <form action={sendMessage}><input type="hidden" name="thread" value={id}/><label>Message<textarea className="block border p-2" required maxLength={2000} name="body"/></label><button className="my-2 rounded border px-3 py-1">Send message</button></form>}
 {profile.id===u.seller_id && <><Link className="underline" href={`/support?lead=${lead.id}&topic=invalid`}>Report invalid contact</Link>
 {u.reply_status==="none" && <form className="mt-4" action={advanceClock}><input type="hidden" name="thread" value={id}/><PendingButton className="rounded border px-3 py-1" label="Advance 48 hours" busyLabel="Advancing…"/><p>Beta test control. Simulate the end of the buyer’s reply window.</p></form>}</>}
 </PageShell>;
}
