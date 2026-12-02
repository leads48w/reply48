import { createClient } from "@supabase/supabase-js";
import { supabaseConfigured } from "./env";

export function createSupabaseServer() {
  if (!supabaseConfigured()) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
