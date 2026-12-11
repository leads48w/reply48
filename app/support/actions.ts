"use server";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { database } from "@/lib/supabase/admin";
import { fileDemoTicket,reviewDemoTicket } from "@/lib/demo-support";
import { mutate } from "@/lib/store";
import { confirmInvalid, isSupportOps, topics } from "@/lib/support";
import { takeAction } from "@/lib/rate-limit";

export async function fileTicket(form: FormData) {
  const profile = await requireProfile();
  if (!await takeAction("support-ticket", 5, profile.id)) redirect("/support?error=rate");
  const db = database();
  const topic = topics.find(value => value === form.get("topic"));
  const evidence = String(form.get("evidence") ?? "").trim().slice(0,2000);
  const lead = String(form.get("lead") ?? "");
  if (!topic || !evidence) redirect("/support?error=details");
  if(!db){const error=await fileDemoTicket(profile,topic,evidence,lead);redirect(error?"/support?error="+error:"/support");}
  const {data:unlock,error} = lead ? await db.from("unlocks").select("*").eq("seller_id",profile.id).eq("lead_id",lead).maybeSingle() : {data:null,error:null};
  if (error) redirect("/support?error=details");
  if (topic==="Invalid contact" && (!unlock?.stripe_meter_event_id || Date.now()-Date.parse(unlock.unlocked_at)>48*3600000)) redirect("/support?error=window");
  const saved = await db.from("support_tickets").insert({profile_id:profile.id,tier:profile.verified_status,topic,evidence,lead_id:lead || null,unlock_id:unlock?.id,transaction_id:unlock?.stripe_meter_event_id || profile.stripe_customer_id});
  if (saved.error) redirect(saved.error.code==="23505" ? "/support?error=duplicate" : "/support?error=offline");
  redirect("/support");
}
export async function reviewTicket(form:FormData) {
  const profile = await requireProfile();
  if (!isSupportOps(profile)) redirect("/support");
  const db = database();
  const id=String(form.get("ticket"));
  if(!db){await reviewDemoTicket(id,form.get("decision")==="confirm",String(form.get("reply")||""));redirect("/support");}
  if (form.get("decision")==="confirm") await confirmInvalid(id);
  else {
    const message=String(form.get("reply") || "").trim().slice(0,2000);
    if (!message) redirect("/support?error=details");
    const result=await db.from("support_tickets").update({ops_reply:message,ops_replied_at:new Date().toISOString(),status:"resolved"}).eq("id",id).eq("status","open");
    if(result.error) throw result.error;
  }
  redirect("/support");
}

export async function addMessage(form:FormData) {
  const profile=await requireProfile();
  const db=database();
  const ticketId=String(form.get("ticket"));
  if(!db){
    const message=String(form.get("message")||"").trim().slice(0,2000);
    if(message) await mutate(store=>{const ticket=store.support_tickets.find(t=>t.id===ticketId && (isSupportOps(profile)||t.profile_id===profile.id));if(ticket)(ticket.widget_messages ??= []).push({id:crypto.randomUUID(),content:message,time:new Date().toISOString(),fromOps:Boolean(isSupportOps(profile))});});
    redirect("/support");
  }
  let lookup=db.from("support_tickets").select("id").eq("id",ticketId);
  const ops=Boolean(isSupportOps(profile));
  if (!ops) lookup=lookup.eq("profile_id",profile.id);
  const ticket=await lookup.maybeSingle();
  const message=String(form.get("message") || "").trim().slice(0,2000);
  if (!ticket.data || !message) redirect("/support?error=details");
  const result=await db.from("support_messages").insert({ticket_id:ticketId,sender_id:profile.id,from_ops:ops,message});
  if (result.error) redirect("/support?error=offline");
  redirect("/support");
}
