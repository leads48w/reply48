import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";
import {getStore} from "@/lib/store";
import { database } from "@/lib/supabase/admin";
import { isSupportOps, topics, queues } from "@/lib/support";
import { fileTicket,reviewTicket,addMessage } from "./actions";

export default async function Support({searchParams}:{searchParams:Promise<{lead?:string,error?:string,topic?:string,thread?:string}>}) {
 const profile=await getSessionProfile(), db=database(), params=await searchParams;
 const context=params.thread && profile ? (await getStore()).unlocks.find(u=>u.id===params.thread && u.seller_id===profile.id) : null;
 const ops=profile && isSupportOps(profile);
 let query=db?.from("support_tickets").select("*").order("created_at",{ascending:false});
 if (query && !ops && profile) query=query.eq("profile_id",profile.id);
 const tickets=profile && query ? await query : profile ? {error:null,data:(await getStore()).support_tickets.filter(t=>ops||t.profile_id===profile.id).map(t=>({...t,evidence:t.body,status:t.status.toLowerCase()}))} : null;
 const ticketIds=tickets?.data?.map(ticket=>ticket.id) ?? [];
 const thread=ticketIds.length ? await db?.from("support_messages").select("ticket_id,from_ops,message").in("ticket_id",ticketIds).order("created_at") : null;
 const messages:Record<string,string>={offline:"Ticket service unavailable. Please retry.",window:"Contact reports require a metered unlock within the last 48 hours.",details:"Check the ticket details and try again.",duplicate:"This contact already has a report. See the ticket below."};
 return <PageShell><h1 className="font-serif text-3xl">Talk to a person</h1>
 <p className="my-3">Contact reports are due for review within 24 hours. Include real evidence only. Do not share passwords or bank details.</p>
 {params.error && <p role="alert">{messages[params.error]}</p>}
 {profile ? <form action={fileTicket} className="grid gap-3 max-w-xl"><label>Topic <select name="topic" defaultValue={params.topic==="invalid"?"Invalid contact":"Other"}>{topics.map(topic=><option key={topic}>{topic}</option>)}</select></label>
 <label>Related lead ID (optional)<input className="block border p-2" name="lead" defaultValue={context?.lead_id ?? params.lead}/></label>
 <label>Message or evidence<textarea required maxLength={2000} name="evidence" className="block w-full border p-2"/></label><button className="rounded border p-2">Create ticket</button></form> : <Link href="/login" className="underline">Sign in to open and track a ticket</Link>}
 {process.env.SUPPORT_EMAIL && <a className="my-3 block underline" href={'mailto:'+process.env.SUPPORT_EMAIL}>Email support</a>}
 {tickets?.error && <p>Ticket history unavailable.</p>}
 {tickets?.data?.map(t=><article className="my-4 border p-3" key={t.id}><strong>{t.topic} · {t.status}</strong><p>{queues[t.topic as keyof typeof queues]} · {t.created_at}</p><p className="whitespace-pre-wrap">{t.evidence}</p>{t.ops_reply && <p>Support: {t.ops_reply}</p>}
 {t.widget_context && <p>Widget · {t.widget_context.role} · Tier {t.widget_context.tier} · {t.widget_context.page}{t.widget_context.leadId && " · Lead "+t.widget_context.leadId}</p>}
 {t.widget_messages?.map((message: {id:string;content:string;fromOps:boolean})=><p key={message.id}>{message.fromOps?"Support":"Account holder"}: {message.content}</p>)}
 {thread?.data?.filter(m=>m.ticket_id===t.id).map((m,i)=><p key={i}>{m.from_ops ? "Support" : "Account holder"}: {m.message}</p>)}
 <form className="my-3 flex gap-2" action={addMessage}><input type="hidden" name="ticket" value={t.id}/><input className="border p-2" name="message" aria-label="Follow-up message" maxLength={2000} required/><button>Send follow-up</button></form>
 {ops && t.status!=="resolved" && <form action={reviewTicket}><input type="hidden" name="ticket" value={t.id}/><p>{t.tier} · {t.profile_id} · {t.lead_id} · {t.transaction_id}</p><textarea name="reply" aria-label="Response"/><button name="decision" value="reply">Send response and resolve</button>{t.topic==="Invalid contact" && <button name="decision" value="confirm">Confirm evidence and return credit</button>}</form>}</article>)}</PageShell>;
}
