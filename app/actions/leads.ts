"use server";

import {SEED_PROFILE_IDS} from "@/lib/seed";
import {database} from "@/lib/supabase/admin";
import {validHs,ports,buyerCountries} from "@/lib/entry";
import {incoterms} from "@/lib/quote";
import { isApproved } from "@/lib/types";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getStore, insertLead } from "@/lib/store";
import { reserve, stripeMeterConfigured, updateUnlock } from "@/lib/ledger";
import { passesHardFilters } from "@/lib/matching";

import { stripe } from "@/lib/stripe";

import { checkNeed, normalizeHs, type NeedInput } from "@/lib/validate-need";
import type { Lead, Unlock } from "@/lib/types";

export async function postNeed(formData: FormData) {
  const profile = await requireProfile();
  if (profile.role !== "buyer") {
    return { error: "Only a buyer can post a need." };
  }

  if (!isApproved(profile)) return { error: "Complete buyer verification before posting a need." };

  const requestedCountry = String(formData.get("country") ?? "");
  const country = profile.id===SEED_PROFILE_IDS.buyer && Object.hasOwn(ports,requestedCountry)
    ? requestedCountry : profile.country;
  const input: NeedInput = {
    product: String(formData.get("product") ?? "").trim(),
    hs_code: String(formData.get("hs_code") ?? "").trim(),
    quantity: String(formData.get("quantity") ?? "").trim(),
    unit: String(formData.get("unit") ?? "").trim(),
    country,
    port: String(formData.get("port") ?? "").trim(),
    payment_terms: String(formData.get("payment_terms") ?? "").trim(),
    supplier_country_allowed: String(
      formData.get("supplier_country_allowed") ?? "",
    ).trim(),
  };

  const incoterm=String(formData.get("incoterm")??"");
  const origins = new Set(input.supplier_country_allowed.split(","));
  if(origins.size < 2 || origins.has(country))return {error:"Choose at least two supplier countries outside your own country."};
  if(!validHs(input.hs_code)||!ports[country]?.includes(input.port)||!input.supplier_country_allowed.split(",").every(c=>buyerCountries.includes(c))||!incoterms.includes(incoterm))return {error:"Choose a launch port, supplier country, Incoterm and HS code."};
  const check = checkNeed(input);
  if (!check.verified || !input.product || !input.country || !input.port || !input.supplier_country_allowed) {
    return { error: "Fix the need details before publishing.", check };
  }

  const lead: Lead = {
    id: crypto.randomUUID(),
    buyer_profile_id: profile.id,
    incoterm, buyer_company: profile.company_name || "Buyer desk",
    product: input.product,
    hs_code: normalizeHs(input.hs_code),
    quantity: Number(input.quantity),
    unit: input.unit,
    country: input.country,
    port: input.port,
    payment_terms: input.payment_terms,
    supplier_country_allowed: input.supplier_country_allowed,
    match_score: 0,
    status: "Open",
    created_at: new Date().toISOString(),
  };

  try { await insertLead(lead); }
  catch (error) {
    return {error:error instanceof Error && error.message==="Duplicate need" ? "This need is already live." : "Could not save this need. Please retry.",check:{...check,verified:false,duplicate:error instanceof Error && error.message==="Duplicate need"}};
  }
  return { check, leadId: lead.id };
}

export async function unlockLead(
  formData: FormData,
): Promise<{ error: string } | void> {
  const profile = await requireProfile();
  const leadId = String(formData.get("lead_id") ?? "");

  if (profile.role !== "seller") {
    return { error: "Only a seller can unlock a lead." };
  }

  if (!isApproved(profile)) {
    return { error: "Tier 1 seller verification is required to unlock." };
  }
  const customer = profile.stripe_customer_id;
  const billingReady = stripeMeterConfigured();
  const demo = profile.id===SEED_PROFILE_IDS.sellerTier1 && !billingReady && !database();
  if (!demo && (!billingReady || !customer)) return { error: "Buy credits in Wallet before unlocking." };
  const store = await getStore();
  const lead = store.leads.find((item) => item.id === leadId);
  const retry=store.unlocks.some(u=>u.seller_id===profile.id && u.lead_id===leadId);
  if (!lead || (!retry && !passesHardFilters(lead, profile))) return { error: "This lead is unavailable." };

  let threadId:string;
  try {
    let unlock: Unlock;
    try { unlock = await reserve(profile,leadId,demo); }
    catch(error) { return {error:error instanceof Error ? error.message : "Could not reserve this lead."}; }
    threadId=unlock.id;
    if (!unlock.stripe_meter_event_id && !unlock.demo_credit) {
      if (!customer || !billingReady) return {error:"Billing is unavailable for this unlock."};
      if (Date.now() - Date.parse(unlock.unlocked_at) >= 23 * 3600_000) {
        return { error: "This unlock needs billing reconciliation before it can be retried." };
      }
      const event = await stripe<{ identifier: string }>("billing/meter_events", {
        method: "POST", key: `reply48-unlock-${unlock.id}`,
        fields: {
          event_name: "lead_unlock", identifier: unlock.id,
          timestamp: String(Math.floor(Date.parse(unlock.unlocked_at) / 1000)),
          "payload[stripe_customer_id]": customer, "payload[value]": "1",
        },
      });
      if (event.identifier !== unlock.id) throw new Error("Unexpected meter event identifier.");
      await updateUnlock(unlock.id,{stripe_meter_event_id:event.identifier});
    }
  } catch (error) {
    console.error("Reply48 unlock", error);
    return { error: "Billing could not confirm the unlock. Retry to check the same transaction." };
  }
  redirect(`/chat/${threadId}`);
}

