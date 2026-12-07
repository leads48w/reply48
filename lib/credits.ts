import { availableLots, walletLots } from "./ledger";
import type { Profile, Unlock } from "./types";

export async function creditsLeft(profile: Profile, _unlocks?: Unlock[]) {
  void _unlocks;
  return availableLots(await walletLots(profile),profile.id).reduce((total,lot)=>total+lot.credits_remaining,0);
}
