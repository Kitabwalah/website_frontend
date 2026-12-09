import Image from "next/image";
import Link from "next/link";
import type { ImageVersions, ProductCard as P } from "@/lib/types";
import { cn, decodeEntities, discountPercent, productImage, isUsed, rupees, sellingPrice, toNumber } from "@/lib/format";
import { AddToCartButton } from "./AddToCartButton";
import { CardHeart } from "./CardHeart";
import { Icon } from "@/components/ui/Icon";

export function productHref(slug: string) {
  return `/product/${slug}`;
}

const DEVANAGARI = /[ऀ-ॿ]/;

/** Rail card widths (brief v3 §10.3): 148 on phones, 184 on desktop. */
const RAIL_W = "w-[148px] shrink-0 sm:w-[184px]";

/**
 * Product card, brief v3 §10.3: white r-lg card with no border, a pale cover
 * plate, wishlist heart on the cover, Flipkart rating chip, price on its own
 * line with struck MRP and green % off, and ADD that becomes a stepper.
 * Cards in a row share one height (the price row sits at the bottom).
 */
export function ProductCard({ p, priority = false, layout = "grid" }: { p: P; priority?: boolean; layout?: "grid" | "rail" }) {
  const off = discountPercent(p);
  const src = productImage(p, "medium");
  const title = decodeEntities(p.title);
  const mrp = toNumber(p.regularPrice);
  const sp = sellingPrice(p);
  const rating = p.averageRating ? Number(p.averageRating) : 0;
  const deva = DEVANAGARI.test(title);
  // Second photo for the hover swap, only when the API sends one (detail-style `images`).
  const extra = (p as { images?: { isPrimary?: boolean; displayOrder?: number; versions?: ImageVersions }[] }).images;
  const alt = extra?.filter((i) => !i.isPrimary).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))[0]?.versions?.medium ?? null;

  return (
    <article className={cn("h-full", layout === "rail" && RAIL_W)}>
      {/* slop-ok[rounded]: brief v3 §6.1 r-lg product card */}
      <div className="press-card group relative flex h-full flex-col rounded-lg bg-surface p-1.5 sm:p-2">
        {/* slop-ok[rounded]: brief v3 §6.1 r-sm cover plate (concentric with the card) */}
        <div className={cn("relative overflow-hidden rounded-sm bg-surface-2", !p.inStock && "opacity-60")}>
          <Link href={productHref(p.slug)} className="relative block aspect-[4/5]" prefetch={false} tabIndex={-1} aria-hidden data-fly-src>
            {src ? (
              <Image
                src={src}
                alt={title}
                fill
                sizes="(max-width: 640px) 45vw, 184px"
                className="object-contain p-2 transition-transform duration-300 ease-[var(--ease-apple-out)] group-hover:scale-[1.03]"
                priority={priority}
              />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-ink-4">
                <Icon name="book" size={36} />
              </span>
            )}
            {alt && src ? (
              <Image src={alt} alt="" fill sizes="184px" loading="lazy" className="hidden object-contain bg-surface-2 p-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100 [@media(hover:hover)]:block" aria-hidden />
            ) : null}
          </Link>
          {isUsed(p) ? (
            // slop-ok[rounded]: brief v3 §6.1 r-xs badge
            <span className="absolute left-1.5 top-1.5 rounded-xs bg-used-tint px-1.5 text-[12px] font-semibold leading-5 text-used-deep">Used</span>
          ) : null}
          <CardHeart productId={p.id} title={title} />
        </div>

        <div className="mt-2 flex flex-1 flex-col px-0.5">
          <Link
            href={productHref(p.slug)}
            prefetch={false}
            lang={deva ? "hi" : undefined}
            className={cn("line-clamp-2 break-words text-[14px] font-medium leading-[1.3] tracking-[-0.016em] text-ink underline-offset-2 group-hover:underline", deva ? "deva min-h-[2.9em]" : "min-h-[2.6em]")}
          >
            {title}
          </Link>
          {p.author ? <p className="mt-0.5 line-clamp-1 text-[13px] text-ink-3">{decodeEntities(p.author)}</p> : null}

          {rating > 0 ? (
            <p className="mt-1.5 flex items-center gap-1 text-[12px] text-ink-3">
              {/* slop-ok[rounded]: brief v3 §6.1 r-xs rating chip */}
              <span className="inline-flex h-5 items-center gap-0.5 rounded-xs bg-ok-fill px-1.5 text-[12px] font-semibold text-surface">
                {rating.toFixed(1)}
                <Icon name="star" size={10} filled strokeWidth={0} />
              </span>
              {p.reviewCount ? <span>({p.reviewCount})</span> : null}
            </p>
          ) : null}

          <div className="mt-auto flex items-end justify-between gap-1.5 pt-2.5">
            <div className="min-w-0 leading-tight">
              <div className="font-display text-[17px] font-bold tabular-nums text-ink sm:text-[18px]">{rupees(sp)}</div>
              {off > 0 ? (
                <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1 text-[12px] tabular-nums">
                  <span className="text-ink-3 line-through">{rupees(mrp)}</span>
                  <span className="whitespace-nowrap font-semibold text-ok">{off}% off</span>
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
    <div className={layout === "rail" ? RAIL_W : ""}>
      {/* slop-ok[rounded]: brief v3 §6.1 r-lg, layout-matched skeleton */}
      <div className="rounded-lg bg-surface p-1.5 sm:p-2">
        <div className="skeleton skeleton-on-white aspect-[4/5]" />
        <div className="skeleton skeleton-on-white mt-2.5 h-3 w-[90%] rounded-xs" />
        <div className="skeleton skeleton-on-white mt-1.5 h-3 w-[60%] rounded-xs" />
        <div className="mt-4 flex items-end justify-between">
          <div className="skeleton skeleton-on-white h-4 w-[40%] rounded-xs" />
          <div className="skeleton skeleton-on-white h-8 w-16" />
        </div>
      </div>
    </div>
  );
}
