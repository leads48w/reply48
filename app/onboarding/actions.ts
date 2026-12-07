"use server";
import {redirect} from "next/navigation";
import {requireProfile} from "@/lib/auth";
import {upsertProfile} from "@/lib/store";
import {steps} from "@/lib/onboarding";
export async function chooseExperience(f:FormData){
 const p=await requireProfile(),level=f.get("level");
 if(!p.role)redirect("/role");
 if(level!=="newbie" && level!=="trader")redirect("/onboarding");
 await upsertProfile({...p,experience_level:level,onboarding_pending:true});
 redirect("/onboarding");
}
export async function savePath(f:FormData){
 const p=await requireProfile();
 const finished=f.get("finish")==="yes";
 if(p.experience_level==="newbie"){
  const done=f.getAll("done").map(String).filter(k=>k in steps);
  await upsertProfile({...p,checklist:done,onboarding_pending:!finished});
 }else if(p.experience_level==="trader"){
  const list=(k:string)=>String(f.get(k)??"").split(",").map(x=>x.trim()).filter(Boolean);
  const hs=list("hs"),countries=list("countries"),terms=list("terms").map(t=>t.toUpperCase()),volume=String(f.get("volume")??"").trim().slice(0,100);
  if(!volume||!countries.length||!hs.length||!hs.every(c=>/^\d{4,6}$/.test(c))||!terms.length||!terms.every(t=>["TT","LC"].includes(t)))redirect("/onboarding?error=1");
  await upsertProfile({...p,seller_hs_codes:hs,ship_countries:countries,accepted_terms:terms,monthly_volume:volume,onboarding_pending:false});
 }else redirect("/onboarding");
 redirect(finished?(p.role==="buyer"?"/buyer/post":"/seller/dashboard"):"/onboarding");
}
