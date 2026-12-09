"use client";
/**
 * First-party analytics: who came, from where, how long they stayed, which
 * sections they saw and what they clicked or searched. Free and ours (no
 * SaaS); GA4 and Clarity run alongside it.
 *
 * Events are queued and POSTed in batches to `${BROWSER_API_BASE}/analytics/events`:
 *   { visitorId, sessionId, events: [{ type, path, ts, props }] }
 * The body is JSON sent as text/plain (a "simple" request: no CORS preflight,
 * and the only type navigator.sendBeacon can send cross-origin), so the
 * backend must parse the raw text as JSON.
 *
 * Event types: page_view, time_on_page, section_view, click, search, plus
 * every GA4 e-commerce event that lib/analytics.ts forwards.
 *
 * Rules: never throws, never blocks the UI, sends nothing when the browser
 * asks not to be tracked (Do Not Track or Global Privacy Control), and stops
 * for the session if the endpoint does not exist yet (404).
 */
import { BROWSER_API_BASE } from "./config";

export type TrackProps = Record<string, string | number | boolean | null | undefined>;
interface TrackEvent {
  type: string;
  path: string;
  ts: number;
  props?: TrackProps;
}

const ENDPOINT = `${BROWSER_API_BASE}/analytics/events`;
const VISITOR_KEY = "kw_vid";
const SESSION_KEY = "kw_sid";
const OFF_KEY = "kw_track_off";
const SESSION_IDLE_MS = 30 * 60 * 1000;
const FLUSH_MS = 5000;
const MAX_BATCH = 40;
const MAX_QUEUE = 200;

let queue: TrackEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;
let disabled: boolean | null = null;

/* ---------------- Identity ---------------- */

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

/** Anonymous, per browser. Not linked to the account. */
function visitorId(): string {
  try {
    let v = localStorage.getItem(VISITOR_KEY);
    if (!v) {
      v = randomId();
      localStorage.setItem(VISITOR_KEY, v);
    }
    return v;
  } catch {
    return "no-storage";
  }
}

/** A session ends after 30 minutes without any event, as in GA. */
function sessionId(): string {
  try {
    const now = Date.now();
    const raw = localStorage.getItem(SESSION_KEY);
    const s = raw ? (JSON.parse(raw) as { id: string; last: number }) : null;
    const id = s && now - s.last < SESSION_IDLE_MS ? s.id : randomId();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id, last: now }));
    return id;
  } catch {
    return "no-storage";
  }
}

/* ---------------- Consent ---------------- */

function isDisabled(): boolean {
  if (disabled !== null) return disabled;
  if (typeof window === "undefined") return true;
  try {
    const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
    const w = window as Window & { doNotTrack?: string };
    const dnt = n.doNotTrack === "1" || n.doNotTrack === "yes" || w.doNotTrack === "1" || n.msDoNotTrack === "1" || n.globalPrivacyControl === true;
    disabled = dnt || sessionStorage.getItem(OFF_KEY) === "1" || /bot|crawler|spider|headlesschrome|lighthouse/i.test(n.userAgent) && !/kw-test/.test(n.userAgent);
  } catch {
    disabled = false;
  }
  return disabled;
}

/* ---------------- Queue ---------------- */

function clean(props?: TrackProps): TrackProps | undefined {
  if (!props) return undefined;
  const out: TrackProps = {};
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined) continue;
    out[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 300) : v;
  }
  return out;
}

function currentPath(): string {
  return location.pathname + location.search;
}

/** Queue one event. Safe to call anywhere, any time; does nothing on the server or under Do Not Track. */
export function trackEvent(type: string, props?: TrackProps, path?: string) {
  try {
    if (isDisabled()) return;
    queue.push({ type: type.slice(0, 40), path: (path ?? currentPath()).slice(0, 500), ts: Date.now(), props: clean(props) });
    if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
    if (queue.length >= MAX_BATCH) flush();
    else if (!timer) timer = setTimeout(() => flush(), FLUSH_MS);
  } catch {
    /* never break the page */
  }
}

/** Send what is queued. `unloading` uses sendBeacon, which survives the page closing. */
export function flush(unloading = false) {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (!queue.length || isDisabled()) return;
  const events = queue.splice(0, MAX_BATCH);
  const body = JSON.stringify({ visitorId: visitorId(), sessionId: sessionId(), events });
  try {
    if (unloading && typeof navigator.sendBeacon === "function") {
      const ok = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "text/plain;charset=UTF-8" }));
      if (ok) {
        if (queue.length) flush(true);
        return;
      }
    }
    void fetch(ENDPOINT, { method: "POST", body, keepalive: body.length < 60000, headers: { "Content-Type": "text/plain;charset=UTF-8" }, credentials: "omit" })
      .then((r) => {
        // Endpoint not deployed yet: stop trying for this session.
        if (r.status === 404 || r.status === 405) {
          disabled = true;
          queue = [];
          try {
            sessionStorage.setItem(OFF_KEY, "1");
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {
        /* offline or blocked: drop silently */
      });
  } catch {
    /* ignore */
  }
  if (queue.length) timer = setTimeout(() => flush(), 200);
}

/* ---------------- Page views and time on page ---------------- */

let page: { path: string; visibleSince: number | null; activeMs: number } | null = null;

function endPage(unloading: boolean) {
  if (!page) return;
  const ms = page.activeMs + (page.visibleSince ? Date.now() - page.visibleSince : 0);
  if (ms >= 1000) trackEvent("time_on_page", { seconds: Math.round(ms / 1000) }, page.path);
  page = null;
  if (unloading) flush(true);
}

const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;

/** Call on every route change (the Analytics component does). Closes the previous page's timer. */
export function trackPageView() {
  try {
    if (isDisabled()) return;
    const path = currentPath();
    if (page?.path === path) return;
    endPage(false);
    const params = new URLSearchParams(location.search);
    const props: TrackProps = { title: document.title.slice(0, 150) };
    const ref = document.referrer;
    if (ref && !ref.startsWith(location.origin)) props.referrer = ref.slice(0, 300);
    for (const k of UTM) {
      const v = params.get(k);
      if (v) props[k] = v;
    }
    props.screen = `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`;
    props.lang = navigator.language;
    trackEvent("page_view", props, path);
    page = { path, visibleSince: document.visibilityState === "visible" ? Date.now() : null, activeMs: 0 };
    observeSections();
  } catch {
    /* ignore */
  }
}

/* ---------------- Sections and clicks ---------------- */

let io: IntersectionObserver | null = null;
let seenSections = new Set<string>();
let seenFor = "";

function observeSections() {
  if (typeof IntersectionObserver === "undefined") return;
  if (seenFor !== page?.path) {
    seenFor = page?.path ?? "";
    seenSections = new Set();
  }
  io ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const name = (e.target as HTMLElement).dataset.trackSection;
        if (!name || seenSections.has(name)) continue;
        seenSections.add(name);
        trackEvent("section_view", { section: name });
      }
    },
    { threshold: 0.4 },
  );
  document.querySelectorAll<HTMLElement>("[data-track-section]").forEach((el) => io?.observe(el));
}

function label(el: HTMLElement): string {
  return (el.dataset.track || el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

function onClick(e: MouseEvent) {
  try {
    const target = e.target as Element | null;
    const el = target?.closest<HTMLElement>("[data-track], a[href], button, [role=button]");
    if (!el || el.closest("[data-track-ignore]")) return;
    const a = el.closest("a");
    const props: TrackProps = { name: label(el), tracked: el.hasAttribute("data-track") || undefined };
    const section = el.closest<HTMLElement>("[data-track-section]")?.dataset.trackSection;
    if (section) props.section = section;
    if (a?.href) props.href = a.href.startsWith(location.origin) ? a.href.slice(location.origin.length) : a.href;
    trackEvent("click", props);
  } catch {
    /* ignore */
  }
}

/* ---------------- Start ---------------- */

/** Wire the listeners once. Called by components/analytics/Analytics.tsx. */
export function startTracking() {
  if (started || typeof window === "undefined" || isDisabled()) return;
  started = true;
  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!page) return;
    if (document.visibilityState === "hidden") {
      if (page.visibleSince) page.activeMs += Date.now() - page.visibleSince;
      page.visibleSince = null;
      // The tab may never come back (phones kill background tabs): report the time so far.
      const keep = page;
      endPage(true);
      page = { ...keep, activeMs: 0 };
    } else if (!page.visibleSince) {
      page.visibleSince = Date.now();
    }
  });
  window.addEventListener("pagehide", () => endPage(true));
  // Sections that render after navigation (client components, lazy rails).
  let pending = false;
  new MutationObserver(() => {
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      observeSections();
    }, 500);
  }).observe(document.body, { childList: true, subtree: true });
}
