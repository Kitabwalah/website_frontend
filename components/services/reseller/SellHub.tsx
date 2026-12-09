"use client";
/**
 * Become a seller. Two programmes, as in the app:
 *  - Reseller (used books, any customer account): join (POST /resellers/register),
 *    KYC (POST /resellers/kyc/document + POST /resellers/kyc), then the hub with
 *    listings, orders, earnings and withdrawals.
 *  - Vendor (shops and publishers): signup and shop management live on the
 *    vendor portal.
 */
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
import { CONTACT } from "@/components/content/contact";
import { resellerApi } from "../api";
import { Chips, ErrorNote, InfoNote, ListSkeleton, Panel, StatusPill, Textarea, toneFor, useSignedIn, useStartedAt } from "../ui";
import type { ResellerKyc } from "../types";

type Gate = { state: "not_registered" | "deactivated" | "active"; kyc: ResellerKyc | null; code?: string };

function useGate(enabled: boolean) {
  return useQuery<Gate>({
    queryKey: ["reseller-gate"],
    enabled,
    retry: false,
    queryFn: async () => {
      try {
        const [profile, kyc] = await Promise.all([resellerApi.profile(), resellerApi.kyc().catch(() => null)]);
        return { state: profile.isActive ? "active" : "deactivated", kyc, code: profile.referralCode };
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) return { state: "not_registered", kyc: null };
        throw e;
      }
    },
  });
}

export function SellHub() {
  const { ready, signedIn } = useSignedIn();
  const gate = useGate(signedIn);
  const [joining, setJoining] = useState(false);

  if (!ready || (signedIn && gate.isLoading)) return <ListSkeleton rows={3} />;
  if (signedIn && gate.isError) return <ErrorNote text={errorMessage(gate.error, "Could not load your reseller account.")} onRetry={() => gate.refetch()} />;

  const g = gate.data;
  if (!signedIn || !g || g.state === "not_registered") {
    return joining && signedIn ? <KycForm registered={false} kyc={null} /> : <Landing onStart={() => (signedIn ? setJoining(true) : useAuth.getState().openLogin("Log in to join as a reseller."))} />;
  }
  if (g.state === "deactivated") return <InfoNote>Your reseller account is switched off. Please contact support at {CONTACT.supportEmail}.</InfoNote>;
  const kyc = g.kyc;
  if (kyc && (kyc.status === "not_submitted" || kyc.status === "rejected")) return <KycForm registered kyc={kyc} />;
  if (kyc && kyc.status === "submitted") {
    return (
      <Panel>
        <StatusPill label="KYC under review" tone="warn" />
        <p className="mt-3 max-w-xl text-[15px] text-ink-2">Our team checks every seller by hand, usually within 24 to 48 hours. You can list books as soon as your KYC is approved.</p>
        {kyc.submittedAt ? <p className="mt-1 text-[13px] text-ink-3">Sent {formatDate(kyc.submittedAt)}</p> : null}
      </Panel>
    );
  }
  return <Hub code={g.code} />;
}

function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-sm border border-line bg-surface p-5 sm:p-7 lg:col-span-7">
        <h2 className="text-xl font-extrabold text-ink">Sell your used books on Kitabwalah</h2>
        <p className="mt-1.5 text-[15px] text-ink-3">Turn books you have finished with into money, with orders and payouts handled for you.</p>
        <ol className="mt-5 divide-y divide-line border-y border-line">
          {[
            ["Join with KYC", "Add your details and a photo of your PAN or Aadhaar. Our team verifies every reseller by hand."],
            ["List your books", "Add real photos, condition and price. Our team inspects every listing and photo before it goes live."],
            ["Sell and get paid", "Pack the order, hand it over and withdraw your earnings to your bank."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3 py-3.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-sm bg-yellow-ground text-[13px] font-bold text-ink">{i + 1}</span>
              <span className="text-[14px] text-ink-2">
                <span className="block font-bold text-ink">{t}</span>
                {d}
              </span>
            </li>
          ))}
        </ol>
        <Button size="lg" className="mt-5" onClick={onStart}>
          Become a reseller
        </Button>
      </section>
      <aside className="space-y-4 lg:col-span-5">
        <Panel title="Own a bookshop or publish books?">
          <p className="text-[14px] text-ink-3">Shops, publishers and distributors sell new books as Kitabwalah vendors. Signup and your shop dashboard are on the vendor portal.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={CONTACT.vendorPortal} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-sm bg-ink px-4 text-sm font-semibold text-surface hover:bg-ink-2">
              Join as vendor <Icon name="external" size={16} />
            </a>
            <a href={CONTACT.vendorPortal} target="_blank" rel="noopener" className="inline-flex h-10 items-center rounded-sm border border-line-strong px-4 text-sm font-semibold text-ink hover:border-ink-3">
              Vendor login
            </a>
          </div>
          <p className="mt-4 text-[13px] text-ink-3">
            Questions? Email <a href={`mailto:${CONTACT.businessEmail}`} className="underline underline-offset-2">{CONTACT.businessEmail}</a>.
          </p>
        </Panel>
        <Panel title="Want to give books away?">
          <p className="text-[14px] text-ink-3">Donate books you no longer need and we pick them up from your address.</p>
          <ButtonLink href="/used-books/sell?tab=donate" variant="secondary" size="sm" className="mt-3">
            Donate books
          </ButtonLink>
        </Panel>
      </aside>
    </div>
  );
}

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const AADHAAR = /^[2-9]\d{11}$/;

function KycForm({ registered, kyc }: { registered: boolean; kyc: ResellerKyc | null }) {
  const qc = useQueryClient();
  const started = useStartedAt();
  const f = kyc?.form;
  const [idType, setIdType] = useState<"pan" | "aadhaar" | null>(f?.idType ?? null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isRegistered, setRegistered] = useState(registered);
  const uploaded = useRef<{ file: File; key: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const idNumber = s("idNumber").replace(/\s/g, "").toUpperCase();
    const code = s("code").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const e: Record<string, string> = {};
    if (s("fullName").length < 3) e.fullName = "Enter your full name as on your ID.";
    else if (!/^[\p{L} .'-]+$/u.test(s("fullName"))) e.fullName = "Letters, spaces, dots and hyphens only.";
    if (s("address").length < 10) e.address = "Enter your full address: house, street and area.";
    if (s("city").length < 2) e.city = "Enter your city.";
    if (s("state").length < 2) e.state = "Enter your state.";
    if (!/^[1-9]\d{5}$/.test(s("pincode"))) e.pincode = "Enter a 6-digit pincode.";
    if (!idType) e.idType = "Choose PAN or Aadhaar.";
    else if (idType === "pan" && !PAN.test(idNumber)) e.idNumber = "Enter your 10-character PAN, like ABCDE1234F.";
    else if (idType === "aadhaar" && !AADHAAR.test(idNumber)) e.idNumber = "Enter your 12-digit Aadhaar number.";
    if (!photo) e.photo = "Add a clear photo of the front of your ID.";
    if (!accepted) e.accept = "Please accept the seller rules.";
    if (!isRegistered && code && (code.length < 4 || code.length > 20)) e.code = "4 to 20 letters and digits, or leave it blank.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setFormError(null);
    try {
      if (!isRegistered) {
        try {
          await resellerApi.register(code || undefined);
        } catch (err) {
          const st = err instanceof ApiError ? err.status : 0;
          const msg = errorMessage(err);
          if (st === 409 && /already registered/i.test(msg)) {
            /* joined earlier: continue to KYC */
          } else if (st === 409 || (st === 400 && /referralCode/i.test(msg))) {
            setErrors({ code: st === 409 ? "That code is already taken. Try another one or leave it blank." : msg });
            return;
          } else throw err;
        }
        setRegistered(true);
      }
      let key = uploaded.current?.file === photo ? uploaded.current.key : null;
      if (!key) {
        key = (await resellerApi.kycDocument(photo!)).key;
        uploaded.current = { file: photo!, key };
      }
      await resellerApi.submitKyc({ fullName: s("fullName"), address: s("address"), city: s("city"), state: s("state"), pincode: s("pincode"), idType, idNumber, idDocument: key, acceptRules: true });
      toast.ok("KYC sent for checking. Our team usually replies within 24 to 48 hours.");
      qc.invalidateQueries({ queryKey: ["reseller-gate"] });
    } catch (err) {
      setFormError(errorMessage(err, "Could not send your KYC. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={!isRegistered ? "Join as a reseller" : kyc?.status === "rejected" ? "Fix and resubmit KYC" : "Complete your KYC"} className="max-w-3xl">
      <InfoNote icon="shield">
        <span className="font-bold">Every reseller is verified before they can sell.</span> Our team checks your details and ID by hand, and every book and photo you list is inspected before it goes live. Fake, copied or inappropriate listings are rejected and can get your account closed.
      </InfoNote>
      {kyc?.status === "rejected" ? (
        <p className="mt-3 rounded-sm bg-bad-ground px-3 py-2 text-[13px] text-bad">
          {kyc.rejectionReason ? `Not approved: ${kyc.rejectionReason}` : "Your KYC was not approved."} Correct your details and send them again.
        </p>
      ) : null}
      <form
        className="relative mt-5 space-y-4"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Honeypot />
        <h3 className="text-[14px] font-bold text-ink">About you</h3>
        <Input label="Full name (as on your ID)" name="fullName" maxLength={100} defaultValue={f?.fullName ?? ""} error={errors.fullName} />
        <Textarea label="Full address" name="address" maxLength={500} defaultValue={f?.address ?? ""} error={errors.address} className="min-h-[72px]" />
        <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-4 sm:grid-cols-3">
          <Input label="City" name="city" maxLength={80} defaultValue={f?.city ?? ""} error={errors.city} />
          <Input label="State" name="state" maxLength={80} defaultValue={f?.state ?? ""} error={errors.state} />
          <Input label="Pincode" name="pincode" inputMode="numeric" maxLength={6} defaultValue={f?.pincode ?? ""} error={errors.pincode} />
        </div>
        <h3 className="pt-2 text-[14px] font-bold text-ink">Your ID</h3>
        <div>
          <Chips
            name="idType"
            label="ID type"
            value={idType}
            onChange={setIdType}
            options={[
              { value: "pan", label: "PAN card" },
              { value: "aadhaar", label: "Aadhaar" },
            ]}
          />
          {errors.idType ? <p className="mt-1 text-[12px] text-bad">{errors.idType}</p> : null}
        </div>
        <Input
          label={idType === "aadhaar" ? "Aadhaar number" : "PAN number"}
          name="idNumber"
          maxLength={14}
          autoComplete="off"
          error={errors.idNumber}
          hint={idType === "aadhaar" ? "We keep only the last 4 digits of your Aadhaar number." : kyc?.form.idNumberMasked ? `Last sent: ${kyc.form.idNumberMasked}` : undefined}
        />
        <div>
          <p className="mb-1 text-[13px] font-semibold text-ink-2">Photo of the front of your {idType === "aadhaar" ? "Aadhaar" : "PAN card"}, with every detail readable</p>
          <div className="flex items-center gap-3">
            <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              {photo ? "Choose another photo" : "Choose photo"}
            </Button>
            {photo ? <span className="truncate text-[13px] text-ink-2">{photo.name}</span> : null}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(ev) => {
              const file = ev.target.files?.[0] ?? null;
              ev.target.value = "";
              if (file && file.size > 10 * 1024 * 1024) {
                toast.error("Photo too large. Use a photo under 10 MB.");
                return;
              }
              setPhoto(file);
            }}
          />
          {errors.photo ? <p className="mt-1 text-[12px] text-bad">{errors.photo}</p> : null}
        </div>
        {!isRegistered ? (
          <>
            <h3 className="pt-2 text-[14px] font-bold text-ink">Your reseller code</h3>
            <Input
              label="Reseller code (optional)"
              name="code"
              maxLength={20}
              placeholder="For example: PATNABOOKS"
              error={errors.code}
              hint="Customers who sign up with your code earn you commission. 4 to 20 letters and digits, or leave it blank and we create one."
              onChange={(e) => (e.currentTarget.value = e.currentTarget.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            />
          </>
        ) : null}
        <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-ink-2">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-ink)]" />
          <span /* slop-ok[copy-virtue]: owner-approved legal or seller declaration text, kept verbatim */>I will list only books I own, with real photos of my own copy, an honest condition and a fair price. I understand fake or copied listings get my account closed.</span>
        </label>
        {errors.accept ? <p className="text-[12px] text-bad">{errors.accept}</p> : null}
        {formError ? <p className="text-[13px] text-bad" role="alert">{formError}</p> : null}
        <Button type="submit" size="lg" loading={busy}>
          {isRegistered ? "Send KYC for checking" : "Join and send KYC"}
        </Button>
      </form>
    </Panel>
  );
}

type HubTab = "overview" | "orders" | "withdrawals";

function Hub({ code }: { code?: string }) {
  const [tab, setTab] = useState<HubTab>("overview");
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-sm border border-line-strong bg-surface p-1" role="tablist">
          {(
            [
              ["overview", "Overview"],
              ["orders", "Orders"],
              ["withdrawals", "Withdrawals"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("h-9 rounded-sm px-4 text-[14px] font-semibold", tab === id ? "bg-ink text-surface" : "text-ink-2 hover:bg-surface-2")}>
              {label}
            </button>
          ))}
        </div>
        <ButtonLink href="/used-books/sell">List a book</ButtonLink>
      </div>
      {tab === "overview" ? <Overview code={code} /> : tab === "orders" ? <Orders /> : <Withdrawals />}
    </div>
  );
}

function Overview({ code }: { code?: string }) {
  const earnings = useQuery({ queryKey: ["seller-earnings"], queryFn: resellerApi.earnings });
  const balance = useQuery({ queryKey: ["seller-balance"], queryFn: resellerApi.balance });
  const stats: [string, string | undefined][] = [
    ["Total earnings", earnings.data?.totals.totalEarnings],
    ["Withdrawn", earnings.data?.totals.totalWithdrawn],
    ["Available to withdraw", balance.data?.availableToWithdraw],
  ];
  return (
    <div className="space-y-4">
      <div /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid gap-3 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-sm border border-line bg-surface p-4">
            <p className="text-[13px] text-ink-3">{k}</p>
            {v === undefined ? <div className="skeleton mt-1 h-7 w-24" /> : <p className="mt-0.5 text-[22px] font-bold tabular-nums text-ink">{rupees(v)}</p>}
          </div>
        ))}
      </div>
      {earnings.isError ? <ErrorNote text={errorMessage(earnings.error)} onRetry={() => earnings.refetch()} /> : null}
      {balance.data && !balance.data.payoutDetailsOnFile ? <InfoNote>Add your bank or UPI details in the Kitabwalah app (Reseller hub, Withdrawals) before you can withdraw.</InfoNote> : null}
      <Panel title="Your listings and code">
        <ul className="space-y-2 text-[14px] text-ink-2">
          <li>
            <Link href="/used-books/sell" className="font-semibold text-ink underline underline-offset-2">
              My listings
            </Link>
            : add books, see what is in review, live or rejected, pause or relist.
          </li>
          {code ? (
            <li>
              Your reseller code: <span className="font-bold text-ink">{code}</span>. Customers who sign up with it earn you commission.
            </li>
          ) : null}
        </ul>
      </Panel>
    </div>
  );
}

function Orders() {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ["seller-orders", page], queryFn: () => resellerApi.orders(page) });
  if (q.isLoading) return <ListSkeleton />;
  if (q.isError) return <ErrorNote text={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  if (!q.data?.items.length) return <div className="rounded-sm border border-line bg-surface"><EmptyState icon={<Icon name="box" size={36} />} title="No orders yet" body="When a customer buys one of your books, the order shows here." /></div>;
  return (
    <div className="space-y-3">
      <InfoNote>Accept orders and mark them ready for pickup in the Kitabwalah app, where the packing steps and labels are.</InfoNote>
      {q.data.items.map((o) => (
        <article key={o.orderId} className="rounded-sm border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-ink">{o.orderNumber}</p>
              <p className="text-[13px] text-ink-3">
                {formatDate(o.placedAt)}
                {o.shipTo?.city ? `, to ${o.shipTo.city}` : ""}
                {o.payment?.label ? `, ${o.payment.label}` : ""}
              </p>
            </div>
            <StatusPill label={o.vendorStatus || o.orderStatus} tone={toneFor(o.vendorStatus || o.orderStatus)} />
          </div>
          <ul className="mt-2 text-[13px] text-ink-2">
            {o.items.map((i) => (
              <li key={i.id}>
                {i.quantity} x {i.title ?? i.productTitle ?? i.product?.title ?? "Book"}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-ink-3">
            Your earning <span className="font-bold text-ink">{rupees(o.vendorEarning)}</span>, settlement {o.settlementStatus}
          </p>
        </article>
      ))}
      {q.data.totalPages > 1 ? (
        <div className="flex justify-center gap-3">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <Button variant="secondary" size="sm" disabled={page >= q.data.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      ) : null}
    </div>
  );
}

function Withdrawals() {
  const qc = useQueryClient();
  const balance = useQuery({ queryKey: ["seller-balance"], queryFn: resellerApi.balance });
  const list = useQuery({ queryKey: ["seller-withdrawals"], queryFn: () => resellerApi.withdrawals() });
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const available = toNumber(balance.data?.availableToWithdraw);
  const min = toNumber(balance.data?.minimumRequest);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Panel title="Request a withdrawal">
          {balance.isLoading ? (
            <div className="skeleton h-20 w-full" />
          ) : balance.isError ? (
            <ErrorNote text={errorMessage(balance.error)} onRetry={() => balance.refetch()} />
          ) : (
            <>
              <p className="text-[14px] text-ink-2">
                Available: <span className="font-bold text-ink">{rupees(available)}</span>
                {min ? `, minimum ${rupees(min)}` : ""}
              </p>
              {!balance.data!.payoutDetailsOnFile ? (
                <p className="mt-2 text-[13px] text-warn">Add your bank or UPI details in the Kitabwalah app first.</p>
              ) : (
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const n = toNumber(amount);
                    if (!(n > 0) || n > available || (min && n < min)) {
                      toast.error(`Enter an amount between ${rupees(min || 1)} and ${rupees(available)}.`);
                      return;
                    }
                    setBusy(true);
                    try {
                      await resellerApi.withdraw(Math.round(n * 100));
                      toast.ok("Withdrawal requested.");
                      setAmount("");
                      qc.invalidateQueries({ queryKey: ["seller-balance"] });
                      qc.invalidateQueries({ queryKey: ["seller-withdrawals"] });
                    } catch (err) {
                      toast.error(errorMessage(err));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <label htmlFor="wd-amount" className="sr-only">Amount in rupees</label>
                  <input id="wd-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="Amount (₹)" className="h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-surface px-3 text-[15px] outline-none focus:border-ink-2" />
                  <Button type="submit" loading={busy} disabled={available <= 0}>Withdraw</Button>
                </form>
              )}
            </>
          )}
        </Panel>
      </div>
      <div className="lg:col-span-7">
        <Panel title="History">
          {list.isLoading ? (
            <ListSkeleton rows={2} />
          ) : list.isError ? (
            <ErrorNote text={errorMessage(list.error)} onRetry={() => list.refetch()} />
          ) : !list.data?.items.length ? (
            <p className="text-sm text-ink-3">No withdrawals yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {list.data.items.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                  <div>
                    <p className="font-bold tabular-nums text-ink">{rupees(w.amount)}</p>
                    <p className="text-[12px] text-ink-3">
                      {formatDate(w.requestedAt)}
                      {w.paymentReference ? `, ref ${w.paymentReference}` : ""}
                    </p>
                    {w.adminNote ? <p className="text-[12px] text-ink-2">{w.adminNote}</p> : null}
                  </div>
                  <StatusPill label={w.status} tone={toneFor(w.status)} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
