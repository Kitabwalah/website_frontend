import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export default function NotFound() {
  return (
    <Container className="py-10">
      <div className="mx-auto max-w-xl rounded-lg border border-line bg-surface p-6 text-center sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-yellow-ground text-ink">
          <Icon name="book" size={28} />
        </span>
        <h1 className="mt-4 text-[22px] font-extrabold text-ink">We could not find that page</h1>
        <p className="mt-1 text-[14px] text-ink-3">The link may be old, or the product is no longer listed. Search for it instead.</p>
        <form action="/search" method="get" role="search" className="mt-5 flex gap-2">
          <label htmlFor="nf-q" className="sr-only">Search</label>
          <input id="nf-q" name="q" minLength={2} required placeholder="Title, author or ISBN" className="h-11 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-[15px] outline-none focus:border-ink-2" />
          <button type="submit" className="h-11 shrink-0 rounded-md bg-brand px-5 text-[14px] font-bold text-brand-ink hover:bg-brand-dark">Search</button>
        </form>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <ButtonLink href="/" variant="secondary">Go to the home page</ButtonLink>
          <ButtonLink href="/shop" variant="secondary">Browse all products</ButtonLink>
        </div>
        <p className="mt-4 text-[13px] text-ink-3">
          Looking for a book we do not stock? <Link href="/book-request" className="font-semibold text-ink-2 underline">Request it</Link>.
        </p>
      </div>
    </Container>
  );
}
