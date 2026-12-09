import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { ButtonLink, btn, fieldClass } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";

export default function NotFound() {
  return (
    <Container className="py-10">
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <div className="mx-auto max-w-xl rounded-2xl bg-surface p-6 text-center sm:p-12">
        <span className="mx-auto grid h-20 w-20 place-items-center circle bg-brand-tint text-ink">
          <Icon name="book" size={36} strokeWidth={1.5} />
        </span>
        <h1 className="mt-5 text-[28px] font-bold leading-[34px] tracking-[-0.008em] text-ink">We could not find that page</h1>
        <p className="mt-2 text-[15px] text-ink-2">The link may be old, or the product is no longer listed. Search for it instead.</p>
        <form action="/search" method="get" role="search" className="mt-5 flex gap-2">
          <label htmlFor="nf-q" className="sr-only">Search</label>
          <input id="nf-q" name="q" minLength={2} required placeholder="Title, author or ISBN" className={`${fieldClass} min-w-0 flex-1`} />
          <button type="submit" className={btn("primary", "md")}>Search</button>
        </form>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <ButtonLink href="/" variant="outline">Go to the home page</ButtonLink>
          <ButtonLink href="/shop" variant="outline">Browse all products</ButtonLink>
        </div>
        <p className="mt-4 text-[13px] text-ink-3">
          Looking for a book we do not stock? <Link href="/book-request" className="font-semibold text-link hover:underline">Request it</Link>.
        </p>
      </div>
    </Container>
  );
}
