"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { issueWelcome } from "@/lib/welcome";
import { upsertProfile } from "@/lib/store";

function field(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim().slice(0, 300);
}

export async function verifyBusiness(form: FormData) {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");

  const company = field(form, "company");
  const country = field(form, "country");
  const buyerValid = Boolean(company && country &&
    /^[\w.+-]+@demo\.test$/i.test(field(form, "business_email")) &&
    /\.(pdf|png|jpe?g)$/i.test(field(form, "licence")));
  const catalog = field(form, "catalog").split(",").map(code => code.trim());
  const sellerValid = Boolean(company && country && catalog.every(code => /^\d{4,6}$/.test(code)) &&
    /^[A-Z]{5}\d{4}[A-Z]$/.test(field(form, "pan").toUpperCase()) &&
    /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(field(form, "gstin").toUpperCase()) &&
    /^[A-Z0-9]{10}$/.test(field(form, "iec").toUpperCase()) &&
    /^\d{9,18}$/.test(field(form, "bank_account")) &&
    /^[A-Z]{4}0[A-Z0-9]{6}$/.test(field(form, "ifsc").toUpperCase()));

  const saved = await upsertProfile({
    ...profile, company_name: company || profile.company_name,
    country: country || profile.country,
    seller_hs_codes: profile.role === "seller" && sellerValid ? catalog : profile.seller_hs_codes,
    verified_status: profile.role === "buyer"
      ? buyerValid ? "Verified" : "Needs fix"
      : sellerValid ? "Tier 1 Verified" : "Tier 0 Explore",
  });
  if (sellerValid && saved.role === "seller") {
    try { await issueWelcome(saved); } catch { redirect("/wallet?checkout=welcome-pending"); }
  }
  if (profile.role === "buyer" ? buyerValid : sellerValid) redirect("/seller/dashboard");
  redirect("/verify?checked=1");
}

export async function savePreferences(form: FormData) {
  const profile = await requireProfile();
  if (profile.role !== "seller") redirect("/profile");
  const list = (name: string) => [...new Set(field(form, name).split(",").map((value) => value.trim()).filter(Boolean))];
  await upsertProfile({
    ...profile,
    seller_hs_codes: list("hs_codes").filter((code) => /^\d{4,6}$/.test(code)),
    ship_countries: list("countries"),
    accepted_terms: list("terms").map((term) => term.toUpperCase()).filter((term) => ["TT", "LC"].includes(term)),
  });
  redirect("/profile");
}
