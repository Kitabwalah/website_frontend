"use client";
import { asset } from "@/lib/assets";
/**
 * First-visit location prompt. With no delivery location saved, a small card
 * hangs under the header's "Delivering to" capsule and offers to detect the
 * location. Geolocation is requested only when the customer taps "Detect my
 * location"; the pincode from GET /geo/reverse is checked against
 * /delivery/serviceability and becomes the delivery context. Signed-in
 * customers are offered their saved addresses first. "Not now" is remembered
 * for 7 days. Nothing is chosen without a tap.
 */
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { useEffect, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@/lib/location";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { useHydrated } from "@/lib/useHydrated";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { spring } from "@/components/motion/tokens";
import { e2, r20 } from "@/components/services/shape";
import { cn } from "@/lib/format";
import { addressApi } from "@/components/checkout/commerce";
import { useDeliveryLocation, useGeoPermission } from "@/components/layout/LocationPicker";
import { dismissedWithin, isQuietPath, rememberDismiss, useFirstVisit } from "./firstVisit";

const KEY = "kw-location-prompt";
const CAPSULE = 'button[aria-label="Choose delivery location"]';
const WIDTH = 340;

/** Fixed position just under the visible location capsule; null when it is off screen. */
function useAnchor(active: boolean) {
  const [style, setStyle] = useState<CSSProperties | null>(null);
  useEffect(() => {
    if (!active) return;
    const place = () => {
      const el = Array.from(document.querySelectorAll<HTMLElement>(CAPSULE)).find((b) => b.offsetParent !== null);
      const r = el?.getBoundingClientRect();
      if (!r || r.bottom < 8) return setStyle(null);
      const vw = window.innerWidth;
      const w = Math.min(WIDTH, vw - 24);
      setStyle({ top: r.bottom + 10, left: Math.max(12, Math.min(r.left, vw - w - 12)), width: w, ["--kw-arrow" as string]: `${Math.max(16, r.left + 22 - Math.max(12, Math.min(r.left, vw - w - 12)))}px` });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [active]);
  return style;
}

export function LocationNudge() {
  const hydrated = useHydrated();
  const path = usePathname() ?? "/";
  const pincode = useLocation((s) => s.pincode);
  const pickerOpen = useLocation((s) => s.pickerOpen);
  const openPicker = useLocation((s) => s.openPicker);
  const token = useAuth((s) => s.token);
  const setShown = useFirstVisit((s) => s.setNudgeShown);
  const { detect } = useDeliveryLocation();
  const geo = useGeoPermission();
  const reduce = useReducedMotion();
  // Only read on the client; the card never renders before hydration anyway.
  const [dismissed, setDismissed] = useState(() => typeof window === "undefined" || dismissedWithin(KEY));
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Wait a beat so the page paints first.
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);

  const addresses = useQuery({ queryKey: ["addresses"], queryFn: addressApi.list, enabled: hydrated && !!token && !pincode && !dismissed });
  const savedCount = addresses.data?.length ?? 0;

  const want = hydrated && ready && !pincode && !dismissed && !pickerOpen && !isQuietPath(path);
  const anchor = useAnchor(want);
  const visible = want && !!anchor;

  useEffect(() => setShown(visible), [visible, setShown]);

  const close = () => {
    rememberDismiss(KEY);
    setDismissed(true);
  };

  const onDetect = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await detect();
      if (!r.deliverable) setError(r.message);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const geoUsable = geo !== "unsupported" && geo !== "denied";
  const showSaved = !!token && savedCount > 0;

  return (
    <AnimatePresence>
      {visible ? (
        <m.div
          key="loc-nudge"
          role="dialog"
          aria-modal="false"
          aria-labelledby="loc-nudge-title"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: 0.16 } }}
          transition={spring.snappy}
          style={anchor ?? undefined}
          className={cn("fixed z-[60] origin-top-left bg-surface p-4 pt-3.5", r20, e2)}
        >
          {/* Little pointer up to the capsule. */}
          <span aria-hidden className="absolute -top-1.5 left-[var(--kw-arrow)] h-3 w-3 rotate-45 bg-surface" />
          <div className="flex items-start gap-3">
            {/* The app's location mascot, cropped to the boy with the pin. */}
            {/* slop-ok[rounded]: brief v3 §6.1 r-md art plate */}
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-brand-tint">
              <Image src={asset("/illustrations/location.webp")} alt="" width={999} height={358} sizes="168px" className="absolute left-[-52px] top-[2px] h-auto w-[168px] max-w-none" />
            </div>
            <div className="min-w-0 flex-1 pr-5">
              <h2 id="loc-nudge-title" className="text-[16px] font-semibold leading-[21px] text-ink">
                Where should we deliver?
              </h2>
              <p className="mt-0.5 text-[14px] leading-[19px] text-ink-3">See prices, delivery and same-day options for your area.</p>
            </div>
          </div>
          <button type="button" onClick={close} aria-label="Not now" className="hit-44 absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center circle text-ink-3 hover:bg-surface-3 hover:text-ink">
            <Icon name="close" size={16} strokeWidth={2} />
          </button>
          {error ? (
            <p role="alert" className="mt-3 rounded-sm bg-bad-ground px-3 py-2 text-[13px] text-bad">
              {error}
            </p>
          ) : null}
          <div className="mt-3.5 flex gap-2">
            {showSaved ? (
              <Button size="sm" className="flex-1" onClick={openPicker}>
                Choose a saved address
              </Button>
            ) : null}
            {geoUsable ? (
              <Button size="sm" variant={showSaved ? "secondary" : "primary"} className="flex-1" loading={busy} onClick={onDetect}>
                <Icon name="pin" size={16} />
                Detect my location
              </Button>
            ) : null}
            {!showSaved ? (
              <Button size="sm" variant="secondary" className={geoUsable ? "" : "flex-1"} onClick={openPicker}>
                Enter pincode
              </Button>
            ) : null}
          </div>
          {geo === "denied" ? <p className="mt-2 text-[12px] text-ink-3">Location is blocked for this site, so enter a pincode instead.</p> : null}
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
