import { getProfileById, mutate } from "./store";
import { database } from "./supabase/admin";
import { updateUnlock } from "./ledger";
import { grantCredits,CREDIT_PRICE } from "./stripe";
import type { Unlock } from "./types";

export function replyWindowExpired(u:Unlock) { return Date.parse(u.reply_deadline!)<=Date.now(); }

export async function returnUnanswered(u:Unlock, advance=false) {
  if (!u.stripe_meter_event_id || u.reply_status !== "none" || (!advance && Date.parse(u.reply_deadline!)>Date.now())) return;
  const seller=await getProfileById(u.seller_id);
  if (!seller?.stripe_customer_id) throw new Error("Billing customer unavailable.");
  const db=database();
  const claimed=db ? await db.from("unlocks").update({refund_pending:true}).eq("id",u.id).eq("reply_status","none").select("id").maybeSingle() : null;
  if (claimed?.error) throw claimed.error;
  if (db && !claimed?.data) return;
  if(!db && !await mutate(store=>{
    const row=store.unlocks.find(item=>item.id===u.id && item.reply_status==="none");
    if (!row) return false;
    row.refund_pending=true;
    return true;
  })) return;
  const grant=await grantCredits(seller.stripe_customer_id,`refund-${u.id}`,CREDIT_PRICE);
  await updateUnlock(u.id,{refund_grant_id:grant,refund_pending:false,reply_status:"refunded",refunded_at:new Date().toISOString(),state:"Refunded no-reply"});
}

export async function postMessage(thread:string,actor:string,body:string,quote?:import("./quote").Quote) {
  const db=database();
  if(db) {
    const r=quote ? await db.rpc("send_market_quote",{thread,actor,offer:quote}) : await db.rpc("send_market_message",{thread,actor,content:body});
    if(r.error) throw r.error;
    return;
  }
  await mutate(store=>{
    const u=store.unlocks.find(u=>u.id===thread && u.stripe_meter_event_id);
    const buyer=store.leads.find(l=>l.id===u?.lead_id)?.buyer_profile_id;
    if(!u || (actor!==buyer && actor!==u.seller_id)) throw new Error("Thread unavailable.");
    if(quote && actor!==u.seller_id) throw new Error("Only the seller can quote.");
    if(u.refund_pending || u.reply_status==="refunded" || (u.reply_status==="none" && Date.parse(u.reply_deadline!)<=Date.now())) throw new Error("Reply window closed.");
    const now=new Date().toISOString();
    store.messages.push({id:crypto.randomUUID(),unlock_id:thread,sender_profile_id:actor,body,quote,created_at:now});
    if(actor===buyer && u.reply_status==="none"){u.reply_status="replied";u.replied_at=now;}
  });
}
