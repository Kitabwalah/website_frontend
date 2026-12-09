import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/Icon";
import { JsonLd } from "@/components/seo/JsonLd";
import { Prose } from "@/components/content/Prose";
import { getPost } from "@/components/content/blog";
import { SITE_URL } from "@/lib/config";
import { decodeEntities, formatDate, plainText } from "@/lib/format";

export const revalidate = 600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return { title: "Article not found", robots: { index: false } };
  const title = decodeEntities(p.metaTitle ?? p.title);
  return {
    title,
    description: p.metaDescription ?? (plainText(p.excerpt ?? p.html, 155) || undefined),
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: "article", title, images: p.image ? [p.image] : undefined, publishedTime: p.publishedAt ?? undefined },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) notFound();
  const title = decodeEntities(p.title);
  return (
    <Container className="max-w-[880px] py-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: title,
          ...(p.image ? { image: [p.image] } : {}),
          ...(p.publishedAt ? { datePublished: p.publishedAt } : {}),
          ...(p.updatedAt ? { dateModified: p.updatedAt } : {}),
          ...(p.author ? { author: { "@type": "Person", name: p.author } } : {}),
          publisher: { "@type": "Organization", name: "Kitabwalah", url: SITE_URL },
          mainEntityOfPage: `${SITE_URL}/blog/${p.slug}`,
        }}
      />
      <Link href="/blog" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:underline">
        <Icon name="chevronLeft" size={16} /> Blog
      </Link>
      <article className="rounded-lg bg-surface p-5 sm:p-8">
        <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-[30px]">{title}</h1>
        <p className="mt-2 text-[13px] text-ink-3">{[p.author, formatDate(p.publishedAt)].filter(Boolean).join(", ")}</p>
        {p.image ? (
          <div className="relative mt-5 aspect-[16/9] overflow-hidden rounded-md bg-surface-2">
            <Image src={p.image} alt="" fill priority sizes="(max-width: 900px) 100vw, 820px" className="object-cover" unoptimized={!/kitabwalah\.com|amazonaws\.com/.test(p.image)} />
          </div>
        ) : null}
        <Prose html={p.html} className="mt-5" />
      </article>
    </Container>
  );
}
