/**
 * Google Analytics 4 and Microsoft Clarity (free heatmaps, click maps and
 * session recordings). Each loads only when its id is set:
 *   NEXT_PUBLIC_GA_ID        G-XXXXXXXXXX
 *   NEXT_PUBLIC_CLARITY_ID   the project id from clarity.microsoft.com
 * Clarity waits for the page to go idle so it never slows the first paint,
 * and stays off when the browser sends Do Not Track.
 */
import Script from "next/script";
import { GA_ID } from "@/lib/config";

const clean = (v: string | undefined, re: RegExp) => (v && re.test(v) ? v : "");
const GA = clean(GA_ID, /^G-[A-Z0-9]{4,20}$/i);
export const CLARITY_ID = clean(process.env.NEXT_PUBLIC_CLARITY_ID, /^[a-z0-9]{5,20}$/i);

export function ThirdPartyAnalytics() {
  return (
    <>
      {GA ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA}',{anonymize_ip:true});`}
          </Script>
        </>
      ) : null}
      {CLARITY_ID ? (
        <Script id="clarity" strategy="lazyOnload">
          {`if(navigator.doNotTrack!=="1"&&window.doNotTrack!=="1"&&!navigator.globalPrivacyControl){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${CLARITY_ID}");}`}
        </Script>
      ) : null}
    </>
  );
}
