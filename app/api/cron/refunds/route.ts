import {database} from "@/lib/supabase/admin";
import {returnUnanswered} from "@/lib/thread";

export async function GET(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)
   return new Response("Unauthorized",{status:401});
 const db=database();
 if(!db)return new Response("Database unavailable",{status:503});
 const {data,error}=await db.from("unlocks").select("*").eq("reply_status","none")
   .not("stripe_meter_event_id","is",null).lte("reply_deadline",new Date().toISOString())
   .order("reply_deadline").limit(50);
 if(error)return new Response("Could not read expired unlocks",{status:503});
 const outcomes=await Promise.allSettled(data.map(row=>returnUnanswered(row)));
 const failed=outcomes.filter(r=>r.status==="rejected").length;
 return Response.json({checked:data.length,failed},{status:failed?503:200});
}
