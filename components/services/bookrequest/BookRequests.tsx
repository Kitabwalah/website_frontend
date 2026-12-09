"use client";
/**
 * "Can't find it? Request it" (backend BOOK_REQUESTS_SPEC.md): the request form,
 * my requests with status, and one request's thread with the team's offer.
 * Limits are the server's (5 open, 10 a day); its message is shown as is.
 */
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLocation } from "@/lib/location";
import { cn, formatDate, rupees, toNumber } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState, Honeypot, Input, isBotSubmission } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { bookRequestsApi, uploadsApi } from "../api";
import { Chips, ErrorNote, ListSkeleton, LoginPrompt, Panel, StatusPill, Textarea, timeAgo, toneFor, useSignedIn, useStartedAt } from "../ui";
import type { BookRequest } from "../types";

export function BookRequests() {
  const { ready, signedIn } = useSignedIn();
  const params = useSearchParams();
  const openId = Number(params.get("id")) || null;

  if (!ready) return <ListSkeleton />;
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-7">{openId && signedIn ? <RequestDetail id={openId} /> : <RequestForm signedIn={signedIn} />}</div>
      <div className="lg:col-span-5">
        {signedIn ? <MyRequests activeId={openId} /> : <LoginPrompt title="Log in to request a book" body="We reply in your account and on the app, and tell you when we find it." reason="Log in to request a book." />}
      </div>
    </div>
  );
}

function RequestForm({ signedIn }: { signedIn: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const pin = useLocation((s) => s.pincode);
  const started = useStartedAt();
  const [cond, setCond] = useState<"new" | "used" | "any" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const prefill = (params.get("title") ?? params.get("q") ?? "").slice(0, 300);

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    if (!signedIn) {
      useAuth.getState().openLogin("Log in to send your book request.");
      return;
    }
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const e: Record<string, string> = {};
    if (s("title").length < 2) e.title = "Enter the book or product name.";
    const qty = s("quantity") ? Math.floor(toNumber(s("quantity"))) : 1;
    if (!(qty >= 1 && qty <= 50)) e.quantity = "Between 1 and 50.";
    const budget = s("budget") ? toNumber(s("budget")) : undefined;
    if (budget !== undefined && !(budget > 0)) e.budget = "Enter an amount in rupees.";
    if (s("pincode") && !/^\d{6}$/.test(s("pincode"))) e.pincode = "Enter a 6-digit pincode.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const body: Record<string, unknown> = { title: s("title"), quantity: qty };
    for (const k of ["author", "publisher", "isbn", "edition", "language", "notes", "pincode"]) if (s(k)) body[k] = s(k);
    if (cond) body.conditionPref = cond;
    if (budget !== undefined) body.budgetRupees = budget;
    if (photo) body.imageUrl = photo;
    if (params.get("q")) body.searchQuery = params.get("q")!.slice(0, 200);
    setBusy(true);
    setFormError(null);
    try {
      const r = await bookRequestsApi.create(body);
      toast.ok("Request sent. We will reply here.");
      qc.invalidateQueries({ queryKey: ["book-requests"] });
      router.replace(`/book-request?id=${r.id}`);
    } catch (err) {
      setFormError(errorMessage(err, "Could not send your request."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Book details">
      <p className="mb-4 text-[14px] text-ink-3">Tell us what you need. Our team looks for it with shops and publishers and replies with a price.</p>
      <form
        className="relative space-y-4"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Honeypot />
        <Input label="Book or product name" name="title" maxLength={300} defaultValue={prefill} placeholder="For example: Concepts of Physics Vol 1" error={errors.title} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Author or brand" name="author" maxLength={200} />
          <Input label="Publisher" name="publisher" maxLength={200} />
        </div>
        <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-4 sm:grid-cols-3">
          <Input label="ISBN (optional)" name="isbn" maxLength={20} error={errors.isbn} />
          <Input label="Edition" name="edition" maxLength={100} placeholder="For example: 2024" />
          <Input label="Language" name="language" maxLength={50} />
        </div>
        <Chips
          name="cond"
          label="Condition"
          value={cond}
          onChange={setCond}
          options={[
            { value: "new", label: "New" },
            { value: "used", label: "Used" },
            { value: "any", label: "Either is fine" },
          ]}
        />
        <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-4 sm:grid-cols-3">
          <Input label="Quantity" name="quantity" inputMode="numeric" placeholder="1" error={errors.quantity} />
          <Input label="Budget per piece (₹)" name="budget" inputMode="decimal" placeholder="Optional" error={errors.budget} />
          <Input label="Delivery pincode" name="pincode" inputMode="numeric" maxLength={6} defaultValue={pin ?? ""} error={errors.pincode} />
        </div>
        <Textarea label="Notes" optional name="notes" maxLength={2000} placeholder="Anything that helps us find the right book" className="min-h-[72px]" />
        <div>
          <p className="mb-1 text-[13px] font-semibold text-ink-2">
            Photo of the cover <span className="font-normal text-ink-4">(optional)</span>
          </p>
          {photo ? (
            <div className="relative h-24 w-20 overflow-hidden rounded-sm border border-line">
              <Image src={photo} alt="Cover photo" fill sizes="80px" className="object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="absolute right-0.5 top-0.5 grid h-6 w-6 place-items-center rounded-sm bg-ink/80 text-surface" aria-label="Remove photo">
                <Icon name="close" size={14} />
              </button>
            </div>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={photoBusy}
              onClick={() => (signedIn ? fileRef.current?.click() : useAuth.getState().openLogin("Log in to add a photo."))}
            >
              Add a photo
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={async (ev) => {
              const f = ev.target.files?.[0];
              ev.target.value = "";
              if (!f) return;
              setPhotoBusy(true);
              try {
                setPhoto((await uploadsApi.image(f, "request")).url);
              } catch (err) {
                toast.error(errorMessage(err, "Photo upload failed."));
              } finally {
                setPhotoBusy(false);
              }
            }}
          />
        </div>
        {formError ? <p className="text-[13px] text-bad" role="alert">{formError}</p> : null}
        <Button type="submit" size="lg" loading={busy}>
          Send request
        </Button>
      </form>
    </Panel>
  );
}

function MyRequests({ activeId }: { activeId: number | null }) {
  const q = useQuery({ queryKey: ["book-requests"], queryFn: () => bookRequestsApi.list() });
  return (
    <Panel title="My requests" action={activeId ? <Link href="/book-request" className="text-[13px] font-semibold text-ink-2 underline underline-offset-2">New request</Link> : null}>
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.isError ? (
        <ErrorNote text={errorMessage(q.error)} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No requests yet" body="Books you ask us to find show here with their status." />
      ) : (
        <ul className="-mx-2">
          {q.data.items.map((r) => (
            <li key={r.id}>
              <Link href={`/book-request?id=${r.id}`} className={cn("flex items-start gap-3 rounded-sm px-2 py-2.5 hover:bg-surface-2", activeId === r.id && "bg-yellow-ground")}>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[14px] font-semibold text-ink">{r.title}</p>
                  <p className="text-[12px] text-ink-3">
                    #{r.id}, {timeAgo(r.updatedAt || r.createdAt)}
                    {r.unreadAdminMessages > 0 ? <span className="ml-1 font-bold text-ink-2">, {r.unreadAdminMessages} new {r.unreadAdminMessages === 1 ? "reply" : "replies"}</span> : null}
                  </p>
                </div>
                <StatusPill label={r.statusLabel || r.status} tone={toneFor(r.status)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

const CLOSED = new Set(["ordered", "unavailable", "closed", "rejected"]);

function RequestDetail({ id }: { id: number }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["book-request", id], queryFn: () => bookRequestsApi.get(id) });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const update = (r: BookRequest) => {
    qc.setQueryData(["book-request", id], r);
    qc.invalidateQueries({ queryKey: ["book-requests"] });
  };
  const act = async (what: string, fn: () => Promise<void>) => {
    setBusy(what);
    try {
      await fn();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (q.isLoading) return <ListSkeleton rows={3} />;
  if (q.isError || !q.data) return <ErrorNote text={errorMessage(q.error, "Could not load this request.")} onRetry={() => q.refetch()} />;
  const r = q.data;
  const closed = CLOSED.has(r.status);
  const facts: [string, string | number | null][] = [
    ["Author", r.author],
    ["Publisher", r.publisher],
    ["ISBN", r.isbn],
    ["Edition", r.edition],
    ["Language", r.language],
    ["Quantity", r.quantity],
    ["Condition", r.conditionPref === "any" ? "Either" : r.conditionPref],
    ["Budget", r.budgetRupees ? rupees(r.budgetRupees) : null],
  ];

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">{r.title}</h2>
          <p className="text-[13px] text-ink-3">
            Request #{r.id}, sent {formatDate(r.createdAt)}
          </p>
        </div>
        <StatusPill label={r.statusLabel || r.status} tone={toneFor(r.status)} />
      </div>
      <dl /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] sm:grid-cols-3">
        {facts.filter(([, v]) => v !== null && v !== "").map(([k, v]) => (
          <div key={k}>
            <dt className="text-ink-3">{k}</dt>
            <dd className="capitalize text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {r.notes ? <p className="mt-2 text-[13px] text-ink-2">Notes: {r.notes}</p> : null}

      {r.offer && r.status === "offered" ? (
        <div className="mt-4 rounded-sm border border-ink bg-yellow-ground p-3">
          <p className="text-[15px] font-bold text-ink">We found it for {rupees(r.offer.price)}</p>
          <p className="text-[13px] text-ink-2">
            {r.offer.etaDays ? `Delivery in about ${r.offer.etaDays} days. ` : ""}
            {r.offer.note ?? ""}
            {r.offer.expiresAt ? ` Offer valid until ${formatDate(r.offer.expiresAt)}.` : ""}
          </p>
          {r.offer.expired ? (
            <p className="mt-2 text-[13px] font-semibold text-bad">This offer has expired. Reply below and we will check again.</p>
          ) : (
            <Button
              className="mt-3"
              loading={busy === "accept"}
              onClick={() =>
                act("accept", async () => {
                  await bookRequestsApi.acceptOffer(r.id);
                  await useCart.getState().refresh();
                  toast.ok("Added to your cart.");
                  qc.invalidateQueries({ queryKey: ["book-request", id] });
                })
              }
            >
              Add to cart
            </Button>
          )}
        </div>
      ) : null}
      {r.product && r.status === "listed" ? (
        <div className="mt-4 flex items-center gap-3 rounded-sm border border-line p-3">
          {r.product.image ? (
            <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xs bg-surface-2">
              <Image src={r.product.image} alt="" fill sizes="48px" className="object-contain" />
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-ink-3">Now available</p>
            <p className="line-clamp-1 font-semibold text-ink">{r.product.title}</p>
          </div>
          <ButtonLink href={`/product/${r.product.slug}`} size="sm">
            View
          </ButtonLink>
        </div>
      ) : null}

      <h3 className="mt-5 text-[14px] font-bold text-ink">Messages</h3>
      <ul className="mt-2 space-y-2">
        {(r.messages ?? []).length === 0 ? <li className="text-[13px] text-ink-3">No messages yet. Our team will reply here.</li> : null}
        {(r.messages ?? []).map((m) => (
          <li key={m.id} className={cn("max-w-[85%] rounded-sm px-3 py-2 text-[14px]", m.sender === "user" ? "ml-auto bg-yellow-ground text-ink" : m.sender === "system" ? "mx-auto bg-surface-2 text-center text-[12px] text-ink-3" : "bg-surface-2 text-ink")}>
            {m.sender === "admin" ? <span className="block text-[12px] font-bold text-ink-2">Kitabwalah</span> : null}
            <span className="whitespace-pre-line">{m.body}</span>
            <span className="mt-0.5 block text-[11px] text-ink-4">{timeAgo(m.createdAt)}</span>
          </li>
        ))}
      </ul>
      {!closed ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const body = text.trim();
            if (!body) return;
            act("send", async () => {
              update(await bookRequestsApi.message(r.id, body));
              setText("");
            });
          }}
        >
          <label htmlFor="br-msg" className="sr-only">
            Message
          </label>
          <input id="br-msg" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Write a message" className="h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-surface px-3 text-[15px] outline-none focus:border-ink-2" />
          <Button type="submit" loading={busy === "send"} disabled={!text.trim()}>
            Send
          </Button>
        </form>
      ) : null}
      {!closed && r.status !== "offered" ? (
        <button
          type="button"
          className="mt-4 text-[13px] font-semibold text-bad underline underline-offset-2"
          onClick={() => {
            if (window.confirm("Cancel this request?")) act("cancel", async () => update(await bookRequestsApi.cancel(r.id)));
          }}
        >
          Cancel request
        </button>
      ) : null}
    </Panel>
  );
}
