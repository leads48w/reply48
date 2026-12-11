import { database } from "./supabase/admin";
import { grantCredits, CREDIT_PRICE } from "./stripe";
import type { Profile } from "./types";

export function isSupportOps(profile: Profile) {
  const ids = process.env.SUPPORT_OPS_IDS?.split(",").map(id => id.trim()) ?? [];
  const emails = process.env.OPS_EMAILS?.split(",").map(id => id.trim().toLowerCase()) ?? [];
  return ids.includes(profile.id) || emails.includes(profile.email.toLowerCase());
}
export const topics = ["Invalid contact", "Verification help", "Payments", "Other"] as const;
export const queues = {"Invalid contact":"Contact evidence review","Verification help":"Verification checklist","Payments":"Stripe record check","Other":"Human support"};
export async function confirmInvalid(ticketId: string) {
  const db = database();
  if (!db) throw new Error("Support database unavailable");
  const claim = await db.rpc("confirm_bad_contact",{ticket:ticketId});
  if (claim.error) throw claim.error;
  const {data:ticket,error} = await db.from("support_tickets").select("unlock_id,profile_id").eq("id",ticketId).single();
  if (error) throw error;
  const {data:account,error:accountError} = await db.from("profiles").select("stripe_customer_id").eq("id",ticket.profile_id).single();
  if (accountError || !account.stripe_customer_id) throw new Error("Stripe customer unavailable");
  const grant = await grantCredits(account.stripe_customer_id,`refund-${ticket.unlock_id}`,CREDIT_PRICE);
  const saved = await db.from("unlocks").update({state:"Refunded invalid",refund_pending:false,refund_grant_id:grant,reply_status:"refunded"}).eq("id",ticket.unlock_id);
  if (saved.error) throw saved.error;
  const closed = await db.from("support_tickets").update({status:"resolved",ops_reply:"Invalid contact confirmed. One credit returned."}).eq("id",ticketId);
  if (closed.error) throw closed.error;
}
