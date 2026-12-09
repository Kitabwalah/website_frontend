"use client";
/**
 * The request form: POST /business/requests. Items come from the basket and
 * stay editable. Marketing opt-in is unchecked by default.
 */
import Link from "next/link";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { track, trackLead } from "@/lib/analytics";
import { cn } from "@/lib/format";
import { useHydrated } from "@/lib/useHydrated";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { EMAIL_RE, normalizeMobile } from "@/components/services/api";
import { Chips, Field, InfoNote, Panel, Stepper, Textarea, useStartedAt } from "@/components/services/ui";
import { r12, r20 } from "@/components/services/shape";
import { Mascot } from "@/components/assistant/Mascot";
import { SEGMENT_OPTIONS, useBasket, type RequestPayload, type SegmentSlug } from "./lib";


export function RequestForm({ initialSegment, lockSegment, source, showItems = true, messageLabel = "What do you need?", messageHint, extraChips }: {
  initialSegment?: SegmentSlug | null;
  lockSegment?: SegmentSlug;
  source?: string;
  showItems?: boolean;
  messageLabel?: string;
  messageHint?: string;
  extraChips?: { name: string; label: string; options: string[] };
}) {
  const hydrated = useHydrated();
  const started = useStartedAt();
  const lines = useBasket((s) => s.lines);
  const setQty = useBasket((s) => s.setQty);
  const remove = useBasket((s) => s.remove);
  const clear = useBasket((s) => s.clear);
  const [segment, setSegment] = useState<SegmentSlug | null>(lockSegment ?? initialSegment ?? null);
  const [extra, setExtra] = useState<string | null>(null);
  const [optIn, setOptIn] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<{ requestNumber?: string; email: boolean } | null>(null);

  if (done) {
    return (
      <div className={cn(r20, "bg-surface p-6 text-center sm:p-10")} data-track-section="business-request-done">
        <Mascot size={88} className="mx-auto" />
        <h2 className="mt-4 text-[26px] font-bold leading-8 tracking-[-0.008em] text-ink">We have your request</h2>
        {done.requestNumber ? (
          <p className="mt-3 text-[15px] text-ink-2">
            Request number <span className="rounded-xs bg-brand-tint px-2 py-0.5 font-mono text-[16px] font-semibold text-ink">{done.requestNumber}</span>
          </p>
        ) : null}
        <ol className="mx-auto mt-6 max-w-[460px] space-y-3 text-left text-[15px] leading-[22px] text-ink-2">
          <li className="flex gap-3"><span className="circle grid h-6 w-6 shrink-0 place-items-center bg-brand text-[13px] font-bold text-brand-ink">1</span>Our team reads your request and may call or write to confirm details.</li>
          <li className="flex gap-3"><span className="circle grid h-6 w-6 shrink-0 place-items-center bg-brand text-[13px] font-bold text-brand-ink">2</span>We send you a quote by email and WhatsApp, with a quote code.</li>
          <li className="flex gap-3"><span className="circle grid h-6 w-6 shrink-0 place-items-center bg-brand text-[13px] font-bold text-brand-ink">3</span>You open the quote on this website and accept it. Then we place your order.</li>
        </ol>
        {done.email ? <p className="mt-5 text-[14px] text-ink-3">We have also sent a confirmation to your email.</p> : null}
        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <ButtonLink href="/business" variant="secondary">Back to Kitabwalah for Business</ButtonLink>
          <ButtonLink href="/shop" variant="outline">Keep shopping</ButtonLink>
        </div>
      </div>
    );
  }

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const s = (k: string) => String(d.get(k) ?? "").trim();
    const phone = normalizeMobile(s("phone"));
    const email = s("email").toLowerCase();
    const pincode = s("pincode");
    const e: Record<string, string> = {};
    if (!segment) e.segment = "Choose who this request is for.";
    if (s("organization").length < 2) e.organization = "Enter the name of your school or company.";
    if (s("contactName").length < 2) e.contactName = "Enter your name.";
    if (!phone) e.phone = "Enter a 10-digit mobile number.";
    if (email && !EMAIL_RE.test(email)) e.email = "Enter a valid email.";
    if (pincode && !/^\d{6}$/.test(pincode)) e.pincode = "Pincode has 6 digits.";
    if (!s("message") && lines.length === 0) e.message = "Add a few words about what you need, or pick items from a catalogue.";
    setErrors(e);
    if (Object.keys(e).length || !segment) return;
    const message = [extra && extraChips ? `${extraChips.label}: ${extra}` : "", s("message")].filter(Boolean).join("\n").slice(0, 5000);
    const body: RequestPayload = {
      segment,
      organization: s("organization").slice(0, 255),
      contactName: s("contactName").slice(0, 200),
      phone,
      ...(email ? { email } : {}),
      ...(s("city") ? { city: s("city").slice(0, 100) } : {}),
      ...(pincode ? { pincode } : {}),
      ...(message ? { message } : {}),
      marketingOptIn: optIn,
      ...(source ? { source } : {}),
      items: showItems ? lines.map((l) => ({ ...(l.catalogItemId ? { catalogItemId: l.catalogItemId } : {}), name: l.name, quantity: l.quantity })) : [],
    };
    setBusy(true);
    setFormError(null);
    try {
      const res = await api<{ requestNumber?: string }>("/business/requests", { method: "POST", body });
      trackLead("business_request", { segment, items: body.items.length });
      if (showItems) clear();
      setDone({ requestNumber: res?.requestNumber, email: !!email });
    } catch (err) {
      setFormError(errorMessage(err, "Could not send your request. Please try again, or write to us from the Contact page."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      noValidate
      className="relative space-y-6"
      data-track-section="business-request-form"
      onSubmit={(ev) => {
        ev.preventDefault();
        submit(ev.currentTarget);
      }}
    >
      <Honeypot />
      {lockSegment ? null : (
        <div>
          <Chips name="segment" label="This request is for" value={segment} onChange={(v) => setSegment(v)} options={SEGMENT_OPTIONS} />
          {errors.segment ? <p className="mt-1.5 text-[13px] text-bad" role="alert">{errors.segment}</p> : null}
        </div>
      )}
      {extraChips ? <Chips name={extraChips.name} label={extraChips.label} value={extra} onChange={setExtra} options={extraChips.options.map((o) => ({ value: o, label: o }))} /> : null}

      {showItems && hydrated && lines.length > 0 ? (
        <section aria-label="Items in your request">
          <h3 className="mb-2 text-[15px] font-semibold text-ink">Items in your request</h3>
          <ul className={cn(r12, "divide-y divide-line-soft border border-line")}>
            {lines.map((l) => (
              <li key={l.key} className="flex flex-wrap items-center gap-3 px-3.5 py-3">
                <p className="min-w-0 flex-1 basis-40 text-[15px] font-medium leading-5 text-ink">
                  {l.name}
                  {l.unit ? <span className="text-ink-3"> ({l.unit})</span> : null}
                </p>
                <Stepper value={l.quantity} min={1} max={100000} onChange={(n) => setQty(l.key, n)} label={`Quantity of ${l.name}`} />
                <button type="button" onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="grid h-11 w-11 place-items-center rounded-sm text-ink-3 transition-colors hover:bg-surface-3 hover:text-bad">
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-ink-3">
            Need more? Pick from the <Link href="/business/schools" className="font-semibold text-link hover:underline">school</Link> or <Link href="/business/enterprise" className="font-semibold text-link hover:underline">enterprise</Link> catalogue.
          </p>
        </section>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="School or company name" name="organization" maxLength={255} autoComplete="organization" error={errors.organization} /></div>
        <Field label="Your name" name="contactName" maxLength={200} autoComplete="name" error={errors.contactName} />
        <Field label="Mobile number" name="phone" inputMode="tel" maxLength={14} autoComplete="tel" error={errors.phone} hint="We will send the quote on WhatsApp too." />
        <div className="sm:col-span-2"><Field label="Email" optional name="email" type="email" maxLength={200} autoComplete="email" error={errors.email} /></div>
        <Field label="City" optional name="city" maxLength={100} autoComplete="address-level2" />
        <Field label="Pincode" optional name="pincode" inputMode="numeric" maxLength={6} autoComplete="postal-code" error={errors.pincode} />
      </div>
      <Textarea label={messageLabel} optional={lines.length > 0} name="message" maxLength={4000} hint={messageHint} error={errors.message} placeholder="Quantities, classes, dates, anything that helps us quote right" />

      <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-5 text-ink-2">
        <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand-focus)]" />
        <span>Send me offers and news from Kitabwalah for Business by email. You can unsubscribe any time.</span>
      </label>

      {formError ? <InfoNote icon="info" tone="warn">{formError}</InfoNote> : null}
      <Button type="submit" size="lg" glow loading={busy} className="w-full sm:w-auto" onClick={() => track("business_request_submit_click", { segment: segment ?? "none" })}>
        Send request
      </Button>
    </form>
  );
}

export function RequestPanel(props: Parameters<typeof RequestForm>[0] & { title?: string; sub?: string; className?: string }) {
  const { title = "Send a request", sub, className, ...rest } = props;
  return (
    <Panel title={title} sub={sub} className={className}>
      <RequestForm {...rest} />
    </Panel>
  );
}
