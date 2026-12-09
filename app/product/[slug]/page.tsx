import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getProduct, getRelated } from "@/lib/catalog";
import { decodeEntities, discountPercent, img, plainText, rupees, sellingPrice, toNumber } from "@/lib/format";
import { sanitize } from "@/lib/sanitize";
import type { ProductCard as P, ProductDetail } from "@/lib/types";
import { absoluteUrl, pageMetadata, productLd, type Crumb } from "@/lib/seo";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductRail } from "@/components/home/ProductRail";
import { Gallery } from "@/components/pdp/Gallery";
import { PincodeCheck } from "@/components/pdp/PincodeCheck";
import { BuyActions, StickyBuyBar } from "@/components/pdp/BuyActions";
import { WishlistButton } from "@/components/pdp/Wishlist";
import { ShareButton } from "@/components/pdp/ShareButton";
import { Specs } from "@/components/pdp/Specs";
import { RatingChip, ReviewItem } from "@/components/pdp/ReviewItem";
import { MoreReviews } from "@/components/pdp/MoreReviews";
import { WriteReview } from "@/components/pdp/WriteReview";
import { RecentlyViewed } from "@/components/pdp/RecentlyViewed";
import { TrackView } from "@/components/pdp/TrackView";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

/** Rendered on first request, then cached (ISR) for `revalidate` seconds. */
export async function generateStaticParams() {
  return [];
}

/**
 * WordPress slugs were imported cut to 80 characters, and a few gained a
 * trailing hyphen. Old links still resolve: exact slug first, then those
 * variants (with a permanent redirect to the real URL).
 */
async function resolve(raw: string): Promise<{ product: ProductDetail | null; redirectTo?: string }> {
  const slug = decodeURIComponent(raw).toLowerCase().replace(/\/+$/, "");
  const exact = await getProduct(slug);
  if (exact) return { product: exact, redirectTo: exact.slug !== raw && exact.slug !== slug ? exact.slug : undefined };
  const variants = [...new Set([slug.slice(0, 80), `${slug}-`, slug.slice(0, 80).replace(/-+$/, "")])].filter((v) => v && v !== slug);
  for (const v of variants) {
    const p = await getProduct(v);
    if (p) return { product: p, redirectTo: p.slug };
  }
  return { product: null };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const { product: p } = await resolve(slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const title = decodeEntities(p.title);
  const price = sellingPrice(p);
  const bits = [p.author && `by ${p.author}`, p.publisher, `${rupees(price)}`].filter(Boolean).join(", ");
  const desc = plainText(p.shortDescription || p.description, 140) || `Buy ${title} online at Kitabwalah.`;
  return {
    ...pageMetadata({
      title: title.length > 60 ? `${title.slice(0, 57).trimEnd()}…` : title,
      description: `${desc}${bits ? ` (${bits})` : ""}`,
      path: `/product/${p.slug}`,
      image: img(p.images[0]?.versions, "large"),
    }),
    other: { "product:price:amount": price.toFixed(2), "product:price:currency": "INR" },
  };
}

function toCard(p: ProductDetail): P {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    author: p.author,
    publisher: p.publisher,
    regularPrice: p.regularPrice,
    salePrice: p.salePrice,
    effectivePrice: p.effectivePrice,
    cityPrice: p.cityPrice,
    condition: p.condition,
    inStock: p.inStock,
    averageRating: toNumber(p.rating?.average) || null,
    reviewCount: p.rating?.count ?? 0,
    primaryImage: p.images[0]?.versions ?? null,
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const { product: p, redirectTo } = await resolve(slug);
  if (!p) notFound();
  if (redirectTo) permanentRedirect(`/product/${redirectTo}`);

  const related = await getRelated(p.id);
  const title = decodeEntities(p.title);
  const price = sellingPrice(p);
  const mrp = toNumber(p.regularPrice);
  const off = discountPercent(p);
  const used = p.condition === "used_condition";
  const avg = toNumber(p.rating?.average);
  const count = p.rating?.count ?? 0;
  const images = [...p.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.displayOrder - b.displayOrder).map((i) => i.versions);
  const description = sanitize(p.description);
  const short = p.shortDescription && p.shortDescription !== p.description ? sanitize(p.shortDescription) : "";
  const snap = { id: p.id, title: p.title, slug: p.slug, primaryImage: images[0] ?? null, effectivePrice: p.effectivePrice, regularPrice: p.regularPrice, cityPrice: p.cityPrice, inStock: p.inStock };
  const mainCat = p.categories[p.categories.length - 1] ?? null;
  const crumbs: Crumb[] = [];
  if (mainCat) crumbs.push({ name: decodeEntities(mainCat.name), href: `/product-category/${mainCat.slug}` });
  crumbs.push({ name: title, href: `/product/${p.slug}` });
  const reviews = p.reviews?.items ?? [];
  const dist = p.rating?.distribution ?? {};
  const lowStock = p.inStock && p.stockQuantity > 0 && p.stockQuantity <= 5;

  return (
    <>
      <JsonLd data={productLd(p)} />
      <TrackView id={p.id} name={title} price={price} category={mainCat ? decodeEntities(mainCat.name) : undefined} />
      <Container className="pb-24 pt-3 md:pb-8">
        <Breadcrumbs crumbs={crumbs} className="mb-3" />

        <div className="grid gap-4 rounded-lg bg-surface p-3 sm:p-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8 lg:p-6">
          <div className="md:sticky md:top-[124px] md:self-start">
            <Gallery images={images} title={title} badge={used ? "Used" : null} />
          </div>

          <div className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[19px] font-extrabold leading-snug text-ink sm:text-[24px]">{title}</h1>
              <div className="flex shrink-0 gap-2">
                <WishlistButton productId={p.id} title={title} />
                <ShareButton title={title} url={absoluteUrl(`/product/${p.slug}`)} />
              </div>
            </div>

            {p.author || p.publisher ? (
              <p className="mt-1 text-[14px] text-ink-3">
                {p.author ? (
                  <>
                    by{" "}
                    <Link href={`/search?q=${encodeURIComponent(p.author)}`} className="font-semibold text-ink-2 hover:underline">{p.author}</Link>
                  </>
                ) : null}
                {p.author && p.publisher ? <span className="mx-1.5 text-ink-4">|</span> : null}
                {p.publisher ? (
                  <Link href={`/search?q=${encodeURIComponent(p.publisher)}`} className="font-semibold text-ink-2 hover:underline">{p.publisher}</Link>
                ) : null}
              </p>
            ) : null}

            {count > 0 ? (
              <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-[13px] text-ink-3 hover:underline">
                <RatingChip value={avg} />
                {count} {count === 1 ? "rating" : "ratings"}
              </a>
            ) : null}

            <div className="mt-4 border-t border-line pt-4">
              {off > 0 ? <p className="text-[13px] font-bold text-ok">Special price</p> : null}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[28px] font-bold tabular-nums text-ink">{rupees(price)}</span>
                {off > 0 ? (
                  <>
                    <span className="text-[15px] text-ink-4">
                      MRP <span className="line-through">{rupees(mrp)}</span>
                    </span>
                    <span className="text-[15px] font-bold text-ok">{off}% off</span>
                  </>
                ) : null}
              </div>
              {p.cityPrices?.length > 1 ? (
                <ul className="mt-1 text-[12px] text-ink-3">
                  {p.cityPrices.map((c) => (
                    <li key={c.citySlug ?? c.cityName}>{c.cityName}: {rupees(c.price)}</li>
                  ))}
                </ul>
              ) : null}
              <p className={p.inStock ? "mt-2 text-[14px] font-bold text-ok" : "mt-2 text-[14px] font-bold text-bad"}>
                {p.inStock ? (lowStock ? `In stock, only ${p.stockQuantity} left` : "In stock") : "Out of stock"}
              </p>
            </div>

            <div className="mt-4 hidden md:block">
              <BuyActions product={snap} />
            </div>
            {!p.inStock ? (
              <p className="mt-3 text-[13px] text-ink-3">
                Want this book?{" "}
                <Link href={`/book-request?title=${encodeURIComponent(title)}`} className="font-semibold text-ink-2 underline">Request it</Link> and we will try to source it.
              </p>
            ) : null}

            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <PincodeCheck productId={p.id} />
              <div className="rounded-lg border border-line p-3 text-[13px]">
                <div className="flex items-center gap-2 font-bold text-ink">
                  <Icon name="store" size={18} />
                  Sold by
                </div>
                <p className="mt-1.5">
                  {p.vendor?.storeSlug ? (
                    <Link href={`/store/${p.vendor.storeSlug}`} className="font-bold text-ink-2 hover:underline">{p.vendor.storeName}</Link>
                  ) : (
                    <span className="font-bold text-ink-2">{p.vendor?.storeName ?? "Kitabwalah"}</span>
                  )}
                  {p.vendor?.isVerified ? <span className="ml-1.5 rounded-sm bg-ok-ground px-1.5 py-0.5 text-[11px] font-bold text-ok">Verified</span> : null}
                </p>
                {p.vendor?.city ? <p className="text-ink-3">{[p.vendor.city, p.vendor.state].filter(Boolean).join(", ")}</p> : null}
                {p.vendor?.vacationMode ? <p className="mt-1 font-semibold text-warn">This seller is away right now; orders may take longer.</p> : null}
                <p className="mt-2 flex items-start gap-1.5 text-ink-2">
                  <Icon name="return" size={16} className="mt-0.5 shrink-0" />
                  {p.returnable ? (p.returnWindow ? `Returnable within ${p.returnWindow} days of delivery` : "Returnable") : "Not returnable"}
                </p>
              </div>
            </div>

            {short ? <div className="prose-kw mt-4 text-[14px]" dangerouslySetInnerHTML={{ __html: short }} /> : null}

            <section className="mt-6" aria-labelledby="specs">
              <h2 id="specs" className="mb-2 text-[17px] font-extrabold text-ink">Product details</h2>
              <div className="overflow-hidden rounded-lg border border-line">
                <Specs p={p} />
              </div>
            </section>

            {description ? (
              <section className="mt-6" aria-labelledby="desc">
                <h2 id="desc" className="mb-2 text-[17px] font-extrabold text-ink">Description</h2>
                <div className="prose-kw text-[14px]" dangerouslySetInnerHTML={{ __html: description }} />
              </section>
            ) : null}
          </div>
        </div>

        <section id="reviews" className="mt-3 scroll-mt-32 rounded-lg bg-surface p-3 sm:p-4 lg:p-6" aria-labelledby="reviews-h">
          <h2 id="reviews-h" className="text-[17px] font-extrabold text-ink sm:text-xl">Ratings and reviews</h2>
          <div className="mt-3 grid gap-6 md:grid-cols-[280px_minmax(0,1fr)]">
            <div>
              {count > 0 ? (
                <>
                  <div className="flex items-center gap-3">
                    <span className="text-[34px] font-extrabold tabular-nums text-ink">{avg.toFixed(1)}</span>
                    <span className="text-[13px] text-ink-3">
                      out of 5
                      <br />
                      {count} {count === 1 ? "rating" : "ratings"}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {[5, 4, 3, 2, 1].map((s) => {
                      const n = Number(dist[String(s)] ?? 0);
                      const pct = count ? Math.round((n / count) * 100) : 0;
                      return (
                        <li key={s} className="flex items-center gap-2 text-[12px] text-ink-3">
                          <span className="w-6 tabular-nums">{s}★</span>
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                            <span className={s >= 3 ? "block h-full bg-ok" : s === 2 ? "block h-full bg-warn" : "block h-full bg-bad"} style={{ width: `${pct}%` }} />
                          </span>
                          <span className="w-8 text-right tabular-nums">{n}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <p className="text-[14px] text-ink-3">No reviews yet. Bought this? Tell other readers what you think.</p>
              )}
              <div className="mt-4">
                <WriteReview productId={p.id} />
              </div>
            </div>
            <div className="min-w-0">
              {reviews.length ? (
                <>
                  <ul className="divide-y divide-line">
                    {reviews.map((r) => (
                      <ReviewItem key={r.id} r={r} />
                    ))}
                  </ul>
                  <MoreReviews productId={p.id} firstCount={reviews.length} total={p.reviews.total} />
                </>
              ) : null}
            </div>
          </div>
        </section>

        <div className="mt-3 space-y-3">
          <ProductRail title="You may also like" items={related} href={mainCat ? `/product-category/${mainCat.slug}` : undefined} />
          <RecentlyViewed current={toCard(p)} />
        </div>
      </Container>
      <StickyBuyBar product={snap} price={rupees(price)} mrp={off > 0 ? rupees(mrp) : null} />
    </>
  );
}
