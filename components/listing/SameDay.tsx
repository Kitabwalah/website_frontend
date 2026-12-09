"use client";
/**
 * Same-day: a module, not a category (owner decision 2026-12-03). Everything
 * depends on the delivery pincode, so it runs in the browser:
 *   GET /catalog/same-day?pincode=            is it on here, cutoff, message
 *   GET /catalog/same-day/categories?pincode= real top-level categories + counts
 *   GET /catalog/products?sameDay=true&sameDayPincode=&categories=<slug>
 */
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { useLocation } from "@/lib/location";
import { useHydrated } from "@/lib/useHydrated";
import { cleanDashes, cn, decodeEntities, rupees } from "@/lib/format";
import type { Paged, ProductCard as P } from "@/lib/types";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { Button, EmptyState } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";

interface SameDayInfo {
  pincode: string;
  available: boolean;
  reason: string | null;
  cutoffLabel?: string;
  message?: string;
  charge?: string | null;
  freeDeliveryAbove?: string | null;
}

export function SameDay() {
  const hydrated = useHydrated();
  const pincode = useLocation((s) => s.pincode);
  const openPicker = useLocation((s) => s.openPicker);
  const setLoc = useLocation((s) => s.set);
  const [draft, setDraft] = useState("");
  const [tab, setTab] = useState<string>("all");

  const info = useQuery({
    queryKey: ["same-day", pincode],
    enabled: !!pincode,
    queryFn: () => api<SameDayInfo>("/catalog/same-day", { query: { pincode: pincode! } }),
  });
  const available = info.data?.available === true;
  const cats = useQuery({
    queryKey: ["same-day-cats", pincode],
    enabled: available,
    queryFn: () => api<{ slug: string; name: string; count: number }[]>("/catalog/same-day/categories", { query: { pincode: pincode! } }),
  });
  const list = useQuery({
    queryKey: ["same-day-products", pincode, tab],
    enabled: available && tab !== "all",
    queryFn: () => api<Paged<P>>("/catalog/products", { query: { sameDay: true, sameDayPincode: pincode!, categories: [tab], limit: 60, sortBy: "popularity" } }),
  });

  if (!hydrated) return <Skeletons />;

  if (!pincode) {
    return (
      /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
      <div className="rounded-lg bg-surface p-5">
        <h2 className="text-[17px] font-semibold text-ink">Enter your pincode</h2>
        <p className="mt-1 text-[13px] text-ink-3">Same-day delivery depends on where you are. Tell us your pincode to see what can reach you today.</p>
        <form
          className="mt-3 flex max-w-sm gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^\d{6}$/.test(draft)) setLoc({ pincode: draft, label: draft });
          }}
        >
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <input value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="6-digit pincode" aria-label="Pincode" className="h-10 flex-1 rounded-md border border-line bg-surface px-3.5 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
          <Button type="submit" disabled={draft.length !== 6}>Check</Button>
        </form>
        <button type="button" onClick={openPicker} className="mt-2 text-[13px] font-semibold text-ink-2 underline">Choose a saved address</button>
      </div>
    );
  }

  if (info.isLoading) return <Skeletons />;
  if (info.isError) return <EmptyState title="Could not check same-day delivery" body="Please try again in a moment." />;

  if (!available) {
    return (
      /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
      <div className="rounded-lg bg-surface">
        <EmptyState
          icon={<Icon name="bolt" size={36} />}
          title={`Same-day delivery is not available at ${pincode}`}
          body={info.data?.reason ?? "Standard delivery still reaches this pincode."}
          action={<Button variant="secondary" onClick={openPicker}>Change pincode</Button>}
        />
      </div>
    );
  }

  const d = info.data!;
  const categories = cats.data ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-1 rounded-sm border border-ok/30 bg-ok-ground p-3 text-[13px] text-ok sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 font-bold">
          <Icon name="bolt" size={18} />
          {cleanDashes(d.message)}
        </span>
        <span className="text-ink-2">
          Order before {d.cutoffLabel} for {pincode}
          {d.charge ? `. Same-day charge ${rupees(d.charge)}` : ""}
          {d.freeDeliveryAbove ? `, free above ${rupees(d.freeDeliveryAbove)}` : ""}
          {" "}
          <button type="button" onClick={openPicker} className="font-semibold underline">Change</button>
        </span>
      </div>

      <div role="tablist" aria-label="Same-day categories" className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {[{ slug: "all", name: "All", count: categories.reduce((n, c) => n + c.count, 0) }, ...categories].map((c) => (
          <button
            key={c.slug}
            role="tab"
            type="button"
            aria-selected={tab === c.slug}
            onClick={() => setTab(c.slug)}
            className={cn("h-9 shrink-0 rounded-sm border px-3 text-[13px] font-semibold", tab === c.slug ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink-2 hover:border-ink-3")}
          >
            {decodeEntities(c.name)} <span className="opacity-70">({c.count})</span>
          </button>
        ))}
      </div>

      {tab === "all" ? (
        cats.isLoading ? (
          <Skeletons />
        ) : categories.length ? (
          categories.map((c) => <CategoryGroup key={c.slug} pincode={pincode} cat={c} onAll={() => setTab(c.slug)} />)
        ) : (
          <EmptyState title="No same-day products here yet" />
        )
      ) : list.isLoading ? (
        <Skeletons />
      ) : (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {(list.data?.items ?? []).map((p) => (
            <li key={p.id}><ProductCard p={p} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CategoryGroup({ pincode, cat, onAll }: { pincode: string; cat: { slug: string; name: string; count: number }; onAll: () => void }) {
  const q = useQuery({
    queryKey: ["same-day-group", pincode, cat.slug],
    queryFn: () => api<Paged<P>>("/catalog/products", { query: { sameDay: true, sameDayPincode: pincode, categories: [cat.slug], limit: 12, sortBy: "popularity" } }),
  });
  const items = q.data?.items ?? [];
  if (!q.isLoading && !items.length) return null;
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <section className="rounded-lg bg-surface p-3 sm:p-4" aria-label={decodeEntities(cat.name)}>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-[21px] font-semibold text-ink">{decodeEntities(cat.name)}</h2>
        {cat.count > items.length ? (
          <button type="button" onClick={onAll} className="flex items-center gap-0.5 text-[13px] font-bold text-ink-2 hover:underline">
            See all {cat.count}
            <Icon name="chevronRight" size={14} />
          </button>
        ) : null}
      </div>
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
        {q.isLoading ? Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} layout="rail" />) : items.map((p) => <ProductCard key={p.id} p={p} layout="rail" />)}
      </div>
    </section>
  );
}

function Skeletons() {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />)}
    </div>
  );
}
