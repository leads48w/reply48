import { options } from "@/lib/entry";
import { catalog } from "@/lib/catalog";
import { geminiJson } from "@/lib/ai";

function fallback(product: string) {
  const words = product.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2);
  let best: (typeof options)[number] | null = null; let bestScore = 0;
  for (const o of options) {
    const hay = `${o.name} ${catalog.find(c => c.hs === o.category)?.name ?? ""}`.toLowerCase();
    const score = words.filter(w => hay.includes(w)).length;
    if (score > bestScore) { bestScore = score; best = o; }
  }
  return best && bestScore > 0 ? { hs: best.hs, name: best.name, why: `Matched "${product}" to ${best.name} in our catalog.`, source: "rules" } : null;
}

export async function POST(request: Request) {
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "origin" }, { status: 403 });
  const input = await request.json().catch(() => null);
  const product = typeof input?.product === "string" ? input.product.trim().slice(0, 200) : "";
  if (!product) return Response.json({ error: "Describe the product first." }, { status: 400 });
  const list = options.map(o => `${o.hs} = ${o.name}`).join("; ");
  const ai = await geminiJson(`You classify traded food products into HS codes for an export platform. Product description: "${product}". Choose the single best HS code ONLY from this list: ${list}. Crude coconut oil is 151311, refined is 151319; do not confuse them. Reply as JSON: {"hs":"code","name":"name from list","why":"one short sentence"}. If nothing fits, reply {"hs":"","name":"","why":"no fit"}.`);
  if (ai && typeof ai.hs === "string" && options.some(o => o.hs === ai.hs)) {
    const hit = options.find(o => o.hs === ai.hs)!;
    return Response.json({ hs: hit.hs, name: hit.name, why: typeof ai.why === "string" ? ai.why.slice(0, 200) : "", source: "gemini" });
  }
  const fb = fallback(product);
  return fb ? Response.json(fb) : Response.json({ error: "No catalog match. Pick a category below or open Help." }, { status: 404 });
}
