import Image from "next/image";
import Link from "next/link";
import { decodeEntities, rupees, toNumber } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { CONDITION_LABELS, type UsedBookCard as Card, type UsedImage } from "../types";
import { UsedAddButton } from "./UsedAddButton";

export function usedImage(img: UsedImage | null | undefined, size: "thumbnail" | "medium" | "large" = "medium"): string | null {
  if (!img) return null;
  if (typeof img === "string") return img;
  return img[size] ?? img.medium ?? img.large ?? img.original ?? img.thumbnail ?? null;
}

export function usedHref(slug: string) {
  return `/used-books/${slug}`;
}

export function usedPrices(b: Pick<Card, "regularPrice" | "effectivePrice" | "salePrice">) {
  const price = toNumber(b.effectivePrice ?? b.salePrice ?? b.regularPrice);
  const mrp = toNumber(b.regularPrice);
  const off = mrp > 0 && price > 0 && price < mrp ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return { price, mrp, off };
}

/** "Only 2 left" for the last 3 copies. */
export function stockLabel(n: number | null | undefined): string | null {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 && v <= 3 ? `Only ${v} left` : null;
}

export function UsedBookCard({ b, priority }: { b: Card; priority?: boolean }) {
  const src = usedImage(b.primaryImage, "medium") ?? b.imageUrl ?? null;
  const { price, mrp, off } = usedPrices(b);
  const title = decodeEntities(b.title);
  const inStock = b.inStock !== false && b.stockQuantity > 0;
  const low = stockLabel(b.stockQuantity);
  return (
    <article className="group flex h-full flex-col rounded-sm border border-line bg-surface p-2.5 transition-colors hover:border-line-strong">
      <Link href={usedHref(b.slug)} prefetch={false} className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface-2">
        {src ? (
          <Image src={src} alt={title} fill sizes="(max-width: 640px) 45vw, 200px" className="object-contain p-1.5 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]" priority={priority} />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-ink-4">
            <Icon name="book" size={36} />
          </span>
        )}
        <span className="absolute left-0 top-1.5 rounded-r-sm bg-ink-2 px-1.5 py-0.5 text-[11px] font-bold text-surface">{CONDITION_LABELS[b.condition] ?? "Used"}</span>
      </Link>
      <div className="mt-2 flex flex-1 flex-col">
        <Link href={usedHref(b.slug)} prefetch={false} className="line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-[1.3] text-ink hover:underline">
          {title}
        </Link>
        {b.author ? <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-3">{b.author}</p> : null}
        {low ? <p className="mt-0.5 text-[12px] font-semibold text-warn">{low}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="leading-tight">
            <div className="text-[15px] font-bold text-ink">{rupees(price)}</div>
            {off > 0 ? (
              <div className="text-[12px]">
                <span className="text-ink-4 line-through">{rupees(mrp)}</span> <span className="font-semibold text-ok">{off}% off</span>
              </div>
            ) : null}
          </div>
          <UsedAddButton id={b.id} title={title} inStock={inStock} />
        </div>
      </div>
    </article>
  );
}
