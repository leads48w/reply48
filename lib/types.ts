export type Role = "buyer" | "seller";

export type VerifiedStatus = "Tier 1 Verified" | "Tier 0 Explore" | "Unverified" | "Verified" | "Needs fix";

export type Profile = {
  id: string;
  email: string;
  role: Role | null;
  company_name: string;
  country: string;
  verified_status: VerifiedStatus;
  seller_hs_codes: string[];
  ship_countries: string[];
  accepted_terms: string[];
  stripe_customer_id?: string | null;
};

export type Lead = {
  buyer_profile_id?: string;
  first_need?: boolean;
  supplier_profile_id?: string | null;
  id: string;
  buyer_company: string;
  product: string;
  hs_code: string;
  quantity: number;
  unit: string;
  country: string;
  port: string;
  payment_terms: string;
  supplier_country_allowed: string;
  match_score: number;
  status: "open" | "replied" | "closed";
  created_at: string;
};

export type Unlock = {
  id: string;
  seller_id: string;
  lead_id: string;
  stripe_meter_event_id: string | null;
  reply_status: "none" | "replied" | "refunded";
  refund_grant_id?: string | null;
  refund_pending?: boolean;
  unlocked_at: string;
};

export type SyntheticContact = {
  lead_id: string;
  desk_label: string;
  email: string;
  phone: string;
};

export type DemoStore = {
  profiles: Profile[];
  leads: Lead[];
  unlocks: Unlock[];
  contacts: SyntheticContact[];
};

export type MatchedLead = Lead & {
  computed_score: number;
  match_label: "Strong Match" | "Possible";
  unlock_count: number;
};

export function isApproved(profile: Profile) {
  return profile.role === "buyer" ? profile.verified_status === "Verified" :
    profile.role === "seller" && profile.verified_status === "Tier 1 Verified";
}
