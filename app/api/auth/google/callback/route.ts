import {cookies} from "next/headers";
import {setSession} from "@/lib/auth";
import {getProfileByEmail,upsertProfile} from "@/lib/store";
import {destination} from "@/lib/entry";
import {afterLogin} from "@/lib/onboarding";
export async function GET(request:Request){
 const jar=await cookies(),raw=jar.get("r48_google")?.value;
 jar.set("r48_google","",{path:"/api/auth/google",maxAge:0});
 let path="/login?error=google&reason=unknown";
 try{
  const params=new URL(request.url).searchParams;
  const supaError=params.get("error_description")||params.get("error");
  if(supaError)throw Error("supabase_"+supaError.slice(0,60).replace(/[^a-z0-9]+/gi,"_"));
  if(!raw)throw Error("nocookie");
  if(process.env.GOOGLE_AUTH_ENABLED!=="true")throw Error("disabled");
  const {verifier,next}=JSON.parse(raw),code=params.get("code");
  if(!code)throw Error("nocode");
  if(!verifier)throw Error("noverifier");
  const r=await fetch(new URL("/auth/v1/token?grant_type=pkce",process.env.NEXT_PUBLIC_SUPABASE_URL),{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,Authorization:`Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`},body:JSON.stringify({auth_code:code,code_verifier:verifier}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error("token_"+r.status);
  const {user}=await r.json();
  if(!user?.id)throw Error("nouser");
  if(!user.email&&!user.email_confirmed_at)throw Error("noemail");
  const email=`account-${user.id}@auth.invalid`;
  let p;
  try{p=await getProfileByEmail(email)??await upsertProfile({id:user.id,email,role:null,company_name:"New desk",country:"India",verified_status:"Unverified",seller_hs_codes:[],ship_countries:[],accepted_terms:[]});}
  catch{throw Error("store");}
  await setSession(p.id);const target=destination(next);
  path=p.role?target||afterLogin(p):"/login?next="+encodeURIComponent(target);
 }catch(e){path="/login?error=google&reason="+encodeURIComponent(e instanceof Error?e.message:"unknown");}
 return Response.redirect(new URL(path,process.env.APP_URL||request.url));
}
