import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, EmptyState } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { listPosts } from "@/components/content/blog";
import { decodeEntities, formatDate, plainText } from "@/lib/format";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Blog",
  description: "Articles from Kitabwalah on books, exams, study tips and reading.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const { items, totalPages } = await listPosts(page);
  return (
    <Container className="py-6">
      <h1 className="text-2xl font-extrabold text-ink sm:text-[28px]">Blog</h1>
      {items.length === 0 ? (
        <div className="mt-5 rounded-sm border border-line bg-surface">
          <EmptyState icon={<Icon name="doc" size={40} />} title="No articles yet" body="New articles will appear here soon." action={<ButtonLink href="/shop">Shop books</ButtonLink>} />
        </div>
      ) : (
        <>
          <ul /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-sm border border-line bg-surface transition-colors hover:border-line-strong">
                  <div className="relative aspect-[16/9] bg-surface-2">
                    {p.image ? <Image src={p.image} alt="" fill sizes="(max-width: 640px) 100vw, 400px" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" unoptimized={!/kitabwalah\.com|amazonaws\.com/.test(p.image)} /> : null}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="line-clamp-2 text-[16px] font-bold leading-snug text-ink group-hover:underline">{decodeEntities(p.title)}</h2>
                    {p.excerpt ? <p className="mt-1.5 line-clamp-3 text-[14px] text-ink-3">{plainText(p.excerpt, 180)}</p> : null}
                    {p.publishedAt ? <p className="mt-auto pt-3 text-[12px] text-ink-4">{formatDate(p.publishedAt)}</p> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {totalPages > 1 ? (
            <nav className="mt-6 flex justify-center gap-3" aria-label="Pages">
              {page > 1 ? <ButtonLink href={`/blog?page=${page - 1}`} variant="secondary" size="sm">Newer</ButtonLink> : null}
              {page < totalPages ? <ButtonLink href={`/blog?page=${page + 1}`} variant="secondary" size="sm">Older</ButtonLink> : null}
            </nav>
          ) : null}
        </>
      )}
    </Container>
  );
}
