"use server";

import { isApproved } from "@/lib/types";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import {billingCustomer, issueWelcome} from "@/lib/welcome";
import { meteredPrice, PACK_PRICE, stripe, type CheckoutSession } from "@/lib/stripe";

export async function buyCredits(): Promise<void> {
  const profile = await requireProfile();
  if (profile.role !== "seller") redirect("/buyer/post");
  if (!isApproved(profile)) redirect("/verify");

  const origin = process.env.APP_URL;
  if (!origin || !process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")) redirect("/wallet?checkout=unavailable");

  let url: string;
  try {
    meteredPrice();
    const customer=await billingCustomer(profile);
    const session = await stripe<CheckoutSession>("checkout/sessions", {
      method: "POST",
      fields: {
        customer, mode: "payment", "allowed_payment_method_types[0]": "card",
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

export async function claimWelcome() {
  const profile=await requireProfile();
  if(profile.role!=="seller" || !isApproved(profile)) redirect("/verify");
  try { await issueWelcome(profile); } catch {redirect("/wallet?checkout=welcome-pending");}
  redirect("/wallet");
}
