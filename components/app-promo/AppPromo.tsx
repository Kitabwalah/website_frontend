"use client";
import { asset } from "@/lib/assets";
/**
 * "Get the app" pop-up. Shows shortly after the site opens: a bottom card on
 * phones (above the tab bar), a corner card on desktop with a QR code for the
 * Play Store link. It never blocks the page (no scrim, no focus trap), stays
 * off checkout, cart, print and account pages, and "Not now" is remembered
 * for 7 days. The app is Android only, so iPhones and iPads do not see it.
 * The QR library loads only on desktop, after the card opens.
 */
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { PLAY_STORE_URL } from "@/lib/config";
import { Icon } from "@/components/ui/Icon";
import { buttonClass } from "@/components/ui/Button";
import { spring } from "@/components/motion/tokens";
import { e3, r20 } from "@/components/services/shape";
import { cn } from "@/lib/format";
import { dismissedWithin, isQuietPath, rememberDismiss, useFirstVisit } from "./firstVisit";

const KEY = "kw-app-promo";
const DELAY_MS = 1500;

/** QR modules as one SVG path, built with the MIT `qrcode` package. */
function useQrPath(text: string, enabled: boolean) {
  const [qr, setQr] = useState<{ d: string; size: number } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    import("qrcode").then(({ create }) => {
      const { modules } = create(text, { errorCorrectionLevel: "M" });
      const size = modules.size;
      let d = "";
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (modules.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
      if (live) setQr({ d, size });
    });
    return () => {
      live = false;
    };
  }, [text, enabled]);
  return qr;
}

export function AppPromo() {
  const path = usePathname() ?? "/";
  const nudgeShown = useFirstVisit((s) => s.nudgeShown);
  const reduce = useReducedMotion();
  const [eligible, setEligible] = useState(false);
  const [desktop, setDesktop] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (apple || standalone || dismissedWithin(KEY)) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const onMq = () => setDesktop(mq.matches);
    mq.addEventListener("change", onMq);
    const t = window.setTimeout(() => setEligible(true), DELAY_MS);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  // On a phone the location prompt goes first; the two never stack.
  const visible = eligible && !closed && !isQuietPath(path) && (desktop || !nudgeShown);
  const qr = useQrPath(PLAY_STORE_URL, visible && desktop);

  const close = () => {
    rememberDismiss(KEY);
    setClosed(true);
  };

  return (
    <AnimatePresence>
      {visible ? (
        <m.aside
          key="app-promo"
          aria-labelledby="app-promo-title"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : 16, transition: { duration: 0.18 } }}
          transition={spring.sheet}
          className={cn(
            "fixed z-[45] bg-surface",
            r20,
            e3,
            "inset-x-3 bottom-[calc(var(--kw-bottom-ui,76px)+12px)] p-4",
            "md:inset-x-auto md:bottom-[96px] md:right-6 md:w-[360px] md:p-5",
          )}
        >
          <button type="button" onClick={close} aria-label="Not now" className="hit-44 absolute right-3 top-3 grid h-7 w-7 place-items-center circle text-ink-3 hover:bg-surface-3 hover:text-ink">
            <Icon name="close" size={16} strokeWidth={2} />
          </button>
          <div className="flex items-center gap-3 pr-7">
            {/* slop-ok[rounded]: app icon, Android adaptive icon corner */}
            <Image src={asset("/brand/kicon.png")} alt="" width={52} height={52} className="h-[52px] w-[52px] shrink-0 rounded-[14px]" />
            <div className="min-w-0">
              <h2 id="app-promo-title" className="text-[17px] font-semibold leading-[22px] text-ink">
                Kitabwalah on your phone
              </h2>
              <p className="mt-0.5 text-[14px] leading-[19px] text-ink-3">Order books, print documents and track every parcel from the Android app.</p>
            </div>
          </div>
          {desktop ? (
            <div className="mt-4 flex items-center gap-4">
              {/* slop-ok[rounded]: brief v3 §6.1 r-md plate behind the QR */}
              <div className="grid h-[112px] w-[112px] shrink-0 place-items-center rounded-md bg-surface-2 p-2">
                {qr ? (
                  <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} className="h-full w-full" role="img" aria-label="QR code for the Kitabwalah app on Google Play" shapeRendering="crispEdges">
                    <rect x="-2" y="-2" width={qr.size + 4} height={qr.size + 4} fill="#fff" />
                    <path d={qr.d} fill="#111" />
                  </svg>
                ) : (
                  // slop-ok[rounded]: QR placeholder matches the plate
                  <span className="skeleton h-full w-full rounded-sm" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[14px] leading-[19px] text-ink-2">Scan with your Android phone camera to open the Play Store.</p>
                <a href={PLAY_STORE_URL} target="_blank" rel="noopener" onClick={close} className="mt-2 inline-flex text-[14px] font-semibold text-link hover:underline">
                  Open Google Play
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-3.5 flex gap-2">
              <a href={PLAY_STORE_URL} target="_blank" rel="noopener" onClick={close} className={buttonClass("dark", "md", "flex-1")}>
                Get it on Google Play
              </a>
              <button type="button" onClick={close} className={buttonClass("secondary", "md")}>
                Not now
              </button>
            </div>
          )}
          {/* The mascot peeks over the top edge. */}
          <Image src={asset("/illustrations/books-box.webp")} alt="" width={735} height={671} className="pointer-events-none absolute -top-[34px] right-12 h-[72px] w-auto [clip-path:inset(0_0_52%_0)] md:right-14" aria-hidden />
        </m.aside>
      ) : null}
    </AnimatePresence>
  );
}
