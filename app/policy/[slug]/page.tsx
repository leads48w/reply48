import {notFound} from "next/navigation";
import {PageShell} from "@/components/page-shell";
import {policies} from "@/lib/catalog";
export default async function Policy({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;if(!Object.hasOwn(policies,slug))notFound();
 const [name,body]=policies[slug as keyof typeof policies];return <PageShell><h1>{name}</h1><p className="my-4 max-w-xl">{body}</p></PageShell>;
}
