"use client";
/**
 * Same-day slide in the hero, drawn in code with the app's scooter art.
 * Like the app (hooks/useSameDayAvailable.ts), it reads
 * GET /delivery/serviceability/:pincode: when the saved pincode has same-day
 * products it shows the API's own message; when the pincode has none the
 * slide is dropped; with no pincode it asks for one. No times or prices are
 * written here.
 */
import Link from "next/link";
import { m, useReducedMotion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "@/lib/location";
import { useHydrated } from "@/lib/useHydrated";
import { deliveryApi } from "@/components/checkout/commerce";
import { Icon } from "@/components/ui/Icon";
import { Scooter, ScooterSpeed } from "./ServiceArt";

export interface SameDayPromo {
  /** The saved pincode has no same-day products: leave the slide out. */
  hide: boolean;
  available: boolean;
  message: string | null;
  label: string | null;
}

export function useSameDayPromo(): SameDayPromo {
  const hydrated = useHydrated();
  const pincode = useLocation((s) => s.pincode);
  const label = useLocation((s) => s.label);
  const q = useQuery({
    queryKey: ["serviceability", pincode],
    queryFn: () => deliveryApi.serviceability(pincode as string),
    enabled: hydrated && !!pincode,
    staleTime: 10 * 60_000,
  });
  const available = !!pincode && q.data?.sameDayProducts === true;
  return {
    hide: hydrated && !!pincode && q.isSuccess && !available,
    available,
    message: available ? q.data?.message || null : null,
    label: pincode ? label : null,
  };
}

export function SameDaySlide({ active, promo }: { active: boolean; promo: SameDayPromo }) {
  const reduce = useReducedMotion();
  const { available, message, label } = promo;
  return (
    <Link href="/same-day" className="group/sd relative flex h-full w-full items-center overflow-hidden bg-sameday-tint text-sameday-deep">
      {/* Road and soft sun, flat shapes in the slide's own hues. */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 400 200">
        <circle cx="330" cy="62" r="78" fill="var(--color-sameday)" opacity=".12" />
        <rect x="0" y="168" width="400" height="32" fill="var(--color-sameday)" opacity=".14" />
        <path d="M150 184h34M214 184h34M278 184h34M342 184h34" stroke="var(--color-surface)" strokeWidth="3" strokeLinecap="round" opacity=".9" />
      </svg>
      <div className="relative z-10 w-[58%] pl-5 sm:pl-8 md:w-[52%] md:pl-14 lg:pl-20">
        <h2 className="text-[22px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[30px] md:text-[44px] lg:text-[52px]">Same-day delivery</h2>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-[18px] opacity-85 sm:text-[15px] sm:leading-[21px] md:mt-3 md:text-[19px] md:leading-[27px]">
          {available && message ? message : "Books and stationery we can deliver today at your pincode."}
        </p>
        {available && label ? <p className="mt-1 hidden text-[15px] font-semibold md:block">Delivering to {label}</p> : null}
        <span className="mt-3 inline-flex h-8 items-center gap-1 circle bg-sameday-deep px-3.5 text-[13px] font-semibold text-surface transition-transform group-hover/sd:translate-x-0.5 md:mt-6 md:h-11 md:px-5 md:text-[16px]">
          {available ? "Shop same-day" : "Check your pincode"}
          <Icon name="chevronRight" size={16} strokeWidth={2.4} />
        </span>
      </div>
      <div aria-hidden className="absolute bottom-[12%] right-[3%] h-[66%] w-[44%] md:right-[7%] md:h-[64%] md:w-[34%]">
        <ScooterSpeed className="absolute inset-0 h-full w-full text-sameday" />
        <m.div className="absolute inset-0" initial={false} animate={active && !reduce ? { x: [-28, 0] } : { x: 0 }} transition={{ type: "spring", visualDuration: 0.6, bounce: 0.2 }}>
          <Scooter className="h-full w-full" />
        </m.div>
      </div>
    </Link>
  );
}
