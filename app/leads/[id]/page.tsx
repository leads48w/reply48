import {confirmedUnlock} from "@/lib/types";
import { isApproved } from "@/lib/types";
import Link from "next/link";
import { creditsLeft } from "@/lib/credits";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { UnlockButton } from "@/components/unlock-button";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";
import { MAX_UNLOCKS_PER_LEAD } from "@/lib/config";
import { maskEmail, maskPhone } from "@/lib/mask";
import { matchLabel, passesHardFilters, scoreLead } from "@/lib/matching";
import { getStore } from "@/lib/store";

export const instant = false;
export const metadata: Metadata = { title: "Lead" };

export default async function LeadDetailPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ refund?: string }>;
}) {
  const { id } = await params;
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?required=1&next="+encodeURIComponent("/leads/"+id));
  if (!profile.role) redirect("/role");

  const store = await getStore();
  const lead = store.leads.find((l) => l.id === id);
  if (!lead) notFound();

  const unlocksForLead = store.unlocks.filter((u) => u.lead_id === id);
  const myUnlock = unlocksForLead.find((u) => u.seller_id === profile.id);
  const unlocked = confirmedUnlock(myUnlock);
  const contact = store.contacts.find((c) => c.lead_id === id);

  const sellerUnlocks = store.unlocks.filter((u) => u.seller_id === profile.id).length;
  const computed = scoreLead(lead, profile, sellerUnlocks);
  const label = matchLabel(computed);
  const tier0 = !isApproved(profile);
  const capped = !myUnlock && unlocksForLead.length >= MAX_UNLOCKS_PER_LEAD;
  const visible = passesHardFilters(lead, profile) && label;

  if (!myUnlock && lead.status!=="Open") notFound();
  const balance = profile.role === 'seller' && visible && !unlocked && !tier0 && !capped ? await creditsLeft(profile, store.unlocks).catch(() => null) : null;
  await searchParams;

  return (
    <PageShell>
      <p className="text-sm text-[var(--muted)]">{lead.buyer_company}</p>
      <h1 className="mt-1 font-serif text-3xl">{lead.product}</h1>
      {visible && (
        <p className="mt-2 text-sm">
          {label} · score {computed}
        </p>
      )}

      {profile.role==="seller" && !lead.supplier_profile_id && !myUnlock && !visible && !capped && <p role="status">{lead.country===profile.country?"Only cross-border leads can be unlocked.":"This need is outside your shipping, product, quantity or payment preferences, or the importer does not accept your country."} <Link className="underline" href="/seller/dashboard">Find another lead</Link></p>}
      {profile.role === "seller" && visible && <section className="mt-4"><h2>Why this need matches</h2><ul><li>Exact catalog HS code {lead.hs_code}</li><li>{lead.country} is a shipping destination you serve.</li><li>{lead.payment_terms} is one of your accepted terms.</li></ul></section>}
      <dl className="mt-6 grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 sm:grid-cols-2">
        <Row label="HS code" value={lead.hs_code} />
        {!lead.supplier_profile_id && <Row label="Quantity" value={`${lead.quantity} ${lead.unit}`} />}
        <Row label="Country" value={lead.country} />
        <Row label={lead.supplier_profile_id ? "Ships to" : "Port"} value={lead.port} />
        {lead.incoterm&&<Row label="Incoterm" value={lead.incoterm}/>}
        <Row label="Payment terms" value={lead.payment_terms} />
        <Row label="Supplier country allowed" value={lead.supplier_country_allowed} />
        <Row label="Status" value={lead.status} />
        <Row
          label="Contact"
          value={
            unlocked && contact
              ? `${contact.desk_label} · ${contact.email} · ${contact.phone}`
              : contact
                ? `${contact.desk_label} · ${maskEmail(contact.email)} · ${maskPhone(contact.phone)}`
                : "masked"
          }
        />
      </dl>

      <p className="mt-4 text-sm text-[var(--muted)]">
        Cap: max {MAX_UNLOCKS_PER_LEAD} sellers can unlock one lead. Unlocks used:{" "}
        {unlocksForLead.length}.
      </p>

      {profile.role === 'seller' && visible && !unlocked && !tier0 && !capped && (
        myUnlock ? <UnlockButton leadId={id} disabled={false} /> :
        balance === null ? <p>Credit balance unavailable. Refresh to try again.</p> :
        balance < 1 ? <Link className="mt-4 underline" href="/wallet">Buy credits to unlock this contact</Link> :
        <details className="mt-5 rounded-xl border p-4">
          <summary className="unlock-action">Unlock for 1 credit</summary>
          <p className="mt-3">Confirm unlock of {lead.buyer_company} in {lead.country}.</p>
          <p>Match score {computed}% · {MAX_UNLOCKS_PER_LEAD - unlocksForLead.length} spots left</p>
          <p>Credit returns if the buyer does not reply in 48 hours, or if the contact is invalid.</p>
          <p>Balance after unlock: {balance - 1} credits</p>
          <UnlockButton leadId={id} disabled={false} />
          <Link className="underline" href="/seller/dashboard">Cancel</Link>
        </details>
      )}

      {profile.role === 'seller' && tier0 && !unlocked && (
        <p className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--wash)] px-4 py-3 text-sm">
          Tier 1 verification needed at first unlock. <Link href="/verify">Verify now</Link>
        </p>
      )}

      {capped && (
        <p className="mt-3 text-sm text-red-800">This lead has reached the unlock cap.</p>
      )}

      {profile.role==="buyer"&&lead.buyer_profile_id===profile.id&&<Link className="primary my-4" href={"/buyer/brief/"+lead.id}>Optional sourcing brief</Link>}
      {profile.role === "buyer" && <Link className="underline" href="/buyer/post">Post your need for free</Link>}
      {unlocked && myUnlock && (
        <div className="mt-8 space-y-4">
          <p className="text-sm text-[var(--accent)]">Unlocked. Synthetic contact is visible.</p>
          <p>{myUnlock.state}</p><Link className="underline" href={`/chat/${myUnlock.id}`}>Open chat</Link> · <Link className="underline" href={`/support?lead=${id}&topic=invalid`}>Report invalid contact</Link>
        </div>
      )}
    </PageShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}
