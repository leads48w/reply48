import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./config";
import { getProfileById } from "./store";
import type { Profile } from "./types";

export async function getSessionProfile(): Promise<Profile | null> {
  const jar = await cookies();
  const id = jar.get(SESSION_COOKIE)?.value;
  if (!id) return null;
  return getProfileById(id);
}

export async function requireProfile(): Promise<Profile> {
  const profile = await getSessionProfile();
  if (!profile) {
    throw new Error("Not signed in");
  }
  return profile;
}
