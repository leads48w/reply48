import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { mutate } from "./store";

// Hourly fixed-window limiter. Buckets live in the demo store so limits hold
// across serverless instances only per instance; swap for a Supabase RPC
// counter before scale. Returns true when the action may proceed.
export async function takeAction(action: string, limit: number, subject?: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  const hour = Math.floor(Date.now() / 3600000);
  const key = createHash("sha256").update(`${action}:${subject ?? ip}:${hour}`).digest("hex");
  return mutate(store => {
    const counts = (store as { action_counts?: Record<string, number> }).action_counts ??= {};
    const n = counts[key] ?? 0;
    if (n >= limit) return false;
    counts[key] = n + 1;
    return true;
  });
}
