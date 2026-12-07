"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { upsertProfile } from "@/lib/store";
import type { Role } from "@/lib/types";

export async function chooseRole(formData: FormData): Promise<void> {
  const profile = await requireProfile();
  if (profile.role) redirect("/seller/dashboard");
  const role = String(formData.get("role")) as Role;
  if (role !== "buyer" && role !== "seller") {
    redirect("/role");
  }

  await upsertProfile({
    ...profile,
    role,onboarding_pending:role==="seller",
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

  if (role === "seller") redirect("/onboarding");
  redirect("/buyer/post");
}
