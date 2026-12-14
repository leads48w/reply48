import { connection } from "next/server";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./config";
import { getProfileById } from "./store";

const sessionAge = 7 * 24 * 60 * 60;
const localSecret = randomBytes(32).toString("hex");

function sign(value: string) {
  const secret = process.env.SESSION_SECRET;
  if ((!secret || secret.length < 32) && process.env.VERCEL) {
    throw new Error("Configure SESSION_SECRET with at least 32 characters.");
  }
  return createHmac("sha256", secret || localSecret).update(value).digest("hex");
}

export async function setSession(id: string) {
  const jar = await cookies();
  const value = `${id}.${Math.floor(Date.now() / 1000) + sessionAge}`;
  jar.set(SESSION_COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true, secure: Boolean(process.env.VERCEL), sameSite: "lax",
    path: "/", maxAge: sessionAge,
  });
}

export async function getSessionProfile() {
  const jar = await cookies();
  if (process.env.VERCEL && (process.env.SESSION_SECRET?.length ?? 0) < 32) return null;
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  // Check the expiry against the request time, including during route prefetch.
  await connection();
  const [id, expiry, signature, extra] = token.split(".");
  if (extra || !id || !expiry || !signature || !/^\d+$/.test(expiry) ||
      Number(expiry) <= Date.now() / 1000 || !/^[a-f0-9]{64}$/.test(signature)) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(sign(`${id}.${expiry}`)))) return null;
  return getProfileById(id).catch(() => null);
}

export async function requireProfile() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login?required=1");
  return profile;
}
