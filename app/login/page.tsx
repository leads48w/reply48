import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { PageShell } from "@/components/page-shell";
import { getSessionProfile } from "@/lib/auth";

export const instant = false;
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  const profile = await getSessionProfile();
  if (profile?.role === "seller") redirect("/seller/dashboard");
  if (profile?.role === "buyer") redirect("/buyer/post");
  if (profile) redirect("/role");

  return (
    <PageShell>
      <h1 className="mb-6 font-serif text-3xl">Login</h1>
      <LoginForm />
    </PageShell>
  );
}
