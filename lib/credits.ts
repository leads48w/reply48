import { STARTING_CREDITS } from "./config";
import type { Unlock } from "./types";

export function creditsLeft(sellerId: string, unlocks: Unlock[]): number {
  const used = unlocks.filter((u) => u.seller_id === sellerId).length;
  return Math.max(0, STARTING_CREDITS - used);
}
