"use server";

import { redirect } from "next/navigation";
import { MAX_UNLOCKS_PER_LEAD } from "@/lib/config";
import { requireProfile } from "@/lib/auth";
import { creditsLeft } from "@/lib/credits";
import { getStore, insertLead, insertMessage, insertUnlock, setUnlockReply } from "@/lib/store";
import { checkNeed, normalizeHs, type NeedInput } from "@/lib/validate-need";
import type { Lead } from "@/lib/types";

export async function postNeed(formData: FormData) {
  const profile = await requireProfile();
  if (profile.role !== "buyer") {
    return { error: "Only a buyer can post a need." };
  }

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

  if (profile.verified_status === "Tier 0 Explore") {
    return { error: "verification needed at first unlock" };
  }

  const store = await getStore();
  const already = store.unlocks.find(
    (u) => u.seller_id === profile.id && u.lead_id === leadId,
  );
  if (already) redirect(`/leads/${leadId}`);

  const count = store.unlocks.filter((u) => u.lead_id === leadId).length;
  if (count >= MAX_UNLOCKS_PER_LEAD) {
    return { error: "This lead is capped. Max 3 sellers can unlock one lead." };
  }

  if (creditsLeft(profile.id, store.unlocks) < 1) {
    return { error: "No credits left." };
  }

  await insertUnlock({
    id: crypto.randomUUID(),
    seller_id: profile.id,
    lead_id: leadId,
    stripe_meter_event_id: null,
    reply_status: "none",
    unlocked_at: new Date().toISOString(),
  });

  redirect(`/leads/${leadId}`);
}

export async function sendBuyerReply(formData: FormData): Promise<void> {
  const profile = await requireProfile();
  const leadId = String(formData.get("lead_id") ?? "");
  const store = await getStore();
  const unlock = store.unlocks.find(
    (u) => u.lead_id === leadId && u.seller_id === profile.id,
  );
  if (!unlock) redirect(`/leads/${leadId}`);

  await insertMessage({
    id: crypto.randomUUID(),
    lead_id: leadId,
    sender: "buyer",
    body: "Buyer desk: quantity and payment terms confirmed. Please share a packing list.",
    created_at: new Date().toISOString(),
  });
  await setUnlockReply(unlock.id, "replied");
  redirect(`/leads/${leadId}`);
}
