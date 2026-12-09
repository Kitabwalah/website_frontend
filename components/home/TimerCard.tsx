"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/useHydrated";

export interface TimerCardData {
  examTitle: string;
  subtitle?: string | null;
  targetDate: string;
  buttonLabel?: string;
  countdownTitle?: string | null;
  countdownSubtitle?: string | null;
}

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** The admin's one live exam countdown (GET /catalog/timer-card). */
export function TimerCard({ card }: { card: TimerCardData }) {
  const target = new Date(card.targetDate).getTime();
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!Number.isFinite(target)) return null;
  const left = parts(target - now);
  if (hydrated && target - now <= 0) return null;
  const cells: [string, number][] = [["Days", left.d], ["Hours", left.h], ["Min", left.m], ["Sec", left.s]];
  return (
    <section className="flex flex-col gap-4 rounded-lg bg-ink p-4 text-surface sm:flex-row sm:items-center sm:justify-between sm:p-5" aria-label={card.examTitle}>
      <div>
        <h2 className="text-[18px] font-extrabold leading-tight sm:text-[22px]">{card.examTitle}</h2>
        {card.subtitle ? <p className="mt-1 text-[13px] text-surface/75">{card.subtitle}</p> : null}
      </div>
      <div className="flex items-center gap-4">
        <div>
          {card.countdownTitle ? <p className="mb-1 text-[12px] font-semibold text-surface/75">{card.countdownTitle}</p> : null}
          <div className="flex gap-1.5" aria-live="off">
            {cells.map(([label, v]) => (
              <span key={label} className="grid min-w-[52px] place-items-center rounded-md bg-surface/10 px-2 py-1.5">
                <span className="text-[20px] font-extrabold tabular-nums leading-none">{hydrated ? String(v).padStart(2, "0") : "--"}</span>
                <span className="mt-1 text-[10px] text-surface/70">{label}</span>
              </span>
            ))}
          </div>
        </div>
        <Link href={`/search?q=${encodeURIComponent(card.examTitle)}`} className="inline-flex h-10 shrink-0 items-center rounded-md bg-brand px-4 text-[13px] font-bold text-brand-ink hover:bg-brand-dark">
          {card.buttonLabel || "Shop books"}
        </Link>
      </div>
    </section>
  );
}
