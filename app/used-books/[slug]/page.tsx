import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiOrNull } from "@/lib/api";
import { SITE_URL } from "@/lib/config";
import { decodeEntities, plainText, rupees } from "@/lib/format";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { JsonLd } from "@/components/seo/JsonLd";
import { UsedAddButton } from "@/components/services/usedbooks/UsedAddButton";
import { stockLabel, usedImage, usedPrices } from "@/components/services/usedbooks/UsedBookCard";
import { CONDITION_HINTS, CONDITION_LABELS, type UsedBookDetail } from "@/components/services/types";

export const revalidate = 300;

const getBook = (slug: string) => apiOrNull<UsedBookDetail>(`/usedbooks/books/${encodeURIComponent(slug)}`, { revalidate: 300 });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const b = await getBook(slug);
  if (!b) return { title: "Used book not found", robots: { index: false } };
  const title = `${decodeEntities(b.title)} (used, ${CONDITION_LABELS[b.condition] ?? "pre-owned"})`;
  const img = usedImage(b.primaryImage, "large") ?? b.imageUrl ?? undefined;
  return {
    title,
    description: plainText(b.description, 155) || `Buy ${decodeEntities(b.title)} second-hand in ${CONDITION_LABELS[b.condition]?.toLowerCase() ?? "used"} condition for ${rupees(usedPrices(b).price)} on Kitabwalah.`,
    alternates: { canonical: `/used-books/${b.slug}` },
    openGraph: { title, images: img ? [img] : undefined },
  };
}

export default async function UsedBookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await getBook(slug);
  if (!b) notFound();
  const title = decodeEntities(b.title);
  const gallery = (b.images ?? []).map((i) => usedImage(i, "large")).filter(Boolean) as string[];
  if (!gallery.length) {
    const one = usedImage(b.primaryImage, "large") ?? b.imageUrl;
    if (one) gallery.push(one);
  }
  const { price, mrp, off } = usedPrices(b);
  const inStock = b.inStock !== false && b.stockQuantity > 0;
  const low = stockLabel(b.stockQuantity);
  const specs: [string, string | null | undefined][] = [
    ["Author", b.author],
    ["Publisher", b.publisher],
    ["ISBN", b.isbn],
    ["Language", b.language],
    ["Sold by", b.seller?.storeName],
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    image: gallery,
    sku: `used-${b.id}`,
    ...(b.isbn ? { isbn: b.isbn } : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/used-books/${b.slug}`,
      priceCurrency: "INR",
      price: price.toFixed(2),
      itemCondition: "https://schema.org/UsedCondition",
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <Container className="py-5">
      <JsonLd data={jsonLd} />
      <nav className="mb-3 flex items-center gap-1 text-[13px] text-ink-3" aria-label="Breadcrumb">
        <Link href="/" className="hover:underline">Home</Link>
        <Icon name="chevronRight" size={14} />
        <Link href="/used-books" className="hover:underline">Used books</Link>
        <Icon name="chevronRight" size={14} />
        <span className="line-clamp-1 text-ink-2">{title}</span>
      </nav>
      <div className="grid gap-6 rounded-sm bg-surface p-4 sm:p-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-surface-2">
            {gallery[0] ? (
              <Image src={gallery[0]} alt={title} fill priority sizes="(max-width: 1024px) 90vw, 500px" className="object-contain p-3" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-ink-4"><Icon name="book" size={56} /></span>
            )}
          </div>
          {gallery.length > 1 ? (
            <ul className="mt-2 grid grid-cols-5 gap-2">
              {gallery.slice(1, 6).map((g, i) => (
                <li key={g} className="relative aspect-square overflow-hidden rounded-sm border border-line bg-surface-2">
                  <a href={g} target="_blank" rel="noopener" aria-label={`Open photo ${i + 2}`}>
                    <Image src={g} alt="" fill sizes="96px" className="object-contain p-1" />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="lg:col-span-7">
          <h1 className="text-xl font-extrabold leading-snug text-ink sm:text-2xl">{title}</h1>
          {b.author ? <p className="mt-1 text-ink-3">by {b.author}</p> : null}
          <div className="mt-3 inline-flex flex-col rounded-sm bg-yellow-ground px-3 py-2">
            <span className="text-[14px] font-bold text-ink">Condition: {CONDITION_LABELS[b.condition] ?? "Used"}</span>
            <span className="text-[13px] text-ink-2">{CONDITION_HINTS[b.condition]}</span>
          </div>
          {b.conditionNote ? <p className="mt-2 text-[14px] text-ink-2">Seller note: {b.conditionNote}</p> : null}
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-[26px] font-bold tabular-nums text-ink">{rupees(price)}</span>
            {off > 0 ? (
              <>
                <span className="text-ink-4 line-through">{rupees(mrp)}</span>
                <span className="font-bold text-ok">{off}% off</span>
              </>
            ) : null}
          </div>
          {low ? <p className="mt-1 font-semibold text-warn">{low}</p> : null}
          <div className="mt-4">
            <UsedAddButton id={b.id} title={title} inStock={inStock} compact={false} />
          </div>
          <dl className="mt-6 divide-y divide-line border-y border-line text-[14px]">
            {specs.filter(([, v]) => v).map(([k, v]) => (
              <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ key={k} className="grid grid-cols-3 gap-3 py-2">
                <dt className="text-ink-3">{k}</dt>
                <dd className="col-span-2 text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          {b.description ? <p className="mt-4 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{plainText(b.description, 4000)}</p> : null}
          <p className="mt-6 text-[13px] text-ink-3">
            Used books are returnable only if the wrong book arrives or the condition is far below what was listed. See the{" "}
            <Link href="/pages/refund-policy" className="underline underline-offset-2">refund policy</Link>.
          </p>
        </div>
      </div>
    </Container>
  );
}
