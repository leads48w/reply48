import { recordGrant } from "./ledger";
import type { Profile, Unlock } from "./types";

export const CREDIT_PRICE = 14_900;
export const PACK_PRICE = CREDIT_PRICE * 10;

export function meteredPrice() {
  const price = process.env.STRIPE_METERED_PRICE_ID;
  if (!price?.startsWith("price_")) throw new Error("Configure the Stripe metered price.");
  return price;
}

export async function stripe<T>(
  path: string,
  options: { method?: "POST" | "GET"; fields?: Record<string, string>; key?: string } = {},
): Promise<T> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) throw new Error("Configure a Stripe test secret key.");
  const method = options.method ?? "GET";
  const fields = new URLSearchParams(options.fields);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    "Stripe-Version": "2026-11-18.endive",
  };
  if (options.key) headers["Idempotency-Key"] = options.key;
  if (method === "POST") headers["Content-Type"] = "application/x-www-form-urlencoded";
  const response = await fetch(
    `https://api.stripe.com/v1/${path}${method === "GET" && fields.size ? `?${fields}` : ""}`,
    { method, headers, body: method === "POST" ? fields : undefined, cache: "no-store", signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok) throw new Error(`Stripe ${path.split("/").slice(0, 2).join("/")} returned HTTP ${response.status}.`);
  return response.json() as Promise<T>;
}

type Grant = {
  id: string;
  voided_at: number | null;
  expires_at: number | null;
  effective_at: number;
  amount: { monetary: { currency: string; value: number } };
  metadata: { reply48_source?: string };
};
export type CheckoutSession = {
  id: string;
  url: string;
  customer: string;
  client_reference_id: string;
  payment_status: string;
  currency: string;
  amount_total: number;
  livemode: boolean;
  metadata: { reply48_pack?: string; brief_lead?:string } | null;
};

async function* grants(customer: string) {
  let cursor: string | undefined;
  do {
    const page: { data: Grant[]; has_more: boolean } = await stripe("billing/credit_grants", {
      fields: { customer, limit: "100", ...(cursor ? { starting_after: cursor } : {}) },
    });
    yield* page.data;
    cursor = page.has_more ? page.data.at(-1)?.id : undefined;
  } while (cursor);
}

// Preserve credits already consumed before a promotional grant expired.
// Stripe supplies grant amounts and eligibility. Reservations consume the
// earliest-expiring eligible grant, including while a meter event is pending.
export async function grantedCredits(profile: Profile, unlocks: Unlock[] = []) {
  if (!profile.stripe_customer_id) return 0;
  const lots = [];
  for await (const grant of grants(profile.stripe_customer_id)) {
    if (!grant.metadata.reply48_source || grant.voided_at || grant.amount.monetary.currency !== "inr") continue;
    lots.push({ start: grant.effective_at, end: grant.expires_at ?? Infinity, left: Math.floor(grant.amount.monetary.value / CREDIT_PRICE), used: 0 });
  }
  lots.sort((a,b) => a.end-b.end || a.start-b.start);
  const own = unlocks.filter(u=>u.seller_id === profile.id).sort((a,b)=>a.unlocked_at.localeCompare(b.unlocked_at));
  for (const unlock of own) {
    const at = Date.parse(unlock.unlocked_at)/1000;
    const lot = lots.find(l=>l.start <= at && at < l.end && l.left > 0);
    if (lot) { lot.left--; lot.used++; }
  }
  const now = Date.now()/1000;
  return lots.reduce((total,l)=>total + l.used + (l.start <= now && now < l.end ? l.left : 0), 0);
}

export async function grantCredits(customer: string, source: string, amount: number, expiresAt?: number) {
  for await (const grant of grants(customer)) {
    if (grant.metadata.reply48_source === source) {
      if (grant.voided_at || grant.amount.monetary.currency !== "inr" || grant.amount.monetary.value !== amount) throw new Error("Stripe grant mismatch");
      await recordGrant(customer,grant.id,source,amount/CREDIT_PRICE,grant.expires_at);
      return grant.id;
    }
  }
  const grant = await stripe<Grant>("billing/credit_grants", {
    method: "POST",
    key: `reply48-grant-${source}`,
    fields: {
      customer,
      category: source.startsWith("checkout-") ? "paid" : "promotional",
      ...(expiresAt ? { expires_at: String(expiresAt) } : {}),
      name: source.startsWith("welcome-") ? "Reply48 seller welcome" : source.startsWith("checkout-") ? "Reply48 10-credit pack" : "Reply48 returned credit",
      "amount[type]": "monetary",
      "amount[monetary][currency]": "inr",
      "amount[monetary][value]": String(amount),
      "applicability_config[scope][price_type]": "metered",
      "metadata[reply48_source]": source,
    },
  });
  await recordGrant(customer,grant.id,source,amount/CREDIT_PRICE,grant.expires_at);
  return grant.id;
}

export async function meterSubscription(customer: string) {
  const price = meteredPrice();
  const existing = await stripe<{ data: { id: string; metadata: { reply48?: string } }[] }>("subscriptions", {
    fields: { customer, status: "active", limit: "100" },
  });
  const subscription = existing.data.find((item) => item.metadata.reply48 === "true");
  if (subscription) return subscription.id;
  const created = await stripe<{ id: string }>("subscriptions", {
    method: "POST",
    key: `reply48-subscription-${customer}-${price}`,
    fields: {
      customer, "items[0][price]": price, "metadata[reply48]": "true",
      collection_method: "send_invoice", days_until_due: "30",
    },
  });
  return created.id;
}
