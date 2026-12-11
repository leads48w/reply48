"use server";

import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import {destination} from "@/lib/entry";
import {afterLogin} from "@/lib/onboarding";
import { setSession } from "@/lib/auth";
import { DEMO_OTP, SESSION_COOKIE } from "@/lib/config";
import { getProfileByEmail, upsertProfile } from "@/lib/store";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

function demoEmail(email: string) {
  return /^[a-z0-9._+-]+@demo\.test$/.test(email);
}

function allowedOtpEmail(email: string) {
  return email.length<=254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && !email.endsWith(".invalid") && supabaseConfigured();
}

function readEmail(formData: FormData) {
  return String(formData.get("email") ?? "").trim().toLowerCase();
}

export async function sendOtp(formData: FormData): Promise<{ ok: true } | { error: string }> {
  try {
    const email = readEmail(formData);
    if (demoEmail(email)) return { ok: true };
    if (!allowedOtpEmail(email)) return { error: "Email login is unavailable here. Try a demo desk." };
    const { error } = await createSupabaseServer()!.auth.signInWithOtp({ email });
    return error ? { error: "Email delivery failed. Wait a minute or try the instant demo." } : { ok: true };
  } catch (error) {
    unstable_rethrow(error);
    return { error: "The code could not be sent. Please retry." };
  }
}

export async function verifyOtp(formData: FormData): Promise<{ error: string } | void> {
  try {
    const email = readEmail(formData);
    const token = String(formData.get("token") ?? "").trim();
    let authId: string | undefined;
    if (demoEmail(email)) {
      if (token !== DEMO_OTP) return { error: "That demo code is invalid." };
    } else {
      if (!allowedOtpEmail(email)) return { error: "Check your email address and try again." };
      const { data, error } = await createSupabaseServer()!.auth.verifyOtp({ email, token, type: "email" });
      if (error || !data.user) return { error: "That code is invalid or expired." };
      authId = data.user.id;
    }

    const profileEmail = authId ? `account-${authId}@auth.invalid` : email;
    const profile = await getProfileByEmail(profileEmail) ?? await upsertProfile({
      id: authId ?? crypto.randomUUID(),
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
    const next=destination(formData.get("next"));
    if (!profile.role) redirect("/login"+(next?"?next="+encodeURIComponent(next):""));
    redirect(next||afterLogin(profile));
  } catch (error) {
    unstable_rethrow(error);
    return { error: "Could not start your session. Please retry or contact support." };
  }
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/");
}
