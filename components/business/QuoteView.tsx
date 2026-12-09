"use client";
/** Public quote: GET /business/quotes/:code?t=token, accept with POST .../accept?t=token. */
import { useEffect, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { formatDate, rupees, toNumber, cn } from "@/lib/format";
import { track } from "@/lib/analytics";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Empty, Field, InfoNote, ListSkeleton, Panel, StatusPill, Textarea } from "@/components/services/ui";
import { r16 } from "@/components/services/shape";
import { Mascot } from "@/components/assistant/Mascot";
import type { Quote } from "./lib";

const STATUS: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "info" | "muted" }> = {
  sent: { label: "Waiting for your reply", tone: "warn" },
  draft: { label: "Waiting for your reply", tone: "warn" },
  viewed: { label: "Waiting for your reply", tone: "warn" },
  accepted: { label: "Accepted", tone: "ok" },
  expired: { label: "Expired", tone: "bad" },
  rejected: { label: "Closed", tone: "muted" },
};

export function QuoteView({ code, token }: { code: string; token: string }) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">(token ? "loading" : "missing")
  const [now, setNow] = useState(0);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [nameErr, setNameErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let off = false;
    api<Quote>(`/business/quotes/${encodeURIComponent(code)}`, { query: { t: token }, revalidate: false })
      .then((q) => {
        if (off) return;
        setQuote(q);
        setNow(Date.now());
        setState("ok");
      })
      .catch((e) => !off && setState(e instanceof ApiError && [400, 401, 403, 404].includes(e.status) ? "missing" : "error"));
    return () => {
      off = true;
    };
  }, [code, token]);

  if (state === "loading") return <ListSkeleton rows={4} />;
  if (state !== "ok" || !quote)
    return (
      <Empty
        art={<Mascot size={96} />}
        title={state === "error" ? "Could not load this quote" : "We cannot open this quote"}
        body={state === "error" ? "Check your connection and try again." : "The link may be incomplete or no longer valid. Open the link from your email or WhatsApp message again, or write to us with your quote code."}
        action={<ButtonLink href="/contact" variant="secondary">Contact us</ButtonLink>}
      />
    );

  const expired = now > 0 && !!quote.validUntil && new Date(quote.validUntil).getTime() < now && quote.status !== "accepted";
  const status = STATUS[expired ? "expired" : quote.status] ?? { label: quote.status, tone: "info" as const };
  const accepted = quote.status === "accepted";
  const canAccept = !accepted && !expired && quote.status !== "rejected" && quote.status !== "expired";
  const sub = quote.subtotal ?? quote.lines.reduce((n, l) => n + toNumber(l.unitPrice) * l.quantity, 0);

  const accept = async () => {
    if (name.trim().length < 2) {
      setNameErr("Enter your name to accept.");
      return;
    }
    setNameErr(null);
    setBusy(true);
    setErr(null);
    try {
      await api(`/business/quotes/${encodeURIComponent(code)}/accept`, { method: "POST", query: { t: token }, body: { name: name.trim(), ...(note.trim() ? { note: note.trim() } : {}) } });
      track("business_quote_accept", { code });
      setQuote({ ...quote, status: "accepted", acceptedAt: new Date().toISOString() });
    } catch (e) {
      setErr(errorMessage(e, "Could not accept the quote. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const row = (label: string, v: number | string | null | undefined, strong?: boolean) =>
    v === null || v === undefined || v === "" ? null : (
      <div className={cn("flex justify-between gap-4 py-1.5 text-[15px]", strong ? "border-t border-line-soft pt-3 text-[18px] font-bold text-ink" : "text-ink-2")}>
        <dt>{label}</dt>
        <dd className="tabular-nums">{rupees(v)}</dd>
      </div>
    );

  return (
    <div className="space-y-4" data-track-section="business-quote">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-ink-3">Quote</p>
            <h2 className="font-mono text-[24px] font-bold text-ink">{quote.code}</h2>
            {quote.organization ? <p className="mt-1 text-[15px] text-ink-2">For {quote.organization}</p> : null}
          </div>
          <StatusPill label={status.label} tone={status.tone} />
        </div>
        {quote.validUntil ? <p className="mt-3 text-[14px] text-ink-3">{expired ? "Expired on" : "Valid until"} {formatDate(quote.validUntil)}</p> : null}
      </Panel>

      <Panel title="Items">
        <ul className="divide-y divide-line-soft">
          {quote.lines.map((l, i) => (
            <li key={i} className="flex gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-5 text-ink">{l.name}</p>
                {l.description ? <p className="mt-0.5 text-[13px] leading-5 text-ink-3">{l.description}</p> : null}
                <p className="mt-0.5 text-[13px] text-ink-3 tabular-nums">
                  {l.quantity} {l.unit ?? "units"} at {rupees(l.unitPrice)}
                  {l.gstRate !== null && l.gstRate !== undefined && l.gstRate !== "" ? `, GST ${toNumber(l.gstRate)}%` : ""}
                </p>
              </div>
              <p className="shrink-0 text-[15px] font-semibold tabular-nums text-ink">{rupees(l.amount ?? toNumber(l.unitPrice) * l.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-3 border-t border-line-soft pt-3">
          {row("Subtotal", sub)}
          {toNumber(quote.discount) ? row("Discount", -toNumber(quote.discount)) : null}
          {row("Delivery", quote.deliveryCharge)}
          {row("GST", quote.gstTotal)}
          {row("Total", quote.total, true)}
        </dl>
      </Panel>

      {quote.notes || quote.terms ? (
        <Panel title="Notes and terms">
          {quote.notes ? <p className="whitespace-pre-line text-[15px] leading-6 text-ink-2">{quote.notes}</p> : null}
          {quote.terms ? <p className={cn("whitespace-pre-line text-[14px] leading-5 text-ink-3", quote.notes && "mt-3")}>{quote.terms}</p> : null}
        </Panel>
      ) : null}

      {quote.pdfUrl ? (
        <a href={quote.pdfUrl} target="_blank" rel="noopener noreferrer" className={cn(r16, "press flex items-center gap-3 bg-surface p-4 text-[16px] font-semibold text-ink")}>
          <span className="grid h-10 w-10 place-items-center rounded-sm bg-print-tint text-print"><Icon name="doc" size={20} /></span>
          <span className="flex-1">Download quote as PDF</span>
          <Icon name="external" size={16} className="text-ink-3" />
        </a>
      ) : null}

      {accepted ? (
        <InfoNote icon="check" tone="ok">You accepted this quote{quote.acceptedAt ? ` on ${formatDate(quote.acceptedAt)}` : ""}. Our team will contact you to place the order.</InfoNote>
      ) : canAccept ? (
        <Panel title="Accept this quote" sub="Tell us who is accepting. Our team will then confirm the order with you.">
          <div className="space-y-4">
            <Field label="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} autoComplete="name" error={nameErr} />
            <Textarea label="Note for our team" optional value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
            {err ? <InfoNote icon="info" tone="warn">{err}</InfoNote> : null}
            <Button size="lg" glow loading={busy} onClick={accept} className="w-full sm:w-auto">Accept quote</Button>
          </div>
        </Panel>
      ) : (
        <InfoNote icon="info" tone="warn">This quote can no longer be accepted online. Write to us and we will send a fresh one.</InfoNote>
      )}
    </div>
  );
}
