export type Role = "buyer" | "seller";

export type VerifiedStatus = "Pending" | "Manual Review" | "Unverified" | "Verified" | "Needs fix";

export type Profile = {
  id: string;
  email: string;
  role: Role | null;
  entry_details?: {name:string;city:string;phone:string;business:string; suppliers?:string[]; bankName?:string; reference?:string};
  experience_level?:"newbie"|"trader"; checklist?:string[]; monthly_volume?:string; onboarding_pending?:boolean;
  tier?: 0 | 1;
  registry_id?: string | null;
  tax_id?: string | null;
  trade_id?: string | null;
  welcome_grant_claimed?: boolean;
  welcome_approved_at?: string | null;
  created_at?: string;
  min_quantity_kg?: number;
  max_quantity_kg?: number;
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
  incoterm?:string;
  first_need?: boolean;
  quantity_value?: number;
  quantity_unit?: string;
  buyer_country?: string;
  supplier_countries?: string[];
  unlock_count?: number;
  expires_at?: string;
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
  status: "Open" | "Closed" | "Needs fix";
  created_at: string;
};

export type Unlock = {
  id: string;
  seller_id: string;
  seller_profile_id?: string;
  credit_lot_id?: string | null;
  state?: UnlockState;
  reply_deadline?: string;
  replied_at?: string | null;
  refunded_at?: string | null;
  lead_id: string;
  stripe_meter_event_id: string | null;
  demo_credit?: boolean;
  reply_status: "none" | "replied" | "refunded";
  refund_grant_id?: string | null;
  refund_pending?: boolean;
  unlocked_at: string;
};

export type UnlockState = "Awaiting reply" | "Replied" | "Refunded no-reply" | "Refunded invalid";
export type CreditLot = {
  id: string; profile_id: string; source: "welcome" | "purchase" | "refund";
  credits_total: number; credits_remaining: number; stripe_grant_id: string | null; demo_credit?: boolean; expires_at: string | null; created_at: string;
};
export type Message = { quote?:import("./quote").Quote | null; id: string; unlock_id: string; sender_profile_id: string; body: string; created_at: string };
export type SupportTicket = {
  ops_replied_at?:string; guest_key?:string; widget_context?: import("./support-widget-types").WidgetTicketContext;
  widget_messages?: {id:string;content:string;time:string;fromOps:boolean}[];
  id: string; profile_id: string | null; tier: string; topic: string; body: string; lead_id?: string | null;
  unlock_id?: string | null; transaction_id?: string | null; ops_reply?: string;
  status: "Open" | "In review" | "Resolved"; created_at: string;
};
export type VerificationCheck = {
  id: string; profile_id: string; check_name: string; result: "Pass" | "Fail" | "Pending"; detail: string; created_at: string;
};

export type SyntheticContact = {
  lead_id: string;
  desk_label: string;
  email: string;
  phone: string;
};

export type FounderCallRequest={id:string;profile_id:string|null;mobile?:string;name:string;company:string;country:string;role:string;trade:string;preferred_time:string;created_at:string};
export type DemoStore = {
  help_counts?:Record<string,number>;
  founder_calls?:FounderCallRequest[];
  profiles: Profile[];
  leads: Lead[];
  unlocks: Unlock[];
  contacts: SyntheticContact[];
  credit_lots: CreditLot[];
  messages: Message[];
  support_tickets: SupportTicket[];
  verification_checks: VerificationCheck[];
};

export type MatchedLead = Lead & {
  match_reasons?: string[];
  buyer_reply_rate?: number;
  computed_score: number;
  match_label: "Strong Match" | "Possible";
  unlock_count: number;
};

export function isApproved(profile: Profile) {
  return Boolean(profile.role && profile.verified_status === "Verified" && profile.tier === 1);
}

export function confirmedUnlock(unlock: Unlock | undefined) {
  return Boolean(unlock?.stripe_meter_event_id || unlock?.demo_credit);
}
