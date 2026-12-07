import {createHash,randomUUID} from "node:crypto";
import {cookies} from "next/headers";
import {createClient} from "@supabase/supabase-js";
import {SESSION_COOKIE} from "./config";
import {mutate} from "./store";
export async function takeChatTurn(){
 const jar=await cookies();
 let id=jar.get(SESSION_COOKIE)?.value ?? jar.get("r48_help")?.value;
 if(!id){id=randomUUID();jar.set("r48_help",id,{httpOnly:true,sameSite:"lax",secure:!!process.env.VERCEL,path:"/"});}
 const bucket=createHash("sha256").update(id).digest("hex");
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(url&&key){
  const db=createClient(url,key,{auth:{persistSession:false}});
  const {data,error}=await db.rpc("take_help_turn",{bucket});
  return !error && data===true;
 }
 return mutate(store=>{const counts=store.help_counts??={};const n=counts[bucket]??0;if(n>=20)return false;counts[bucket]=n+1;return true;});
}
