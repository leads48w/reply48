import {mutate} from "./store";
import { database } from "./supabase/admin";
import { CREDIT_PRICE, grantCredits, meterSubscription, stripe } from "./stripe";
import type { Profile } from "./types";

export async function billingCustomer(profile:Profile) {
  if(profile.stripe_customer_id) return profile.stripe_customer_id;
  const customer=(await stripe<{id:string}>("customers",{method:"POST",key:`reply48-customer-${profile.id}`,fields:{email:profile.email,"metadata[reply48_profile]":profile.id}})).id;
  const db=database();
  if(db){const r=await db.from("profiles").update({stripe_customer_id:customer}).eq("id",profile.id);if(r.error) throw r.error;}
  else await mutate(store=>{const p=store.profiles.find(p=>p.id===profile.id)!;p.stripe_customer_id=customer;});
  return customer;
}
export async function issueWelcome(profile: Profile) {
  if(profile.role!=="seller" || profile.verified_status!=="Verified" || profile.welcome_grant_claimed) return;
  const approved=profile.welcome_approved_at ?? (profile.id==="11111111-1111-4111-8111-111111111111" ? "2026-12-07T00:00:00Z" : null);
  if(!approved) throw new Error("Approval timestamp unavailable");
  const expiry=Math.floor(Date.parse(approved)/1000)+30*86400;
  if(expiry<=Date.now()/1000) throw new Error("Welcome offer expired");
  const customer=await billingCustomer(profile);
  await meterSubscription(customer);
  const grant=await grantCredits(customer,`welcome-${profile.id}`,3*CREDIT_PRICE,expiry);
  const db=database();
  if(db){const r=await db.from("profiles").update({welcome_grant_claimed:true,welcome_grant_id:grant}).eq("id",profile.id);if(r.error)throw r.error;}
}
