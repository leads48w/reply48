"use server";

import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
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
  try {
    const email = readEmail(formData);
    if (demoEmail(email)) return { ok: true };
    if (!allowedOtpEmail(email)) return { error: "Use a synthetic demo email or the configured test inbox." };
    const { error } = await createSupabaseServer()!.auth.signInWithOtp({ email });
    return error ? { error: "Could not send the test email." } : { ok: true };
  } catch (error) {
    unstable_rethrow(error);
    return { error: "The code could not be sent. Please retry." };
  }
}

export async function verifyOtp(formData: FormData): Promise<{ error: string } | void> {
  try {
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
    redirect(profile.role === "buyer" ? "/buyer/post" : "/seller/dashboard");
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

export async function passwordAccount(form: FormData): Promise<{ message: string }> {
  try {
    const email = readEmail(form);
    const password = String(form.get("password") ?? "");
    const role = form.get("role");
    const client = createSupabaseServer();
    if (!client || !allowedOtpEmail(email)) return { message: "Use the configured test work inbox for this prototype, or choose a demo account below." };
    if (form.get("mode") === "confirm") {
      const token = String(form.get("token") ?? "").trim();
      const { error } = await client.auth.verifyOtp({ email, token, type: "email" });
      return { message: error ? "That confirmation code is invalid or expired." : "Email confirmed. Sign in with your password." };
    }
    if (form.get("mode") === "signup") {
      if (role !== "seller" && role !== "buyer") return { message: "Select Buyer or Seller." };
      if (password.length < 8) return { message: "Use at least 8 characters for your password." };
      const { error } = await client.auth.signUp({ email, password, options: { data: { role } } });
      if (error) return { message: "Sign-up could not be completed. If you already have an account, sign in." };
      return { message: "Confirm your work email, then sign in with your password." };
    }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data.user.email_confirmed_at) return { message: "Check your email confirmation and sign-in details." };
    const user = data.user;
    const alias = `account-${user.id}@auth.invalid`;
    let profile = await getProfileByEmail(alias);
    if (!profile) {
      const selected = user.user_metadata.role;
      profile = await upsertProfile({
        id: user.id, email: alias, role: selected === "seller" || selected === "buyer" ? selected : null,
        company_name: "New desk", country: "India", verified_status: "Unverified", tier: 0,
        seller_hs_codes: [], ship_countries: [], accepted_terms: [],
      });
    }
    await setSession(profile.id);
    if (!profile.role) redirect("/role");
    if (profile.company_name === "New desk") redirect("/verify");
    redirect(profile.role === "buyer" ? "/buyer/post" : "/seller/dashboard");
  } catch (error) {
    unstable_rethrow(error);
    return { message: "Account access is unavailable. Please retry or use a demo desk." };
  }
}
