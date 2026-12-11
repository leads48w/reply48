import type { Lead, MatchedLead, Profile } from "./types";

function quantityInKg(quantity: number, unit: string): number {
  const u = unit.toLowerCase();
  if (["ton","tons","tonne","tonnes"].includes(u)) return quantity * 1000;
  return quantity;
}

function scoreQuantityFit(quantity: number, unit: string): number {
  const kg = quantityInKg(quantity, unit);
  if (kg <= 0) return 0;
  if (kg >= 200 && kg <= 30_000) return 20;
  return 10;
}

function scoreFreshness(createdAt: string): number {
  const ageHours = (Date.now() - new Date(createdAt).getTime()) / 36e5;
  if (ageHours < 24) return 10;
  if (ageHours < 72) return 7;
  if (ageHours < 168) return 4;
  return 1;
}

function scoreReplyHistory(status: Lead["status"]): number {

  if (status === "Open") return 4;
  return 0;
}

function scoreSellerSpeed(unlockCount: number): number {
  return unlockCount === 0 ? 5 : 3;
}

export function allowsIndia(supplierCountryAllowed: string): boolean {
  return supplierCountryAllowed.split(/[,;|]/).some((country) => country.trim().toLowerCase() === "india");
}

/** Hard filters first. Crude 151311 is not treated as exact for refined 151319. */
export function passesHardFilters(lead: Lead, seller: Profile): boolean {
  if (seller.role === "buyer") return Boolean(lead.supplier_profile_id) && lead.status === "Open";
  if (lead.supplier_profile_id || !lead.buyer_profile_id) return false;
  const hsExact = seller.seller_hs_codes.includes(lead.hs_code);
  const shipsThere = seller.ship_countries.includes(lead.country);
  const termsOk = seller.accepted_terms.includes(lead.payment_terms);
  const originOk = lead.supplier_country_allowed.split(",").some(c=>c.trim().toLowerCase() === seller.country.toLowerCase());
  const kg=quantityInKg(lead.quantity,lead.unit);
  if (kg <= 0 || kg < (seller.min_quantity_kg ?? 0) || kg > (seller.max_quantity_kg ?? 1000000)) return false;
  if ((lead.unlock_count ?? 0) >= 3 || (lead.expires_at && Date.parse(lead.expires_at) <= Date.now())) return false;
  return lead.status === "Open" && hsExact && shipsThere && termsOk && originOk;
}

/**
 * Score out of 100:
 * HS exact 30, quantity fit 20, country and port 15,
 * payment fit 10, freshness 10, buyer reply history 10, seller speed 5.
 */
export function scoreLead(
  lead: Lead,
  seller: Profile,
  sellerUnlockCount: number,
): number {
  if (lead.supplier_profile_id) {
    const shipsToBuyer = lead.port.split(", ").includes(seller.country);
    return 50 + (shipsToBuyer ? 30 : 0) + scoreFreshness(lead.created_at);
  }
  const hsExact = seller.seller_hs_codes.includes(lead.hs_code) ? 30 : 0;
  const quantityFit = scoreQuantityFit(lead.quantity, lead.unit);
  const countryAndPort = seller.ship_countries.includes(lead.country) ? 15 : 0;
  const paymentFit = seller.accepted_terms.includes(lead.payment_terms) ? 10 : 0;
  const freshness = scoreFreshness(lead.created_at);
  const replyHistory = scoreReplyHistory(lead.status);
  const sellerSpeed = scoreSellerSpeed(sellerUnlockCount);

  return (
    hsExact +
    quantityFit +
    countryAndPort +
    paymentFit +
    freshness +
    replyHistory +
    sellerSpeed
  );
}

export function matchLabel(
  score: number,
): "Strong Match" | "Possible" | null {
  if (score >= 70) return "Strong Match";
  if (score >= 50) return "Possible";
  return null;
}

export function matchLeadsForSeller(
  leads: Lead[],
  seller: Profile,
  unlockCountByLead: Record<string, number>,
  sellerUnlockCount: number,
): MatchedLead[] {
  const matched: MatchedLead[] = [];

  for (const lead of leads) {
    if (!passesHardFilters(lead, seller)) continue;
    const computed_score = scoreLead(lead, seller, sellerUnlockCount);
    const label = matchLabel(computed_score);
    if (!label) continue;
    matched.push({
      ...lead,
      match_score: computed_score,
      computed_score,
      match_label: label,
      unlock_count: unlockCountByLead[lead.id] ?? 0,
    });
  }

  return matched.sort((a, b) => Number(Boolean(b.first_need)) - Number(Boolean(a.first_need)) || b.computed_score - a.computed_score);
}
