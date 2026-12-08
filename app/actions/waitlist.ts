"use server";
import {launchCountries} from "@/lib/entry";
import { createClient } from "@supabase/supabase-js";

export async function joinWaitlist(_previous:string, form:FormData): Promise<string> {
  const value=(name:string)=>String(form.get(name) ?? "").trim();
  const email=value("email").toLowerCase(),role=value("role");
  const fields=[value("company"),value("country"),value("products"),value("volume")];
  if(!launchCountries(role).includes(value("country")) || !["buyer","seller"].includes(role) || !/^[a-z0-9._+-]+@demo\.test$/.test(email) || email.length>200 || fields.some(s=>!s || s.length>160))
    return "Choose a role and complete every field with fictional details and an @demo.test address.";
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const offline="Waitlist registration is unavailable. Please try again later.";
  if(!url || !key) return offline;
  try {
    const client=createClient(url,key,{auth:{persistSession:false}});
    const [p_company,p_country,p_products,p_volume]=fields;
    const {data,error}=await client.rpc("join_beta_queue",{p_role:role,p_email:email,p_company,p_country,p_products,p_volume});
    if(error || !Number.isSafeInteger(data) || data<1) return offline;
    return `Your waitlist position is #${data}. This same address keeps its place.`;
  } catch {return offline;}
}
