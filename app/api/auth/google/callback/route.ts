import {cookies} from "next/headers";
import {setSession} from "@/lib/auth";
import {getProfileByEmail,upsertProfile} from "@/lib/store";
import {destination} from "@/lib/entry";
import {afterLogin} from "@/lib/onboarding";
export async function GET(request:Request){
 const jar=await cookies(),raw=jar.get("r48_google")?.value;
 jar.set("r48_google","",{path:"/api/auth/google",maxAge:0});
 let path="/login?error=google";
 try{
  if(!raw||process.env.GOOGLE_AUTH_ENABLED!=="true")throw Error();
  const {verifier,next}=JSON.parse(raw),code=new URL(request.url).searchParams.get("code");
  if(!code||!verifier)throw Error();
  const r=await fetch(new URL("/auth/v1/token?grant_type=pkce",process.env.NEXT_PUBLIC_SUPABASE_URL),{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},body:JSON.stringify({auth_code:code,code_verifier:verifier}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error();
  const {user}=await r.json();if(!user?.id||!user.email_confirmed_at)throw Error();
  const email=`account-${user.id}@auth.invalid`;
  const p=await getProfileByEmail(email)??await upsertProfile({id:user.id,email,role:null,company_name:"New desk",country:"India",verified_status:"Unverified",seller_hs_codes:[],ship_countries:[],accepted_terms:[]});
  await setSession(p.id);const target=destination(next);
  path=p.role?target||afterLogin(p):"/login?next="+encodeURIComponent(target);
 }catch{}
 return Response.redirect(new URL(path,process.env.APP_URL||request.url));
}
