import {NeedPreview} from "@/components/need-preview";
import {liveNeeds} from "@/lib/catalog";
import {DiscoveryFilters} from "@/components/discovery-filters";
import {filterListings,type Filters} from "@/lib/discovery";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { monthlyStats,buyerHistory } from "@/lib/beta-metrics";
import { MatchAlerts } from "@/components/match-alerts";
import { LeadCard } from "@/components/lead-card";
import { SwipeStack } from "@/components/swipe-stack";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";
import { MAX_UNLOCKS_PER_LEAD } from "@/lib/config";
import { creditsLeft } from "@/lib/credits";
import { matchLeadsForSeller } from "@/lib/matching";
import { getStore } from "@/lib/store";

export const instant = false;
export const metadata: Metadata = { title: "Seller dashboard" };

export default async function SellerDashboardPage({ searchParams }: { searchParams: Promise<Filters> }) {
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
  const filters={...query,hs:query.hs??(profile.experience_level==="trader"?profile.seller_hs_codes.join(","):"")};
  const allMatches = matchLeadsForSeller(
    store.leads,
    profile,
    unlockCountByLead,
    sellerUnlocks,
  );
  const now=new Date();
  const stats=monthlyStats(profile.id,store.unlocks,now);
  const explore=profile.role==="seller"&&!profile.seller_hs_codes.length;
  const replyRateByBuyer: Record<string, number> = {};
  for (const lead of store.leads) {
    const us = store.unlocks.filter(u => u.lead_id === lead.id && u.stripe_meter_event_id);
    if (us.length >= 3) replyRateByBuyer[lead.id] = us.filter(u => u.reply_status === "replied").length / us.length;
  }
  const matches=filterListings(allMatches,filters).map(m => ({ ...m, buyer_reply_rate: replyRateByBuyer[m.id] }));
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
      {profile.role==="seller" && <p className="my-4">{profile.country} · Cross-border matches only · <a className="underline" href="/onboarding">{profile.experience_level==="newbie"?"Export checklist":"Trading preferences"}</a></p>}
      {profile.tier === 0 && (
        <p className="mb-6 rounded-xl border border-[var(--line)] bg-[var(--wash)] px-4 py-3 text-sm">
          {profile.role==="buyer"?"Verify to publish your first need.":"Browse masked leads. Verify your business to unlock a lead."} <a className="underline" href="/verify">Verify now</a>
        </p>
      )}
      {profile.role==="seller" && <><section aria-label="This month in UTC" className="my-5 grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4">
        {[["Unlocks this month",stats.unlocks],["48-hour reply rate",stats.replies],["Credits refunded this month",stats.refunds],["Credits available",credits ?? "Unavailable"]].map(([label,value])=><div key={label}><p className="text-sm">{label}</p><strong>{value}</strong></div>)}</section>
        <MatchAlerts seller={profile.id} leads={allMatches.filter(l=>l.buyer_profile_id && l.computed_score>=70 && now.getTime()-Date.parse(l.created_at)<7*86400000 && !store.unlocks.some(u=>u.seller_id===profile.id && u.lead_id===l.id)).map(l=>({id:l.id,product:l.product}))}/></>}
      {profile.role==="seller"&&!profile.seller_hs_codes.length&&<p className="mb-4"><a className="underline" href="/profile">Pick products for exact matches</a> or explore all open needs below.</p>}
      <DiscoveryFilters query={filters} suppliers={profile.role==="buyer"}/>
      {explore ? <div className="market-grid">{filterListings(liveNeeds(store.leads,now.getTime()),filters).map(l=><NeedPreview key={l.id} lead={l} store={store} profile={profile} now={now.getTime()}/>)}</div> : matches.length === 0 ? (
        <p className="text-[var(--muted)]">No matched listings yet. <a href={profile.role==="buyer"?"/needs?view=suppliers":"/needs"}>Browse all listings</a></p>
      ) : (
        <div className="grid gap-4">
          {matches.length > 0 && <SwipeStack leads={matches} />}
        {matches.map((lead) => (
            <LeadCard key={lead.id} lead={lead} history={buyerHistory(lead.buyer_profile_id,store.leads,store.unlocks,now.getTime())} checks={store.verification_checks.filter(c=>c.profile_id===(lead.supplier_profile_id ?? lead.buyer_profile_id) && c.result==="Pass")}/>
          ))}
        </div>
      )}
    </PageShell>
  );
}
