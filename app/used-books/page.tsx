import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { PageTitle } from "@/components/services/ui";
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
    <Container className="py-6">
      <PageTitle
        title="Used books"
        intro="Pre-owned books graded by condition, so you know what you get before you order."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/used-books/sell" size="sm">Sell or donate books</ButtonLink>
            <ButtonLink href="/book-request" variant="secondary" size="sm">Request a book</ButtonLink>
          </div>
        }
      />
      <UsedBooksBrowser categories={cats} initial={first} />
      <p className="mt-8 text-[13px] text-ink-3">
        Used books can be returned only when the wrong book arrives or its condition is far below what was listed. Read the{" "}
        <Link href="/pages/refund-policy" className="underline underline-offset-2">refund policy</Link>.
      </p>
    </Container>
  );
}
