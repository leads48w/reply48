"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { setSession } from "@/lib/auth";
import { DEMO_OTP, SESSION_COOKIE } from "@/lib/config";
import { getProfileByEmail, upsertProfile } from "@/lib/store";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

function demoEmail(email: string) {
  return /^[a-z0-9._+-]+@demo\.test$/.test(email);
}

function allowedOtpEmail(email: string) {
  return process.env.OTP_TEST_INBOX?.toLowerCase() === email && supabaseConfigured();
}

function readEmail(formData: FormData) {
  return String(formData.get("email") ?? "").trim().toLowerCase();
}

export async function sendOtp(formData: FormData): Promise<{ ok: true } | { error: string }> {
  const email = readEmail(formData);
  if (demoEmail(email)) return { ok: true };
  if (!allowedOtpEmail(email)) return { error: "Use a synthetic demo email or the configured test inbox." };
  const { error } = await createSupabaseServer()!.auth.signInWithOtp({ email });
  return error ? { error: "Could not send the test email." } : { ok: true };
}

export async function verifyOtp(formData: FormData): Promise<{ error: string } | void> {
  const email = readEmail(formData);
  const token = String(formData.get("token") ?? "").trim();
  if (demoEmail(email)) {
    if (token !== DEMO_OTP) return { error: "That demo code is invalid." };
  } else {
    if (!allowedOtpEmail(email)) return { error: "Use the configured test inbox." };
    const { error } = await createSupabaseServer()!.auth.verifyOtp({ email, token, type: "email" });
    if (error) return { error: "That code is invalid or expired." };
  }

  const profileEmail = demoEmail(email) ? email : "otp-buyer@demo.test";
  const profile = await getProfileByEmail(profileEmail) ?? await upsertProfile({
    id: crypto.randomUUID(),
    email: profileEmail,
    role: null,
    company_name: "New desk",
    country: "India",
    verified_status: "Unverified",
    seller_hs_codes: [],
    ship_countries: [],
    accepted_terms: [],
  });

  await setSession(profile.id);
  if (!profile.role) redirect("/role");
  redirect(profile.role === "seller" ? "/seller/dashboard" : "/buyer/post");
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/");
}
