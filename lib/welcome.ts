import { database } from "./supabase/admin";
import { CREDIT_PRICE, grantCredits, meterSubscription, stripe } from "./stripe";
import type { Profile } from "./types";

export async function issueWelcome(profile: Profile) {
  if (profile.role !== "seller" || profile.verified_status !== "Tier 1 Verified") return;
  const db = database();
  if (!db) throw new Error("Test billing is unavailable.");
  const { data, error } = await db.from("profiles").select("welcome_approved_at,welcome_grant_id").eq("id", profile.id).single();
  if (error) throw error;
  if (data.welcome_grant_id) return;
  const expiry = Math.floor(Date.parse(data.welcome_approved_at) / 1000) + 30 * 86400;
  if (!Number.isFinite(expiry) || expiry <= Date.now()/1000) return;
  let customer = profile.stripe_customer_id;
  if (!customer) {
    customer = (await stripe<{id:string}>("customers", {method:"POST",key:`reply48-customer-${profile.id}`,fields:{email:profile.email,"metadata[reply48_profile]":profile.id}})).id;
    const saved = await db.from("profiles").update({stripe_customer_id:customer}).eq("id",profile.id);
    if (saved.error) throw saved.error;
  }
  await meterSubscription(customer);
  const grant = await grantCredits(customer, `welcome-${profile.id}`, 3*CREDIT_PRICE, expiry);
  const saved = await db.from("profiles").update({welcome_grant_id:grant}).eq("id",profile.id);
  if (saved.error) throw saved.error;
}
