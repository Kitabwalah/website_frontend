"use client";
/** Returns, wishlist, addresses, reviews, referrals, notifications, GST billing details and account deletion. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { SITE_URL } from "@/lib/config";
import { cn, decodeEntities, formatDate, img, rupees, toNumber } from "@/lib/format";
import { Button, EmptyState, Input } from "@/components/checkout/kit";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { Sheet } from "@/components/checkout/Sheet";
import { AddressForm } from "@/components/checkout/AddressForm";
import { addressApi, addressName, addressOneLine, type AddressView } from "@/components/checkout/commerce";
import { ErrorPanel, ListSkeleton, PageTitle, Panel } from "./AccountShell";
import { Chip, LineThumb } from "./orderBits";
import {
  notificationsApi,
  profileApi,
  referralsApi,
  RETURN_REASONS,
  RETURN_STATUS,
  returnsApi,
  reviewsApi,
  wishlistApi,
  type MyReview,
  type NotificationPreferences,
  type ReturnView,
} from "./accountApi";

/* --------------------------------- Returns --------------------------------- */

export function Returns() {
  const q = useInfiniteQuery({
    queryKey: ["returns"],
    queryFn: ({ pageParam }) => returnsApi.list({ page: pageParam, limit: 20 }),
    initialPageParam: 1,
    getNextPageParam: (l) => (l.page < l.totalPages ? l.page + 1 : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div>
      <PageTitle title="Returns" />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : items.length ? (
        <ul className="space-y-2">
          {items.map((r) => (
            <ReturnRow key={`${r.source ?? "k"}-${r.id}`} r={r} onChanged={() => void q.refetch()} />
          ))}
        </ul>
      ) : !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="return" size={40} />} title="No return requests" body="To return something, open the delivered order and choose the item. Returns are open for 7 days after delivery." action={<Link href="/account/orders" className="text-[14px] font-semibold underline">Go to your orders</Link>} />
        </div>
      ) : null}
      {q.hasNextPage ? (
        <div className="mt-3 text-center">
          <Button variant="secondary" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
            Show more
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ReturnRow({ r, onChanged }: { r: ReturnView; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const tone = r.status === "completed" ? "ok" : r.status === "rejected" ? "bad" : r.status === "pending" ? "warn" : "muted";
  const withdraw = async () => {
    setBusy(true);
    try {
      await returnsApi.cancel(r.id, r.source);
      toast.ok("Return request withdrawn");
      onChanged();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
    <li className="rounded-lg bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[14px] font-bold">{r.productName}</p>
          <p className="text-[12px] text-ink-3">
            Qty {r.quantity}. Order{" "}
            <Link href={`/account/orders/${r.orderId}${r.source === "usedbooks" ? "?source=usedbooks" : ""}`} className="underline">
              {r.orderNumber}
            </Link>
            . Requested {formatDate(r.createdAt)}
          </p>
        </div>
        <Chip tone={tone}>{RETURN_STATUS[r.status] ?? r.status}</Chip>
      </div>
      <p className="mt-2 text-[13px] text-ink-2">
        {RETURN_REASONS.find((x) => x.value === r.reason)?.label ?? r.reason}
        {r.reasonDescription ? `: ${r.reasonDescription}` : ""}
      </p>
      {r.refundAmount ? (
        <p className="mt-1 text-[13px] text-ink-2">
          Refund {rupees(r.refundAmount)} to {r.refundMethod === "wallet" ? "your Kitabwalah wallet" : "your original payment method"}
        </p>
      ) : null}
      {r.adminNote ? <p className="mt-1 rounded-sm bg-surface-2 px-3 py-2 text-[13px] text-ink-2">{r.adminNote}</p> : null}
      {r.status === "pending" ? (
        <Button size="sm" variant="secondary" className="mt-3" onClick={withdraw} loading={busy}>
          Withdraw request
        </Button>
      ) : null}
    </li>
  );
}

/* -------------------------------- Wishlist -------------------------------- */

export function Wishlist() {
  const qc = useQueryClient();
  const add = useCart((s) => s.add);
  const q = useQuery({ queryKey: ["wishlist"], queryFn: () => wishlistApi.list(1) });
  const [busy, setBusy] = useState<number | null>(null);

  const moveToCart = async (productId: number, title: string, slug: string, price: string, mrp: string, image: Parameters<typeof img>[0]) => {
    setBusy(productId);
    try {
      await add(productId, 1, { id: productId, title, slug, effectivePrice: price, regularPrice: mrp, cityPrice: null, inStock: true, primaryImage: image ?? null });
      await wishlistApi.remove(productId).catch(() => undefined);
      void qc.invalidateQueries({ queryKey: ["wishlist"] });
      toast.ok("Moved to cart");
    } catch (e) {
      toast.error(errorMessage(e, "Could not add this to your cart."));
    } finally {
      setBusy(null);
    }
  };
  const remove = async (productId: number) => {
    setBusy(productId);
    try {
      await wishlistApi.remove(productId);
      void qc.invalidateQueries({ queryKey: ["wishlist"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <PageTitle title={`Wishlist${q.data ? ` (${q.data.total})` : ""}`} />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : q.data?.items.length ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {q.data.items.map((w) => {
            const src = img(w.imageVersions, "medium");
            const price = w.cityPrice ?? w.effectivePrice;
            const canBuy = w.isPurchasable && w.inStock;
            return (
              /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
              <li key={w.id} className="flex flex-col rounded-lg bg-surface p-2.5">
                <Link href={`/product/${w.slug}`} className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-contain p-1.5" /> : <Icon name="book" size={32} className="absolute inset-0 m-auto text-ink-4" />}
                </Link>
                <Link href={`/product/${w.slug}`} className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug hover:underline">
                  {decodeEntities(w.title)}
                </Link>
                <p className="mt-1 text-[14px]">
                  <span className="font-bold tabular-nums">{rupees(price)}</span>{" "}
                  {toNumber(w.regularPrice) > toNumber(price) ? <span className="text-[12px] text-ink-4 line-through">{rupees(w.regularPrice)}</span> : null}
                </p>
                <div className="mt-auto flex gap-1.5 pt-2">
                  {canBuy ? (
                    <Button size="sm" className="flex-1" loading={busy === w.productId} onClick={() => moveToCart(w.productId, w.title, w.slug, price, w.regularPrice, w.imageVersions)}>
                      Move to cart
                    </Button>
                  ) : (
                    <span className="flex h-8 flex-1 items-center justify-center rounded-sm border border-line text-[12px] font-semibold text-ink-4">{w.isPurchasable ? "Sold out" : "Unavailable"}</span>
                  )}
                  <button type="button" onClick={() => remove(w.productId)} aria-label={`Remove ${w.title} from wishlist`} className="grid h-8 w-8 place-items-center rounded-sm border border-line text-ink-3 hover:text-bad">
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="heart" size={40} />} title="Your wishlist is empty" body="Tap the heart on any book to save it here." action={<Link href="/shop" className="text-[14px] font-semibold underline">Shop books</Link>} />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------- Addresses -------------------------------- */

export function Addresses() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["addresses"], queryFn: addressApi.list });
  const [editing, setEditing] = useState<AddressView | "new" | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const done = () => {
    setEditing(null);
    void qc.invalidateQueries({ queryKey: ["addresses"] });
  };
  const remove = async (a: AddressView) => {
    if (!window.confirm(`Delete this address?\n${addressOneLine(a)}`)) return;
    setBusy(a.id);
    try {
      await addressApi.remove(a.id);
      done();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const makeDefault = async (a: AddressView) => {
    setBusy(a.id);
    try {
      await addressApi.update(a.id, { isDefault: true });
      done();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  return (
    <div>
      <PageTitle
        title="Addresses"
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Icon name="plus" size={14} /> Add address
          </Button>
        }
      />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : q.data?.length ? (
        <ul className="grid gap-2 md:grid-cols-2">
          {q.data.map((a) => (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <li key={a.id} className="flex flex-col rounded-lg bg-surface p-4">
              <p className="flex flex-wrap items-center gap-2 text-[14px] font-bold">
                {addressName(a) || "Address"}
                {a.label ? <Chip>{a.label}</Chip> : null}
                {a.isDefault ? <Chip tone="ok">Default</Chip> : null}
              </p>
              <p className="mt-1 text-[13px] text-ink-2">{addressOneLine(a)}</p>
              {a.phone ? <p className="text-[13px] text-ink-3">Phone {a.phone}</p> : null}
              <div className="mt-auto flex flex-wrap gap-3 pt-3 text-[13px] font-semibold">
                <button type="button" onClick={() => setEditing(a)} className="text-ink-2 underline underline-offset-2">
                  Edit
                </button>
                <button type="button" onClick={() => remove(a)} disabled={busy === a.id} className="text-bad underline underline-offset-2">
                  Delete
                </button>
                {!a.isDefault ? (
                  <button type="button" onClick={() => makeDefault(a)} disabled={busy === a.id} className="text-ink-2 underline underline-offset-2">
                    Make default
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="pin" size={40} />} title="No saved addresses" body="Save an address to check out faster." />
        </div>
      ) : null}
      {editing ? (
        <Sheet open onClose={() => setEditing(null)} title={editing === "new" ? "Add a new address" : "Edit address"} wide>
          <AddressForm initial={editing === "new" ? null : editing} onSaved={done} onCancel={() => setEditing(null)} />
        </Sheet>
      ) : null}
    </div>
  );
}

/* --------------------------------- Reviews --------------------------------- */

export function Reviews() {
  const q = useQuery({ queryKey: ["my-reviews"], queryFn: () => reviewsApi.list(1) });
  const [editing, setEditing] = useState<MyReview | null>(null);
  return (
    <div>
      <PageTitle title="My reviews" />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : q.data?.items.length ? (
        <ul className="space-y-2">
          {q.data.items.map((r) => (
            /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
            <li key={r.id} className="flex gap-3 rounded-lg bg-surface p-4">
              <LineThumb src={r.product.imageUrl ?? img(r.product.primaryImage, "thumbnail")} />
              <div className="min-w-0 flex-1">
                <Link href={`/product/${r.product.slug}`} className="line-clamp-1 text-[14px] font-bold hover:underline">
                  {decodeEntities(r.product.title)}
                </Link>
                <p className="mt-0.5 flex items-center gap-2 text-[13px]">
                  <span className="inline-flex items-center gap-0.5 rounded-sm bg-ok px-1.5 font-bold text-surface">
                    {r.rating} <Icon name="star" size={11} />
                  </span>
                  <span className="text-ink-3">{formatDate(r.createdAt)}</span>
                  {!r.isPublished ? <Chip tone="warn">{r.status === "rejected" ? "Not published" : "Awaiting approval"}</Chip> : null}
                </p>
                {r.title ? <p className="mt-1 text-[14px] font-semibold">{r.title}</p> : null}
                {r.content ? <p className="text-[13px] text-ink-2">{r.content}</p> : null}
                {r.vendorReply ? <p className="mt-2 rounded-sm bg-surface-2 px-3 py-2 text-[13px] text-ink-2">Seller reply: {r.vendorReply}</p> : null}
                <button type="button" onClick={() => setEditing(r)} className="mt-2 text-[13px] font-semibold text-ink-2 underline underline-offset-2">
                  Edit review
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="star" size={40} />} title="No reviews yet" body="Rate the books you bought from their product page." />
        </div>
      ) : null}
      {editing ? <EditReview r={editing} onClose={() => setEditing(null)} onSaved={() => void q.refetch()} /> : null}
    </div>
  );
}

function EditReview({ r, onClose, onSaved }: { r: MyReview; onClose: () => void; onSaved: () => void }) {
  const [rating, setRating] = useState(r.rating);
  const [title, setTitle] = useState(r.title ?? "");
  const [content, setContent] = useState(r.content ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    const body: { rating?: number; title?: string; content?: string } = {};
    if (rating !== r.rating) body.rating = rating;
    if (title.trim() !== (r.title ?? "").trim()) body.title = title.trim().slice(0, 255);
    if (content.trim() !== (r.content ?? "").trim()) body.content = content.trim().slice(0, 5000);
    if (!Object.keys(body).length) return onClose();
    setBusy(true);
    setErr(null);
    try {
      await reviewsApi.update(r.id, body);
      toast.ok("Review updated. It shows again after approval.");
      onSaved();
      onClose();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const del = async () => {
    if (!window.confirm("Delete this review?")) return;
    setBusy(true);
    try {
      await reviewsApi.remove(r.id);
      onSaved();
      onClose();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open onClose={onClose} title="Edit review">
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className={cn("grid h-10 w-10 place-items-center rounded-sm", n <= rating ? "text-star" : "text-ink-4")}>
            <Icon name="star" size={24} fill={n <= rating ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        <Input label="Title" name="rv-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} />
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold text-ink-2">Review</span>
          {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} maxLength={5000} className="w-full rounded-md border border-line bg-surface px-3.5 py-2 text-[14px] outline-none focus:border-brand-focus focus:ring-2 focus:ring-brand-focus/30" />
        </label>
      </div>
      {err ? <p className="mt-2 text-[13px] text-bad">{err}</p> : null}
      <div className="mt-4 flex gap-2">
        <Button onClick={save} loading={busy}>
          Save
        </Button>
        <Button variant="danger" onClick={del} disabled={busy}>
          Delete
        </Button>
      </div>
    </Sheet>
  );
}

/* -------------------------------- Referrals -------------------------------- */

export function Referrals() {
  const q = useQuery({ queryKey: ["referrals"], queryFn: referralsApi.summary });
  const r = q.data;
  // The server's own share message, with the same fallback as the app
  const text = r ? r.shareMessage || `Join me on Kitabwalah. Use my code ${r.referralCode} when you sign up. ${SITE_URL}` : "";
  const copy = async (v: string, what: string) => {
    try {
      await navigator.clipboard.writeText(v);
      toast.ok(`${what} copied`);
    } catch {
      toast.info(v);
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Kitabwalah", text });
      } catch {
        /* closed */
      }
    } else void copy(text, "Message");
  };
  return (
    <div className="space-y-3">
      <PageTitle title="Refer and earn" />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading || !r ? (
        q.isLoading ? <ListSkeleton rows={2} /> : null
      ) : (
        <>
          <Panel>
            {toNumber(r.rewardPerReferral) > 0 ? (
              <p className="text-[15px] text-ink-2">
                Earn <span className="font-bold text-ink">{rupees(r.rewardPerReferral)}</span> in your wallet when a friend signs up with your code and places their first order.
              </p>
            ) : (
              <p className="text-[15px] text-ink-2">Share your code with friends who buy books.</p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-sm border border-dashed border-ink-3 bg-yellow-ground px-4 py-2 font-mono text-[20px] font-bold tracking-widest">{r.referralCode}</span>
              <Button variant="secondary" onClick={() => copy(r.referralCode, "Code")}>
                <Icon name="copy" size={16} /> Copy code
              </Button>
              <Button onClick={share}>
                <Icon name="share" size={16} /> Share
              </Button>
              {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
              <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold hover:border-ink-3">
                <Icon name="whatsapp" size={16} /> WhatsApp
              </a>
            </div>
          </Panel>
          <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid grid-cols-3 gap-2">
            {[
              ["Friends joined", String(r.totalReferrals)],
              ["Rewarded", String(r.rewardedReferrals)],
              ["Total earned", rupees(r.totalEarned)],
            ].map(([k, v]) => (
              /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
              <div key={k} className="rounded-lg bg-surface p-3">
                <p className="text-[12px] text-ink-3">{k}</p>
                <p className="text-[18px] font-bold tabular-nums">{v}</p>
              </div>
            ))}
          </div>
          {r.referrals.length ? (
            <Panel>
              <h2 className="mb-2 text-[17px] font-semibold">Your referrals</h2>
              <ul className="divide-y divide-line">
                {r.referrals.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center justify-between py-2.5 text-[14px]">
                    <span>
                      <span className="font-semibold">{f.name}</span>
                      <span className="block text-[12px] text-ink-3">Joined {formatDate(f.joinedAt)}</span>
                    </span>
                    {f.rewarded ? <Chip tone="ok">Earned {f.rewardEarned ? rupees(f.rewardEarned) : ""}</Chip> : <Chip>Waiting for first order</Chip>}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </>
      )}
    </div>
  );
}

/* ------------------------------ Notifications ------------------------------ */

export function Notifications() {
  const router = useRouter();
  const q = useInfiniteQuery({
    queryKey: ["notifications"],
    queryFn: ({ pageParam }) => notificationsApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (l, all) => (all.length < l.totalPages ? all.length + 1 : undefined),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = q.data?.pages[0]?.unreadCount ?? 0;
  const open = async (n: (typeof items)[number]) => {
    if (!n.isRead) void notificationsApi.markRead(n.id).then(() => q.refetch(), () => undefined);
    if (n.data?.orderId) router.push(`/account/orders/${n.data.orderId}`);
    else if (typeof n.data?.link === "string" && n.data.link.startsWith("/")) router.push(n.data.link);
  };
  return (
    <div className="space-y-3">
      <PageTitle
        title="Notifications"
        action={
          unread > 0 ? (
            <Button size="sm" variant="secondary" onClick={() => notificationsApi.markAllRead().then(() => q.refetch(), (e) => toast.error(errorMessage(e)))}>
              Mark all as read
            </Button>
          ) : null
        }
      />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.isLoading ? (
        <ListSkeleton />
      ) : items.length ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <ul className="divide-y divide-line rounded-lg bg-surface">
          {items.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => open(n)} className="flex w-full gap-3 px-4 py-3 text-left hover:bg-surface-2">
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 circle", n.isRead ? "bg-transparent" : "bg-brand-dark")} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[14px]", n.isRead ? "text-ink-2" : "font-bold text-ink")}>{n.title}</span>
                  <span className="block text-[13px] text-ink-3">{n.body}</span>
                  <span className="block text-[12px] text-ink-4">{formatDate(n.createdAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : !q.error ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="rounded-lg bg-surface">
          <EmptyState icon={<Icon name="bell" size={40} />} title="No notifications" />
        </div>
      ) : null}
      {q.hasNextPage ? (
        <div className="text-center">
          <Button variant="secondary" onClick={() => void q.fetchNextPage()} loading={q.isFetchingNextPage}>
            Show more
          </Button>
        </div>
      ) : null}
      <Preferences />
    </div>
  );
}

const PREFS: { key: keyof NotificationPreferences; label: string; sub: string }[] = [
  { key: "orderUpdates", label: "Order updates", sub: "Confirmation, shipping and delivery" },
  { key: "promotions", label: "Offers and new arrivals", sub: "Deals, coupons and new books" },
  { key: "whatsappEnabled", label: "WhatsApp", sub: "Messages on WhatsApp" },
  { key: "smsEnabled", label: "SMS", sub: "Text messages" },
  { key: "emailEnabled", label: "Email", sub: "Messages to your email" },
  { key: "pushEnabled", label: "App notifications", sub: "Push notifications in the Kitabwalah app" },
];

function Preferences() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["prefs"], queryFn: profileApi.prefs });
  const toggle = async (k: keyof NotificationPreferences, v: boolean) => {
    const prev = q.data;
    if (prev) qc.setQueryData(["prefs"], { ...prev, [k]: v });
    try {
      qc.setQueryData(["prefs"], await profileApi.updatePrefs({ [k]: v }));
    } catch (e) {
      if (prev) qc.setQueryData(["prefs"], prev);
      toast.error(errorMessage(e));
    }
  };
  return (
    <Panel>
      <h2 className="mb-1 text-[17px] font-semibold">Notification settings</h2>
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.data ? (
        <ul className="divide-y divide-line">
          {PREFS.map((p) => (
            <li key={p.key} className="flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block text-[14px] font-semibold">{p.label}</span>
                <span className="block text-[12px] text-ink-3">{p.sub}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={q.data[p.key]}
                aria-label={p.label}
                onClick={() => toggle(p.key, !q.data[p.key])}
                className={cn("relative h-6 w-11 shrink-0 circle transition-colors duration-150", q.data[p.key] ? "bg-ok" : "bg-line-strong")}
              >
                <span className={cn("absolute top-0.5 h-5 w-5 circle bg-surface transition-[left] duration-150 ease-[var(--ease-out)]", q.data[p.key] ? "left-[22px]" : "left-0.5")} />
              </button>
            </li>
          ))}
        </ul>
      ) : q.error ? (
        <p className="text-[13px] text-bad">{errorMessage(q.error)}</p>
      ) : null}
    </Panel>
  );
}

/* ---------------------------------- Billing ---------------------------------- */

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;

export function Billing() {
  const q = useQuery({ queryKey: ["billing"], queryFn: profileApi.billing });
  return (
    <div>
      <PageTitle title="GST billing details" />
      <Panel>
        <p className="mb-3 text-[14px] text-ink-2">Add your GSTIN and business name. Your GST invoices then show it as the buyer GSTIN.</p>
        {q.isLoading ? <ListSkeleton rows={1} /> : q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : <BillingForm initial={q.data ?? { gstin: null, businessName: null }} />}
      </Panel>
    </div>
  );
}

function BillingForm({ initial }: { initial: { gstin: string | null; businessName: string | null } }) {
  const qc = useQueryClient();
  const [gstin, setGstin] = useState(initial.gstin ?? "");
  const [name, setName] = useState(initial.businessName ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const bad = gstin !== "" && !GSTIN_RE.test(gstin);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bad) return;
    setBusy(true);
    setErr(null);
    try {
      qc.setQueryData(["billing"], await profileApi.updateBilling({ gstin, businessName: name.trim() }));
      toast.ok("Billing details saved");
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="max-w-md space-y-3">
      <Input label="GSTIN" name="gstin" value={gstin} maxLength={15} onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/\s/g, ""))} error={bad ? "Enter a valid 15-character GSTIN" : null} hint="Leave empty to remove it" />
      <Input label="Business name" name="business" value={name} maxLength={255} onChange={(e) => setName(e.target.value)} />
      {err ? <p className="text-[13px] text-bad">{err}</p> : null}
      <Button type="submit" loading={busy} disabled={bad}>
        Save
      </Button>
    </form>
  );
}

/* ------------------------------ Delete account ------------------------------ */

export function DeleteAccount() {
  const logout = useAuth((s) => s.logout);
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      await profileApi.deleteAccount();
      await logout({ remote: false });
      useCart.getState().resetLocal();
      toast.ok("Your account has been deleted");
      router.push("/");
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <PageTitle title="Delete account" />
      <Panel className="max-w-xl">
        <p className="text-[14px] text-ink-2">Deleting your account:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px] text-ink-2">
          <li>signs you out on every device, including the app</li>
          <li>keeps your order and invoice history</li>
          <li>can be undone: logging in again with the same number or email brings the account back</li>
        </ul>
        <p className="mt-3 text-[14px] text-ink-2">
          If your wallet still has money in it, the account cannot be deleted. Use the balance on an order first, or contact support.
        </p>
        <div className="mt-4 max-w-xs">
          <Input label='Type DELETE to confirm' name="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        {err ? <p className="mt-2 text-[13px] text-bad">{err}</p> : null}
        <Button variant="danger" className="mt-3" disabled={confirm.trim().toUpperCase() !== "DELETE"} loading={busy} onClick={go}>
          Delete my account
        </Button>
      </Panel>
    </div>
  );
}
