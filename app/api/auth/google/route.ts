import {cookies} from "next/headers";
import {randomBytes,createHash} from "node:crypto";
import {destination} from "@/lib/entry";
export async function GET(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 if(!url||process.env.GOOGLE_AUTH_ENABLED!=="true")return new Response("Google sign-in opens with beta invites, use email code");
 const verifier=randomBytes(48).toString("base64url"),next=destination(new URL(request.url).searchParams.get("next"));
 const jar=await cookies();
 jar.set("r48_google",JSON.stringify({verifier,next}),{path:"/api/auth/google",httpOnly:true,sameSite:"lax",secure:new URL(request.url).protocol==="https:",maxAge:600});
 const target=new URL("/auth/v1/authorize",url);
 target.search=new URLSearchParams({provider:"google",redirect_to:new URL("/api/auth/google/callback",process.env.APP_URL||request.url).href,code_challenge_method:"s256",code_challenge:createHash("sha256").update(verifier).digest("base64url")}).toString();
 return Response.redirect(target);
}
