import Link from "next/link";
import type { MatchedLead } from "@/lib/types";

export function LeadCard({ lead }: { lead: MatchedLead }) {
  return (
    <Link
      href={`/leads/${lead.id}`}
      className="block rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 transition hover:border-[var(--accent)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{lead.product}</p>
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
        <Item label="Country" value={lead.country} />
        <Item label={lead.supplier_profile_id ? "Ships to" : "Port"} value={lead.port} />
        <Item label="Terms" value={lead.payment_terms} />
        <Item label="Unlock spots left" value={`${Math.max(0, 3 - lead.unlock_count)} of 3 unlock spots left`} />
        <Item label="Score" value={`${lead.computed_score}%`} />
      </dl>
    </Link>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
