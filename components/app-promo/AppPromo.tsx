"use client";
import { asset } from "@/lib/assets";
/**
 * "Get the app" pop-up with a phone mockup playing the real app recording.
 * It opens shortly after the site loads, then after 6s, on scroll or on
 * close it folds into a small "Get the app" side tab that stays on screen
 * (above the tab bar and chatbot, via --kw-bottom-ui). Tapping the tab opens
 * it again; its x hides it for 7 days. Never blocks the page (no scrim, no
 * focus trap), stays off checkout, cart, print, account and order pages, and
 * skips iPhone/iPad (the app is Android only). The video mounts only while
 * the pop-up is open; the QR library loads only on desktop.
 */
import { usePathname } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { PLAY_STORE_URL } from "@/lib/config";
import { Icon } from "@/components/ui/Icon";
import { spring } from "@/components/motion/tokens";
import { e3, r20 } from "@/components/services/shape";
import { cn } from "@/lib/format";
import { dismissedWithin, isQuietPath, rememberDismiss, useFirstVisit } from "./firstVisit";

const KEY = "kw-app-promo";
const SEEN = "kw-app-promo-seen";
const DELAY_MS = 1500;
const AUTO_MIN_MS = 6000;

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

/** CSS phone frame around the real app recording (360x710 source). */
function PhoneMock({ playing, className }: { playing: boolean; className?: string }) {
  return (
    // slop-ok[rounded]: phone bezel, mimics device corners
    <div className={cn("relative aspect-[360/710] shrink-0 rounded-[20px] bg-ink p-[4px] shadow-[0_6px_18px_rgba(0,0,0,.22)]", className)} aria-hidden>
      {/* slop-ok[rounded]: screen inside the bezel */}
      <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-surface-2">
        {playing ? (
          // slop-ok[autoplay]: muted silent app-preview loop inside the phone mockup, as requested
          <video className="h-full w-full object-cover" poster={asset("/media/app-preview-poster.jpg")} autoPlay muted loop playsInline preload="metadata" disablePictureInPicture>
            <source src={asset("/media/app-preview.webm")} type="video/webm" />
            <source src={asset("/media/app-preview.mp4")} type="video/mp4" />
          </video>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={asset("/media/app-preview-poster.jpg")} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
        )}
        {/* slop-ok[rounded]: camera pill */}
        <span className="absolute left-1/2 top-1 h-[5px] w-8 -translate-x-1/2 rounded-full bg-ink" />
      </div>
    </div>
  );
}

export function AppPromo() {
  const path = usePathname() ?? "/";
  const nudgeShown = useFirstVisit((s) => s.nudgeShown);
  const reduce = useReducedMotion();
  const [eligible, setEligible] = useState(false);
  const [desktop, setDesktop] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);
  const [open, setOpen] = useState(true);
  const [hidden, setHidden] = useState(false);
  const hovering = useRef(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (apple || standalone || dismissedWithin(KEY)) return;
    // Already seen this session: go straight to the side tab.
    try {
      if (sessionStorage.getItem(SEEN)) setOpen(false);
    } catch {
      /* ignore */
    }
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
  const quiet = isQuietPath(path);
  const showCard = eligible && open && !hidden && !quiet && (desktop || !nudgeShown);
  const showPill = eligible && !hidden && !quiet && !showCard;
  const qr = useQrPath(PLAY_STORE_URL, showCard && desktop);

  const minimise = () => {
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };

  // Fold into the side tab after 6s (not while hovered) or on first scroll.
  useEffect(() => {
    if (!showCard) return;
    let t = window.setTimeout(function tick() {
      if (hovering.current) t = window.setTimeout(tick, 2000);
      else minimise();
    }, AUTO_MIN_MS);
    const onScroll = () => {
      if (window.scrollY > 140) minimise();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
    };
  }, [showCard]);

  const hide = () => {
    rememberDismiss(KEY);
    setHidden(true);
  };

  return (
    <>
      <AnimatePresence>
        {showCard ? (
          <m.aside
            key="app-promo"
            aria-labelledby="app-promo-title"
            onMouseEnter={() => (hovering.current = true)}
            onMouseLeave={() => (hovering.current = false)}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.9, transition: { duration: 0.2 } }}
            transition={spring.sheet}
            style={{ transformOrigin: "100% 100%" }}
            className={cn(
              "fixed z-[45] bg-surface",
              r20,
              e3,
              "inset-x-3 bottom-[calc(var(--kw-bottom-ui,76px)+12px)] p-3 pr-3",
              "md:inset-x-auto md:bottom-[96px] md:right-6 md:w-[388px] md:p-4",
            )}
          >
            <button type="button" onClick={minimise} aria-label="Close" className="hit-44 absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center circle text-ink-3 hover:bg-surface-3 hover:text-ink">
              <Icon name="close" size={16} strokeWidth={2} />
            </button>
            <div className="flex items-center gap-3.5 md:gap-4">
              <PhoneMock playing={!reduce} className="w-[88px] md:w-[116px]" />
              <div className="min-w-0 flex-1 pr-5">
                <h2 id="app-promo-title" className="text-[17px] font-bold leading-[22px] tracking-[-0.01em] text-ink md:text-[19px] md:leading-[24px]">
                  Kitabwalah on your phone
                </h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-3 md:text-[14px] md:leading-[19px]">Order books, print documents and track every parcel in the Android app.</p>
                <a href={PLAY_STORE_URL} target="_blank" rel="noopener" onClick={minimise} className="press mt-2.5 inline-flex h-10 items-center gap-2 rounded-sm bg-ink px-3.5 text-[14px] font-semibold text-surface hover:bg-[#2b2b2b]">
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                    <path d="M5 3.2v17.6a1 1 0 0 0 1.5.9l14-8.8a1 1 0 0 0 0-1.8L6.5 2.3A1 1 0 0 0 5 3.2Z" fill="currentColor" />
                  </svg>
                  Get it on Google Play
                </a>
                {desktop ? (
                  <div className="mt-3 flex items-center gap-2.5">
                    {/* slop-ok[rounded]: brief v3 §6.1 r-sm plate behind the QR */}
                    <div className="grid h-[64px] w-[64px] shrink-0 place-items-center rounded-sm bg-surface-2 p-1">
                      {qr ? (
                        <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} className="h-full w-full" role="img" aria-label="QR code for the Kitabwalah app on Google Play" shapeRendering="crispEdges">
                          <rect x="-2" y="-2" width={qr.size + 4} height={qr.size + 4} fill="#fff" />
                          <path d={qr.d} fill="#111" />
                        </svg>
                      ) : (
                        // slop-ok[rounded]: QR placeholder matches the plate
                        <span className="skeleton h-full w-full rounded-xs" />
                      )}
                    </div>
                    <p className="text-[12px] leading-[16px] text-ink-3">Or scan with your Android camera.</p>
                  </div>
                ) : null}
              </div>
            </div>
          </m.aside>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showPill ? (
          <m.div
            key="app-pill"
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduce ? 0 : 40, transition: { duration: 0.15 } }}
            transition={spring.snappy}
            // Sits above the chatbot launcher (56px at 12px / 24px) and the mobile tab bar.
            className="fixed right-0 z-40 bottom-[calc(var(--kw-bottom-ui,76px)+84px)] md:bottom-[100px]"
          >
            {/* slop-ok[rounded]: side tab, rounded on the open side only */}
            <div className="flex shadow-[var(--shadow-e2)] items-center rounded-l-full bg-ink text-surface">
              <button type="button" onClick={() => setOpen(true)} aria-label="Get the app: open the Kitabwalah app pop-up" className="press flex h-11 items-center gap-2 pl-2 pr-2.5 text-[13px] font-semibold">
                <span className="relative grid h-7 w-[17px] place-items-center rounded-xs border-[1.5px] border-brand bg-surface-2 after:absolute after:bottom-[2px] after:h-[2px] after:w-[6px] after:bg-brand after:content-['']" aria-hidden>
                  <span className="absolute -right-1 -top-1 h-2 w-2 circle bg-brand" />
                </span>
                Get the app
              </button>
              <button type="button" onClick={hide} aria-label="Hide for 7 days" className="hit-44 mr-1.5 grid h-6 w-6 place-items-center circle text-surface/70 hover:bg-surface/15 hover:text-surface">
                <Icon name="close" size={13} strokeWidth={2.2} />
              </button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
