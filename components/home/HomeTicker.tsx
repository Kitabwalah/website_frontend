"use client";
/**
 * Announcement ticker under the header. Real items only: same-day delivery
 * (from the serviceability API for the saved pincode), the Android app, the
 * print store and the used-book exchange. Scrolls slowly, pauses on hover or
 * focus; with reduced motion it is a static, swipeable row.
 */
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PLAY_STORE_URL } from "@/lib/config";
import { useSameDayPromo } from "./SameDaySlide";

interface Item {
  key: string;
  label: string;
  href: string;
  external?: boolean;
  icon: IconName;
}

export function HomeTicker() {
  const reduce = useReducedMotion();
  const sameDay = useSameDayPromo();
  const [paused, setPaused] = useState(false);
  const items: Item[] = [];
  if (sameDay.available) items.push({ key: "sd", label: sameDay.message || "Same-day delivery at your pincode", href: "/same-day", icon: "bolt" });
  items.push(
    { key: "print", label: "Print store: upload a PDF and get it delivered", href: "/print", icon: "printer" },
    { key: "app", label: "Get the Kitabwalah Android app", href: PLAY_STORE_URL, external: true, icon: "phone" },
    { key: "used", label: "Sell or buy used books", href: "/used-books", icon: "book" },
  );
  const row = (copy: number) =>
    items.map((it) => {
      const cls = "press inline-flex h-9 shrink-0 items-center gap-2 px-6 text-[13px] font-medium text-ink-2 hover:text-ink";
      const inner = (
        <>
          <Icon name={it.icon} size={15} strokeWidth={2} className="text-ink-3" />
          {it.label}
        </>
      );
      return it.external ? (
        <a key={`${copy}-${it.key}`} href={it.href} target="_blank" rel="noopener" className={cls} aria-hidden={copy > 0 || undefined} tabIndex={copy > 0 ? -1 : undefined}>
          {inner}
        </a>
      ) : (
        <Link key={`${copy}-${it.key}`} href={it.href} prefetch={false} className={cls} aria-hidden={copy > 0 || undefined} tabIndex={copy > 0 ? -1 : undefined}>
          {inner}
        </Link>
      );
    });
  return (
    <div
      aria-label="Kitabwalah services"
      role="region"
      // slop-ok[gradient]: edge fade mask on the ticker, not a decorative gradient
      className="relative h-9 overflow-hidden bg-brand-tint-2 [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {reduce ? (
        <div className="no-scrollbar flex overflow-x-auto">{row(0)}</div>
      ) : (
        <>
        <div className="flex w-max motion-reduce:animate-none" style={{ animation: `kw-ticker ${Math.max(24, items.length * 9)}s linear infinite`, animationPlayState: paused ? "paused" : "running" }}>
          <div className="flex">{row(0)}</div>
          <div className="flex">{row(1)}</div>
        </div>
        <style>{"@keyframes kw-ticker{to{transform:translateX(-50%)}}"}</style>
        </>
      )}
    </div>
  );
}
