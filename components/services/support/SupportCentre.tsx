"use client";
/**
 * Help and support, as the app's HelpSupportScreen: shortcuts, contact
 * options, my conversations (tickets), a new conversation, Report an issue
 * (POST /support/issues) and my reported issues. Views live in ?view= so each
 * has its own link.
 */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { EmptyState, Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { CONTACT } from "@/components/content/contact";
import { FAQ_ITEMS } from "@/components/content/faq";
import { accountApi, supportApi } from "../api";
import { Chips, ErrorNote, ListSkeleton, LoginPrompt, Panel, Select, StatusPill, SubNav, Textarea, timeAgo, toneFor, useSignedIn, useStartedAt, Field } from "../ui";
import { ISSUE_CATEGORIES, SUPPORT_STATUS_LABELS, type IssueCategory } from "../types";
import { r16 } from "../shape";

type View = "help" | "new" | "report" | "issues";

export function SupportCentre() {
  const params = useSearchParams();
  const view = (["help", "new", "report", "issues"].includes(params.get("view") ?? "") ? params.get("view") : "help") as View;
  const { ready, signedIn } = useSignedIn();
  const nav = [
    { href: "/support", label: "Help" },
    { href: "/support?view=new", label: "New conversation" },
    { href: "/support?view=report", label: "Report an issue" },
    { href: "/support?view=issues", label: "My reported issues" },
  ];
  const current = view === "help" ? "/support" : `/support?view=${view}`;

  return (
    <div>
      <SubNav items={nav} current={current} />
      {view === "help" ? (
        <HelpHome signedIn={signedIn} ready={ready} />
      ) : !ready ? (
        <ListSkeleton />
      ) : !signedIn ? (
        <LoginPrompt title="Log in to chat with support" body="Your orders are attached automatically, and replies reach you here and in the app." reason="Log in to contact support." />
      ) : view === "new" ? (
        <NewTicket />
      ) : view === "report" ? (
        <ReportIssue />
      ) : (
        <MyIssues />
      )}
    </div>
  );
}

const SHORTCUTS: { href: string; icon: IconName; title: string; sub: string }[] = [
  { href: "/support?view=report", icon: "info", title: "Report an issue", sub: "Wrong book, damage, refund" },
  { href: "/support?view=issues", icon: "doc", title: "My reported issues", sub: "Status and replies" },
  { href: "/account/orders", icon: "box", title: "My orders", sub: "Track, cancel, return" },
  { href: "/book-request", icon: "book", title: "My requests", sub: "Books you asked us to find" },
  { href: "/print/orders", icon: "printer", title: "Print orders", sub: "Status of your prints" },
  { href: "/faq", icon: "chat", title: "FAQs", sub: "Quick answers" },
];

function HelpHome({ signedIn, ready }: { signedIn: boolean; ready: boolean }) {
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-8">
        <section aria-labelledby="help-how">
          <h2 id="help-how" className="mb-3 text-[16px] font-bold text-ink">
            How can we help?
          </h2>
          <ul /* slop-ok[three-up]: form field or data grid, not a feature-card row */ className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SHORTCUTS.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className={`${r16} flex h-full items-start gap-3 bg-surface p-3 transition-colors hover:border-line-strong`}>
                  <Icon name={s.icon} size={22} className="mt-0.5 shrink-0 text-ink-2" />
                  <span>
                    <span className="block text-[14px] font-bold text-ink">{s.title}</span>
                    <span className="block text-[12px] text-ink-3">{s.sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <Panel title="Your conversations" action={signedIn ? <ButtonLink href="/support?view=new" size="sm">Start a new conversation</ButtonLink> : null}>
          {!ready ? <ListSkeleton rows={2} /> : signedIn ? <TicketList /> : <LoginPrompt bare title="Log in to see your conversations" body="Replies from our team show here and in the app." reason="Log in to contact support." />}
        </Panel>
      </div>
      <aside className="space-y-4 lg:col-span-4">
        <Panel title="Contact us">
          <ul className="space-y-3 text-[14px]">
            <li>
              <a href={`tel:${CONTACT.phone}`} className="flex items-center gap-2.5 text-ink hover:underline">
                <Icon name="phone" size={18} className="text-ink-3" /> {CONTACT.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener" className="flex items-center gap-2.5 text-ink hover:underline">
                <Icon name="whatsapp" size={18} className="text-ink-3" /> WhatsApp us
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.supportEmail}`} className="flex items-center gap-2.5 text-ink hover:underline">
                <Icon name="mail" size={18} className="text-ink-3" /> {CONTACT.supportEmail}
              </a>
            </li>
            <li className="flex items-center gap-2.5 text-ink-3">
              <Icon name="clock" size={18} /> {CONTACT.hours}
            </li>
          </ul>
        </Panel>
        <Panel title="Common questions" action={<Link href="/faq" className="text-[13px] font-semibold text-ink-2 underline underline-offset-2">All FAQs</Link>}>
          <ul className="space-y-3">
            {FAQ_ITEMS.slice(2, 6).map((f) => (
              <li key={f.q}>
                <p className="text-[14px] font-semibold text-ink">{f.q}</p>
                <p className="text-[13px] text-ink-3">{f.a}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </aside>
    </div>
  );
}

function TicketList() {
  const q = useQuery({ queryKey: ["tickets"], queryFn: () => supportApi.tickets() });
  if (q.isLoading) return <ListSkeleton rows={2} />;
  if (q.isError) return <ErrorNote text={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  if (!q.data?.items.length) return <EmptyState icon={<Icon name="chat" size={36} />} title="No conversations yet" body="Start one and our team replies here." />;
  return (
    <ul className="-mx-2">
      {q.data.items.map((t) => (
        <li key={t.id}>
          <Link href={`/support/${t.id}`} className="flex items-start gap-3 rounded-sm px-2 py-2.5 hover:bg-surface-2">
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-[14px] font-semibold text-ink">{t.subject}</p>
              <p className="line-clamp-1 text-[13px] text-ink-3">{t.message}</p>
              <p className="text-[12px] text-ink-4">
                #{t.id}
                {t.order ? `, order ${t.order.orderNumber}` : ""}, {timeAgo(t.lastActivityAt)}
              </p>
            </div>
            <StatusPill label={SUPPORT_STATUS_LABELS[t.status] ?? t.status} tone={toneFor(t.status)} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function OrderPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const orders = useQuery({ queryKey: ["recent-orders", 20], queryFn: () => accountApi.orders(20) });
  return (
    <Select label="Order" optional name="orderId" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Not about an order</option>
      {(orders.data ?? [])
        .filter((o) => o.source !== "usedbooks")
        .map((o) => (
          <option key={o.id} value={o.id}>
            {o.orderNumber}, {formatDate(o.createdAt)}
          </option>
        ))}
    </Select>
  );
}

function NewTicket() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const started = useStartedAt();
  const [orderId, setOrderId] = useState(params.get("orderId") ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const orderRef = params.get("order");

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const d = new FormData(form);
    const subject = String(d.get("subject") ?? "").trim();
    const message = String(d.get("message") ?? "").trim();
    const e: Record<string, string> = {};
    if (subject.length < 3) e.subject = "At least 3 characters.";
    if (message.length < 10) e.message = "Describe the problem in at least 10 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setFormError(null);
    try {
      const t = await supportApi.create({ subject: subject.slice(0, 200), message: message.slice(0, 5000), ...(orderId ? { orderId: Number(orderId) } : {}) });
      qc.invalidateQueries({ queryKey: ["tickets"] });
      router.push(`/support/${t.id}`);
    } catch (err) {
      setFormError(errorMessage(err, "Could not start the conversation."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="New conversation" className="max-w-2xl">
      <form
        className="relative space-y-4"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Honeypot />
        <OrderPicker value={orderId} onChange={setOrderId} />
        <Field label="Subject" name="subject" maxLength={200} defaultValue={orderRef ? `Print order ${orderRef}` : ""} placeholder="For example: Book arrived damaged" error={errors.subject} />
        <Textarea label="Message" name="message" maxLength={5000} placeholder="Describe the problem in a few lines" error={errors.message} />
        {formError ? <p className="text-[13px] text-bad" role="alert">{formError}</p> : null}
        <Button type="submit" size="lg" loading={busy}>
          Send
        </Button>
      </form>
    </Panel>
  );
}

function ReportIssue() {
  const params = useSearchParams();
  const qc = useQueryClient();
  const router = useRouter();
  const started = useStartedAt();
  const [category, setCategory] = useState<IssueCategory | null>(null);
  const [orderId, setOrderId] = useState(params.get("orderId") ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (form: HTMLFormElement) => {
    if (isBotSubmission(form, started.current)) return;
    const description = String(new FormData(form).get("description") ?? "").trim();
    const e: Record<string, string> = {};
    if (!category) e.category = "Choose what the issue is about.";
    if (description.length < 10) e.description = "Describe the issue in at least 10 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    setFormError(null);
    try {
      const r = await supportApi.reportIssue({ category: category!, description: description.slice(0, 5000), ...(orderId ? { orderId: Number(orderId) } : {}) });
      toast.ok(`Issue #${r.id} reported. We will get back to you within a day.`);
      qc.invalidateQueries({ queryKey: ["issues"] });
      router.push("/support?view=issues");
    } catch (err) {
      setFormError(errorMessage(err, "Could not report the issue."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Report an issue" className="max-w-2xl">
      <form
        className="relative space-y-4"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          submit(ev.currentTarget);
        }}
      >
        <Honeypot />
        <div>
          <Chips name="category" label="What is it about?" value={category} onChange={setCategory} options={ISSUE_CATEGORIES} />
          {errors.category ? <p className="mt-1 text-[12px] text-bad">{errors.category}</p> : null}
        </div>
        <OrderPicker value={orderId} onChange={setOrderId} />
        <Textarea label="What happened?" name="description" maxLength={5000} placeholder="For example: Pages 40 to 52 are missing" error={errors.description} />
        <p className="text-[12px] text-ink-3">
          For a damaged or wrong item, keep the uncut parcel opening video ready. The <Link href="/pages/refund-policy" className="underline underline-offset-2">refund policy</Link> explains why.
        </p>
        {formError ? <p className="text-[13px] text-bad" role="alert">{formError}</p> : null}
        <Button type="submit" size="lg" loading={busy}>
          Report issue
        </Button>
      </form>
    </Panel>
  );
}

function MyIssues() {
  const q = useQuery({ queryKey: ["issues"], queryFn: () => supportApi.issues() });
  return (
    <Panel title="My reported issues">
      {q.isLoading ? (
        <ListSkeleton rows={2} />
      ) : q.isError ? (
        <ErrorNote text={errorMessage(q.error)} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No issues reported" body="Problems you report show here with our reply." action={<ButtonLink href="/support?view=report" size="sm">Report an issue</ButtonLink>} />
      ) : (
        <ul className="divide-y divide-line">
          {q.data.items.map((i) => (
            <li key={i.id} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[14px] font-semibold text-ink">
                  #{i.id}, {ISSUE_CATEGORIES.find((c) => c.value === i.category)?.label ?? i.category}
                  {i.order ? `, order ${i.order.orderNumber}` : ""}
                </p>
                <StatusPill label={SUPPORT_STATUS_LABELS[i.status] ?? i.status} tone={toneFor(i.status)} />
              </div>
              <p className="mt-0.5 text-[13px] text-ink-2">{i.description}</p>
              {i.resolutionNote ? <p className="mt-1 rounded-sm bg-ok-ground px-3 py-2 text-[13px] text-ok">Our reply: {i.resolutionNote}</p> : null}
              <p className="mt-0.5 text-[12px] text-ink-4">{formatDate(i.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
