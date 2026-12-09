"use client";
import { useEffect, useState } from "react";
import { useHydrated } from "@/lib/useHydrated";
import { NumberRoll } from "@/components/motion/NumberRoll";
import { ButtonLink } from "@/components/ui/Button";
import { ExamCalendar } from "./ServiceArt";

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
    <section
      // slop-ok[rounded]: brief v3 §13.1 item 7, the deal timer on a sale-tint r-xl tile
      className="flex flex-col gap-5 rounded-xl bg-sale-ground p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      aria-label={card.examTitle}
    >
      <div className="flex items-center gap-4">
        <ExamCalendar className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
        <div>
        <h2 className="text-[22px] font-bold leading-tight tracking-[-0.004em] text-ink sm:text-[28px]">{card.examTitle}</h2>
        {card.subtitle ? <p className="mt-1 text-[15px] text-ink-2">{card.subtitle}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div>
          {card.countdownTitle ? <p className="mb-1.5 text-[13px] font-semibold text-sale">{card.countdownTitle}</p> : null}
          <div className="flex gap-2" aria-live="off">
            {cells.map(([label, v]) => (
              // slop-ok[rounded]: brief v3 §6.1 r-md timer cells
              <span key={label} className="grid min-w-[56px] place-items-center rounded-md bg-surface px-2 py-2">
                <span className="font-display text-[22px] font-bold leading-none text-sale">{hydrated ? <NumberRoll value={v} format={(n) => String(n).padStart(2, "0")} /> : "--"}</span>
                <span className="mt-1 text-[11px] font-medium text-ink-3">{label}</span>
              </span>
            ))}
          </div>
        </div>
        <ButtonLink href={`/search?q=${encodeURIComponent(card.examTitle)}`} size="md" glow>
          {card.buttonLabel || "Shop books"}
        </ButtonLink>
      </div>
    </section>
  );
}
