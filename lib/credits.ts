import { grantedCredits } from "./stripe";
import type { Profile, Unlock } from "./types";

export async function creditsLeft(profile: Profile, unlocks: Unlock[]): Promise<number> {
  const used = unlocks.filter((u) => u.seller_id === profile.id).length;
  return Math.max(0, await grantedCredits(profile, unlocks) - used);
}
