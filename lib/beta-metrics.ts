import {confirmedUnlock} from "./types";
import type { Lead, Unlock } from "./types";

function repliedOnTime(u: Unlock) {
  return Boolean(u.replied_at && Date.parse(u.replied_at) <= Date.parse(u.reply_deadline!));
}

export function buyerHistory(buyer: string | undefined, leads: Lead[], unlocks: Unlock[], now: number) {
  if (!buyer) return "No completed needs yet";
  const completed = leads.filter(l => l.buyer_profile_id === buyer)
    .sort((a,b) => b.created_at.localeCompare(a.created_at))
    .flatMap(l => {
      const metered = unlocks.filter(u => u.lead_id === l.id && confirmedUnlock(u));
      if (!metered.length) return [];
      if (metered.some(repliedOnTime)) return [true];
      const finished = metered.every(u => u.reply_status !== "none" || Date.parse(u.reply_deadline!) <= now);
      return finished ? [false] : [];
    }).slice(0,10);
  if (!completed.length) return "No completed needs yet";
  const percent = Math.round(100 * completed.filter(Boolean).length / completed.length);
  return `Replies in 48h: ${percent}% (last ${completed.length} ${completed.length===1?"need":"needs"})`;
}

export function monthlyStats(seller: string, unlocks: Unlock[], date: Date) {
  const month = date.toISOString().slice(0,7);
  const own = unlocks.filter(u => u.seller_id === seller && confirmedUnlock(u));
  const rows = own.filter(u => u.unlocked_at.startsWith(month));
  const completed = rows.filter(u => u.reply_status !== "none" || Date.parse(u.reply_deadline!) <= date.getTime());
  return { unlocks:rows.length, replies:completed.length ? Math.round(100*completed.filter(repliedOnTime).length/completed.length)+"%" : "No completed windows",
    refunds:own.filter(u=>u.refund_grant_id && u.refunded_at?.startsWith(month)).length };
}
