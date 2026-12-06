import { mkdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";
import { database } from "./supabase/admin";
import { createSeedStore } from "./seed";
import type {
  DemoStore,
  Lead,
  Profile,
} from "./types";

const STORE_PATH = process.env.VERCEL ? "/tmp/demo-store.json" : path.join(process.cwd(), "data", "demo-store.json");

let writeQueue: Promise<void> = Promise.resolve();

async function readStore(): Promise<DemoStore> {
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    return JSON.parse(raw) as DemoStore;
  } catch {
    return createSeedStore();
  }
}

async function persist(store: DemoStore): Promise<void> {
  try {
    await mkdir(path.dirname(STORE_PATH), { recursive: true });
    const temporary = `${STORE_PATH}.tmp`;
    await writeFile(temporary, JSON.stringify(store, null, 2), "utf8");
    await rename(temporary, STORE_PATH);
  } catch (error) {
    console.error("Demo store write failed", error);
  }
}

async function mutate<T>(fn: (store: DemoStore) => T): Promise<T> {
  let result!: T;
  const write = writeQueue.then(async () => {
    const store = await readStore();
    result = fn(store);
    await persist(store);
  });
  writeQueue = write.catch(() => {});
  await write;
  return result;
}

export async function getStore(): Promise<DemoStore> {
  const db = database();
  if (!db) {
    const store = await readStore();
    for (const seller of store.profiles.filter(profile => profile.role === "seller" && profile.verified_status === "Tier 1 Verified")) {
      store.leads.push({
        id: seller.id, supplier_profile_id: seller.id, buyer_company: seller.company_name,
        product: "Supplier catalog", hs_code: seller.seller_hs_codes.join(", "),
        country: seller.country, port: seller.ship_countries.join(", "), quantity: 0, unit: "",
        payment_terms: seller.accepted_terms.join(", "), supplier_country_allowed: seller.country,
        match_score: 0, status: "open", created_at: "2026-12-03T00:00:00Z",
      });
    }
    return store;
  }
  const [leads, unlocks, contacts] = await Promise.all([
    db.from("leads").select("*").order("created_at", { ascending: false }),
    db.from("unlocks").select("*"),
    db.from("contacts").select("*"),
  ]);
  for (const result of [leads, unlocks, contacts]) {
    if (result.error) throw new Error(result.error.message);
  }
  return {
    profiles: [],
    leads: leads.data!, unlocks: unlocks.data!, contacts: contacts.data!,
  };
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const db = database();
  if (db) {
    const { data, error } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }
  const store = await readStore();
  return store.profiles.find((p) => p.id === id) ?? null;
}

export async function getProfileByEmail(email: string): Promise<Profile | null> {
  const db = database();
  if (db) {
    const { data, error } = await db.from("profiles").select("*").eq("email", email.toLowerCase()).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }
  const store = await readStore();
  return store.profiles.find((p) => p.email === email.toLowerCase()) ?? null;
}

export async function upsertProfile(profile: Profile): Promise<Profile> {
  const db = database();
  if (db) {
    const { data, error } = await db.from("profiles").upsert({
      id: profile.id, email: profile.email, role: profile.role,
      company_name: profile.company_name, country: profile.country,
      verified_status: profile.verified_status, seller_hs_codes: profile.seller_hs_codes,
      ship_countries: profile.ship_countries, accepted_terms: profile.accepted_terms,
    }).select().single();
    if (error) throw new Error(error.message);
    return data;
  }
  return mutate((store) => {
    const idx = store.profiles.findIndex((p) => p.id === profile.id);
    if (idx >= 0) store.profiles[idx] = profile;
    else store.profiles.push(profile);
    return profile;
  });
}

export async function insertLead(lead: Lead): Promise<Lead> {
  const db = database();
  if (db) {
    const { error } = await db.rpc("post_verified_need", { need: lead });
    if (error) throw new Error(error.message);
    return lead;
  }
  return mutate((store) => {
    lead.first_need = !store.leads.some(item => item.buyer_profile_id === lead.buyer_profile_id);
    store.leads.unshift(lead);
    store.contacts.push({
      lead_id: lead.id,
      desk_label: `${lead.buyer_company} desk`,
      email: `buyer-${lead.id.slice(-2)}@demo.test`,
      phone: "+00 111 000 0099",
    });
    return lead;
  });
}
