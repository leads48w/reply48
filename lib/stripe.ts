import type { Profile } from "./types";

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
  metadata: { reply48_pack?: string } | null;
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

export async function grantedCredits(profile: Profile) {
  if (!profile.stripe_customer_id) return 0;
  let total = 0;
  const now = Date.now() / 1000;
  for await (const grant of grants(profile.stripe_customer_id)) {
    if (grant.metadata.reply48_source && !grant.voided_at &&
        (!grant.expires_at || grant.expires_at > now) &&
        grant.effective_at <= now && grant.amount.monetary.currency === "inr") {
      total += grant.amount.monetary.value;
    }
  }
  return Math.floor(total / CREDIT_PRICE);
}

export async function grantCredits(customer: string, source: string, amount: number) {
  for await (const grant of grants(customer)) {
    if (grant.metadata.reply48_source === source) return grant.id;
  }
  const grant = await stripe<Grant>("billing/credit_grants", {
    method: "POST",
    key: `reply48-grant-${source}`,
    fields: {
      customer,
      category: source.startsWith("checkout-") ? "paid" : "promotional",
      name: source.startsWith("checkout-") ? "Reply48 10-credit pack" : "Reply48 no-reply credit",
      "amount[type]": "monetary",
      "amount[monetary][currency]": "inr",
      "amount[monetary][value]": String(amount),
      "applicability_config[scope][price_type]": "metered",
      "metadata[reply48_source]": source,
    },
  });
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
