import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Instrument_Serif, Manrope } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const ui = Manrope({ subsets: ["latin"], variable: "--f-ui", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--f-display", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-mono", display: "swap" });
const ar = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--f-ar", display: "swap" });

export const metadata: Metadata = {
  title: { default: "PULSE® — Your money. Your momentum.", template: "%s · PULSE®" },
  description: "PULSE® is a demo personal-finance workspace: net worth, transactions, cards, budgets, goals and analytics. All data is fictional.",
  openGraph: {
    title: "PULSE® — Your money. Your momentum.",
    description: "A next-generation personal finance platform (demo, fictional data).",
    type: "website",
  },
};
export const viewport: Viewport = {
  themeColor: "#0B1020",
  width: "device-width",
  initialScale: 1,
};

/** Applies persisted theme / language before first paint to avoid a flash. */
const BOOT = `(function(){try{var b=JSON.parse(localStorage.getItem('pulse.v1.boot')||'{}');var r=document.documentElement;var th=b.theme||'dark';if(th==='system')th=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';r.dataset.theme=th;var l=b.lang||'en';r.lang=l;r.dir=l==='ar'?'rtl':'ltr';r.dataset.density=b.density||'comfortable';r.dataset.privacy=String(!!b.hide);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" data-theme="dark" suppressHydrationWarning className={`${ui.variable} ${display.variable} ${mono.variable} ${ar.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
