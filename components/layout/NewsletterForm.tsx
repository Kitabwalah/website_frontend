"use client";
/**
 * Footer newsletter signup. There is no newsletter endpoint yet, so this files
 * a lead (POST /leads, see createTaggedLead): type 'newsletter' once the
 * backend accepts it, tagged as an enterprise lead until then.
 */
import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { track } from "@/lib/analytics";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { createTaggedLead, EMAIL_RE } from "@/components/services/api";
import { useStartedAt } from "@/components/services/ui";

export function NewsletterForm() {
  const started = useStartedAt();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (done) return <p className="text-surface" role="status">Thanks. You are on the list.</p>;
  return (
    <form
      className="relative max-w-sm"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || isBotSubmission(e.currentTarget, started.current)) return;
        const email = String(new FormData(e.currentTarget).get("email") ?? "").trim().toLowerCase();
        if (!EMAIL_RE.test(email)) {
          setError("Enter a valid email address.");
          return;
        }
        setBusy(true);
        setError(null);
        try {
          await createTaggedLead("newsletter", { name: "Newsletter subscriber", email });
          track("generate_lead", { form: "newsletter" });
          setDone(true);
        } catch (err) {
          setError(errorMessage(err, "Could not subscribe right now. Please try again."));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Honeypot />
      <div className="flex">
        <label className="sr-only" htmlFor="nl-email">Email</label>
        <input id="nl-email" name="email" type="email" required placeholder="Email for offers and new arrivals" aria-invalid={error ? true : undefined} aria-describedby={error ? "nl-error" : undefined} className="h-10 min-w-0 flex-1 rounded-l-sm border border-surface/20 bg-surface/5 px-3 text-surface placeholder:text-surface/45 outline-none focus:border-surface/60" />
        <button disabled={busy} className="h-10 rounded-r-sm bg-brand px-4 text-[13px] font-bold text-brand-ink hover:bg-brand-dark disabled:opacity-60">
          {busy ? "Sending" : "Subscribe"}
        </button>
      </div>
      {error ? <p id="nl-error" className="mt-1.5 text-[12px] text-brand" role="alert">{error}</p> : null}
    </form>
  );
}
