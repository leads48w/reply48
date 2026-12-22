import {redirect} from "next/navigation";
import {destination} from "@/lib/entry";
export default async function RolePage({searchParams}:{searchParams:Promise<{next?:string}>}){
 const q=await searchParams,next=destination(q.next);
 redirect("/login"+(next?"?next="+encodeURIComponent(next):""));
}
