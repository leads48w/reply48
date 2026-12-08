"use server";

import { redirect } from "next/navigation";
import { afterLogin } from "@/lib/onboarding";
import { requireProfile } from "@/lib/auth";
import { upsertProfile } from "@/lib/store";
import type { Role } from "@/lib/types";

export async function chooseRole(formData: FormData): Promise<void> {
  const profile = await requireProfile();
  if (profile.role) redirect(afterLogin(profile));
  const role = String(formData.get("role")) as Role;
  if (role !== "buyer" && role !== "seller") {
    redirect("/role");
  }

  try {
    await upsertProfile({
    ...profile,
    role, onboarding_pending:true,
    company_name:
      profile.company_name === "New desk"
        ? role === "seller"
          ? "Seller desk"
          : "Buyer desk"
        : profile.company_name,
    verified_status:
      role === "seller" && profile.verified_status === "Unverified"
        ? "Unverified"
        : profile.verified_status,
    });
  } catch {
    redirect("/role?error=1");
  }

  if (role === "seller") redirect("/onboarding");
  redirect("/buyer/post");
}
