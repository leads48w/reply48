import {creditsLeft} from "@/lib/credits";
import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { signOut } from "@/app/actions/auth";
import type { Profile } from "@/lib/types";

export async function Header({ profile }: { profile: Profile | null }) {
  const balance=profile?.role==="seller"?await creditsLeft(profile).catch(()=>null):null;
  return (
    <header className="border-b border-[var(--line)] bg-[var(--paper)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="font-serif text-xl tracking-tight text-[var(--ink)]">
          {APP_NAME}
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-3 text-sm">
          {profile ? (
            <>
              {profile.role && (
                <Link className="text-[var(--muted)] hover:text-[var(--ink)]" href="/seller/dashboard">
                  Matches
                </Link>
              )}
              {profile.role === "buyer" && (
                <Link className="text-[var(--muted)] hover:text-[var(--ink)]" href="/buyer/post">
                  Post a Need
                </Link>
              )}
              {profile.role && <Link href="/my-leads">My leads</Link>}
              {profile.role === "seller" && <Link href="/wallet">Wallet · {balance??"Unavailable"} credits</Link>}
              {profile.role && <Link href="/verify">Verify</Link>}
              <Link href="/profile">Profile</Link>
              <span className="hidden text-[var(--muted)] sm:inline">
                {profile.role} · Tier {profile.tier??0} · {profile.company_name}
              </span>
              <form action={signOut}>
                <button type="submit" className="rounded-full border border-[var(--line)] px-3 py-1 text-[var(--ink)]">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-[var(--ink)] px-4 py-1.5 text-[var(--paper)]"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
