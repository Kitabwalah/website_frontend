"use client";
/** Standard / same-day choice with the delivery promise for the address
 *  pincode (GET /catalog/delivery-promise, DELIVERY_PROMISE_SPEC §4).
 *  Same-day shows only when the server offers it for the whole cart. */
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn, rupees, toNumber } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { deliveryApi, type DeliveryPromiseRaw, type QuoteResponse } from "./commerce";
import { useCheckout } from "./checkoutState";

export function useDeliveryPromise(pincode: string | null | undefined, productIds: number[]) {
  const ids = [...new Set(productIds)].sort((a, b) => a - b).slice(0, 50);
  return useQuery({
    queryKey: ["promise", pincode, ids.join(",")],
    queryFn: () => deliveryApi.promise(pincode as string, ids),
    enabled: !!pincode && /^\d{6}$/.test(pincode),
    staleTime: 60_000,
  });
}

function clock(iso: string | null | undefined) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function chargeText(c: string | null | undefined) {
  if (c == null) return null;
  return toNumber(c) === 0 ? "Free" : rupees(c);
}

export function DeliveryOptions({ promise, quote, loading }: { promise: DeliveryPromiseRaw | null | undefined; quote: QuoteResponse | null | undefined; loading?: boolean }) {
  const option = useCheckout((s) => s.deliveryOption);
  const set = useCheckout((s) => s.set);
  const sameDay = promise?.sameDay?.available ? promise.sameDay : null;

  // Same-day closed or not offered: fall back to standard (what the server would do anyway)
  useEffect(() => {
    if (option === "same_day" && promise && !sameDay) set({ deliveryOption: "standard" });
  }, [option, promise, sameDay, set]);

  if (loading) return <div className="skeleton h-16 rounded-md" />;
  if (!promise) return null;
  if (!promise.deliverable) {
    return <p className="rounded-md bg-bad-ground px-3 py-2 text-[13px] text-bad">{promise.reason || "We do not deliver to this pincode yet."}</p>;
  }

  const quoted = quote?.delivery?.option ?? null;
  const fee = quote ? quote.summary.deliveryFee : null;
  const rows = [
    {
      key: "standard" as const,
      title: "Standard delivery",
      when: promise.standard?.label ?? null,
      charge: quoted === "standard" && fee != null ? chargeText(fee) : chargeText(promise.standard?.charge),
    },
    ...(sameDay
      ? [
          {
            key: "same_day" as const,
            title: "Same-day delivery",
            when: sameDay.label || (clock(sameDay.deliverBy) ? `Get it today by ${clock(sameDay.deliverBy)}` : "Today"),
            charge: quoted === "same_day" && fee != null ? chargeText(fee) : chargeText(sameDay.charge),
          },
        ]
      : []),
  ];

  return (
    <div role="radiogroup" aria-label="Delivery option" className="space-y-2">
      {rows.map((r) => {
        const on = option === r.key;
        return (
          <button
            key={r.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => set({ deliveryOption: r.key })}
            className={cn("flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left", on ? "border-ink bg-surface" : "border-line hover:border-ink-3")}
          >
            <span className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-full border-2", on ? "border-ink" : "border-line-strong")} aria-hidden>
              {on ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}
            </span>
            <Icon name={r.key === "same_day" ? "bolt" : "truck"} size={18} className="shrink-0 text-ink-2" />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold text-ink">{r.title}</span>
              {r.when ? <span className="block text-[13px] text-ok">{r.when}</span> : null}
            </span>
            {r.charge ? <span className={cn("text-[13px] font-semibold tabular-nums", r.charge === "Free" ? "text-ok" : "text-ink")}>{r.charge}</span> : null}
          </button>
        );
      })}
      {sameDay && sameDay.orderWithinMinutes && sameDay.orderWithinMinutes > 0 ? (
        <p className="text-[12px] text-ink-3">
          Order within {Math.floor(sameDay.orderWithinMinutes / 60) ? `${Math.floor(sameDay.orderWithinMinutes / 60)} h ` : ""}
          {Math.ceil(sameDay.orderWithinMinutes % 60)} m for same-day delivery.
        </p>
      ) : null}
    </div>
  );
}
