import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getStores } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui/primitives";
import { EmptyState } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Stores on Kitabwalah",
  description: "Browse the bookshops and stationery sellers on Kitabwalah and shop each store's listed books and products.",
  path: "/stores",
});

export default async function StoresPage() {
  const stores = await getStores();
  return (
    <Container className="py-4">
      <Breadcrumbs crumbs={[{ name: "Stores", href: "/stores" }]} className="mb-3" />
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <div className="rounded-lg bg-surface p-4">
        <h1 className="text-[22px] font-bold text-ink">Stores</h1>
        <p className="mt-1 text-[13px] text-ink-3">Sellers with products listed on Kitabwalah right now.</p>
        {stores.length ? (
          <ul /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((s) => (
              <li key={s.storeSlug}>
                {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
                <Link href={`/store/${s.storeSlug}`} className="flex items-center gap-3 rounded-lg bg-surface-2 p-3 transition-colors hover:border-line-strong">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-sm bg-yellow-ground text-ink">
                    {s.storeLogo ? <Image src={s.storeLogo} alt="" fill sizes="48px" className="object-cover" /> : <Icon name="store" size={24} />}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-[15px] font-bold text-ink">
                      <span className="truncate">{s.storeName}</span>
                      {s.isVerified ? <Icon name="shield" size={14} className="shrink-0 text-ok" aria-label="Verified seller" /> : null}
                    </span>
                    <span className="block text-[12px] text-ink-3">{s.productCount.toLocaleString("en-IN")} products</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No stores to show" body="Please check back soon." />
        )}
      </div>
    </Container>
  );
}
