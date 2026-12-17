import { mkdir, readFile, rename, writeFile } from "fs/promises";
import { leadRecord, profileRecord, storeRecords } from "./records";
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
    const stored:DemoStore=JSON.parse(raw);
    const demo=createSeedStore();
    for(const p of demo.profiles) if(p.id.startsWith("demo-")&&!stored.profiles.some(x=>x.id===p.id)) stored.profiles.push(p);
    for(const need of demo.leads){
      const existing=stored.leads.find(l=>l.id===need.id);
      if(existing && existing.supplier_country_allowed==="India")existing.supplier_country_allowed=need.supplier_country_allowed;
      if(!existing && need.buyer_profile_id==="demo-import-india")stored.leads.push(need);
    }
    for(const c of demo.contacts) if(!stored.contacts.some(x=>x.lead_id===c.lead_id))stored.contacts.push(c);
    return storeRecords(stored);
  } catch {
    return storeRecords(createSeedStore());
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

export async function mutate<T>(fn: (store: DemoStore) => T): Promise<T> {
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
    for (const seller of store.profiles.filter(profile => profile.role === "seller" && profile.verified_status === "Verified")) {
      store.leads.push({
        id: seller.id, supplier_profile_id: seller.id, buyer_company: seller.company_name,
        product: "Supplier catalog", hs_code: seller.seller_hs_codes.join(", "),
        country: seller.country, port: seller.ship_countries.join(", "), quantity: 0, unit: "",
        payment_terms: seller.accepted_terms.join(", "), supplier_country_allowed: seller.country,
        match_score: 0, status: "Open", created_at: "2026-12-03T00:00:00Z",
      });
    }
    return store;
  }
  const [leads, unlocks, contacts, lots, messages, checks, tickets] = await Promise.all([
    db.from("leads").select("*").order("created_at", { ascending: false }),
    db.from("unlocks").select("*"),
    db.from("contacts").select("*"),
    db.from("credit_lots").select("*"), db.from("messages").select("*"),
    db.from("verification_checks").select("*"), db.from("support_tickets").select("*"),
  ]);
  for (const result of [leads, unlocks, contacts,lots,messages,checks,tickets]) {
    if (result.error) throw new Error(result.error.message);
  }
  return storeRecords({
    credit_lots:lots.data!, messages:messages.data!, verification_checks:checks.data!, support_tickets:tickets.data!, profiles: [],
    leads: leads.data!, unlocks: unlocks.data!, contacts: contacts.data!,
  });
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const db = database();
  if (db) {
    const { data, error } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? profileRecord(data) : null;
  }
  const store = await readStore();
  return store.profiles.find((p) => p.id === id) ?? null;
}

export async function getProfileByEmail(email: string): Promise<Profile | null> {
  const db = database();
  if (db) {
    const { data, error } = await db.from("profiles").select("*").eq("email", email.toLowerCase()).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? profileRecord(data) : null;
  }
  const store = await readStore();
  return store.profiles.find((p) => p.email === email.toLowerCase()) ?? null;
}

export async function upsertProfile(profile: Profile): Promise<Profile> {
  profile = profileRecord(profile);
  const db = database();
  if (db) {
    const { data, error } = await db.from("profiles").upsert({
      entry_details:profile.entry_details,experience_level:profile.experience_level, checklist:profile.checklist, monthly_volume:profile.monthly_volume, onboarding_pending:profile.onboarding_pending,
      id: profile.id, email: profile.email, role: profile.role,
      registry_id:profile.registry_id, tax_id:profile.tax_id, trade_id:profile.trade_id, tier:profile.tier,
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

export function sameNeed(a: Lead,b: Lead) {
  return a.status === "Open" && a.buyer_profile_id === b.buyer_profile_id && a.hs_code===b.hs_code &&
    a.quantity===b.quantity && [a.product,a.unit,a.country,a.port,a.payment_terms,a.supplier_country_allowed].join("|").toLowerCase() ===
    [b.product,b.unit,b.country,b.port,b.payment_terms,b.supplier_country_allowed].join("|").toLowerCase();
}
export async function insertLead(lead: Lead): Promise<Lead> {
  const db = database();
  if (db) {
    const { error } = await db.rpc("post_verified_need", { need: lead });
    if (error) throw new Error(error.code === "23505" ? "Duplicate need" : error.message);
    return lead;
  }
  return mutate((store) => {
    if (store.leads.some(existing=>sameNeed(existing,lead))) throw new Error("Duplicate need");
    lead.first_need = !store.leads.some(item => item.buyer_profile_id === lead.buyer_profile_id && item.first_need);
    store.leads.unshift(leadRecord(lead,0));
    store.contacts.push({
      lead_id: lead.id,
      desk_label: `${lead.buyer_company} desk`,
      email: `buyer-${lead.id.slice(-2)}@demo.test`,
      phone: "+00 111 000 0099",
    });
    return lead;
  });
}
