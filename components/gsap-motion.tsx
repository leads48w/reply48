"use client";
import {useEffect} from "react";
declare global { interface Window { gsap?: any; ScrollTrigger?: any; Lenis?: any } }
export function GsapMotion(){
  useEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled=false;
    const load=(src:string)=>new Promise<void>((res,rej)=>{const s=document.createElement("script");s.src=src;s.async=true;s.onload=()=>res();s.onerror=()=>rej();document.head.appendChild(s);});
    const run=async()=>{
      try{
        if(!window.gsap) await load("https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/gsap.min.js");
        if(!window.ScrollTrigger) await load("https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/ScrollTrigger.min.js");
        if(cancelled||!window.gsap) return;
        const gsap=window.gsap; gsap.registerPlugin(window.ScrollTrigger);
        try{ if(!window.Lenis) await load("https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js");
          if(window.Lenis && window.innerWidth>=768){ const lenis=new window.Lenis({duration:1.05,smoothWheel:true});
            lenis.on("scroll",window.ScrollTrigger.update);
            gsap.ticker.add((t:number)=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0); }
        }catch{}
        gsap.fromTo(".kinetic-headline",{y:34,opacity:0},{y:0,opacity:1,duration:.9,ease:"power3.out"});
        gsap.to(".reply-emblem",{y:-12,rotate:4,scale:1.04,duration:1.8,yoyo:true,repeat:-1,ease:"sine.inOut"});
        gsap.fromTo(".pick-card",{y:26,opacity:0},{y:0,opacity:1,duration:.65,stagger:.14,ease:"back.out(1.6)",delay:.35});
        gsap.fromTo(".sticker",{scale:.7,opacity:0},{scale:1,opacity:1,duration:.6,stagger:.12,ease:"back.out(1.8)",delay:.25});
        gsap.utils.toArray(".block-card").forEach((el:any,i:number)=>{
          gsap.fromTo(el,{y:36,opacity:0,rotate:i%2?1:-1},{y:0,opacity:1,rotate:0,duration:.65,ease:"power3.out",
            scrollTrigger:{trigger:el,start:"top 92%",once:true}});
        });
        gsap.utils.toArray(".chat-box").forEach((el:any,i:number)=>{
          gsap.fromTo(el,{y:30,opacity:0,x:window.innerWidth<768?0:(i?-28:28)},{y:0,x:0,opacity:1,duration:.7,ease:"power3.out",
            scrollTrigger:{trigger:el,start:"top 90%",once:true}});
        });
      }catch{/* CSS motion remains */}
    };
    const idle=(window as any).requestIdleCallback? (window as any).requestIdleCallback(run,{timeout:1200}) : setTimeout(run,350);
    return ()=>{cancelled=true; if((window as any).cancelIdleCallback) (window as any).cancelIdleCallback(idle);};
  },[]);
  return null;
}
