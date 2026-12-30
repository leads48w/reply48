"use server";
import {createClient} from "@supabase/supabase-js";
import {getSessionProfile} from "@/lib/auth";
import {countries} from "@/lib/catalog";
import {database} from "@/lib/supabase/admin";
import {mutate} from "@/lib/store";
export async function quickCall(form:FormData){
 const field=(k:string)=>String(form.get(k)??"").trim().slice(0,120);
 const company=field("company"),name=field("name"),mobile=field("mobile"),country=field("country"),trade=field("trade"),preferred_time=field("time");
 if(!company||!name||!trade||!preferred_time||!countries.includes(country)||!/^\+[1-9]\d[\d -]{6,18}$/.test(mobile))return "Complete the fields with your real details and a phone number with country code, like +91.";
 try{
 const p=await getSessionProfile(),row={id:crypto.randomUUID(),profile_id:p?.id??null,name,mobile,country,trade,preferred_time,company,role:field("role")==="seller"?"seller":field("role")==="buyer"?"buyer":p?.role??"buyer",created_at:new Date().toISOString()};
 const db=database();if(db){const {error}=await db.from("founder_call_requests").insert(row);if(error)throw error;}else if(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY){
 const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false}});
 const {error}=await client.rpc("request_demo_call",{p_name:name,p_company:company,p_mobile:mobile,p_country:country,p_trade:trade,p_time:preferred_time});if(error)throw error;
 }else await mutate(s=>{(s.founder_calls??=[]).push(row)});
 return "Request received. Expect a response within 24 hours.";
 }catch{return "Could not save the request. Please try again."}
}
