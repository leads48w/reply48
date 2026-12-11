"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import {SEED_PROFILE_IDS} from "@/lib/seed";
import { requireProfile } from "@/lib/auth";
import { issueWelcome } from "@/lib/welcome";
import { database } from "@/lib/supabase/admin";
import { checkBusiness } from "@/lib/verification";
import { mutate,upsertProfile } from "@/lib/store";

function field(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim().slice(0, 300);
}

export async function verifyBusiness(form: FormData) {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");

  if(profile.id===SEED_PROFILE_IDS.sellerTier0 || profile.tier===1)redirect("/verify");
  const evaluated=checkBusiness(profile,form);
  try {
  const db=database();
  if(db){
    const result=await db.from("verification_checks").upsert(evaluated.checks,{onConflict:"profile_id,check_name"});
    if(result.error) redirect("/verify?error=save");
    await upsertProfile(evaluated.profile);
  } else await mutate(store=>{
    store.profiles=store.profiles.map(p=>p.id===profile.id?evaluated.profile:p);
    store.verification_checks=store.verification_checks.filter(c=>c.profile_id!==profile.id).concat(evaluated.checks);
  });
  } catch(error){unstable_rethrow(error);redirect("/verify?error=save");}
  if(evaluated.passed && profile.role==="seller") {
    try {await issueWelcome(evaluated.profile);} catch {redirect("/wallet?checkout=welcome-pending");}
  }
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
