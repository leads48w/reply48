import {QuickCall} from "@/components/quick-call";
import {getSessionProfile} from "@/lib/auth";
import {creditsLeft} from "@/lib/credits";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import { APP_NAME } from "@/lib/config";
import { HelpChat } from "@/components/help-chat";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "Sellers pay per verified lead that replies, not for a directory listing.",
};

async function ContextualHelp(){
 const p=await getSessionProfile().catch(()=>null);
 const balance=p?.role==="seller"?await creditsLeft(p).catch(()=>null):null;
 return <HelpChat key={p?.id??"visitor"} role={p?.role??"visitor"} tier={p?.tier??0} walletBand={balance===null?"unknown":balance===0?"empty":balance<=2?"low":"available"}/>;
}
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${sourceSerif.variable} h-full antialiased`}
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
        <Suspense fallback={null}><QuickCall/><ContextualHelp/></Suspense>
      </body>
    </html>
  );
}
