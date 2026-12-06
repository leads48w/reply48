import { createHash,timingSafeEqual } from "node:crypto";
import { database } from "@/lib/supabase/admin";
import { confirmInvalid } from "@/lib/support";

export async function POST(request:Request) {
 const secret=process.env.CONTACT_EVENT_SECRET;
 const digest=(s:string)=>createHash("sha256").update(s).digest();
 if (!secret || secret.length<32 || !timingSafeEqual(digest(request.headers.get("authorization") || ""),digest("Bearer "+secret))) return new Response(null,{status:403});
 const body=await request.json().catch(()=>null);
 if (!body || !["hard_bounce","disconnected"].includes(body.kind) || typeof body.unlock_id!=="string") return new Response(null,{status:400});
 const db=database();
 if (!db) return new Response(null,{status:503});
 const {data:u,error}=await db.from("unlocks").select("*").eq("id",body.unlock_id).not("stripe_meter_event_id","is",null).maybeSingle();
 if(error) throw error;
 if(!u) return new Response(null,{status:404});
 const account=await db.from("profiles").select("verified_status").eq("id",u.seller_id).single();
 if(account.error) throw account.error;
 const report=await db.from("support_tickets").insert({profile_id:u.seller_id,tier:account.data.verified_status,topic:"Invalid contact",lead_id:u.lead_id,unlock_id:u.id,transaction_id:u.stripe_meter_event_id,system_event:true,evidence:"System event: "+body.kind});
 if(report.error && report.error.code!=="23505") throw report.error;
 const ticket=await db.from("support_tickets").select("id,status").eq("unlock_id",u.id).eq("topic","Invalid contact").single();
 if(ticket.error) throw ticket.error;
 if(ticket.data.status==="resolved") return new Response(null,{status:204});
 const [claims,total]=await Promise.all([db.from("support_tickets").select("id",{head:true,count:"exact"}).eq("topic","Invalid contact").eq("profile_id",u.seller_id).eq("system_event",false),db.from("unlocks").select("id",{head:true,count:"exact"}).eq("seller_id",u.seller_id).not("stripe_meter_event_id","is",null)]);
 if(claims.error || total.error) throw new Error("Could not verify claim rate");
 if((claims.count ?? 0) > (total.count ?? 0)*0.3 && ticket.data.status!=="processing") return new Response(null,{status:202});
 await confirmInvalid(ticket.data.id);
 return new Response(null,{status:204});
}
