import {deliverBrief} from "@/lib/brief";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getProfileById } from "@/lib/store";
import { grantCredits, meterSubscription, PACK_PRICE, type CheckoutSession } from "@/lib/stripe";

function signed(body: string, header: string) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret?.startsWith("whsec_")) return false;
  const parts = header.split(",");
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest();
  return parts.some((part) => /^v1=[0-9a-f]{64}$/.test(part) &&
    timingSafeEqual(expected, Buffer.from(part.slice(3), "hex")));
}

export async function POST(request: Request) {
  const body = await request.text();
  if (!signed(body, request.headers.get("stripe-signature") ?? "")) {
    return new Response("Invalid signature", { status: 400 });
  }
  try {
    const event = JSON.parse(body);
    if (!event.livemode && ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) {
      const session = event.data.object as CheckoutSession;
      if(session.metadata?.brief_lead && session.payment_status==="paid"){await deliverBrief(session);return Response.json({received:true});}
      if (!session.livemode && session.metadata?.reply48_pack === "10" && session.payment_status === "paid" &&
          session.currency === "inr" && session.amount_total === PACK_PRICE) {
        const profile = await getProfileById(session.client_reference_id);
        if (!profile || profile.stripe_customer_id !== session.customer) return new Response("Unknown customer", { status: 400 });
        await meterSubscription(session.customer);
        await grantCredits(session.customer, `checkout-${session.id}`, PACK_PRICE);
      }
    }
    return Response.json({ received: true });
  } catch (error) {
    console.error("Reply48 webhook", error);
    return new Response("Billing update failed", { status: 500 });
  }
}
