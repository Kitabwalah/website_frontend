"use client";
/** POST /catalog/products/:id/reviews (login). New reviews are moderated, so
 *  they appear after approval. 409 = already reviewed. */
import { useState } from "react";
import { ApiError, api, errorMessage } from "@/lib/api";
import { requireLogin } from "@/lib/auth";
import { cn } from "@/lib/format";
import { Button } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";

export function WriteReview({ productId }: { productId: number }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
  if (done) return <p className="rounded-md bg-ok-ground p-3 text-[13px] font-semibold text-ok">Thanks. Your review will show here once it is approved.</p>;

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => requireLogin("Log in to write a review.") && setOpen(true)}>
        <Icon name="edit" size={16} />
        Write a review
      </Button>
    );
  }

  return (
    <form
      // slop-ok[rounded]: brief v3 §6.1 iOS radius scale
      className="space-y-3 rounded-lg bg-surface-2 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return toast.error("Choose a star rating.");
        if (!requireLogin("Log in to write a review.")) return;
        setBusy(true);
        try {
          await api(`/catalog/products/${productId}/reviews`, {
            method: "POST",
            body: { rating, ...(title.trim() ? { title: title.trim() } : {}), ...(content.trim() ? { content: content.trim() } : {}) },
          });
          setDone(true);
        } catch (err) {
          toast.error(err instanceof ApiError && err.status === 409 ? "You have already reviewed this product." : errorMessage(err, "Could not send your review."));
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset>
        <legend className="mb-1 text-[13px] font-semibold text-ink-2">Your rating</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              className={cn("grid h-9 w-9 place-items-center rounded-sm", (hover || rating) >= n ? "text-star" : "text-line-strong")}
            >
              <Icon name="star" size={26} fill="currentColor" />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Title (optional)</span>
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} className="h-10 w-full rounded-md border border-line bg-surface px-3.5 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold text-ink-2">Review (optional)</span>
        {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
        <textarea value={content} onChange={(e) => setContent(e.target.value)} maxLength={5000} rows={4} className="w-full rounded-md border border-line bg-surface p-3 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
      </label>
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>Submit review</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
