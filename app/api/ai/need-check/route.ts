import { geminiJson } from "@/lib/ai";
import { options } from "@/lib/entry";

type Need = { product?: string; hs_code?: string; quantity?: string; unit?: string; country?: string; port?: string; payment_terms?: string; incoterm?: string };

function ruleCheck(n: Need): string[] {
  const issues: string[] = [];
  const qty = Number(n.quantity);
  if (!qty || qty <= 0) issues.push("Quantity is missing or zero. Sellers cannot quote without it.");
  const kg = n.unit === "ton" ? qty * 1000 : qty;
  if (kg > 0 && kg < 50) issues.push("Quantity is under 50 kg. Most exporters quote from a few hundred kg; expect fewer replies.");
  if (kg > 100000) issues.push("Quantity is over 100 tons. Split it or expect only large suppliers to reply.");
  const hit = options.find(o => o.hs === n.hs_code);
  if (!hit) issues.push("HS code is not in the catalog. Pick a subcategory so sellers can match exactly.");
  else if (n.product && !hit.name.toLowerCase().includes(n.product.toLowerCase().split(" ")[0])) issues.push(`HS ${hit.hs} is ${hit.name}. Check it matches what you want to buy.`);
  if (!n.port) issues.push("No destination port. Freight quotes need a port.");
  if (!n.payment_terms) issues.push("No payment terms. Sellers price differently for TT and LC.");
  return issues;
}

export async function POST(request: Request) {
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "origin" }, { status: 403 });
  const n = (await request.json().catch(() => null)) as Need | null;
  if (!n) return Response.json({ error: "bad request" }, { status: 400 });
  const rules = ruleCheck(n);
  const ai = await geminiJson(`You review a B2B sourcing need before it publishes on a trade platform. Need: product "${n.product}", HS ${n.hs_code}, quantity ${n.quantity} ${n.unit}, destination ${n.port}, ${n.country}, terms ${n.incoterm} ${n.payment_terms}. List up to 3 concrete problems a seller would hit when quoting this (wrong HS for the product, unrealistic quantity for the product, missing detail). If the need is quotable as-is, return an empty list. Reply as JSON: {"issues":["..."]}.`);
  const aiIssues = ai && Array.isArray(ai.issues) ? (ai.issues as unknown[]).filter(x => typeof x === "string").slice(0, 3) as string[] : null;
  const issues = [...new Set([...(aiIssues ?? []), ...rules])].slice(0, 4);
  return Response.json({ issues, verdict: issues.length ? "Fix these before publishing for better replies." : "This need is quotable. Sellers can price it as written.", source: aiIssues ? "gemini+rules" : "rules" });
}
