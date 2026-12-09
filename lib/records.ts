import {SEED_PROFILE_IDS} from "./seed";
import type { DemoStore, Lead, Profile, Unlock } from "./types";

export function profileRecord(p: Profile): Profile {
  const legacy = String(p.verified_status);
  const status = legacy === "Tier 1 Verified" ? "Verified" : legacy === "Tier 0 Explore" ? "Unverified" : p.verified_status;
  return { registry_id:null, tax_id:null, trade_id:null, created_at:new Date().toISOString(), welcome_grant_claimed:false,
    min_quantity_kg:0, max_quantity_kg:1_000_000, ...p, verified_status:status, tier: status === "Verified" ? 1 : 0 };
}
export function leadRecord(l: Lead, count: number): Lead {
  const status = String(l.status).toLowerCase();
  return { ...l, status:status === "closed" ? "Closed" : status === "needs fix" ? "Needs fix" : "Open",
    quantity_value:l.quantity, quantity_unit:l.unit, buyer_country:l.country, supplier_countries:l.supplier_country_allowed.split(",").map(c=>c.trim()),
    first_need:Boolean(l.first_need), unlock_count:count, expires_at:l.expires_at ?? new Date(Date.parse(l.created_at)+30*86400000).toISOString() };
}
export function unlockRecord(u: Unlock): Unlock {
  return {...u, seller_profile_id:u.seller_id, credit_lot_id:u.credit_lot_id ?? null,
    state:u.reply_status === "none" ? "Awaiting reply" : u.reply_status === "replied" ? "Replied" : u.state === "Refunded invalid" ? u.state : "Refunded no-reply",
    replied_at:u.replied_at ?? null, refunded_at:u.refunded_at ?? null, reply_deadline:u.reply_deadline ?? new Date(Date.parse(u.unlocked_at)+48*3600000).toISOString()};
}
export function storeRecords(store: DemoStore): DemoStore {
  const lots = store.credit_lots ?? [];
  const seededSeller = store.profiles.find(profile=>profile.id===SEED_PROFILE_IDS.sellerTier1);
  const offlineBilling = !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") || !process.env.STRIPE_METERED_PRICE_ID;
  if (seededSeller && offlineBilling && !lots.some(lot=>lot.profile_id===seededSeller.id && lot.source==="welcome")) {
    const issuedAt = seededSeller.welcome_approved_at ?? "2026-12-09T00:00:00Z";
    lots.push({id:"demo-welcome",profile_id:seededSeller.id,source:"welcome",credits_total:3,credits_remaining:3,
      created_at:issuedAt,expires_at:new Date(Date.parse(issuedAt)+30*86400000).toISOString(),stripe_grant_id:null,demo_credit:true});
  }
  return {...store, profiles:store.profiles.map(profileRecord), unlocks:store.unlocks.map(unlockRecord),
    leads:store.leads.map(l=>leadRecord(l,store.unlocks.filter(u=>u.lead_id===l.id).length)),
    credit_lots:lots, messages:store.messages ?? [], support_tickets:store.support_tickets ?? [], verification_checks:store.verification_checks ?? []};
}
