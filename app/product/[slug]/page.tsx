import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getProduct, getRelated } from "@/lib/catalog";
import { decodeEntities, discountPercent, img, rupees, sellingPrice, toNumber } from "@/lib/format";
import { sanitize } from "@/lib/sanitize";
import type { ProductCard as P, ProductDetail } from "@/lib/types";
import { absoluteUrl, pageMetadata, productDescription, productLd, productTitle, seoOf, type Crumb } from "@/lib/seo";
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
import { ReadMore } from "@/components/pdp/ReadMore";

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
  const price = sellingPrice(p);
  return {
    ...pageMetadata({
      title: productTitle(p),
      description: productDescription(p),
      path: `/product/${p.slug}`,
      image: img(p.images[0]?.versions, "large"),
      seo: seoOf(p),
    }),
    other: {
      "product:price:amount": price.toFixed(2),
      "product:price:currency": "INR",
      "product:availability": p.inStock ? "in stock" : "out of stock",
      "product:condition": p.condition === "used_condition" ? "used" : "new",
    },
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
      <Container className="pb-28 pt-3 md:pb-12">
        <Breadcrumbs crumbs={crumbs} className="mb-3" />

        <div className="grid gap-4 md:grid-cols-12 lg:gap-8">
          <div className="md:col-span-6 md:sticky md:top-[124px] md:self-start">
            <Gallery
              images={images}
              title={title}
              badge={used ? "Used" : null}
              actions={
                <>
                  <WishlistButton productId={p.id} title={title} />
                  <ShareButton title={title} url={absoluteUrl(`/product/${p.slug}`)} />
                </>
              }
            />
          </div>

          <div className="min-w-0 space-y-4 md:col-span-6">
            {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
            <section className="rounded-lg bg-surface p-4 sm:p-6" aria-label="Buy" data-track-section="pdp-buybox">
              <h1 className="text-[24px] font-bold leading-[30px] tracking-[-0.008em] text-ink sm:text-[28px] sm:leading-[34px] lg:text-[32px] lg:leading-[38px]">{title}</h1>

              {p.author || p.publisher ? (
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-ink-3">
                  {p.author ? (
                    <span>
                      by{" "}
                      <Link href={`/search?q=${encodeURIComponent(p.author)}`} className="font-semibold text-link hover:underline">{p.author}</Link>
                    </span>
                  ) : null}
                  {p.publisher ? (
                    <Link href={`/search?q=${encodeURIComponent(p.publisher)}`} className="font-semibold text-link hover:underline">{p.publisher}</Link>
                  ) : null}
                </p>
              ) : null}

              {count > 0 ? (
                <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-[14px] text-ink-3 hover:underline">
                  <RatingChip value={avg} />
                  {count} {count === 1 ? "rating" : "ratings"}
                </a>
              ) : null}

              <div className="mt-5">
                {off > 0 ? <p className="mb-1 text-[12px] font-semibold text-ok">Special price</p> : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.01em] tabular-nums text-ink sm:text-[34px] sm:leading-[40px]">{rupees(price)}</span>
                  {off > 0 ? (
                    <>
                      <span className="text-[15px] text-ink-3">
                        MRP <span className="line-through">{rupees(mrp)}</span>
                      </span>
                      <span className="inline-flex h-[22px] items-center rounded-xs bg-ok-ground px-2 text-[12px] font-bold text-ok">{off}% off</span>
                    </>
                  ) : null}
                </div>
                {p.cityPrices?.length > 1 ? (
                  <ul className="mt-2 flex flex-wrap gap-x-3 text-[13px] text-ink-3">
                    {p.cityPrices.map((c) => (
                      <li key={c.citySlug ?? c.cityName}>{c.cityName}: <span className="tabular-nums">{rupees(c.price)}</span></li>
                    ))}
                  </ul>
                ) : null}
                <p className={p.inStock ? "mt-3 text-[15px] font-semibold text-ok" : "mt-3 text-[15px] font-semibold text-bad"}>
                  {p.inStock ? (lowStock ? `In stock, only ${p.stockQuantity} left` : "In stock") : "Out of stock"}
                </p>
              </div>

              <div className="mt-5">
                <BuyActions product={snap} />
              </div>
              {!p.inStock ? (
                <p className="mt-3 text-[14px] text-ink-2">
                  Want this book?{" "}
                  <Link href={`/book-request?title=${encodeURIComponent(title)}`} className="font-semibold text-link hover:underline">Request it</Link> and we will try to source it.
                </p>
              ) : null}

              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              <div className="mt-6 overflow-hidden rounded-lg bg-surface-2">
                <PincodeCheck productId={p.id} />
                <div className="relative flex items-start gap-3 px-4 py-3.5 before:absolute before:left-[60px] before:right-0 before:top-0 before:h-px before:bg-line">
                  {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-surface text-ink-2" aria-hidden><Icon name="store" size={18} /></span>
                  <div className="min-w-0 flex-1 text-[15px]">
                    <p className="text-[13px] text-ink-3">Sold by</p>
                    <p className="flex flex-wrap items-center gap-2">
                      {p.vendor?.storeSlug ? (
                        <Link href={`/store/${p.vendor.storeSlug}`} className="font-semibold text-ink hover:underline">{p.vendor.storeName}</Link>
                      ) : (
                        <span className="font-semibold text-ink">{p.vendor?.storeName ?? "Kitabwalah"}</span>
                      )}
                      {p.vendor?.isVerified ? <span className="inline-flex h-5 items-center rounded-xs bg-ok-ground px-1.5 text-[11px] font-semibold text-ok">Verified</span> : null}
                    </p>
                    {p.vendor?.city ? <p className="text-[13px] text-ink-3">{[p.vendor.city, p.vendor.state].filter(Boolean).join(", ")}</p> : null}
                    {p.vendor?.vacationMode ? <p className="mt-1 text-[13px] font-semibold text-warn">This seller is away right now; orders may take longer.</p> : null}
                  </div>
                </div>
                <div className="relative flex items-center gap-3 px-4 py-3.5 before:absolute before:left-[60px] before:right-0 before:top-0 before:h-px before:bg-line">
                  {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-surface text-ink-2" aria-hidden><Icon name="return" size={18} /></span>
                  <p className="text-[15px] text-ink">{p.returnable ? (p.returnWindow ? `Returnable within ${p.returnWindow} days of delivery` : "Returnable") : "Not returnable"}</p>
                </div>
              </div>

              {short ? <div className="prose-kw mt-5 text-[15px]" dangerouslySetInnerHTML={{ __html: short }} /> : null}
            </section>

            <Specs p={p} />

            {description ? (
              /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
              <section className="rounded-lg bg-surface p-4 sm:p-6" aria-labelledby="desc" data-track-section="pdp-description">
                <h2 id="desc" className="mb-2 text-[21px] font-semibold leading-[26px] text-ink">Description</h2>
                <ReadMore>
                  <div className="prose-kw text-[15px]" dangerouslySetInnerHTML={{ __html: description }} />
                </ReadMore>
              </section>
            ) : null}
          </div>
        </div>

        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <section id="reviews" data-track-section="pdp-reviews" className="mt-8 scroll-mt-32 rounded-lg bg-surface p-4 sm:p-6" aria-labelledby="reviews-h">
          <h2 id="reviews-h" className="text-[24px] font-bold leading-[30px] text-ink sm:text-[28px] sm:leading-[34px]">Ratings and reviews</h2>
          <div className="mt-5 grid gap-8 md:grid-cols-[300px_minmax(0,1fr)]">
            <div>
              {count > 0 ? (
                <>
                  <div className="flex items-end gap-3">
                    <span className="font-display text-[56px] font-bold leading-none tracking-[-0.02em] tabular-nums text-ink">{avg.toFixed(1)}</span>
                    <span className="pb-1 text-[14px] leading-tight text-ink-3">
                      out of 5
                      <br />
                      {count} {count === 1 ? "rating" : "ratings"}
                    </span>
                  </div>
                  <ul className="mt-5 space-y-2">
                    {[5, 4, 3, 2, 1].map((st) => {
                      const nn = Number(dist[String(st)] ?? 0);
                      const pct = count ? Math.round((nn / count) * 100) : 0;
                      return (
                        <li key={st} className="flex items-center gap-3 text-[13px] text-ink-3">
                          <span className="w-7 tabular-nums">{st}★</span>
                          <span className="h-2 flex-1 overflow-hidden circle bg-surface-3">
                            <span className={st >= 3 ? "block h-full circle bg-ok" : st === 2 ? "block h-full circle bg-warn" : "block h-full circle bg-bad"} style={{ width: `${pct}%` }} />
                          </span>
                          <span className="w-8 text-right tabular-nums">{nn}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <p className="text-[15px] text-ink-2">No reviews yet. Bought this? Tell other readers what you think.</p>
              )}
              <div className="mt-5">
                <WriteReview productId={p.id} />
              </div>
            </div>
            <div className="min-w-0">
              {reviews.length ? (
                <>
                  <ul className="divide-y divide-line-soft">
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

        <div className="mt-8 space-y-8">
          <ProductRail title="You may also like" items={related} href={mainCat ? `/product-category/${mainCat.slug}` : undefined} />
          <RecentlyViewed current={toCard(p)} />
        </div>
      </Container>
      <StickyBuyBar product={snap} price={rupees(price)} mrp={off > 0 ? rupees(mrp) : null} off={off} />
    </>
  );
}
