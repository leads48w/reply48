"use server";

import { isApproved } from "@/lib/types";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { database } from "@/lib/supabase/admin";
import { meteredPrice, PACK_PRICE, stripe, type CheckoutSession } from "@/lib/stripe";

export async function buyCredits(): Promise<void> {
  const profile = await requireProfile();
  if (profile.role !== "seller") redirect("/buyer/post");
  if (!isApproved(profile)) redirect("/verify");
  const db = database();
  const origin = process.env.APP_URL;
  if (!db || !origin || !process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")) redirect("/wallet?checkout=unavailable");

  let url: string;
  try {
    meteredPrice();
    let customer = profile.stripe_customer_id;
    if (!customer) {
      const result = await stripe<{ id: string }>("customers", {
        method: "POST", key: `reply48-customer-${profile.id}`,
        fields: { email: profile.email, "metadata[reply48_profile]": profile.id },
      });
      const { error } = await db.from("profiles").update({ stripe_customer_id: result.id }).eq("id", profile.id);
      if (error) throw new Error(error.message);
      customer = result.id;
    }
    const session = await stripe<CheckoutSession>("checkout/sessions", {
      method: "POST",
      fields: {
        customer, mode: "payment", "payment_method_types[0]": "card",
        client_reference_id: profile.id,
        "metadata[reply48_pack]": "10",
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": "inr",
        "line_items[0][price_data][unit_amount]": String(PACK_PRICE),
        "line_items[0][price_data][product_data][name]": "Reply48 10-credit pack",
        success_url: new URL("/wallet?checkout=paid", origin).href,
        cancel_url: new URL("/wallet", origin).href,
      },
    });
    url = session.url;
  } catch (error) {
    console.error("Reply48 Checkout", error);
    redirect("/wallet?checkout=unavailable");
  }
  redirect(url);
}
