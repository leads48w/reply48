import {ProductPhoto} from "./product-photo";
import Link from "next/link";
import type { MatchedLead, VerificationCheck } from "@/lib/types";

export function LeadCard({ lead, history, checks }: { lead: MatchedLead; history:string; checks:VerificationCheck[] }) {
  return (
    <article
      className="match-card block rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 transition hover:border-[var(--accent)]"
    >
      <ProductPhoto hs={lead.hs_code}/>
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link className="font-medium underline" href={`/leads/${lead.id}`}>{lead.product}</Link>
          <p className="text-sm text-[var(--muted)]">{lead.buyer_company} · contact masked</p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs ${
            lead.match_label === "Strong Match"
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "bg-[var(--wash)] text-[var(--muted)]"
          }`}
        >
          {lead.match_label}
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        <Item label="HS" value={lead.hs_code} />
        {!lead.supplier_profile_id && <Item label="Qty" value={`${lead.quantity} ${lead.unit}`} />}
        <Item label="Country" value={lead.country?.trim() || lead.buyer_country || ""} />
        <Item label={lead.supplier_profile_id ? "Ships to" : "Port"} value={lead.port} />
        <Item label="Terms" value={lead.payment_terms} />
        <Item label="Unlock spots left" value={`${Math.max(0, 3 - lead.unlock_count)} of 3 unlock spots left`} />
        <div className="score-ring" aria-label={`Match score ${lead.computed_score}%`}>{lead.computed_score}%</div>
      </dl>
      {typeof lead.buyer_reply_rate === "number" ? <p className="mt-3 text-sm">Importer replies {Math.round(lead.buyer_reply_rate * 100)}% of unlocks</p> : <p className="mt-3 text-sm">New importer, ops-verified</p>}
      {lead.match_reasons && lead.match_reasons.length > 0 && <p className="mt-3 text-sm">Why this match: {lead.match_reasons.join(" · ")}</p>}
      {!lead.supplier_profile_id && <p className="mt-3 text-sm">{history}</p>}
      <details className="mt-2 text-sm"><summary>{checks.length ? "Verification details" : "Prototype verification details"}</summary>
        {checks.length ? <ul>{checks.map(c=><li key={c.id}>{c.check_name} · {c.result} · {c.created_at.slice(0,10)}</li>)}</ul> : <p>No dated checks are recorded for this demo listing.</p>}
      </details>
      <Link className="card-door primary" href={`/leads/${lead.id}`}>View details</Link>
    </article>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  if (!value?.trim()) return null;
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
