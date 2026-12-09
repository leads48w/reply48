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

export function sellerCreditActivity(seller: string, unlocks: Unlock[]) {
  const history = unlocks.filter(unlock => unlock.seller_id === seller)
    .sort((first, second) => second.unlocked_at.localeCompare(first.unlocked_at));
  const used = history.filter(confirmedUnlock);
  const refunds = used.filter(unlock => Boolean(unlock.refund_grant_id) ||
    (unlock.demo_credit && unlock.reply_status === "refunded"));
  return { history, used, refunds };
}

export function monthlyStats(seller: string, unlocks: Unlock[], date: Date) {
  const month = date.toISOString().slice(0,7);
  const activity = sellerCreditActivity(seller, unlocks);
  const rows = activity.used.filter(unlock => unlock.unlocked_at.startsWith(month));
  const completed = rows.filter(unlock => unlock.reply_status !== "none" || Date.parse(unlock.reply_deadline!) <= date.getTime());
  return {
    unlocks: rows.length,
    replies: completed.length ? Math.round(100 * completed.filter(repliedOnTime).length / completed.length)+"%" : "No completed windows",
    refunds: activity.refunds.filter(unlock => unlock.refunded_at?.startsWith(month)).length,
  };
}
