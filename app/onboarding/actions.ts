"use server";
import {redirect} from "next/navigation";
import {requireProfile} from "@/lib/auth";
import {upsertProfile} from "@/lib/store";
import {buyerCountries} from "@/lib/entry";
import {steps} from "@/lib/onboarding";

export async function chooseExperience(form: FormData) {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");
  const level = form.get("level");
  if (level !== "newbie" && level !== "trader") redirect("/onboarding");
  const buyer = profile.role === "buyer";
  try {
    await upsertProfile({...profile, experience_level: level, onboarding_pending: !buyer});
  } catch {
    redirect("/onboarding?change=1&error=save");
  }
  redirect(buyer ? "/buyer/post" : "/onboarding");
}

export async function savePath(form: FormData) {
  const profile = await requireProfile();
  if (!profile.role) redirect("/role");
  if (profile.role === "buyer") redirect("/buyer/post");
  const finished = form.get("finish") === "yes";
  let updates;
  if (profile.experience_level === "newbie") {
    const checked = new Set(form.getAll("done"));
    updates = {checklist: (profile.country==="India"?Object.keys(steps):["registry","tax","trade","authority","Bank"]).filter(key => checked.has(key)), onboarding_pending: !finished};
  } else if (profile.experience_level === "trader") {
    const list = (key: string) => String(form.get(key) ?? "").split(",").map(item => item.trim()).filter(Boolean);
    const hs = list("hs"), countries = list("countries"), terms = list("terms").map(t => t.toUpperCase());
    const volume = String(form.get("volume") ?? "").trim().slice(0,100);
    if (!volume || !countries.length || !countries.every(c=>buyerCountries.includes(c)) || !hs.length || !hs.every(c => /^\d{4,6}$/.test(c)) ||
        !terms.length || !terms.every(t => ["TT","LC","DP","DA"].includes(t))) redirect("/onboarding?error=1");
    updates = {seller_hs_codes:hs, ship_countries:countries, accepted_terms:terms, monthly_volume:volume, onboarding_pending:false};
  } else redirect("/onboarding");
  try {
    await upsertProfile({...profile,...updates});
  } catch {
    redirect("/onboarding?error=save");
  }
  redirect(finished ? "/seller/dashboard" : "/onboarding");
}
