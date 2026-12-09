"use client";
/**
 * Delivery check for one product, the app's flow:
 *   GET /catalog/delivery-promise?pincode=&productIds=  (date, charge, same-day)
 *   GET /delivery/serviceability/:pincode               (deliverable, COD, district)
 * The pincode is remembered in the shared location store.
 */
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { useLocation, type Serviceability } from "@/lib/location";
import { useHydrated } from "@/lib/useHydrated";
import { cleanDashes, rupees, toNumber } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";

interface Promise_ {
  pincode: string;
  deliverable: boolean;
  standard: { label?: string; byDate?: string; minDays?: number; maxDays?: number; charge?: string | null; freeDeliveryAbove?: string | null; cutoffApplied?: boolean } | null;
  sameDay: { available?: boolean; label?: string; message?: string; cutoffLabel?: string; charge?: string | null } | null;
}

interface Svc extends Serviceability {
  deliverable?: boolean;
  codAvailable?: boolean;
  district?: string | null;
  message?: string;
}

const clean = (s: string | undefined | null) => cleanDashes(s);

export function PincodeCheck({ productId }: { productId: number }) {
  const hydrated = useHydrated();
  const stored = useLocation((s) => s.pincode);
  const setLoc = useLocation((s) => s.set);
  const label = useLocation((s) => s.label);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const pin = hydrated ? stored : null;

  const q = useQuery({
    queryKey: ["pdp-delivery", pin, productId],
    enabled: !!pin && /^\d{6}$/.test(pin),
    queryFn: async () => {
      const [promise, svc] = await Promise.all([
        api<Promise_>("/catalog/delivery-promise", { query: { pincode: pin!, productIds: String(productId) } }).catch(() => null),
        api<Svc>(`/delivery/serviceability/${pin}`).catch(() => null),
      ]);
      return { promise, svc };
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(draft)) return;
    setLoc({ pincode: draft, label: label && label.includes(draft) ? label : draft, serviceability: null, addressId: null });
    setEditing(false);
  };

  const showForm = !pin || editing;
  const svc = q.data?.svc;
  const pr = q.data?.promise;
  const deliverable = pr?.deliverable ?? svc?.deliverable ?? svc?.serviceable;

  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-surface text-ink-2" aria-hidden>
        <Icon name="truck" size={18} />
      </span>
      <div className="min-w-0 flex-1">
      <p className="text-[13px] text-ink-3">Delivery</p>
      {showForm ? (
        <form onSubmit={submit} className="mt-2 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="Enter pincode"
            aria-label="Delivery pincode"
            className="h-10 min-w-0 flex-1 rounded-sm border border-line bg-surface px-3 text-[16px] tabular-nums sm:text-[15px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30"
          />
          <button type="submit" disabled={draft.length !== 6} className="h-10 shrink-0 rounded-sm bg-ink px-4 text-[14px] font-semibold text-surface transition-transform active:scale-[.97] disabled:bg-surface-3 disabled:text-ink-3">
            Check
          </button>
        </form>
      ) : (
        <div className="text-[15px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-ink-2">
              To <b className="font-semibold text-ink">{pin}</b>
              {svc?.district ? `, ${svc.district}` : ""}
            </span>
            <button type="button" onClick={() => { setDraft(pin ?? ""); setEditing(true); }} className="text-[15px] font-semibold text-link hover:underline">
              Change
            </button>
          </div>
          {q.isLoading ? (
            <div className="skeleton mt-2 h-4 w-2/3" />
          ) : deliverable === false ? (
            <p className="mt-1.5 font-semibold text-bad">{clean(svc?.message) || "We do not deliver to this pincode yet."}</p>
          ) : pr || svc ? (
            <ul className="mt-1 space-y-0.5 text-[14px]">
              {pr?.sameDay?.available ? (
                <li className="flex items-start gap-1.5 font-semibold text-ok">
                  <Icon name="bolt" size={16} className="mt-0.5 shrink-0" />
                  {clean(pr.sameDay.label || pr.sameDay.message) || "Same-day delivery available"}
                </li>
              ) : null}
              {pr?.standard?.label ? (
                <li className="font-semibold text-ok">{clean(pr.standard.label)}</li>
              ) : null}
              {pr?.standard?.charge !== undefined && pr?.standard?.charge !== null ? (
                <li className="text-ink-3">
                  {toNumber(pr.standard.charge) === 0 ? "Free delivery" : `Delivery charge ${rupees(pr.standard.charge)}`}
                  {pr.standard.freeDeliveryAbove ? `, free on orders above ${rupees(pr.standard.freeDeliveryAbove)}` : ""}
                </li>
              ) : null}
              {svc?.codAvailable !== undefined ? <li className="text-ink-3">{svc.codAvailable ? "Cash on delivery available" : "Cash on delivery not available here"}</li> : null}
            </ul>
          ) : (
            <p className="mt-1.5 text-ink-3">Could not check this pincode right now.</p>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
