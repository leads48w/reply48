"use server";

import { isApproved } from "@/lib/types";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getStore, insertLead } from "@/lib/store";
import { passesHardFilters } from "@/lib/matching";
import { database } from "@/lib/supabase/admin";
import { CREDIT_PRICE, grantCredits, grantedCredits, stripe } from "@/lib/stripe";

import { checkNeed, normalizeHs, type NeedInput } from "@/lib/validate-need";
import type { Lead, Unlock } from "@/lib/types";

export async function postNeed(formData: FormData) {
  const profile = await requireProfile();
  if (profile.role !== "buyer") {
    return { error: "Only a buyer can post a need." };
  }

  if (profile.verified_status !== "Verified") return { error: "Complete buyer verification before posting a need." };

  const input: NeedInput = {
    product: String(formData.get("product") ?? "").trim(),
    hs_code: String(formData.get("hs_code") ?? "").trim(),
    quantity: String(formData.get("quantity") ?? "").trim(),
    unit: String(formData.get("unit") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
    port: String(formData.get("port") ?? "").trim(),
    payment_terms: String(formData.get("payment_terms") ?? "").trim(),
    supplier_country_allowed: String(
      formData.get("supplier_country_allowed") ?? "",
    ).trim(),
  };

  const check = checkNeed(input);
  if (!check.verified || !input.product || !input.country || !input.port || !input.supplier_country_allowed) {
    return { error: "Fix the need details before publishing.", check };
  }

  const lead: Lead = {
    id: crypto.randomUUID(),
    buyer_profile_id: profile.id,
    buyer_company: profile.company_name || "Buyer desk",
    product: input.product,
    hs_code: normalizeHs(input.hs_code),
    quantity: Number(input.quantity),
    unit: input.unit,
    country: input.country,
    port: input.port,
    payment_terms: input.payment_terms,
    supplier_country_allowed: input.supplier_country_allowed,
    match_score: 0,
    status: "open",
    created_at: new Date().toISOString(),
  };

  await insertLead(lead);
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
    return { error: "Verification needed at first unlock." };
  }
  const customer = profile.stripe_customer_id;
  if (!customer) return { error: "Buy credits in Wallet before unlocking." };
  const db = database();
  if (!db) return { error: "Billing requires the Supabase database." };

  const store = await getStore();
  const lead = store.leads.find((item) => item.id === leadId);
  if (!lead || !passesHardFilters(lead, profile)) return { error: "This lead is unavailable." };

  try {
    const { data, error } = await db.rpc("reserve_unlock", {
      seller: profile.id, lead: leadId, credit_limit: await grantedCredits(profile, store.unlocks),
    });
    if (error) return { error: error.message };
    const unlock = data as Unlock;
    if (!unlock.stripe_meter_event_id) {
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
      const { error: saveError } = await db.from("unlocks").update({
        stripe_meter_event_id: event.identifier,
      }).eq("id", unlock.id);
      if (saveError) throw new Error(saveError.message);
    }
  } catch (error) {
    console.error("Reply48 unlock", error);
    return { error: "Billing could not confirm the unlock. Retry to check the same transaction." };
  }
  redirect(`/leads/${leadId}`);
}

export async function sendBuyerReply(formData: FormData) {
  const profile = await requireProfile();
  const leadId = String(formData.get("lead_id") ?? "");
  const db = database();
  if (!db || !profile.role) return;
  const { error } = await db.from("unlocks").update({ reply_status: "replied" })
    .eq("lead_id", leadId).eq("seller_id", profile.id).eq("reply_status", "none")
    .eq("refund_pending", false).not("stripe_meter_event_id", "is", null);
  if (error) throw new Error(error.message);
  redirect(`/leads/${leadId}`);
}

export async function advance48Hours(formData: FormData) {
  const profile = await requireProfile();
  const leadId = String(formData.get("lead_id") ?? "");
  const db = database();
  if (!db || !profile.role || !profile.stripe_customer_id) return;
  try {
    const { error: claimError } = await db.from("unlocks").update({
      refund_pending: true,
    }).eq("lead_id", leadId).eq("seller_id", profile.id).eq("reply_status", "none")
      .eq("refund_pending", false).not("stripe_meter_event_id", "is", null);
    if (claimError) throw new Error(claimError.message);
    const { data, error } = await db.from("unlocks").select("id")
      .eq("lead_id", leadId).eq("seller_id", profile.id).eq("reply_status", "none")
      .eq("refund_pending", true).maybeSingle();
    if (error) throw new Error(error.message);
    if (data) {
      const grant = await grantCredits(profile.stripe_customer_id, `refund-${data.id}`, CREDIT_PRICE);
      const { error: saveError } = await db.from("unlocks").update({
        refund_pending: false, refund_grant_id: grant, reply_status: "refunded",
      }).eq("id", data.id);
      if (saveError) throw new Error(saveError.message);
    }
  } catch (error) {
    console.error("Reply48 refund", error);
    redirect(`/leads/${leadId}?refund=retry`);
  }
  redirect(`/leads/${leadId}`);
}
