"use client";
/**
 * Recent-purchase popup, bottom left: "Ravi from Muzaffarpur bought <book>
 * 12 minutes ago". Only real orders from GET /catalog/social-proof
 * ({ firstName, city, productTitle, productSlug, imageUrl, minutesAgo }); if
 * the endpoint is missing or empty, nothing ever shows. One every 25 to 40 s
 * while the tab is visible, at most 6 per session, never on cart, checkout or
 * account pages, and a dismissal is remembered for 7 days.
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { decodeEntities } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { darkCapsule, e2, r20 } from "@/components/services/shape";

interface ProofItem {
  firstName: string;
  city: string | null;
  productTitle: string;
  productSlug: string;
  imageUrl: string | null;
  minutesAgo: number;
}

const MAX_PER_SESSION = 6;
const SHOW_MS = 6500;
const HIDDEN_ON = [/^\/cart/, /^\/checkout/, /^\/account/, /^\/order\//, /^\/print\/orders/, /^\/support\/\d/];
const DISMISS_KEY = "kw-sp-dismissed";
const COUNT_KEY = "kw-sp-count";

function agoText(m: number): string {
  if (!Number.isFinite(m) || m < 1) return "just now";
  if (m < 60) return `${Math.round(m)} ${Math.round(m) === 1 ? "minute" : "minutes"} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.round(h / 24);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

function valid(i: unknown): i is ProofItem {
  const x = i as ProofItem;
  return !!x && typeof x.firstName === "string" && !!x.firstName.trim() && typeof x.productTitle === "string" && typeof x.productSlug === "string" && !!x.productSlug && typeof x.minutesAgo === "number";
}

const imageHostOk = (u: string) => /^https:\/\/(images\.kitabwalah\.com|[^/]+\.amazonaws\.com)\//.test(u);

export function SocialProof() {
  const pathname = usePathname() ?? "/";
  const hiddenHere = HIDDEN_ON.some((r) => r.test(pathname));
  const [items, setItems] = useState<ProofItem[] | null>(null);
  const [current, setCurrent] = useState<ProofItem | null>(null);
  const [visible, setVisible] = useState(false);
  const index = useRef(0);

  // Load once per session; any failure means "show nothing".
  useEffect(() => {
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    try {
      const at = Number(localStorage.getItem(DISMISS_KEY));
      if (at && Date.now() - at < 7 * 24 * 3600 * 1000) return;
    } catch {
      /* storage blocked: treat as not dismissed */
    }
    let alive = true;
    api<ProofItem[] | { items?: ProofItem[] }>("/catalog/social-proof", { token: null })
      .then((d) => {
        const list = (Array.isArray(d) ? d : d?.items ?? []).filter(valid);
        if (alive) setItems(list);
      })
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!items?.length || hiddenHere) return;
    let timer: ReturnType<typeof setTimeout>;
    let hideTimer: ReturnType<typeof setTimeout>;
    const schedule = (first = false) => {
      const wait = first ? 8000 + Math.random() * 7000 : 25000 + Math.random() * 15000;
      timer = setTimeout(show, wait);
    };
    const show = () => {
      const shown = Number(sessionStorage.getItem(COUNT_KEY) ?? 0);
      if (sessionStorage.getItem(DISMISS_KEY) || shown >= MAX_PER_SESSION) return;
      if (document.visibilityState !== "visible") return schedule();
      const item = items[index.current % items.length];
      index.current += 1;
      sessionStorage.setItem(COUNT_KEY, String(shown + 1));
      setCurrent(item);
      setVisible(true);
      hideTimer = setTimeout(() => setVisible(false), SHOW_MS);
      schedule();
    };
    schedule(true);
    return () => {
      clearTimeout(timer);
      clearTimeout(hideTimer);
    };
  }, [items, hiddenHere]);

  if (!current || hiddenHere) return null;
  const title = decodeEntities(current.productTitle);
  const who = current.city ? `${current.firstName} from ${current.city}` : current.firstName;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-[calc(var(--kw-bottom-ui,76px)+12px)] md:bottom-6 left-3 z-30 w-[min(340px,calc(100vw-96px))] transition-[opacity,transform] duration-[350ms] motion-reduce:transition-none md:bottom-6 md:left-6 ${visible ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-[.96] opacity-0"}`}
      style={{ transitionTimingFunction: visible ? "linear(0, 0.22 5%, 0.68 14%, 1.02 25%, 1.06 33%, 1.02 45%, 1 60%, 1)" : "cubic-bezier(.4,0,1,1)" }}
      aria-hidden={!visible}
    >
      <div className={`relative flex items-center gap-3 p-2 pr-9 ${r20} ${darkCapsule} ${e2}`}>
        <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-sm bg-surface">
          {current.imageUrl && imageHostOk(current.imageUrl) ? <Image src={current.imageUrl} alt="" fill sizes="44px" className="object-contain" /> : <Icon name="book" size={22} className="absolute inset-0 m-auto text-ink-4" />}
        </div>
        <p className="min-w-0 text-[14px] leading-[19px] text-surface/80">
          <span className="font-semibold text-surface">{who}</span> bought{" "}
          <Link href={`/product/${current.productSlug}`} className="font-semibold text-brand underline-offset-2 hover:underline" tabIndex={visible ? 0 : -1}>
            <span className="line-clamp-2">{title}</span>
          </Link>
          <span className="block text-[12px] text-surface/60">{agoText(current.minutesAgo)}</span>
        </p>
        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, "1");
            try {
              localStorage.setItem(DISMISS_KEY, String(Date.now()));
            } catch {
              /* private mode */
            }
            setVisible(false);
            setItems([]);
          }}
          className="circle absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center text-surface/60 hover:bg-surface/10 hover:text-surface"
          aria-label="Hide recent purchases"
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  );
}
