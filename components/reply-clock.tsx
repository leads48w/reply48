"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
export function ReplyClock({deadline}:{deadline:string}) {
 const [now,setNow]=useState<number|null>(null);
 const router=useRouter();
 useEffect(()=>{const tick=()=>{setNow(Date.now());};const timer=setInterval(tick,1000);return ()=>clearInterval(timer);},[]);
 const left=now===null ? null : Math.max(0,Math.ceil((Date.parse(deadline)-now)/1000));
 useEffect(()=>{if(left===0)router.refresh();},[left,router]);
 return <p>{left===null ? "Reply deadline: "+deadline : `Time left: ${Math.floor(left/3600)}h ${Math.floor(left/60)%60}m ${left%60}s`}</p>;
}
