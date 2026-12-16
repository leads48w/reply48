import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import {database} from "@/lib/supabase/admin";
import { getStore } from "@/lib/store";
import { isSupportOps } from "@/lib/support";
import { reviewVerification } from "@/app/actions/profile";
import { PageShell } from "@/components/page-shell";

export default async function OpsPage() {
  const ops = await requireProfile();
  if (!isSupportOps(ops)) redirect("/");
  const store = await getStore();
  const db=database();
  const result=db ? await db.from("profiles").select("id,company_name,country,role,verified_status,tier,registry_id,tax_id,trade_id,entry_details") : null;
  if(result?.error)return <PageShell>Could not load the verification queue. Please retry.</PageShell>;
  const profiles=result?.data ?? store.profiles;
  const queue = profiles.filter(p => p.verified_status === "Manual Review");
  const verified = profiles.filter(p => p.tier === 1);
  return <PageShell>
    <h1 className="font-serif text-3xl">Ops verification queue</h1>
    <p>{queue.length} awaiting review · {verified.length} verified businesses. Confirm registry, tax name match and trade ID with official validators, then approve.</p>
    <p>Signups: {profiles.length} · Live needs: {store.leads.filter(l => l.status === "Open" && l.buyer_profile_id).length} · Unlocks: {store.unlocks.filter(u => u.stripe_meter_event_id).length} · Replied: {store.unlocks.filter(u => u.reply_status === "replied").length} · Refunded: {store.unlocks.filter(u => u.reply_status === "refunded").length}</p>
    {queue.length === 0 && <p>No businesses waiting. New signups that pass format checks land here.</p>}
    {queue.map(p => {
      const checks = store.verification_checks.filter(c => c.profile_id === p.id);
      return <section key={p.id} className="my-6 rounded-2xl border border-[var(--line)] p-5">
        <h2>{p.company_name || "Unnamed"} · {p.role} · {p.country}</h2>
        <p>Registry: {p.registry_id ?? "-"} · Tax: {p.tax_id ?? "-"} · Trade: {p.trade_id ?? "-"}</p>
        <p>Bank name: {p.entry_details?.bankName} · Reference: {p.entry_details?.reference || "None"}</p>
        <ul>{checks.map(c => <li key={c.id}>{c.check_name}: {c.result} - {c.detail}</li>)}</ul>
        <form action={reviewVerification} className="mt-3 flex gap-3">
          <input type="hidden" name="profile" value={p.id} />
          <label><input type="checkbox" name="confirmed" required/> I confirmed the registry, tax status, trade ID, bank name and operator authority.</label>
          <button className="primary" name="decision" value="approve">Approve Tier 1</button>
          <button formNoValidate name="decision" value="reject">Send back for fixes</button>
        </form>
      </section>;
    })}
  </PageShell>;
}
