"use client";
/** Footer newsletter signup. OWNED BY the content workstream, which wires it
 *  to the backend (POST /leads or a dedicated endpoint) with the honeypot. */
import { useRef, useState } from "react";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";

export function NewsletterForm() {
  const started = useRef(Date.now());
  const [done, setDone] = useState(false);
  if (done) return <p className="text-surface">Thanks. You are on the list.</p>;
  return (
    <form
      className="relative flex max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (isBotSubmission(e.currentTarget, started.current)) return;
        setDone(true);
      }}
    >
      <Honeypot />
      <label className="sr-only" htmlFor="nl-email">Email</label>
      <input id="nl-email" name="email" type="email" required placeholder="Email for offers and new arrivals" className="h-10 min-w-0 flex-1 rounded-l-md border border-surface/20 bg-surface/5 px-3 text-surface placeholder:text-surface/45 outline-none focus:border-surface/60" />
      <button className="h-10 rounded-r-md bg-brand px-4 text-[13px] font-bold text-brand-ink hover:bg-brand-dark">Subscribe</button>
    </form>
  );
}
