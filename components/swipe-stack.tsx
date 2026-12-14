"use client";
import { useState } from "react";
import Link from "next/link";
import type { MatchedLead } from "@/lib/types";
import { ProductPhoto } from "./product-photo";

export function SwipeStack({ leads }: { leads: MatchedLead[] }) {
  const [index, setIndex] = useState(0);
  const [skipped, setSkipped] = useState<string[]>([]);
  const visible = leads.filter(l => !skipped.includes(l.id));
  if (!visible.length) return <section className="my-6 rounded-2xl border border-[var(--line)] p-5"><h2>All caught up</h2><p>You have seen every match. New verified needs appear here as importers post them.</p>{skipped.length>0&&<button className="primary mt-3" onClick={()=>{setSkipped([]);setIndex(0)}}>Review skipped</button>}</section>;
  const lead = visible[Math.min(index, visible.length - 1)];
  const rate = lead.buyer_reply_rate;
  return <section className="my-6 rounded-2xl border border-[var(--line)] p-5">
    <p>{Math.min(index + 1, visible.length)} of {visible.length} matches</p>
    <ProductPhoto hs={lead.hs_code} />
    <h2 className="font-serif text-2xl">{lead.product}</h2>
    <p>{[lead.buyer_company, lead.country?.trim() || lead.buyer_country, `${lead.quantity} ${lead.unit}`, lead.payment_terms].filter(value => value?.trim()).join(" · ")}</p>
    <p>Match {lead.computed_score}% · {lead.match_label}{typeof rate === "number" ? ` · Importer replies ${Math.round(rate * 100)}% of unlocks` : " · New importer, ops-verified"}</p>
    {lead.match_reasons && <p>Why this match: {lead.match_reasons.join(" · ")}</p>}
    <div className="mt-4 flex gap-3">
      <Link className="primary" href={`/leads/${lead.id}`}>Interested</Link>
      <button onClick={() => { setSkipped(s => [...s, lead.id]); }}>Skip</button>
    </div>
  </section>;
}
