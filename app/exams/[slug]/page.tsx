import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getExam } from "@/lib/catalog";
import { decodeEntities, plainText } from "@/lib/format";
import { sanitize } from "@/lib/sanitize";
import { pageMetadata } from "@/lib/seo";
import { ListingShell } from "@/components/listing/ListingShell";
import { listingCanonical, pageOf, PAGE_SIZE, type SP } from "@/components/listing/query";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: Promise<SP> }): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const d = await getExam(slug, 1, 1).catch(() => null);
  if (!d) return { title: "Exam not found", robots: { index: false } };
  const name = decodeEntities(d.exam.name ?? d.exam.title ?? slug);
  return pageMetadata({
    title: `${name} books and study material`,
    description: plainText(d.exam.description) || `Books, guides and practice sets for ${name} on Kitabwalah.`,
    path: listingCanonical(`/exams/${d.exam.slug}`, sp),
    image: d.exam.imageUrl,
  });
}

/** Exam page. The exam route only pages (no filters or sort), so the rail
 *  shows the exam's categories as links instead. */
export default async function ExamPage({ params, searchParams }: { params: Params; searchParams: Promise<SP> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const d = await getExam(slug, pageOf(sp), PAGE_SIZE).catch(() => null);
  if (!d) notFound();
  const name = decodeEntities(d.exam.name ?? d.exam.title ?? slug);
  const base = `/exams/${d.exam.slug}`;
  const html = sanitize(d.exam.description);
  const cats = d.categories.filter((c) => c.slug);
  return (
    <ListingShell
      base={base}
      sp={{ page: sp.page }}
      crumbs={[{ name: `${name} books`, href: base }]}
      title={`${name} books`}
      data={d.products}
      sortable={false}
      filters={
        cats.length ? (
          <div>
            <h2 className="mb-2 text-[17px] font-semibold text-ink">Categories</h2>
            <ul className="space-y-0.5 text-[13px]">
              {cats.map((c) => (
                <li key={c.slug}>
                  <Link href={`/product-category/${c.slug}`} className="block rounded-sm px-1.5 py-1 text-ink-2 hover:bg-surface-2">
                    {decodeEntities(c.name ?? c.title ?? c.slug)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-[13px] text-ink-3">All books for {name}.</p>
        )
      }
      bottom={
        html ? (
          /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
          <section className="rounded-lg bg-surface p-4">
            <h2 className="mb-2 text-[17px] font-semibold text-ink">About {name}</h2>
            <div className="prose-kw text-[14px]" dangerouslySetInnerHTML={{ __html: html }} />
          </section>
        ) : null
      }
    />
  );
}
