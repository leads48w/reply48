import { geminiJson } from "@/lib/ai";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/store";

export async function POST(request: Request) {
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "origin" }, { status: 403 });
  const profile = await requireProfile().catch(() => null);
  if (!profile || profile.role !== "seller") return Response.json({ error: "seller only" }, { status: 403 });
  const input = await request.json().catch(() => null);
  const store = await getStore();
  const lead = store.leads.find(l => l.id === input?.lead_id);
  if (!lead) return Response.json({ error: "unknown lead" }, { status: 404 });
  const fallback = `Hello, we can supply ${lead.quantity} ${lead.unit} of ${lead.product} (HS ${lead.hs_code}) to ${lead.port}, ${lead.country}. Please confirm your target price per ${lead.unit}, packing preference, and whether you need samples first. We work on ${lead.payment_terms} terms and can share our business documents for verification. Looking forward to your reply.`;
  const ai = await geminiJson(`Write a short first quote message (under 90 words) from an exporter to an importer. Need: ${lead.quantity} ${lead.unit} of ${lead.product} (HS ${lead.hs_code}) to ${lead.port}, ${lead.country}, terms ${lead.incoterm} ${lead.payment_terms}. Ask for target price, packing, and sample needs. Do not invent prices, certifications, or company history. Reply as JSON: {"draft":"..."}.`);
  const draft = ai && typeof ai.draft === "string" && ai.draft.trim() ? ai.draft.slice(0, 1200) : fallback;
  return Response.json({ draft, source: ai ? "gemini" : "template" });
}
