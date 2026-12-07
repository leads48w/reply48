import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { monthlyStats,buyerHistory } from "@/lib/beta-metrics";
import { MatchAlerts } from "@/components/match-alerts";
import { LeadCard } from "@/components/lead-card";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";
import { MAX_UNLOCKS_PER_LEAD } from "@/lib/config";
import { creditsLeft } from "@/lib/credits";
import { matchLeadsForSeller } from "@/lib/matching";
import { getStore } from "@/lib/store";

export const instant = false;
export const metadata: Metadata = { title: "Seller dashboard" };

export default async function SellerDashboardPage({ searchParams }: { searchParams: Promise<{ country?: string; industry?: string; today?: string }> }) {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?required=1");
  if (!profile.role) redirect("/role");


  const store = await getStore();
  const unlockCountByLead: Record<string, number> = {};
  for (const u of store.unlocks) {
    unlockCountByLead[u.lead_id] = (unlockCountByLead[u.lead_id] ?? 0) + 1;
  }
  const sellerUnlocks = store.unlocks.filter((u) => u.seller_id === profile.id).length;
  const query = await searchParams;
  const trader = profile.experience_level === "trader";
  const filters = {...query, country: query.country ?? (trader ? profile.ship_countries.join(", ") : ""),
    industry: query.industry ?? (trader ? profile.seller_hs_codes.join(", ") : "")};
  const values = (s: string) => s.toLowerCase().split(",").map(value => value.trim()).filter(Boolean);
  const allMatches = matchLeadsForSeller(
    store.leads,
    profile,
    unlockCountByLead,
    sellerUnlocks,
  );
  const now=new Date();
  const stats=monthlyStats(profile.id,store.unlocks,now);
  const matches=allMatches.filter(lead => (!filters.country || values(filters.country).includes(lead.country.toLowerCase())) &&
    (!filters.industry || values(filters.industry).some(value => (lead.product + " " + lead.hs_code).toLowerCase().includes(value))) &&
    (!filters.today || lead.created_at.slice(0,10) === new Date().toISOString().slice(0,10)));
  const credits = await creditsLeft(profile, store.unlocks).catch(() => null);

  return (
    <PageShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl">{profile.role === "buyer" ? "Find sellers" : "Find buyers"}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {profile.role === "seller" ? `Up to ${MAX_UNLOCKS_PER_LEAD} sellers can unlock each buyer need.` : "Post your first need for priority matching. Buyers post free."}
          </p>
        </div>
        <p className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm text-[var(--paper)]">
          {profile.role === "seller" ? `Credits left: ${credits ?? "Unavailable"}` : "Buyer account · Free"}
        </p>
      </div>
      {profile.tier === 0 && (
        <p className="mb-6 rounded-xl border border-[var(--line)] bg-[var(--wash)] px-4 py-3 text-sm">
          Browse masked leads. Verify your business to unlock a lead. <a className="underline" href="/verify">Verify now</a>
        </p>
      )}
      {profile.role==="seller" && <><section aria-label="This month in UTC" className="my-5 grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">
        {[["Unlocks this month",stats.unlocks],["48-hour reply rate",stats.replies],["Credits refunded this month",stats.refunds],["Credits available",credits ?? "Unavailable"]].map(([label,value])=><div key={label}><p className="text-sm">{label}</p><strong>{value}</strong></div>)}</section>
        <MatchAlerts seller={profile.id} leads={allMatches.filter(l=>l.buyer_profile_id && l.computed_score>=70 && now.getTime()-Date.parse(l.created_at)<7*86400000 && !store.unlocks.some(u=>u.seller_id===profile.id && u.lead_id===l.id)).map(l=>({id:l.id,product:l.product}))}/></>}
      <form className="mb-5 flex flex-wrap items-end gap-3">
        <label>Country<input name="country" defaultValue={filters.country} className="block rounded border p-2" /></label>
        <label>Product or HS code<input name="industry" defaultValue={filters.industry} className="block rounded border p-2" /></label>
        <label><input type="checkbox" name="today" defaultChecked={Boolean(filters.today)} /> New today (UTC)</label>
        <button className="rounded-full border px-4 py-2">Apply filters</button>
      </form>
      {matches.length === 0 ? (
        <p className="text-[var(--muted)]">No leads pass the hard filters and score floor.</p>
      ) : (
        <div className="grid gap-4">
          {matches.map((lead) => (
            <LeadCard key={lead.id} lead={lead} history={buyerHistory(lead.buyer_profile_id,store.leads,store.unlocks,now.getTime())} checks={store.verification_checks.filter(c=>c.profile_id===(lead.supplier_profile_id ?? lead.buyer_profile_id) && c.result==="Pass")}/>
          ))}
        </div>
      )}
    </PageShell>
  );
}
