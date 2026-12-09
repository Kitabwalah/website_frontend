import Image from "next/image";
import Link from "next/link";
import type { ProductCard as P } from "@/lib/types";
import { decodeEntities, discountPercent, productImage, isUsed, rupees, sellingPrice, toNumber } from "@/lib/format";
import { AddToCartButton } from "./AddToCartButton";
import { Icon } from "@/components/ui/Icon";

export function productHref(slug: string) {
  return `/product/${slug}`;
}

export function ProductCard({ p, priority = false, layout = "grid" }: { p: P; priority?: boolean; layout?: "grid" | "rail" }) {
  const off = discountPercent(p);
  const src = productImage(p, "medium");
  const title = decodeEntities(p.title);
  const mrp = toNumber(p.regularPrice);
  const sp = sellingPrice(p);
  const rating = p.averageRating ? Number(p.averageRating) : 0;

  return (
    <article className={layout === "rail" ? "w-[158px] shrink-0 sm:w-[176px]" : ""}>
      <div className="group relative flex h-full flex-col rounded-sm border border-line bg-surface p-2.5 transition-colors hover:border-line-strong">
        <Link href={productHref(p.slug)} className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface-2" prefetch={false}>
          {src ? (
            <Image
              src={src}
              alt={title}
              fill
              sizes="(max-width: 640px) 45vw, 180px"
              className="object-contain p-1.5 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
              priority={priority}
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-ink-4">
              <Icon name="book" size={36} />
            </span>
          )}
          {isUsed(p) ? (
            <span className="absolute left-0 top-1.5 rounded-r-sm bg-ink-2 px-1.5 py-0.5 text-[11px] font-bold text-surface">Used</span>
          ) : null}
          {!p.inStock ? (
            <span className="absolute inset-x-0 bottom-0 bg-ink/75 py-1 text-center text-[12px] font-semibold text-surface">Out of stock</span>
          ) : null}
        </Link>

        <div className="mt-2 flex flex-1 flex-col">
          <Link href={productHref(p.slug)} prefetch={false} className="line-clamp-2 min-h-[2.6em] break-words text-[13px] font-semibold leading-[1.3] text-ink hover:underline">
            {title}
          </Link>
          {p.author ? <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-3">{p.author}</p> : null}

          {rating > 0 ? (
            <p className="mt-1 flex items-center gap-1 text-[12px] text-ink-3">
              <span className="inline-flex items-center gap-0.5 rounded-xs bg-ok px-1 text-[11px] font-bold leading-[18px] text-surface">
                {rating.toFixed(1)}
                <Icon name="star" size={10} strokeWidth={2.5} />
              </span>
              {p.reviewCount ? <span>({p.reviewCount})</span> : null}
            </p>
          ) : null}

          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <div className="leading-tight">
              <div className="text-[15px] font-bold text-ink">{rupees(sp)}</div>
              {off > 0 ? (
                <div className="text-[12px]">
                  <span className="text-ink-4 line-through">{rupees(mrp)}</span> <span className="whitespace-nowrap font-semibold text-ok">{off}% off</span>
                </div>
              ) : null}
            </div>
            <AddToCartButton
              compact
              product={{ id: p.id, title: p.title, slug: p.slug, primaryImage: p.primaryImage, effectivePrice: p.effectivePrice, regularPrice: p.regularPrice, cityPrice: p.cityPrice, inStock: p.inStock }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ layout = "grid" }: { layout?: "grid" | "rail" }) {
  return (
    <div className={layout === "rail" ? "w-[158px] shrink-0 sm:w-[176px]" : ""}>
      <div className="rounded-sm border border-line bg-surface p-2.5">
        <div className="skeleton aspect-[3/4]" />
        <div className="skeleton mt-2 h-3.5 w-11/12" />
        <div className="skeleton mt-1.5 h-3.5 w-2/3" />
        <div className="mt-3 flex items-end justify-between">
          <div className="skeleton h-5 w-14" />
          <div className="skeleton h-8 w-16" />
        </div>
      </div>
    </div>
  );
}
