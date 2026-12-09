"use client";
/**
 * /account/coupons (app screens/Coupons): GET /users/coupons { available, used }.
 * Available coupons start under a gold foil the customer scratches off
 * (pointer drag on a canvas; revealed past 45%, like the app's ScratchSurface)
 * or opens with the "Reveal without scratching" button. Revealed ids are kept
 * on this device.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn, formatDate, rupees } from "@/lib/format";
import { Badge, EmptyState } from "@/components/checkout/kit";
import { Segmented } from "@/components/ui/Segmented";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { couponHeadline, getCoupons, type AvailableCoupon, type UsedCoupon } from "@/components/checkout/commerce";
import { ErrorPanel, ListSkeleton, PageTitle } from "@/components/account/AccountShell";
import { CouponArt } from "./art";
import s from "./profile.module.css";

const STORE = "kw-coupons-revealed";
const GRID = 14;
const THRESHOLD = 0.45;

function readRevealed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORE) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

async function copy(code: string) {
  try {
    await navigator.clipboard.writeText(code);
    toast.ok(`${code} copied`);
  } catch {
    toast.info(code);
  }
}

export function CouponsPage() {
  const q = useQuery({ queryKey: ["coupons"], queryFn: getCoupons });
  const [tab, setTab] = useState<"available" | "used">("available");
  // Rendered only after hydration (AccountShell gates on it), so localStorage is safe here.
  const [revealed, setRevealed] = useState<Set<string>>(() => (typeof window === "undefined" ? new Set() : readRevealed()));

  const reveal = useCallback((id: string) => {
    setRevealed((prev) => {
      const next = new Set(prev).add(id);
      try {
        localStorage.setItem(STORE, JSON.stringify([...next].slice(-200)));
      } catch {
        /* private mode */
      }
      return next;
    });
  }, []);

  const avail = q.data?.available ?? [];
  const used = q.data?.used ?? [];
  const toScratch = avail.filter((c) => !revealed.has(String(c.id))).length;

  return (
    <div>
      <PageTitle title="Coupons" />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.data && !avail.length && !used.length ? (
        <div className={s.cardXl}>
          <EmptyState art={<CouponArt className="mb-5" />} title="No coupons right now" body="New offers for your account will show up here. Check back after your next order." />
        </div>
      ) : q.data ? (
        <div className="space-y-4">
          <Segmented
            label="Coupons"
            value={tab}
            onChange={setTab}
            className="sm:max-w-sm"
            options={[
              { value: "available", label: `Available (${avail.length})` },
              { value: "used", label: `Used (${used.length})` },
            ]}
          />
          {tab === "available" ? (
            avail.length ? (
              <>
                <div className={cn(s.card, "flex items-center gap-3 px-4 py-3")}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center circle bg-brand-tint">
                    <Icon name="star" size={18} filled className="text-used" />
                  </span>
                  <p className="text-[14px] text-ink-2">
                    <span className="font-semibold text-ink">{toScratch ? `${toScratch} waiting for you.` : "All scratched."}</span>{" "}
                    {toScratch ? "Rub the foil with your finger or mouse to see the offer." : "Your codes are below."}
                  </p>
                </div>
                <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-3" /* slop-ok[three-up]: coupon tickets are data cards */>
                  {avail.map((c) => (
                    <li key={c.id}>
                      <AvailableTicket c={c} revealed={revealed.has(String(c.id))} onReveal={() => reveal(String(c.id))} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className={s.cardXl}>
                <EmptyState art={<CouponArt className="mb-5" />} title="No coupons to use right now" body="New offers for your account will show up here." />
              </div>
            )
          ) : used.length ? (
            <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-3" /* slop-ok[three-up]: coupon tickets are data cards */>
              {used.map((c) => (
                <li key={c.id}>
                  <UsedTicket c={c} />
                </li>
              ))}
            </ul>
          ) : (
            <div className={s.cardXl}>
              <EmptyState art={<CouponArt className="mb-5" />} title="You have not used a coupon yet" body="Coupons you apply at checkout show up here with what you saved." />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function conditions(c: AvailableCoupon) {
  return [
    c.minOrderAmount ? `On orders above ${rupees(c.minOrderAmount)}` : "No minimum order",
    c.isFirstOrderOnly ? "First order only" : null,
    c.prepaidOnly ? "Online payment only" : null,
    c.autoApply ? "Applied automatically" : null,
  ].filter(Boolean) as string[];
}

function AvailableTicket({ c, revealed, onReveal }: { c: AvailableCoupon; revealed: boolean; onReveal: () => void }) {
  const cond = conditions(c);
  return (
    <article className={s.ticket} aria-label={revealed ? `${couponHeadline(c)}, code ${c.code}` : "Scratch card"}>
      <div className="flex h-full min-h-[188px] flex-col">
        <div className="flex-1 px-4 pb-3 pt-4">
          <p className="text-[19px] font-extrabold leading-[24px] text-ink">{couponHeadline(c)}</p>
          {c.description ? <p className="mt-1 line-clamp-2 text-[13px] text-ink-2">{c.description}</p> : null}
          <p className="mt-1 text-[12px] text-ink-3">{cond.join(". ")}</p>
        </div>
        <div className={cn("mx-4", s.dash)} />
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <button type="button" onClick={() => copy(c.code)} className={cn("flex min-w-0 items-center gap-1.5 border border-dashed border-[#e6b830] bg-[#fffbeb] px-2.5 py-1.5 text-[14px] text-ink", s["r-md"], s.code)} aria-label={`Copy code ${c.code}`} tabIndex={revealed ? 0 : -1}>
            <span className="truncate">{c.code}</span>
            <Icon name="copy" size={14} className="shrink-0" />
          </button>
          {c.validUntil ? (
            <span className="shrink-0 text-[12px] font-semibold text-bad">Till {formatDate(c.validUntil, { day: "numeric", month: "short" })}</span>
          ) : (
            <Link href="/cart" className={cn(s.useBtn, "inline-flex shrink-0 items-center")} tabIndex={revealed ? 0 : -1}>
              Use this
            </Link>
          )}
        </div>
        {c.terms?.length && revealed ? (
          <details className="border-t border-line-soft px-4 py-2 text-[12px] text-ink-3">
            <summary className="cursor-pointer font-semibold text-ink-2">Terms</summary>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {c.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      {!revealed ? <ScratchFoil onDone={onReveal} /> : null}
    </article>
  );
}

function UsedTicket({ c }: { c: UsedCoupon }) {
  return (
    <article className={cn(s.ticket, s.ticketUsed)}>
      <div className="flex h-full min-h-[188px] flex-col">
        <div className="flex-1 px-4 pb-3 pt-4">
          <p className="text-[19px] font-extrabold leading-[24px] text-ink-2">{couponHeadline({ ...c, maxDiscountAmount: null })}</p>
          {c.description ? <p className="mt-1 line-clamp-2 text-[13px] text-ink-3">{c.description}</p> : null}
          <p className="mt-1 text-[13px] font-semibold text-ok">You saved {rupees(c.discountApplied)}</p>
        </div>
        <div className={cn("mx-4", s.dash)} />
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <span className={cn("truncate text-[14px] text-ink-3", s.code)}>{c.code}</span>
          <Badge tone="slate">Used</Badge>
        </div>
        <p className="px-4 pb-3 text-[12px] text-ink-3">
          {formatDate(c.usedAt)}
          {c.orderId ? (
            <Link href={`/account/orders/${c.orderId}`} className="ml-2 font-semibold text-link hover:underline">
              View order
            </Link>
          ) : null}
        </p>
      </div>
    </article>
  );
}

/** Gold foil on a canvas. Drag to scratch; at 45% of a 14×14 grid it fades away. */
function ScratchFoil({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cells = useRef<Uint8Array>(new Uint8Array(GRID * GRID));
  const marked = useRef(0);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [gone, setGone] = useState(false);

  const finish = useCallback(() => {
    if (gone) return;
    setGone(true);
    window.setTimeout(onDone, 340);
  }, [gone, onDone]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const paint = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      // The app's foil colours (ScratchSurface)
      const g = ctx.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, "#F7C64A");
      g.addColorStop(0.4, "#E9A02A");
      g.addColorStop(0.62, "#F6D077");
      g.addColorStop(1, "#D8801C");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, r.width, r.height);
      ctx.fillStyle = "rgba(255,255,255,.16)";
      for (let i = -r.height; i < r.width; i += 18) {
        ctx.beginPath();
        ctx.moveTo(i, r.height);
        ctx.lineTo(i + r.height, 0);
        ctx.lineTo(i + r.height + 6, 0);
        ctx.lineTo(i + 6, r.height);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(43,33,24,.85)";
      ctx.font = "700 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Scratch here", r.width / 2, r.height / 2 - 6);
      ctx.font = "500 12px system-ui, sans-serif";
      ctx.fillStyle = "rgba(43,33,24,.65)";
      ctx.fillText("to see your offer", r.width / 2, r.height / 2 + 12);
    };
    paint();
    cells.current.fill(0);
    marked.current = 0;
  }, []);

  const scratchAt = (x: number, y: number) => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const r = cv.getBoundingClientRect();
    const brush = Math.max(17, r.width * 0.11);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineWidth = brush * 2;
    ctx.beginPath();
    const from = last.current ?? { x, y };
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    last.current = { x, y };
    // mark grid cells under the brush (app scratchProgress)
    const cw = r.width / GRID;
    const ch = r.height / GRID;
    for (let i = Math.floor((x - brush) / cw); i <= Math.floor((x + brush) / cw); i++) {
      for (let j = Math.floor((y - brush) / ch); j <= Math.floor((y + brush) / ch); j++) {
        if (i < 0 || j < 0 || i >= GRID || j >= GRID) continue;
        const dx = (i + 0.5) * cw - x;
        const dy = (j + 0.5) * ch - y;
        if (dx * dx + dy * dy <= brush * brush && !cells.current[j * GRID + i]) {
          cells.current[j * GRID + i] = 1;
          marked.current += 1;
        }
      }
    }
    if (marked.current / (GRID * GRID) >= THRESHOLD) finish();
  };

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <>
      <canvas
        ref={ref}
        className={cn(s.foil, gone && s.foilGone)}
        aria-hidden
        onPointerDown={(e) => {
          drawing.current = true;
          last.current = null;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = point(e);
          scratchAt(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const p = point(e);
          scratchAt(p.x, p.y);
        }}
        onPointerUp={() => {
          drawing.current = false;
          last.current = null;
        }}
        onPointerCancel={() => {
          drawing.current = false;
          last.current = null;
        }}
      />
      {!gone ? (
        <button type="button" className={s.revealBtn} onClick={finish}>
          Reveal without scratching
        </button>
      ) : null}
    </>
  );
}
