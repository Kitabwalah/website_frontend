"use client";
import { asset } from "@/lib/assets";
/**
 * "Ask Kitabwalah": a guided assistant on every page. No paid LLM: typed text
 * is matched to intents (English + Hinglish, see intents.ts) and every answer
 * is either fixed help copy taken from the site's own pages or real data from
 * the API (catalogue search, my orders, pincode check). When it cannot tell
 * what you want it says so and offers what it can help with.
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLocation } from "@/lib/location";
import { SUPPORT_WHATSAPP } from "@/lib/config";
import { cn, decodeEntities, discountPercent, formatDate, productImage, rupees, sellingPrice } from "@/lib/format";
import type { ProductCard } from "@/lib/types";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { Icon } from "@/components/ui/Icon";
import { Honeypot, isBotSubmission } from "@/components/ui/primitives";
import { accountApi, bookRequestsApi, deliveryApi, isPrintAvailable, supportApi } from "@/components/services/api";
import { useStartedAt } from "@/components/services/ui";
import { extractPincode, extractQuery, extractRequestTitle, matchIntent, type Intent } from "./intents";
import { trackLead, trackSearch, trackViewItemList } from "@/lib/analytics";
import { Mascot } from "./Mascot";
import { capsule, e2, e3, r20, r28, tailMine, tailTheirs } from "@/components/services/shape";
import mo from "@/components/services/motion.module.css";

type Action = { type: "intent"; intent: Intent } | { type: "search"; q: string } | { type: "request"; title: string };
interface Chip {
  label: string;
  action: Action;
}
interface LinkItem {
  href: string;
  label: string;
  external?: boolean;
}
type MiniProduct = Pick<ProductCard, "id" | "title" | "slug" | "author" | "regularPrice" | "salePrice" | "effectivePrice" | "cityPrice" | "inStock" | "primaryImage" | "imageUrl">;
interface MiniOrder {
  id: number;
  orderNumber: string;
  status: string;
  label: string;
  date: string;
  source?: string;
}
type Msg =
  | { id: string; from: "user"; text: string }
  | { id: string; from: "bot"; kind: "text"; text: string; chips?: Chip[]; links?: LinkItem[]; art?: string }
  | { id: string; from: "bot"; kind: "products"; query: string; items: MiniProduct[]; total: number }
  | { id: string; from: "bot"; kind: "orders"; items: MiniOrder[] }
  | { id: string; from: "bot"; kind: "request-form"; title: string; done?: string }
  | { id: string; from: "bot"; kind: "ticket-form"; done?: string }
  | { id: string; from: "bot"; kind: "login"; reason: string; then: Intent };

type Awaiting = "search" | "pincode" | null;
interface Saved {
  messages: Msg[];
  awaiting: Awaiting;
}

const STORE_KEY = "kw-assistant";
// Pages with their own sticky bottom bar: hide the launcher (on phones for product pages).
const HIDDEN_ON = [/^\/checkout/, /^\/cart/, /^\/order\//];
const uid = () => Math.random().toString(36).slice(2, 10);

const HELP_CHIPS: Chip[] = [
  { label: "Find a book", action: { type: "intent", intent: "find_book" } },
  { label: "Track my order", action: { type: "intent", intent: "track_order" } },
  { label: "Print documents", action: { type: "intent", intent: "print" } },
  { label: "Sell or donate books", action: { type: "intent", intent: "sell_donate" } },
  { label: "Return or refund", action: { type: "intent", intent: "return_refund" } },
  { label: "Delivery to my pincode", action: { type: "intent", intent: "delivery" } },
  { label: "Request a book", action: { type: "intent", intent: "request_book" } },
  { label: "Talk to a person", action: { type: "intent", intent: "human" } },
];

const WELCOME: Msg = {
  id: "welcome",
  from: "bot",
  kind: "text",
  text: "Type a book name, or ask about orders, printing or delivery. English or Hinglish, both work.",
  art: asset("/illustrations/books-box.webp"),
  chips: HELP_CHIPS,
};

function load(): Saved {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Saved;
      if (Array.isArray(s.messages) && s.messages.length) return s;
    }
  } catch {
    /* fresh start */
  }
  return { messages: [WELCOME], awaiting: null };
}

export function Assistant() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  // The panel is closed on the server render, so reading sessionStorage here cannot mismatch.
  const [state, setState] = useState<Saved>(() => (typeof window === "undefined" ? { messages: [WELCOME], awaiting: null } : load()));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const signedIn = useAuth((s) => !!s.token);
  const city = useLocation((s) => s.citySlug);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...state, messages: state.messages.slice(-40) }));
    } catch {
      /* storage full or blocked */
    }
  }, [state]);

  const push = useCallback((...m: Msg[]) => setState((s) => ({ ...s, messages: [...s.messages, ...m] })), []);
  const setAwaiting = (a: Awaiting) => setState((s) => ({ ...s, awaiting: a }));
  const patch = (id: string, p: Partial<Msg>) => setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === id ? ({ ...m, ...p } as Msg) : m)) }));
  const bot = (text: string, extra: { chips?: Chip[]; links?: LinkItem[]; art?: string } = {}): Msg => ({ id: uid(), from: "bot", kind: "text", text, ...extra });

  // Scroll to the newest message.
  useEffect(() => {
    if (open) logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [state.messages.length, open, busy]);

  // Focus management: focus the input on open, return to the launcher on close.
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 30);
  }, [open]);
  const close = () => {
    setOpen(false);
    setTimeout(() => launcherRef.current?.focus(), 30);
  };
  // Esc closes the panel wherever focus is, unless the login sheet opened from the chat is on top.
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || useAuth.getState().loginOpen) return;
      setOpen(false);
      setTimeout(() => launcherRef.current?.focus(), 30);
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [open]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]):not([tabindex="-1"]),textarea,select,[tabindex]:not([tabindex="-1"])')).filter((n) => n.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  /* ---------------- Handlers ---------------- */

  /** `guess`: the text matched no intent, so a miss shows the help menu instead of "not found". */
  const runSearch = async (q: string, guess = false) => {
    setAwaiting(null);
    setBusy(true);
    try {
      const r = await api<{ items: ProductCard[]; total?: number }>("/catalog/search", { query: { q, limit: 4, city: city ?? undefined, deviceId: useAuth.getState().deviceId || undefined } });
      const items = (r?.items ?? []).slice(0, 4);
      trackSearch(q, r?.total ?? items.length, "assistant");
      if (!items.length && guess) {
        push(
          bot(`I am not sure what you mean, and I found no books for "${q.slice(0, 60)}". I can help with these:`, {
            chips: [{ label: "Request this book", action: { type: "request", title: q } }, ...HELP_CHIPS],
          }),
        );
      } else if (!items.length) {
        push(
          bot(`I could not find "${q}" in the shop right now.`, {
            chips: [
              { label: "Request this book", action: { type: "request", title: q } },
              { label: "Search something else", action: { type: "intent", intent: "find_book" } },
            ],
            links: [{ href: "/used-books", label: "Browse used books" }],
          }),
        );
      } else {
        push({
          id: uid(),
          from: "bot",
          kind: "products",
          query: q,
          total: r.total ?? items.length,
          items: items.map(({ id, title, slug, author, regularPrice, salePrice, effectivePrice, cityPrice, inStock, primaryImage, imageUrl }) => ({ id, title, slug, author, regularPrice, salePrice, effectivePrice, cityPrice, inStock, primaryImage, imageUrl })),
        });
        trackViewItemList("Assistant", items);
      }
    } catch (e) {
      push(bot(`Search is not working right now: ${errorMessage(e)}`, { links: [{ href: `/search?q=${encodeURIComponent(q)}`, label: "Open the search page" }] }));
    } finally {
      setBusy(false);
    }
  };

  const checkPincode = async (pin: string) => {
    setAwaiting(null);
    setBusy(true);
    try {
      const s = await deliveryApi.check(pin);
      const lines = [s.message || (s.deliverable ? `We deliver to ${pin}.` : `We do not deliver to ${pin} yet.`)];
      const cod = (s as { codAvailable?: boolean }).codAvailable;
      if (s.deliverable && typeof cod === "boolean") lines.push(cod ? "Cash on delivery is available." : "Cash on delivery is not available here; pay online.");
      if (s.deliverable) lines.push(isPrintAvailable(s) ? "Printing is delivered here too." : "Printing is not available for this pincode yet.");
      push(bot(lines.join(" "), { chips: [{ label: "Check another pincode", action: { type: "intent", intent: "delivery" } }], links: s.deliverable ? [{ href: "/shop", label: "Shop books" }] : undefined }));
    } catch (e) {
      push(bot(`I could not check ${pin}: ${errorMessage(e)}`, { chips: [{ label: "Try again", action: { type: "intent", intent: "delivery" } }] }));
    } finally {
      setBusy(false);
    }
  };

  const loadOrders = async () => {
    setBusy(true);
    try {
      const list = await accountApi.orders(5);
      if (!list.length) {
        push(bot("You have no orders yet.", { links: [{ href: "/shop", label: "Shop books" }, { href: "/print/orders", label: "My print orders" }] }));
      } else {
        push({
          id: uid(),
          from: "bot",
          kind: "orders",
          items: list.map((o) => ({ id: o.id, orderNumber: o.orderNumber, status: o.status, label: o.tracking?.label ?? o.status.replace(/_/g, " "), date: o.createdAt, source: o.source })),
        });
      }
    } catch (e) {
      push(bot(`I could not load your orders: ${errorMessage(e)}`, { links: [{ href: "/account/orders", label: "Open my orders" }] }));
    } finally {
      setBusy(false);
    }
  };

  const needsLogin = (intent: Intent, reason: string): boolean => {
    if (useAuth.getState().token) return false;
    push({ id: uid(), from: "bot", kind: "login", reason, then: intent });
    return true;
  };

  const handleIntent = (intent: Intent, raw = "") => {
    switch (intent) {
      case "find_book": {
        const q = extractQuery(raw);
        if (q.length >= 2) return runSearch(q);
        setAwaiting("search");
        return push(bot("Which book? Type the title, author, class or exam."));
      }
      case "request_book": {
        if (needsLogin("request_book", "Log in to request a book.")) return;
        const q = extractRequestTitle(raw);
        return push(bot("Tell us the book. Our team finds it and replies with a price in your account."), { id: uid(), from: "bot", kind: "request-form", title: q });
      }
      case "track_order":
        if (needsLogin("track_order", "Log in to see your orders.")) return;
        return loadOrders();
      case "print":
        return push(
          bot("Upload a PDF or DOCX (up to 50 MB). Pick colour or black and white, paper size, sides, binding and copies. You see the price before you pay, and we deliver the prints. Printing works in selected pincodes only.", {
            art: asset("/illustrations/printer.webp"),
            links: [
              { href: "/print", label: "Print documents" },
              { href: "/print/orders", label: "My print orders" },
            ],
            chips: [{ label: "Check my pincode", action: { type: "intent", intent: "delivery" } }],
          }),
        );
      case "sell_donate":
        return push(
          bot("Sell: become a verified reseller (KYC with PAN or Aadhaar), then list your books with real photos. Donate: we pick the books up from your address.", {
            links: [
              { href: "/used-books/sell", label: "Sell your books" },
              { href: "/used-books/sell?tab=donate", label: "Donate books" },
              { href: "/sell", label: "Run a bookshop? Sell as a vendor" },
            ],
          }),
        );
      case "return_refund":
        return push(
          bot("Return or refund requests must be raised within 7 days of receiving the product. For a damaged or wrong item, keep the uncut parcel opening video. Approved refunds go to your original payment method in 5 to 7 business days. You can cancel an order any time before it ships.", {
            links: [
              { href: "/account/orders", label: "Return or cancel from my orders" },
              { href: "/support?view=report", label: "Report a problem" },
              { href: "/pages/refund-policy", label: "Read the refund policy" },
            ],
            chips: [{ label: "Talk to a person", action: { type: "intent", intent: "human" } }],
          }),
        );
      case "delivery": {
        const pin = extractPincode(raw);
        if (pin) return checkPincode(pin);
        setAwaiting("pincode");
        return push(bot("Type your 6-digit pincode and I will check delivery there.", { art: asset("/illustrations/location.webp") }));
      }
      case "human": {
        const links: LinkItem[] = [{ href: "/contact", label: "Contact page" }];
        if (SUPPORT_WHATSAPP) links.unshift({ href: `https://wa.me/${SUPPORT_WHATSAPP}`, label: "Chat on WhatsApp", external: true });
        if (!useAuth.getState().token) {
          return push(bot("Log in and I can open a support conversation with our team for you. You can also reach us here:", { links }), { id: uid(), from: "bot", kind: "login", reason: "Log in to chat with our support team.", then: "human" });
        }
        return push(bot("Write your question and our team will reply in Help and support.", { links }), { id: uid(), from: "bot", kind: "ticket-form" });
      }
      case "thanks":
        return push(bot("Happy to help. Anything else?", { chips: HELP_CHIPS.slice(0, 4) }));
      case "greeting":
      default:
        return push(bot("I can help with these:", { chips: HELP_CHIPS }));
    }
  };

  const onAction = (a: Action, label: string) => {
    push({ id: uid(), from: "user", text: label });
    if (a.type === "intent") handleIntent(a.intent);
    else if (a.type === "search") runSearch(a.q);
    else if (a.type === "request") {
      if (needsLogin("request_book", "Log in to request a book.")) return;
      push({ id: uid(), from: "bot", kind: "request-form", title: a.title });
    }
  };

  const onSubmit = (raw: string) => {
    const t = raw.trim().slice(0, 300);
    if (!t || busy) return;
    setText("");
    push({ id: uid(), from: "user", text: t });
    if (state.awaiting === "pincode") {
      const pin = extractPincode(t);
      if (pin) return checkPincode(pin);
    }
    const intent = matchIntent(t);
    if (state.awaiting === "search" && (!intent || intent === "find_book")) {
      const q = extractQuery(t) || t;
      return runSearch(q);
    }
    if (intent) return handleIntent(intent, t);
    // No intent: most people just type a title ("harry potter"), so look it up.
    const q = extractQuery(t);
    if (q.length >= 2) return runSearch(q, true);
    push(bot("I am not sure what you mean. I can help with these:", { chips: HELP_CHIPS }));
  };

  // After a login from the chat, continue what the customer asked for.
  const pendingAfterLogin = useRef<Intent | null>(null);
  useEffect(() => {
    if (signedIn && pendingAfterLogin.current) {
      const i = pendingAfterLogin.current;
      pendingAfterLogin.current = null;
      handleIntent(i);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  if (HIDDEN_ON.some((r) => r.test(pathname))) return null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={open ? "kw-assistant" : undefined}
        aria-label={open ? "Close Ask Kitabwalah" : "Ask Kitabwalah"}
        className={cn(
          capsule, e2, pathname.startsWith("/product/") && "max-md:hidden", "fixed bottom-[calc(var(--kw-bottom-ui,76px)+12px)] md:bottom-6 right-3 z-40 flex h-14 items-center gap-2 bg-brand pl-2 pr-2 text-[15px] font-semibold text-brand-ink transition-[background-color,transform] duration-150 hover:bg-brand-dark active:scale-[.96] md:bottom-6 md:right-6 md:pr-5", mo.vars,
          open && "max-md:hidden",
        )}
      >
        <span className={cn("circle grid h-11 w-11 place-items-center overflow-hidden bg-surface", !open && mo.wave)}><Mascot size={36} /></span>
        <span className="hidden md:inline" aria-hidden="true">{open ? "Close" : "Ask Kitabwalah"}</span>
      </button>

      {open ? (
        <div
          id="kw-assistant"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onKeyDown={onKeyDown}
          className={cn(r28, e3, mo.dialogIn, "fixed inset-x-2 bottom-[72px] top-16 z-50 flex origin-bottom-right flex-col overflow-hidden bg-surface md:inset-x-auto md:bottom-24 md:right-6 md:top-auto md:h-[min(620px,calc(100dvh-140px))] md:w-[400px]")}
        >
          <header className="flex items-center gap-3 border-b border-line-soft bg-brand-tint px-4 py-3.5">
            <Mascot size={32} />
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-[17px] font-semibold text-ink">
                Ask Kitabwalah
              </h2>
              <p className="text-[12px] text-ink-3">Books, orders, printing, delivery</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setState({ messages: [WELCOME], awaiting: null });
              }}
              className={cn(capsule, "px-3 py-1.5 text-[13px] font-semibold text-ink-2 hover:bg-surface")}
            >
              Start over
            </button>
            <button type="button" onClick={close} className="circle grid h-8 w-8 place-items-center bg-surface/80 text-ink-2 hover:bg-surface" aria-label="Close assistant">
              <Icon name="close" size={18} />
            </button>
          </header>

          <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-relevant="additions">
            {state.messages.map((m, i) => (
              <MessageView
                key={m.id}
                m={m}
                last={i === state.messages.length - 1}
                onAction={onAction}
                onLogin={(reason, then) => {
                  pendingAfterLogin.current = then;
                  useAuth.getState().openLogin(reason);
                }}
                onPatch={patch}
              />
            ))}
            {busy ? (
              <p className="text-[13px] text-ink-3" role="status">
                Checking...
              </p>
            ) : null}
          </div>

          <form
            className="flex gap-2 border-t border-line-soft p-3"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit(text);
            }}
          >
            <label htmlFor="kw-assistant-input" className="sr-only">
              Type your question
            </label>
            <input
              id="kw-assistant-input"
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={300}
              autoComplete="off"
              placeholder={state.awaiting === "pincode" ? "6-digit pincode" : state.awaiting === "search" ? "Book title, author or class" : "For example: NCERT class 10 science"}
              inputMode={state.awaiting === "pincode" ? "numeric" : undefined}
              className={cn(capsule, "h-11 min-w-0 flex-1 bg-surface-3 px-4 text-[16px] text-ink placeholder:text-ink-4 outline-none focus:bg-surface focus:ring-2 focus:ring-brand-focus")}
            />
            <button type="submit" disabled={!text.trim() || busy} className="circle grid h-11 w-11 shrink-0 place-items-center bg-brand text-brand-ink transition-[transform,opacity] active:scale-[.92] disabled:opacity-40" aria-label="Send">
              <Icon name="send" size={18} />
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
}

function MessageView({
  m,
  last,
  onAction,
  onLogin,
  onPatch,
}: {
  m: Msg;
  last: boolean;
  onAction: (a: Action, label: string) => void;
  onLogin: (reason: string, then: Intent) => void;
  onPatch: (id: string, p: Partial<Msg>) => void;
}) {
  if (m.from === "user") {
    return (
      <div className="flex justify-end">
        <p className={cn(r20, tailMine, "max-w-[85%] whitespace-pre-line bg-brand px-4 py-2.5 text-[15px] text-brand-ink", mo.rise)}>{m.text}</p>
      </div>
    );
  }
  const shell = (children: React.ReactNode) => <div className={cn(r20, tailTheirs, "max-w-[92%] bg-surface-3 px-4 py-3 text-[15px] text-ink", mo.rise)}>{children}</div>;

  switch (m.kind) {
    case "text":
      return (
        <div className="space-y-2">
          {shell(
            <>
              {m.art ? (
                <span className="float-right -mr-1 -mt-1 mb-1 ml-2 block h-16 w-16">
                  <Image src={m.art} alt="" width={64} height={64} className="h-16 w-16 object-contain" />
                </span>
              ) : null}
              <p className="whitespace-pre-line">{m.text}</p>
              {m.links?.length ? (
                <ul className="clear-both mt-2 space-y-1">
                  {m.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} target={l.external ? "_blank" : undefined} rel={l.external ? "noopener" : undefined} className="inline-flex items-center gap-1 font-semibold text-link hover:underline">
                        {l.label}
                        {l.external ? <Icon name="external" size={13} /> : <Icon name="chevronRight" size={14} />}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>,
          )}
          {m.chips?.length && last ? (
            <div className="flex flex-wrap gap-1.5">
              {m.chips.map((c) => (
                <button key={c.label} type="button" onClick={() => onAction(c.action, c.label)} className="rounded-sm bg-surface px-3 py-2 text-[13px] font-semibold text-ink ring-1 ring-line transition-colors hover:bg-brand-tint hover:text-ink">
                  {c.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      );
    case "products":
      return shell(
        <>
          <p className="mb-2">Results for &ldquo;{m.query}&rdquo;:</p>
          <ul className="space-y-2">
            {m.items.map((p) => {
              const src = productImage(p, "thumbnail");
              const off = discountPercent(p);
              return (
                <li key={p.id} className="flex items-center gap-2.5 rounded-sm bg-surface p-2">
                  <Link href={`/product/${p.slug}`} className="relative h-14 w-11 shrink-0 overflow-hidden rounded-xs bg-surface-2">
                    {src ? <Image src={src} alt="" fill sizes="44px" className="object-contain" /> : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/product/${p.slug}`} className="line-clamp-2 text-[13px] font-semibold leading-tight text-ink hover:underline">
                      {decodeEntities(p.title)}
                    </Link>
                    <p className="text-[13px]">
                      <span className="font-bold">{rupees(sellingPrice(p))}</span>
                      {off > 0 ? <span className="ml-1 text-[12px] font-semibold text-ok">{off}% off</span> : null}
                    </p>
                  </div>
                  <AddToCartButton compact product={{ id: p.id, title: p.title, slug: p.slug, primaryImage: p.primaryImage, effectivePrice: p.effectivePrice, regularPrice: p.regularPrice, cityPrice: p.cityPrice, inStock: p.inStock }} />
                </li>
              );
            })}
          </ul>
          <Link href={`/search?q=${encodeURIComponent(m.query)}`} className="mt-2 inline-flex items-center gap-1 font-semibold text-link hover:underline">
            See all results <Icon name="chevronRight" size={14} />
          </Link>
          {last ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => onAction({ type: "request", title: m.query }, "Not what I need, request it")} className="rounded-sm bg-surface px-3 py-2 text-[13px] font-semibold text-ink ring-1 ring-line transition-colors hover:bg-brand-tint">
                Not here? Request it
              </button>
              <button type="button" onClick={() => onAction({ type: "intent", intent: "find_book" }, "Search another book")} className="rounded-sm bg-surface px-3 py-2 text-[13px] font-semibold text-ink ring-1 ring-line transition-colors hover:bg-brand-tint">
                Search another book
              </button>
            </div>
          ) : null}
        </>,
      );
    case "orders":
      return shell(
        <>
          <p className="mb-2">Your recent orders:</p>
          <ul className="space-y-1.5">
            {m.items.map((o) => (
              <li key={`${o.source ?? "kw"}-${o.id}`}>
                <Link href={`/account/orders/${o.id}${o.source === "usedbooks" ? "?source=usedbooks" : ""}`} className="flex items-center justify-between gap-2 rounded-sm bg-surface px-2.5 py-2 hover:border-line-strong">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-bold text-ink">{o.orderNumber}</span>
                    <span className="block text-[12px] text-ink-3">{formatDate(o.date)}</span>
                  </span>
                  <span className="shrink-0 text-right text-[12px] font-semibold capitalize text-ink-2">{o.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/account/orders" className="mt-2 inline-flex items-center gap-1 font-semibold text-link hover:underline">
            All orders <Icon name="chevronRight" size={14} />
          </Link>
        </>,
      );
    case "login":
      return shell(
        <div className="flex items-center justify-between gap-3">
          <p>{m.reason}</p>
          <button type="button" onClick={() => onLogin(m.reason, m.then)} className="shrink-0 rounded-sm bg-brand px-3 py-1.5 text-[13px] font-bold text-brand-ink hover:bg-brand-dark">
            Log in
          </button>
        </div>,
      );
    case "request-form":
      return shell(m.done ? <DoneNote text={m.done} /> : <RequestForm id={m.id} title={m.title} onPatch={onPatch} />);
    case "ticket-form":
      return shell(m.done ? <DoneNote text={m.done} /> : <TicketForm id={m.id} onPatch={onPatch} />);
  }
}

function DoneNote({ text }: { text: string }) {
  const [msg, href] = text.split("|");
  return (
    <p className="flex items-start gap-1.5 text-ok">
      <Icon name="check" size={16} strokeWidth={2.5} className="mt-0.5 shrink-0" />
      <span>
        {msg}{" "}
        {href ? (
          <Link href={href} className="font-semibold underline underline-offset-2">
            Open
          </Link>
        ) : null}
      </span>
    </p>
  );
}

const fieldCls = "h-10 w-full rounded-sm border border-line-strong bg-surface px-2.5 text-[14px] outline-none focus:border-ink-2";

function RequestForm({ id, title, onPatch }: { id: string; title: string; onPatch: (id: string, p: Partial<Msg>) => void }) {
  const started = useStartedAt();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="relative space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (isBotSubmission(form)) return;
        // Very fast submits are held back to the 1.5 s floor instead of being dropped without a word.
        const wait = 1500 - (Date.now() - started.current);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        const d = new FormData(form);
        const t = String(d.get("title") ?? "").trim();
        if (t.length < 2) return setErr("Enter the book name.");
        const author = String(d.get("author") ?? "").trim();
        const notes = String(d.get("notes") ?? "").trim();
        setBusy(true);
        setErr(null);
        try {
          const pin = useLocation.getState().pincode;
          const r = await bookRequestsApi.create({ title: t.slice(0, 300), quantity: 1, ...(author ? { author: author.slice(0, 200) } : {}), ...(notes ? { notes: notes.slice(0, 2000) } : {}), ...(pin ? { pincode: pin } : {}), searchQuery: title.slice(0, 200) || undefined });
          onPatch(id, { done: `Request #${r.id} sent. We will reply in your account.|/book-request?id=${r.id}` });
          trackLead("book_request", { source: "assistant" });
        } catch (e2) {
          setErr(errorMessage(e2, "Could not send the request."));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Honeypot />
      <label className="block text-[12px] font-semibold text-ink-2">
        Book name
        <input name="title" defaultValue={title} maxLength={300} className={fieldCls} />
      </label>
      <label className="block text-[12px] font-semibold text-ink-2">
        Author <span className="font-normal text-ink-4">(optional)</span>
        <input name="author" maxLength={200} className={fieldCls} />
      </label>
      <label className="block text-[12px] font-semibold text-ink-2">
        Notes <span className="font-normal text-ink-4">(optional)</span>
        <input name="notes" maxLength={500} placeholder="Edition, class, quantity" className={fieldCls} />
      </label>
      {err ? <p className="text-[12px] text-bad">{err}</p> : null}
      <button type="submit" disabled={busy} className="h-9 rounded-sm bg-brand px-3 text-[13px] font-bold text-brand-ink hover:bg-brand-dark disabled:opacity-60">
        {busy ? "Sending..." : "Send request"}
      </button>
    </form>
  );
}

function TicketForm({ id, onPatch }: { id: string; onPatch: (id: string, p: Partial<Msg>) => void }) {
  const started = useStartedAt();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="relative space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (isBotSubmission(form)) return;
        // Very fast submits are held back to the 1.5 s floor instead of being dropped without a word.
        const wait = 1500 - (Date.now() - started.current);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        const d = new FormData(form);
        const subject = String(d.get("subject") ?? "").trim();
        const message = String(d.get("message") ?? "").trim();
        if (subject.length < 3) return setErr("Add a short subject (3 characters or more).");
        if (message.length < 10) return setErr("Describe it in at least 10 characters.");
        setBusy(true);
        setErr(null);
        try {
          const t = await supportApi.create({ subject: subject.slice(0, 200), message: message.slice(0, 5000) });
          onPatch(id, { done: `Conversation #${t.id} started. Our team replies in Help and support.|/support/${t.id}` });
          trackLead("support_ticket", { source: "assistant" });
        } catch (e2) {
          setErr(errorMessage(e2, "Could not start the conversation."));
        } finally {
          setBusy(false);
        }
      }}
    >
      <Honeypot />
      <label className="block text-[12px] font-semibold text-ink-2">
        Subject
        <input name="subject" maxLength={200} placeholder="For example: Book arrived damaged" className={fieldCls} />
      </label>
      <label className="block text-[12px] font-semibold text-ink-2">
        Message
        <textarea name="message" maxLength={5000} rows={3} className="w-full rounded-sm border border-line-strong bg-surface px-2.5 py-2 text-[14px] outline-none focus:border-ink-2" />
      </label>
      {err ? <p className="text-[12px] text-bad">{err}</p> : null}
      <button type="submit" disabled={busy} className="h-9 rounded-sm bg-brand px-3 text-[13px] font-bold text-brand-ink hover:bg-brand-dark disabled:opacity-60">
        {busy ? "Sending..." : "Send to support"}
      </button>
    </form>
  );
}
