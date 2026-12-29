import {QuickCall} from "@/components/quick-call";
import {getSessionProfile} from "@/lib/auth";
import {creditsLeft} from "@/lib/credits";
import type { Metadata } from "next";
import { Suspense } from "react";
import { APP_NAME } from "@/lib/config";
import { SupportWidget } from "@/components/support-widget";
import "./globals.css";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "Trust is the most expensive thing in trade. Verified buyer and seller portal. Pay only for a counterparty who replies in 48 hours.",
};

async function ContextualHelp(){
 const p=await getSessionProfile().catch(()=>null);
 const balance=p?.role==="seller"?await creditsLeft(p).catch(()=>null):null;
 return <SupportWidget key={p?.id??"visitor"} account={p?.id??"visitor"} role={p?.role??"visitor"} tier={p?.tier??0} walletBand={balance===null?"unknown":balance===0?"empty":balance<=2?"low":"available"}/>;
}
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={
            <div className="flex min-h-full items-center justify-center text-sm text-[var(--muted)]">
              Loading…
            </div>
          }
        >
          {children}
        </Suspense>
        <Suspense fallback={null}><QuickCall/><ContextualHelp/></Suspense><a className="whatsapp-float" href="/#footer-contact" aria-label="WhatsApp coming soon" title="WhatsApp coming soon">WA</a>
      </body>
    </html>
  );
}
