import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { Assistant } from "@/components/assistant/Assistant";
import { SocialProof } from "@/components/social-proof/SocialProof";
import { getCategoryTree } from "@/lib/catalog";
import { GA_ID, SITE_NAME, SITE_URL } from "@/lib/config";

// Brief v2 type system: General Sans (Indian Type Foundry, FFL) for headings,
// prices and UI labels; Hind (OFL) for text, with Devanagari for Hindi titles.
const display = localFont({
  src: [
    { path: "./fonts/GeneralSans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/GeneralSans-Semibold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/GeneralSans-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-gs",
  display: "swap",
  adjustFontFallback: "Arial",
});

const text = localFont({
  src: [
    { path: "./fonts/Hind-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Hind-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Hind-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-hind",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kitabwalah: Buy books, school books, stationery and printing online",
    // slop-ok[dot-label]: browser tab title pattern, not an on-page label
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Order new and used books, NCERT and school books, exam prep, college books and stationery from Kitabwalah. Same-day delivery in Muzaffarpur and Patna, printing on demand.",
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_IN", url: SITE_URL },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#16181d",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategoryTree();
  return (
    <html lang="en-IN" className={`${display.variable} ${text.variable}`}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-sm focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Providers>
          <Header categories={categories} />
          <main id="main" className="min-h-[60vh]">
            {children}
          </main>
          <Footer categories={categories} />
          <MobileNav />
          <Assistant />
          <SocialProof />
        </Providers>
        {GA_ID ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
