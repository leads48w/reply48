import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { isSupportOps } from "@/lib/support";
import { reviewVerification } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";

export default async function OpsPage() {
  const ops = await requireProfile();
  if (!isSupportOps(ops)) redirect("/");
  const store = await getStore();
  const queue = store.profiles.filter(p => p.verified_status === "Manual Review");
  const verified = store.profiles.filter(p => p.tier === 1);
  return <PageShell>
    <h1 className="font-serif text-3xl">Ops verification queue</h1>
    <p>{queue.length} awaiting review · {verified.length} verified businesses. Confirm registry, tax name match and trade ID with official validators, then approve.</p>
    <p>Signups: {store.profiles.length} · Live needs: {store.leads.filter(l => l.status === "Open" && l.buyer_profile_id).length} · Unlocks: {store.unlocks.filter(u => u.stripe_meter_event_id).length} · Replied: {store.unlocks.filter(u => u.reply_status === "replied").length} · Refunded: {store.unlocks.filter(u => u.reply_status === "refunded").length}</p>
    {queue.length === 0 && <p>No businesses waiting. New signups that pass format checks land here.</p>}
    {queue.map(p => {
      const checks = store.verification_checks.filter(c => c.profile_id === p.id);
      return <section key={p.id} className="my-6 rounded-2xl border border-[var(--line)] p-5">
        <h2>{p.company_name || "Unnamed"} · {p.role} · {p.country}</h2>
        <p>Registry: {p.registry_id ?? "-"} · Tax: {p.tax_id ?? "-"} · Trade: {p.trade_id ?? "-"}</p>
        <ul>{checks.map(c => <li key={c.id}>{c.check_name}: {c.result} - {c.detail}</li>)}</ul>
        <form action={reviewVerification} className="mt-3 flex gap-3">
          <input type="hidden" name="profile" value={p.id} />
          <button className="primary" name="decision" value="approve">Approve Tier 1</button>
          <button name="decision" value="reject">Send back for fixes</button>
        </form>
      </section>;
    })}
  </PageShell>;
}
