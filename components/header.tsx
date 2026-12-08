import {creditsLeft} from "@/lib/credits";
import type {Profile} from "@/lib/types";
import {Navigation} from "./navigation";
export async function Header({profile}:{profile:Profile|null}){
 const balance=profile?.role==="seller"?await creditsLeft(profile).catch(()=>null):null;
 return <Navigation role={profile?.role??null} tier={profile?.tier??0} balance={String(balance??"Unavailable")} company={profile?.company_name??""}/>;
}
