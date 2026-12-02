"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_OTP, SESSION_COOKIE } from "@/lib/config";
import {
  consumePendingOtp,
  getProfileByEmail,
  setPendingOtp,
  upsertProfile,
} from "@/lib/store";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import type { Profile } from "@/lib/types";

function isDemoEmail(email: string): boolean {
  return email.toLowerCase().endsWith("@demo.test");
}

export async function sendOtp(formData: FormData): Promise<{ ok: true } | { error: string }> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!email || !email.includes("@")) {
    return { error: "Enter a synthetic demo email." };
  }

  if (isDemoEmail(email) || !supabaseConfigured()) {
    await setPendingOtp(email, DEMO_OTP);
    return { ok: true };
  }

  const supabase = createSupabaseServer();
  if (!supabase) return { error: "Auth is not configured." };
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) return { error: error.message };
  await setPendingOtp(email, DEMO_OTP);
  return { ok: true };
}

export async function verifyOtp(formData: FormData): Promise<{ error: string } | void> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const token = String(formData.get("token") ?? "").trim();

  const pending = await consumePendingOtp(email);
  const demoOk = token === DEMO_OTP || (pending && token === pending);

  if (!demoOk && supabaseConfigured() && !isDemoEmail(email)) {
    const supabase = createSupabaseServer();
    if (!supabase) return { error: "Auth is not configured." };
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) return { error: error.message };
  } else if (!demoOk) {
    return { error: "That code is not valid." };
  }

  let profile = await getProfileByEmail(email);
  if (!profile) {
    profile = await upsertProfile({
      id: crypto.randomUUID(),
      email,
      role: null,
      company_name: "New desk",
      country: "India",
      verified_status: "Unverified",
      seller_hs_codes: [],
      ship_countries: [],
      accepted_terms: [],
    } satisfies Profile);
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  if (!profile.role) redirect("/role");
  if (profile.role === "seller") redirect("/seller/dashboard");
  redirect("/buyer/post");
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/");
}
