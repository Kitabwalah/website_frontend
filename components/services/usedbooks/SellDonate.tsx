"use client";
/**
 * Sell or donate used books, as the app does:
 *  - Donate: a pickup request (POST /donations) and the list of my donations.
 *  - Sell: resellers with approved KYC list a book with 2 to 8 real photos
 *    (POST /uploads/images?purpose=usedbook, then POST /resellers/books);
 *    everyone else is sent to /sell to join and complete KYC first.
 */
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, formatDate, rupees, toNumber } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { EmptyState, Honeypot, Input, isBotSubmission } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { donationsApi, listingsApi, normalizeMobile, resellerApi, uploadsApi, usedApi } from "../api";
import { Chips, ErrorNote, InfoNote, ListSkeleton, LoginPrompt, Panel, Select, StatusPill, Textarea, toneFor, useSignedIn, useStartedAt } from "../ui";
import { CONDITION_HINTS, CONDITION_LABELS, DONATION_STATUS_LABELS, LISTING_STATUS_LABELS, type BookCondition, type Listing } from "../types";
import { usedImage } from "./UsedBookCard";

type Tab = "sell" | "donate";

export function SellDonate({ initialTab }: { initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  return (
    <div>
      <div className="mb-5 inline-flex rounded-sm border border-line-strong bg-surface p-1" role="tablist" aria-label="Sell or donate">
        {(
          [
            ["sell", "Sell your books"],
            ["donate", "Donate books"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              window.history.replaceState(null, "", id === "donate" ? "?tab=donate" : window.location.pathname);
            }}
            className={cn("h-9 rounded-sm px-4 text-[14px] font-semibold", tab === id ? "bg-ink text-surface" : "text-ink-2 hover:bg-surface-2")}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "sell" ? <SellPanel /> : <DonatePanel />}
    </div>
  );
}

/* ---------------- Sell ---------------- */

function SellPanel() {
  const { ready, signedIn } = useSignedIn();
  const gate = useQuery({
    queryKey: ["reseller-gate"],
    enabled: signedIn,
    retry: false,
    queryFn: async () => {
      try {
        const [profile, kyc] = await Promise.all([resellerApi.profile(), resellerApi.kyc().catch(() => null)]);
        return { state: profile.isActive ? ("active" as const) : ("deactivated" as const), kyc };
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) return { state: "not_registered" as const, kyc: null };
        throw e;
      }
    },
  });

  if (!ready) return <ListSkeleton />;
  if (!signedIn) return <LoginPrompt title="Log in to sell your books" body="Sell from the same account you use in the Kitabwalah app." reason="Log in to sell your used books." />;
  if (gate.isLoading) return <ListSkeleton />;
  if (gate.isError) return <ErrorNote text={errorMessage(gate.error, "Could not load your seller account.")} onRetry={() => gate.refetch()} />;
  const g = gate.data!;
  if (g.state === "not_registered") {
    return (
      <Panel>
        <h2 className="text-lg font-bold text-ink">Join as a reseller to sell</h2>
        <p className="mt-1 max-w-xl text-[14px] text-ink-3">
          Add your details and a photo of your PAN or Aadhaar. Our team verifies every reseller by hand, then you can list books with real photos, condition and price.
        </p>
        <ButtonLink href="/sell" className="mt-4">
          Become a reseller
        </ButtonLink>
      </Panel>
    );
  }
  if (g.state === "deactivated") return <InfoNote>Your reseller account is switched off. Please contact support.</InfoNote>;
  if (g.kyc && g.kyc.status !== "approved") {
    const copy =
      g.kyc.status === "submitted"
        ? { t: "KYC under review", b: "Our team checks every seller by hand, usually within 24 to 48 hours. You can list books as soon as your KYC is approved.", a: null }
        : g.kyc.status === "rejected"
          ? { t: "KYC not approved", b: g.kyc.rejectionReason ? `Reason: ${g.kyc.rejectionReason} Fix your details and send them again.` : "Fix your details and send them again.", a: "Fix and resubmit" }
          : { t: "Complete your KYC", b: "Every reseller is verified before they can sell. Add your details and a photo of your PAN or Aadhaar.", a: "Complete KYC" };
    return (
      <Panel>
        <h2 className="text-lg font-bold text-ink">{copy.t}</h2>
        <p className="mt-1 max-w-xl text-[14px] text-ink-3">{copy.b}</p>
        {copy.a ? (
          <ButtonLink href="/sell" className="mt-4">
            {copy.a}
          </ButtonLink>
        ) : null}
      </Panel>
    );
  }
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <ListBookForm />
      </div>
      <div className="lg:col-span-5">
        <MyListings />
      </div>
    </div>
  );
}

const MIN_PHOTOS = 2;
const MAX_PHOTOS = 8;

function ListBookForm() {
  const qc = useQueryClient();
  const started = useStartedAt();
  const cats = useQuery({ queryKey: ["used-categories"], queryFn: usedApi.categories, staleTime: 10 * 60_000 });
  const [condition, setCondition] = useState<BookCondition | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const addPhotos = async (files: File[]) => {
    const room = MAX_PHOTOS - photos.length - uploading;
    const take = files.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size <= 20 * 1024 * 1024).slice(0, Math.max(0, room));
    if (take.length < files.length) toast.info("Only JPG, PNG or WebP photos up to 20 MB, at most 8.");
    setUploading((n) => n + take.length);
    for (const f of take) {
      try {
        const r = await uploadsApi.image(f, "usedbook");
        setPhotos((p) => [...p, r.url]);
      } catch (e) {
        toast.error(errorMessage(e, "Photo upload failed."));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const e: Record<string, string> = {};
    const title = s("title");
    const price = toNumber(s("price"));
    const selling = s("sellingPrice") ? toNumber(s("sellingPrice")) : undefined;
    const stock = s("stock") ? Math.floor(toNumber(s("stock"))) : undefined;
    if (title.length < 2) e.title = "Enter the book title.";
    if (!condition) e.condition = "Choose the condition.";
    if (!(price > 0)) e.price = "Enter the MRP printed on the book.";
    if (selling !== undefined && (!(selling > 0) || selling > price)) e.sellingPrice = "Your price must be more than 0 and not above the MRP.";
    if (stock !== undefined && !(stock >= 1)) e.stock = "At least 1 copy.";
    if (photos.length < MIN_PHOTOS) e.photos = "Add at least 2 photos: the front cover and the back or the condition.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const body: Record<string, unknown> = { title, condition, price, images: photos };
    if (selling !== undefined) body.sellingPrice = selling;
    if (stock !== undefined) body.stock = stock;
    for (const k of ["author", "publisher", "isbn", "language", "description", "conditionNote", "categorySlug"]) if (s(k)) body[k] = s(k);
    setBusy(true);
    setFormError(null);
    try {
      await listingsApi.create(body);
      toast.ok("Sent for review. It goes live once our team approves it.");
      form.reset();
      setPhotos([]);
      setCondition(null);
      qc.invalidateQueries({ queryKey: ["my-listings"] });
    } catch (err) {
      setFormError(errorMessage(err, "Could not list this book."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="List a book">
      <form
        className="relative space-y-4"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Honeypot />
        <Input label="Book title" name="title" maxLength={300} required error={errors.title} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Author" name="author" maxLength={200} />
          <Input label="Publisher" name="publisher" maxLength={200} />
        </div>
        <div>
          <Chips name="condition" label="Condition" value={condition} onChange={setCondition} options={(Object.keys(CONDITION_LABELS) as BookCondition[]).map((c) => ({ value: c, label: CONDITION_LABELS[c], hint: CONDITION_HINTS[c] }))} />
          {errors.condition ? <p className="mt-1 text-[12px] text-bad">{errors.condition}</p> : null}
        </div>
        <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-4 sm:grid-cols-3">
          <Input label="MRP (₹)" name="price" inputMode="decimal" error={errors.price} />
          <Input label="Your price (₹)" name="sellingPrice" inputMode="decimal" error={errors.sellingPrice} hint="What the buyer pays" />
          <Input label="Copies" name="stock" inputMode="numeric" error={errors.stock} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="ISBN" name="isbn" maxLength={20} />
          <Input label="Language" name="language" maxLength={50} />
        </div>
        <Select label="Category" optional name="categorySlug" defaultValue="">
          <option value="">Choose a category</option>
          {(cats.data ?? []).map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Textarea label="Condition note" optional name="conditionNote" maxLength={500} placeholder="Highlighting, missing pages, name written inside..." className="min-h-[72px]" />
        <Textarea label="Description" optional name="description" maxLength={2000} className="min-h-[72px]" />

        <div>
          <p className="mb-1 text-[13px] font-semibold text-ink-2">Photos of your copy</p>
          <p className="mb-2 text-[12px] text-ink-3">2 to 8 real photos. The first is the cover. Copied or stock photos are rejected.</p>
          <div className="flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <div key={p} className="relative h-24 w-20 overflow-hidden rounded-sm border border-line bg-surface-2">
                <Image src={p} alt={i === 0 ? "Cover photo" : `Photo ${i + 1}`} fill sizes="80px" className="object-cover" />
                <button type="button" onClick={() => setPhotos((x) => x.filter((y) => y !== p))} className="absolute right-0.5 top-0.5 grid h-6 w-6 place-items-center rounded-sm bg-ink/80 text-surface" aria-label={`Remove photo ${i + 1}`}>
                  <Icon name="close" size={14} />
                </button>
              </div>
            ))}
            {Array.from({ length: uploading }, (_, i) => (
              <div key={`u${i}`} className="skeleton h-24 w-20" />
            ))}
            {photos.length + uploading < MAX_PHOTOS ? (
              <button type="button" onClick={() => fileRef.current?.click()} className="grid h-24 w-20 place-items-center rounded-sm border-2 border-dashed border-line-strong text-ink-3 hover:border-ink-3" aria-label="Add photos">
                <Icon name="plus" size={22} />
              </button>
            ) : null}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(ev) => {
                addPhotos(Array.from(ev.target.files ?? []));
                ev.target.value = "";
              }}
            />
          </div>
          {errors.photos ? <p className="mt-1 text-[12px] text-bad">{errors.photos}</p> : null}
        </div>
        {formError ? <p className="text-[13px] text-bad" role="alert">{formError}</p> : null}
        <Button type="submit" size="lg" loading={busy} disabled={busy || uploading > 0}>
          Send for review
        </Button>
      </form>
    </Panel>
  );
}

function listingPrice(l: Listing) {
  const mrp = toNumber(l.price ?? l.regularPrice);
  const s = l.sellingPrice ?? l.salePrice;
  return { mrp, selling: s === null || s === undefined || s === "" ? null : toNumber(s) };
}

function MyListings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-listings"], queryFn: () => listingsApi.list() });
  const toggle = async (l: Listing) => {
    const target = l.status === "paused" ? "listed" : "paused";
    try {
      await listingsApi.setStatus(l.id, target);
      qc.invalidateQueries({ queryKey: ["my-listings"] });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <Panel title="My listings" action={<Link href="/sell" className="text-[13px] font-semibold text-ink-2 underline underline-offset-2">Reseller hub</Link>}>
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.isError ? (
        <ErrorNote text={errorMessage(q.error)} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <p className="text-sm text-ink-3">No books listed yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {q.data.items.map((l) => {
            const cover = usedImage(l.images?.[0] ?? l.primaryImage ?? null, "thumbnail") ?? l.imageUrl ?? null;
            const { mrp, selling } = listingPrice(l);
            const canToggle = l.status === "paused" || l.status === "active" || l.status === "pending_review";
            return (
              <li key={l.id} className="flex gap-3 py-2.5">
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xs bg-surface-2">{cover ? <Image src={cover} alt="" fill sizes="48px" className="object-cover" /> : null}</div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[14px] font-semibold text-ink">{l.title}</p>
                  <p className="text-[12px] text-ink-3">
                    {CONDITION_LABELS[l.condition]}, {rupees(selling ?? mrp)}
                    {l.createdAt ? `, ${formatDate(l.createdAt)}` : ""}
                  </p>
                  {l.status === "rejected" && l.rejectionReason ? <p className="text-[12px] text-bad">{l.rejectionReason}</p> : null}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusPill label={LISTING_STATUS_LABELS[l.status] ?? l.status} tone={toneFor(l.status)} />
                  {canToggle ? (
                    <button type="button" onClick={() => toggle(l)} className="text-[12px] font-semibold text-ink-2 underline underline-offset-2">
                      {l.status === "paused" ? "List again" : "Pause"}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ---------------- Donate ---------------- */

function DonatePanel() {
  const { ready, signedIn } = useSignedIn();
  if (!ready) return <ListSkeleton />;
  if (!signedIn) return <LoginPrompt title="Log in to donate books" body="We pick up the books from your address. Your donations are tracked in your account." reason="Log in to request a donation pickup." />;
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <DonateForm />
      </div>
      <div className="lg:col-span-5">
        <MyDonations />
      </div>
    </div>
  );
}

function DonateForm() {
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const started = useStartedAt();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const e: Record<string, string> = {};
    const books = Math.floor(toNumber(s("booksCount")));
    const phone = normalizeMobile(s("phone"));
    if (!(books >= 1 && books <= 1000)) e.booksCount = "Between 1 and 1000 books.";
    if (s("name").length < 2) e.name = "Enter your name.";
    if (!phone) e.phone = "Enter a 10-digit mobile number.";
    if (s("address").length < 5) e.address = "Enter the full pickup address.";
    if (!/^\d{6}$/.test(s("pincode"))) e.pincode = "Enter a 6-digit pincode.";
    if (s("mapsLink") && !/^https?:\/\//i.test(s("mapsLink"))) e.mapsLink = "Paste a link that starts with https://";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setFormError(null);
    try {
      const r = await donationsApi.create({
        booksCount: books,
        name: s("name"),
        phone,
        address: s("address"),
        pincode: s("pincode"),
        ...(s("city") ? { city: s("city") } : {}),
        ...(s("mapsLink") ? { mapsLink: s("mapsLink") } : {}),
        ...(s("note") ? { note: s("note") } : {}),
      });
      toast.ok(`Donation ${r.donationNumber} requested. Our team will confirm the pickup.`);
      form.reset();
      qc.invalidateQueries({ queryKey: ["my-donations"] });
    } catch (err) {
      setFormError(errorMessage(err, "Could not send your donation request."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Request a pickup">
      <p className="mb-4 text-[14px] text-ink-3">Books you no longer need reach students who need them. Tell us how many and where to collect them.</p>
      <form
        className="relative space-y-4"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Honeypot />
        <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-4 sm:grid-cols-3">
          <Input label="Number of books" name="booksCount" inputMode="numeric" error={errors.booksCount} />
          <div className="sm:col-span-2">
            <Input label="Name" name="name" maxLength={200} defaultValue={user?.name ?? ""} error={errors.name} />
          </div>
        </div>
        <Input label="Mobile number" name="phone" inputMode="tel" maxLength={14} defaultValue={user?.phone ? String(user.phone).replace(/^\+?91/, "") : ""} error={errors.phone} />
        <Textarea label="Pickup address" name="address" maxLength={1000} placeholder="House, street, area" error={errors.address} className="min-h-[72px]" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="City" name="city" maxLength={100} />
          <Input label="Pincode" name="pincode" inputMode="numeric" maxLength={6} error={errors.pincode} />
        </div>
        <Input label="Google Maps link (optional)" name="mapsLink" placeholder="https://maps.app.goo.gl/..." error={errors.mapsLink} />
        <Textarea label="Note for our team" optional name="note" maxLength={2000} placeholder="Preferred time, type of books, landmark" className="min-h-[72px]" />
        {formError ? <p className="text-[13px] text-bad" role="alert">{formError}</p> : null}
        <Button type="submit" size="lg" loading={busy}>
          Request pickup
        </Button>
      </form>
    </Panel>
  );
}

function MyDonations() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-donations"], queryFn: () => donationsApi.list() });
  const cancel = async (id: number) => {
    try {
      await donationsApi.cancel(id);
      qc.invalidateQueries({ queryKey: ["my-donations"] });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  const total = q.data?.totalBooksDonated ?? 0;
  return (
    <Panel title="My donations">
      {total > 0 ? <p className="mb-3 text-[14px] font-semibold text-ok">You have donated {total} {total === 1 ? "book" : "books"}.</p> : null}
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.isError ? (
        <ErrorNote text={errorMessage(q.error)} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No donations yet" body="Your pickup requests and their status show here." />
      ) : (
        <ul className="divide-y divide-line">
          {q.data.items.map((d) => (
            <li key={d.id} className="py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-ink">{d.donationNumber}</p>
                <StatusPill label={DONATION_STATUS_LABELS[d.status] ?? d.status} tone={toneFor(d.status)} />
              </div>
              <p className="text-[12px] text-ink-3">
                {d.booksClaimed} {d.booksClaimed === 1 ? "book" : "books"}, {formatDate(d.createdAt)}
                {d.pickup.scheduledFor ? `, pickup ${formatDate(d.pickup.scheduledFor)}` : ""}
              </p>
              {d.adminNote ? <p className="mt-1 text-[12px] text-ink-2">From our team: {d.adminNote}</p> : null}
              {d.canCancel ? (
                <button type="button" onClick={() => cancel(d.id)} className="mt-1 text-[12px] font-semibold text-bad underline underline-offset-2">
                  Cancel request
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
