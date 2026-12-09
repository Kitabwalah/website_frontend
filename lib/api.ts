/**
 * One fetch wrapper for the Kitabwalah API, used on the server (RSC, route
 * handlers, sitemaps) and in the browser.
 *
 * - The backend wraps every success as { success: true, data } and every
 *   failure as { success: false, statusCode, message }. `api()` unwraps `data`
 *   and throws ApiError otherwise.
 * - Browser calls go straight to api.kitabwalah.com (CORS allowlist) with the
 *   customer's Bearer token, so the backend's per-IP throttling sees the real
 *   client IP. Server calls never carry a user token.
 * - `revalidate` only matters on the server (Next fetch cache).
 */
import { API_BASE, BROWSER_API_BASE } from "./config";

export class ApiError extends Error {
  status: number;
  messages: string[];
  body: unknown;
  constructor(status: number, messages: string[], body: unknown) {
    super(messages[0] ?? `Request failed (${status})`);
    this.status = status;
    this.messages = messages;
    this.body = body;
  }
}

export type Query = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

export interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  body?: unknown;
  /** Bearer token. In the browser, defaults to the signed-in session. */
  token?: string | null;
  /** Server-side cache window in seconds; false = no cache. */
  revalidate?: number | false;
  /** Next fetch cache tags for on-demand revalidation. */
  tags?: string[];
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Return the whole JSON body instead of unwrapping `data`. */
  raw?: boolean;
}

export function buildQuery(query?: Query): string {
  if (!query) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, String(x)));
    else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

const isBrowser = typeof window !== "undefined";

/** Set by the auth store at runtime so browser calls carry the session. */
let browserTokenGetter: (() => string | null) | null = null;
let onUnauthorized: (() => void) | null = null;
export function registerBrowserAuth(getToken: () => string | null, on401: () => void) {
  browserTokenGetter = getToken;
  onUnauthorized = on401;
}

function toMessages(body: unknown, status: number): string[] {
  const b = body as { message?: unknown; error?: unknown } | null;
  const m = b?.message;
  if (Array.isArray(m)) return m.map(String);
  if (typeof m === "string" && m) return [m];
  if (typeof b?.error === "string") return [b.error];
  return [status === 0 ? "Network error. Check your connection." : `Request failed (${status})`];
}

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { method = "GET", query, body, revalidate, tags, headers = {}, signal, raw } = opts;
  const token = opts.token !== undefined ? opts.token : isBrowser ? browserTokenGetter?.() ?? null : null;

  const h: Record<string, string> = { Accept: "application/json", ...headers };
  if (body !== undefined && !(body instanceof FormData)) h["Content-Type"] = "application/json";
  if (token) h.Authorization = `Bearer ${token}`;

  const init: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {
    method,
    headers: h,
    signal,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  };
  if (!isBrowser) {
    if (method !== "GET" || token || revalidate === false) init.cache = "no-store";
    else init.next = { revalidate: revalidate ?? 60, tags };
  }

  let res: Response;
  try {
    res = await fetch(`${isBrowser ? BROWSER_API_BASE : API_BASE}${path.startsWith("/") ? path : `/${path}`}${buildQuery(query)}`, init);
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    throw new ApiError(0, toMessages(null, 0), null);
  }

  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }

  if (!res.ok || (json && typeof json === "object" && (json as { success?: boolean }).success === false)) {
    if (res.status === 401 && isBrowser && token) onUnauthorized?.();
    throw new ApiError(res.status, toMessages(json, res.status), json);
  }
  if (raw) return json as T;
  if (json && typeof json === "object" && "data" in (json as object)) return (json as { data: T }).data;
  return json as T;
}

/** Server helper: returns null instead of throwing on 404 (for notFound()). */
export async function apiOrNull<T>(path: string, opts: ApiOptions = {}): Promise<T | null> {
  try {
    return await api<T>(path, opts);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

/** Human message for UI toasts. */
export function errorMessage(e: unknown, fallback = "Something went wrong. Please try again."): string {
  if (e instanceof ApiError) return e.messages[0] ?? fallback;
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}
