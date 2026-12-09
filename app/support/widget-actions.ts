"use server";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getSessionProfile } from "@/lib/auth";
import { redact } from "@/lib/help";
import { database } from "@/lib/supabase/admin";
import { getStore, mutate } from "@/lib/store";
import type { SupportTicket } from "@/lib/types";
import type { WidgetContext, WidgetMessage, WidgetTicket, WidgetTicketContext } from "@/lib/support-widget-types";

const guestCookie = "r48_support_guest";
const idPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function viewer(createKey = false) {
  const profile = await getSessionProfile();
  const jar = await cookies();
  let key = jar.get(guestCookie)?.value;
  if (!profile && createKey && !key) {
    key = randomBytes(32).toString("hex");
    jar.set(guestCookie, key, {httpOnly:true, secure:!!process.env.VERCEL, sameSite:"lax", path:"/"});
  }
  return {profile, guest: key && /^[a-f0-9]{64}$/.test(key) ? createHash("sha256").update(key).digest("hex") : null};
}

function owned(ticket: {profile_id: string | null; guest_key?: string | null}, person: Awaited<ReturnType<typeof viewer>>) {
  return ticket.profile_id ? ticket.profile_id === person.profile?.id : !!person.guest && ticket.guest_key === person.guest;
}

function transcript(messages: WidgetMessage[]) {
  return messages.slice(-41).filter(message => ["user","assistant"].includes(message?.role) && typeof message.content==="string")
    .map(message => `${message.role==="user"?"Visitor":"Reply48 Assistant"}: ${redact(message.content)}`).join("\n\n");
}

export async function openWidgetTicket(id: string, input: WidgetContext, messages: WidgetMessage[]) {
  if (!idPattern.test(id) || !Array.isArray(messages)) return {error:"This conversation could not be opened as a support ticket."};
  try {
    const person = await viewer(true);
    const body = transcript(messages);
    const path = typeof input?.page === "string" ? input.page : "/";
    let leadId = /^\/leads\/([\w-]+)$/.exec(path)?.[1] ?? null;
    const chatId = /^\/chat\/([\w-]+)$/.exec(path)?.[1];
    if (chatId && person.profile) {
      const store = await getStore();
      const unlock = store.unlocks.find(item=>item.id===chatId);
      const lead = unlock && store.leads.find(item=>item.id===unlock.lead_id);
      if (lead && (unlock.seller_id===person.profile.id || lead.buyer_profile_id===person.profile.id)) leadId=lead.id;
    }
    const context: WidgetTicketContext = {
      page: /^\/[a-z0-9/-]{0,160}$/i.test(path) ? path : "/",
      leadId: chatId || leadId === input?.leadId ? leadId : null,
      role: person.profile?.role ?? "visitor",
      tier: person.profile?.tier ?? 0,
    };
    const row = {
      id, profile_id:person.profile?.id ?? null, tier:String(context.tier), topic:"Other",
      widget_context:context, guest_key:person.profile ? undefined : person.guest ?? undefined,
    };
    const db = database();

    if (db) {
      const result = await db.from("support_tickets").insert({...row, evidence:body, lead_id:context.leadId && idPattern.test(context.leadId) ? context.leadId : null});
      if (result.error && result.error.code !== "23505") throw result.error;
      const existing = await db.from("support_tickets").select("profile_id,guest_key").eq("id",id).single();
      if (!existing.data || !owned(existing.data,person)) throw Error("Ticket unavailable");
    } else {
      await mutate(store=>{
        const existing = store.support_tickets.find(ticket=>ticket.id===id);
        if (existing) {
          if (!owned(existing,person)) throw Error("Ticket unavailable");
          return;
        }
        store.support_tickets.push({...row, body, lead_id:context.leadId, status:"Open", created_at:new Date().toISOString()});
      });
    }
    return {id};
  } catch {
    return {error:"Support could not save this conversation. Please try again."};
  }
}

export async function readWidgetTickets(ids: string[]): Promise<WidgetTicket[] | null> {
  const validIds = ids.filter(id=>idPattern.test(id)).slice(0,20);
  if (!validIds.length) return [];
  try {
    const person = await viewer();
    if (!person.profile && !person.guest) return [];
    const db = database();
    if (!db) {
      return (await getStore()).support_tickets.filter(ticket=>validIds.includes(ticket.id) && owned(ticket,person)).map(localTicket);
    }
    const tickets = await db.from("support_tickets").select("id,profile_id,guest_key,ops_reply,ops_replied_at,status,created_at").in("id",validIds);
    if (tickets.error) throw tickets.error;
    const visible = tickets.data.filter(ticket=>owned(ticket,person));
    if (!visible.length) return [];
    const followups = await db.from("support_messages").select("id,ticket_id,message,created_at")
      .in("ticket_id",visible.map(ticket=>ticket.id)).eq("from_ops",true).order("created_at");
    if (followups.error) throw followups.error;
    return visible.map(ticket=>({
      id:ticket.id,
      status:ticket.status==="resolved" || followups.data.some(message=>message.ticket_id===ticket.id) ? "Answered" : "Waiting",
      replies:[
        ...(ticket.ops_reply ? [{id:ticket.id+"-reply-"+(ticket.ops_replied_at??""),content:ticket.ops_reply,time:ticket.ops_replied_at??ticket.created_at}] : []),
        ...followups.data.filter(message=>message.ticket_id===ticket.id).map(message=>({id:message.id,content:message.message,time:message.created_at})),
      ],
    }));
  } catch {
    return null;
  }
}

function localTicket(ticket: SupportTicket): WidgetTicket {
  return {
    id:ticket.id,
    status:ticket.status==="Resolved" || ticket.widget_messages?.some(message=>message.fromOps) ? "Answered" : "Waiting",
    replies:[
      ...(ticket.ops_reply ? [{id:ticket.id+"-reply-"+(ticket.ops_replied_at??""),content:ticket.ops_reply,time:ticket.ops_replied_at??ticket.created_at}] : []),
      ...(ticket.widget_messages ?? []).filter(message=>message.fromOps).map(({id,content,time})=>({id,content,time})),
    ],
  };
}

export async function continueWidgetTicket(id: string, raw: string) {
  if (!idPattern.test(id) || typeof raw!=="string" || !raw.trim()) return false;
  try {
    const person = await viewer();
    const content = redact(raw.trim()), db = database();
    if (db) {
      const ticket = await db.from("support_tickets").select("id,profile_id,guest_key,evidence").eq("id",id).single();
      if (!ticket.data || !owned(ticket.data,person)) return false;
      const sent = await db.from("support_messages").insert({ticket_id:id, sender_id:person.profile?.id ?? null, from_ops:false, message:content});
      return !sent.error;
    }
    return await mutate(store=>{
      const ticket = store.support_tickets.find(ticket=>ticket.id===id && owned(ticket,person));
      if (!ticket) return false;
      (ticket.widget_messages ??= []).push({id: crypto.randomUUID(), content, time: new Date().toISOString(), fromOps:false});
      return true;
    });
  } catch {
    return false;
  }
}
