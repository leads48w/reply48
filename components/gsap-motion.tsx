"use client";
import {useEffect} from "react";
declare global { interface Window { gsap?: any; ScrollTrigger?: any } }
/* Native scroll only. Lenis removed: it hijacked wheel, fought CSS
   scroll-behavior, and was never cleaned up on route change. */
export function GsapMotion(){
  useEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled=false, ctx:any;
    const load=(src:string)=>new Promise<void>((res,rej)=>{const s=document.createElement("script");s.src=src;s.async=true;s.onload=()=>res();s.onerror=()=>rej();document.head.appendChild(s);});
    const run=async()=>{
      try{
        if(!window.gsap) await load("https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/gsap.min.js");
        if(!window.ScrollTrigger) await load("https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/ScrollTrigger.min.js");
        if(cancelled||!window.gsap||!window.ScrollTrigger) return;
        const gsap=window.gsap; gsap.registerPlugin(window.ScrollTrigger);
        ctx=gsap.context(()=>{
          gsap.fromTo(".kinetic-headline",{y:24,opacity:0},{y:0,opacity:1,duration:.8,ease:"power3.out",clearProps:"transform,opacity"});
          gsap.to(".reply-emblem",{y:-10,rotate:3,scale:1.03,duration:1.8,yoyo:true,repeat:-1,ease:"sine.inOut"});
          gsap.fromTo(".pick-card",{y:20,opacity:0},{y:0,opacity:1,duration:.6,stagger:.12,ease:"back.out(1.6)",delay:.3,clearProps:"opacity"});
          gsap.fromTo(".sticker",{scale:.8,opacity:0},{scale:1,opacity:1,duration:.55,stagger:.1,ease:"back.out(1.8)",delay:.2,clearProps:"opacity"});
          gsap.utils.toArray(".block-card,.chat-box").forEach((el:any)=>{
            gsap.fromTo(el,{y:28,opacity:0},{y:0,opacity:1,duration:.6,ease:"power3.out",immediateRender:false,clearProps:"transform,opacity",
              scrollTrigger:{trigger:el,start:"top 96%",once:true}});
          });
        });
        window.ScrollTrigger.refresh();
      }catch{/* content stays visible without GSAP */}
    };
    const idle=(window as any).requestIdleCallback? (window as any).requestIdleCallback(run,{timeout:1200}) : setTimeout(run,300);
    return ()=>{cancelled=true; if((window as any).cancelIdleCallback) (window as any).cancelIdleCallback(idle); ctx?.revert();};
  },[]);
  return null;
}
