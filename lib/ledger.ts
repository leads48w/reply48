import { database } from "./supabase/admin";
import { getStore, mutate } from "./store";
import type { CreditLot, Profile, Unlock } from "./types";
import { isApproved } from "./types";
import { passesHardFilters, scoreLead } from "./matching";

export function stripeMeterConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") && process.env.STRIPE_METERED_PRICE_ID?.startsWith("price_"));
}

export function availableLots(lots: CreditLot[], profileId: string) {
  return lots.filter(lot => lot.profile_id === profileId && lot.credits_remaining > 0 && (!lot.demo_credit || !stripeMeterConfigured()) &&
    (!lot.expires_at || Date.parse(lot.expires_at) > Date.now()))
    .sort((a,b) => (a.expires_at ?? "9999").localeCompare(b.expires_at ?? "9999") || a.created_at.localeCompare(b.created_at));
}

export async function recordGrant(customer:string, grantId:string, source:string, credits:number, expiry:number|null) {
  const db=database();
  const category=source.startsWith("welcome-") ? "welcome" : source.startsWith("checkout-") ? "purchase" : "refund";
  const fields={source:category,credits_total:credits,credits_remaining:credits,stripe_grant_id:grantId,expires_at:expiry ? new Date(expiry*1000).toISOString() : null} as const;
  if (db) {
    const {data,error}=await db.from("profiles").select("id").eq("stripe_customer_id",customer).single();
    if (error) throw error;
    const saved=await db.from("credit_lots").upsert({...fields,profile_id:data.id},{onConflict:"stripe_grant_id",ignoreDuplicates:true});
    if(saved.error) throw saved.error;
  } else await mutate(store=>{
    const profile=store.profiles.find(p=>p.stripe_customer_id===customer);
    if (!profile) throw new Error("Unknown billing customer");
    if (!store.credit_lots.some(l=>l.stripe_grant_id===grantId)) store.credit_lots.push({...fields,id:crypto.randomUUID(),profile_id:profile.id,created_at:new Date().toISOString()});
    if(category==="welcome") profile.welcome_grant_claimed=true;
  });
}

export async function reserve(profile:Profile,leadId:string,demo=false) {
  const db=database();
  if(db) {
    const r=await db.rpc("reserve_market_unlock",{seller:profile.id,lead:leadId});
    if(r.error) throw new Error(r.error.message);
    return r.data as Unlock;
  }
  return mutate(store=>{
    const current=store.profiles.find(p=>p.id===profile.id);
    if(!current || current.role!=="seller" || !isApproved(current)) throw new Error("Tier 1 verification is required.");
    const existing=store.unlocks.find(u=>u.seller_id===profile.id && u.lead_id===leadId);
    if(existing) return existing;
    const lead=store.leads.find(l=>l.id===leadId);
    if(!lead || !passesHardFilters(lead,current) || scoreLead(lead,current,0)<50) throw new Error("This lead is no longer available to unlock.");
    const lot=availableLots(store.credit_lots,profile.id).find(lot=>Boolean(lot.demo_credit)===demo);
    if(!lot) throw new Error("No available credit. Open Wallet to buy credits.");
    lot.credits_remaining--;
    const unlock:Unlock={id:crypto.randomUUID(),lead_id:leadId,seller_id:profile.id,credit_lot_id:lot.id,stripe_meter_event_id:null,demo_credit:demo,reply_status:"none",unlocked_at:new Date().toISOString()};
    store.unlocks.push(unlock);
    return unlock;
  });
}
export async function updateUnlock(id:string, fields: Partial<Unlock>) {
  const db=database();
  if(db) {const result=await db.from("unlocks").update(fields).eq("id",id);if(result.error) throw result.error;}
  else await mutate(store=>{const row=store.unlocks.find(u=>u.id===id);if(!row) throw new Error("Unknown unlock");Object.assign(row,fields);});
}

export async function walletLots(profile:Profile) {
  return (await getStore()).credit_lots.filter(l=>l.profile_id===profile.id);
}
