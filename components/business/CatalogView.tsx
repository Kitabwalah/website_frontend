"use client";
/**
 * Schools and enterprise catalog: categories from GET /business/catalog, items
 * with quantities into the request basket (kept in localStorage). If the API
 * is not live, the static solution list is shown and still works.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/format";
import { useHydrated } from "@/lib/useHydrated";
import { track } from "@/lib/analytics";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { Stepper } from "@/components/services/ui";
import { e2, r16, r20 } from "@/components/services/shape";
import {
  FALLBACK,
  useBasket,
  type Catalog,
  type CatalogCategory,
  type CatalogItem,
  type CatalogSegment,
} from "./lib";

const ICONS: IconName[] = [
  "bag",
  "book",
  "doc",
  "gift",
  "printer",
  "box",
  "tag",
  "store",
];

function Thumb({
  src,
  i,
  big,
}: {
  src?: string | null;
  i: number;
  big?: boolean;
}) {
  const tones = [
    "bg-print-tint text-print",
    "bg-brand-tint text-ink",
    "bg-request-tint text-request",
    "bg-sameday-tint text-sameday-deep",
    "bg-used-tint text-used-deep",
  ];
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      className={cn(
        "shrink-0 rounded-sm bg-surface-2 object-cover",
        big ? "h-16 w-16" : "h-12 w-12",
      )}
    />
  ) : (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-sm",
        big ? "h-16 w-16" : "h-12 w-12",
        tones[i % tones.length],
      )}
    >
      <Icon name={ICONS[i % ICONS.length]} size={big ? 28 : 22} />
    </span>
  );
}

function ItemRow({
  item,
  segment,
  i,
}: {
  item: CatalogItem;
  segment: string;
  i: number;
}) {
  const add = useBasket((s) => s.add);
  const min = Math.max(1, item.minQuantity ?? 1);
  const [qty, setQty] = useState(min);
  const [just, setJust] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-line-soft py-3 first:border-t-0">
      <Thumb src={item.imageUrl} i={i} />
      <div className="min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-40">
        <p className="text-[15px] font-semibold leading-5 text-ink">
          {item.name}
        </p>
        <p className="text-[13px] text-ink-3">
          {[item.unit, item.minQuantity ? `from ${item.minQuantity}` : ""]
            .filter(Boolean)
            .join(", ") || "Quantity as you need"}
        </p>
      </div>
      <div className="flex w-full items-center gap-3 sm:w-auto">
        <Stepper
          value={qty}
          min={min}
          max={100000}
          onChange={setQty}
          label={`Quantity of ${item.name}`}
        />
        <Button
          className="flex-1 sm:flex-none"
          variant={just ? "secondary" : "primary"}
          onClick={() => {
            add(
              {
                key: `${segment}:${item.id || item.name}`,
                catalogItemId: item.id || undefined,
                name: item.name,
                unit: item.unit ?? undefined,
                segment,
              },
              qty,
            );
            track("business_add_item", { segment, item: item.name });
            toast.ok(`${item.name} added to your request`);
            setJust(true);
            setTimeout(() => setJust(false), 1400);
          }}
        >
          <Icon name={just ? "check" : "plus"} size={16} />
          {just ? "Added" : "Add"}
        </Button>
      </div>
    </li>
  );
}

function CategoryCard({
  cat,
  segment,
  i,
}: {
  cat: CatalogCategory;
  segment: string;
  i: number;
}) {
  const [open, setOpen] = useState(false);
  const single = cat.items.length === 1 && cat.items[0].name === cat.name;
  if (single)
    return (
      <li className={cn(r20, "bg-surface px-4 sm:px-5")}>
        <ul>
          <ItemRow item={cat.items[0]} segment={segment} i={i} />
        </ul>
      </li>
    );
  const id = `cat-${segment}-${cat.slug}`;
  return (
    <li className={cn(r20, "bg-surface p-4 sm:p-5", open && "md:col-span-2")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-4 text-left"
      >
        <Thumb src={cat.imageUrl} i={i} big />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-semibold leading-6 text-ink">
            {cat.name}
          </span>
          <span className="mt-0.5 block text-[14px] leading-5 text-ink-3">
            {cat.description ||
              `${cat.items.length} ${cat.items.length === 1 ? "item" : "items"}`}
          </span>
        </span>
        <Icon
          name="chevronDown"
          size={18}
          className={cn(
            "shrink-0 text-ink-3 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {open ? (
        <ul id={id} className="mt-3">
          {cat.items.map((it) => (
            <ItemRow
              key={`${it.id}-${it.name}`}
              item={it}
              segment={segment}
              i={i}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function BasketBar({ segment }: { segment: string }) {
  const hydrated = useHydrated();
  const lines = useBasket((s) => s.lines);
  const count = lines.length;
  if (!hydrated || count === 0) return null;
  const units = lines.reduce((n, l) => n + l.quantity, 0);
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[calc(var(--kw-bottom-ui,0px)+8px)] z-30 md:inset-x-0 md:bottom-4 md:flex md:justify-center">
      <div
        className={cn(
          r16,
          e2,
          "pointer-events-auto flex items-center gap-3 bg-ink p-2 pl-4 text-surface md:w-[520px]",
        )}
      >
        <Icon name="bag" size={20} />
        <p className="min-w-0 flex-1 text-[15px] font-semibold leading-5">
          {count} {count === 1 ? "item" : "items"}
          <span className="block text-[13px] font-normal text-surface/70">
            {units} units in your request
          </span>
        </p>
        <ButtonLink
          href={`/business/request?segment=${segment}`}
          onClick={() => track("business_basket_continue", { segment })}
        >
          Review and send
        </ButtonLink>
      </div>
    </div>
  );
}

export function CatalogView({ slug }: { slug: "school" | "enterprise" }) {
  const [seg, setSeg] = useState<CatalogSegment | null>(null);
  const [live, setLive] = useState<boolean | null>(null);

  useEffect(() => {
    let off = false;
    api<Catalog>("/business/catalog", { revalidate: 300 })
      .then((c) => {
        const s = c?.segments?.find((x) => x.slug === slug);
        if (off) return;
        if (s && s.categories?.some((k) => k.items?.length)) {
          setSeg({
            ...s,
            categories: s.categories.filter((k) => k.items?.length),
          });
          setLive(true);
        } else setLive(false);
      })
      .catch(() => !off && setLive(false));
    return () => {
      off = true;
    };
  }, [slug]);

  const data = seg ?? FALLBACK[slug];
  return (
    <>
      {live === null ? (
        <ul className="grid gap-3 md:grid-cols-2" aria-busy>
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i} className={cn(r20, "h-[96px] bg-surface")}>
              <Skeleton onWhite className="h-full w-full" />
            </li>
          ))}
        </ul>
      ) : (
        <ul
          className="grid gap-3 md:grid-cols-2"
          data-track-section="business-catalog"
        >
          {data.categories.map((c, i) => (
            <CategoryCard key={c.slug} cat={c} segment={slug} i={i} />
          ))}
        </ul>
      )}
      <p className="mt-5 text-[14px] text-ink-3">
        Do not see what you need?{" "}
        <Link
          href={`/business/request?segment=${slug}`}
          className="font-semibold text-link hover:underline"
        >
          Tell us in a request
        </Link>
        .
      </p>
      <div className="h-24" aria-hidden />
      <BasketBar segment={slug} />
    </>
  );
}
