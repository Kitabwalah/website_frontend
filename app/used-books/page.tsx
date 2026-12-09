import { asset } from "@/lib/assets";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { api } from "@/lib/api";
import { ServiceHero } from "@/components/services/ui";
import { primaryCta, r12 } from "@/components/services/shape";
import { UsedBooksBrowser } from "@/components/services/usedbooks/UsedBooksBrowser";
import type { UsedBookCard, UsedCategory, UsedPage } from "@/components/services/types";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Buy used books online: second-hand school, NCERT and exam books",
  description: "Second-hand books checked and graded by condition: school books, NCERT, competitive exam and college books at lower prices, delivered by Kitabwalah.",
  alternates: { canonical: "/used-books" },
};

async function load() {
  const [cats, first] = await Promise.all([
    api<UsedCategory[]>("/usedbooks/categories", { revalidate: 300 }).catch(() => [] as UsedCategory[]),
    api<UsedPage<UsedBookCard>>("/usedbooks/books", { query: { page: 1, limit: 24, sort: "newest" }, revalidate: 300 }).catch(() => null),
  ]);
  return { cats: Array.isArray(cats) ? cats.filter((c) => c.bookCount > 0) : [], first };
}

export default async function UsedBooksPage() {
  const { cats, first } = await load();
  return (
    <div className="pb-12">
      <ServiceHero
        tone="used"
        title="Used books"
        intro="Pre-owned books graded by condition, so you know what you get before you order."
        actions={
          <>
            <Link href="/used-books/sell" className={primaryCta("h-11 px-5 text-[16px] shadow-none")}>
              Sell or donate books
            </Link>
            <Link href="/book-request" className={`${r12} inline-flex h-11 items-center border border-used-deep/25 px-5 text-[16px] font-semibold text-used-deep hover:bg-surface/60`}>
              Request a book
            </Link>
          </>
        }
        art={<Image src={asset("/illustrations/print/books-box.webp")} alt="" width={735} height={671} priority className="h-[220px] w-auto" />}
      />
      <div className="mx-auto w-full max-w-[var(--container-site)] px-4 md:px-6 xl:px-8">
        <UsedBooksBrowser categories={cats} initial={first} />
        <p className="mt-10 text-[14px] text-ink-3">
          Used books can be returned only when the wrong book arrives or its condition is far below what was listed. Read the{" "}
          <Link href="/pages/refund-policy" className="font-semibold text-link hover:underline">refund policy</Link>.
        </p>
      </div>
    </div>
  );
}
