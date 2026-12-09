#!/usr/bin/env python3
"""
Builds data/wp-redirects.json: every URL the old WordPress kitabwalah.com
published (Yoast sitemaps) -> its new URL (301) or 410 Gone.

    python3 -I data/build-wp-redirects.py --cache /tmp/wpcache      # from web/

Read-only and gentle: GETs the public Yoast sitemaps and, for products that
do not match locally, the old product page (title) and our API
(GET /catalog/products/<slug>, /catalog/search) at <= 4 req/s. Results are
cached in --cache so a re-run only fetches what is new. Re-run right before
the DNS switch (products added or renamed since are then matched).

Matching, in order (confidence in brackets):
  exact slug (identity, no entry) | 80-char truncation / trailing hyphen /
  re-slugified (0.99) | same letters+digits (0.97, 0.9 when the WP slug had
  Hindi the import dropped) | unique prefix (0.92) | fuzzy slug >= 0.93
  (0.7 when the numbers differ: a similar, not the same, item) | live on our
  API under the old slug (identity) | old page title vs our search results
  (score >= 0.8, Unicode-aware) | otherwise 410.
Non-product URLs: categories by slug, pages/blog/stores by rule (below).
"""
import argparse, html, json, os, re, sys, threading, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from difflib import SequenceMatcher

UA = {"User-Agent": "Mozilla/5.0 (compatible; KitabwalahSEO/1.0)"}
API = "https://api.kitabwalah.com"
OLD = "https://kitabwalah.com"
_lock, _last = threading.Lock(), [0.0]

def gate():
    with _lock:
        w = _last[0] + 0.25 - time.time()
        if w > 0: time.sleep(w)
        _last[0] = time.time()

def get(url, timeout=25):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception:
        return 0, ""

def load(path, default):
    try:
        return json.load(open(path))
    except Exception:
        return default

def fetch_old_urls(cache):
    path = f"{cache}/old-urls.json"
    if os.path.exists(path): return load(path, [])
    _, idx = get(f"{OLD}/sitemap_index.xml")
    urls = []
    for sm in re.findall(r"<loc>([^<]+)</loc>", idx):
        m = re.search(r"/([a-z0-9_-]+?)-sitemap(\d*)\.xml$", sm)
        if not m: continue
        # The pretty URLs of product-sitemap2..5 404 on the old site; the query form works.
        st, body = get(f"{OLD}/?sitemap={m.group(1)}&sitemap_n={m.group(2) or 1}")
        if "<loc>" not in body: st, body = get(sm)
        urls += [u for u in re.findall(r"<loc>([^<]+)</loc>", body) if "/wp-content/" not in u]
        time.sleep(0.5)
    urls = sorted(set(urls))
    json.dump(urls, open(path, "w"))
    return urls

def fetch_ours(cache):
    path = f"{cache}/ours.json"
    if os.path.exists(path) and time.time() - os.path.getmtime(path) < 6 * 3600: return load(path, [])
    out, p = [], 1
    while True:
        gate(); _, body = get(f"{API}/catalog/products?limit=100&page={p}&sortBy=newest")
        d = json.loads(body)["data"]
        out += [{"slug": i["slug"], "title": i["title"]} for i in d["items"]]
        if p >= d["totalPages"]: break
        p += 1
    json.dump(out, open(path, "w"))
    return out

def fetch_categories():
    gate(); _, body = get(f"{API}/catalog/categories?limit=100")
    d = json.loads(body)["data"]; items = d if isinstance(d, list) else d["items"]
    flat = {}
    def walk(c, parent=None):
        flat[c["slug"]] = parent
        for ch in c.get("children") or []: walk(ch, c["slug"])
    for c in items: walk(c)
    return flat

ascii_key = lambda s: re.sub(r"[^a-z0-9]", "", s)
uni_key = lambda s: re.sub(r"[\W_]", "", s)
def slugify(s): return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s)).strip("-")
def norm(t): return re.sub(r"\s+", " ", re.sub(r"[^\w ]", " ", html.unescape(t).lower())).strip()
def nums(s): return re.findall(r"\d+", s)

def title_score(a, b):
    a, b = norm(a), norm(b)
    if not a or not b: return 0.0
    ta, tb = set(a.split()), set(b.split())
    jac = len(ta & tb) / max(1, len(ta | tb))
    seq = SequenceMatcher(None, a[:150], b[:150]).ratio()
    s = max(seq, jac)
    if set(nums(a)) != set(nums(b)): s -= 0.1  # edition/year/class differ
    return round(s, 3)

def match_local(wp, slugs, bykey, prefixes):
    if wp in slugs: return wp, "exact", 1.0
    for v in [wp[:80], wp.rstrip("-"), wp + "-", wp[:80].rstrip("-"), slugify(wp), slugify(wp)[:80], slugify(wp)[:80].rstrip("-")]:
        if v in slugs: return v, "truncated", 0.99
    k = ascii_key(wp)
    if len(k) >= 15 and len(bykey.get(k, [])) == 1:
        to = bykey[k][0]
        return to, "normalised", 0.97 if uni_key(wp) == uni_key(to) else 0.9
    k80 = ascii_key(wp[:80])
    if len(k80) >= 25:
        hits = [s for s, ks in prefixes if ks.startswith(k80) or (len(ks) >= 25 and k80.startswith(ks))]
        if len(hits) == 1: return hits[0], "prefix", 0.92
    best, bs = None, 0.0
    for s in slugs:
        sc = SequenceMatcher(None, wp[:80], s[:80]).ratio()
        if sc > bs: best, bs = s, sc
    if bs >= 0.93:
        same_nums = nums(wp[:80]) == nums(best[:80])
        return best, "fuzzy-slug" if same_nums else "similar", round(bs, 3) if same_nums else 0.7
    return None

def remote(u, wp):
    gate(); st, _ = get(f"{API}/catalog/products/{urllib.parse.quote(wp)}")
    if st == 200: return {"wp": wp, "apiExact": True}
    st, page = get(u)
    m = re.search(r'<h1[^>]*product_title[^>]*>(.*?)</h1>', page, re.S) or re.search(r"<title>(.*?)</title>", page, re.S)
    title = re.sub(r"<[^>]+>", "", html.unescape(m.group(1))).strip() if m else ""
    title = re.sub(r"\s*[-|–]\s*(Kitabwalah.*|kitabwalah\.com.*)$", "", title, flags=re.I).strip()
    if "page not found" in title.lower(): title = ""
    cands = {}
    qs = ([" ".join(norm(title).split()[:10])] if title else []) + [" ".join(wp.replace("-", " ").split()[:10])]
    for q in qs:
        gate(); _, body = get(f"{API}/catalog/search?q={urllib.parse.quote(q)}&limit=10")
        try:
            for it in json.loads(body)["data"]["items"]: cands[it["slug"]] = it["title"]
        except Exception:
            pass
    return {"wp": wp, "wpStatus": st, "wpTitle": title, "cands": cands}

# Old WordPress pages -> new URLs (kept in step with next.config.ts redirects).
PAGES = {
    "/": "/", "/home": "/", "/home-mega-electronics": "/", "/shop": "/shop", "/books": "/shop", "/new-books": "/product-category/new-books",
    "/stationery": "/product-category/stationery", "/outlet": "/shop", "/promotions": "/shop", "/about-us": "/pages/about-us",
    "/our-contacts": "/contact", "/privacy-policy-2": "/pages/privacy-policy", "/terms-and-conditions-of-kitabwalah-com": "/pages/terms-and-conditions",
    "/cancellation-and-refund-policy": "/pages/refund-policy", "/delivery-return": "/pages/shipping-policy", "/delivery-return-2": "/pages/shipping-policy",
    "/printing-services": "/print", "/donate-your-used-books": "/used-books/sell", "/sell-your-used-books": "/used-books/sell",
    "/vendor-register": "/sell", "/vendor-membership": "/sell", "/store-listing": "/stores", "/stores": "/stores", "/track-order": "/track-order",
    "/certificate-verification": "/certificate-verification", "/my-account": "/account", "/wishlist": "/account/wishlist", "/cart": "/cart",
    "/checkout": "/checkout", "/blog": "/blog", "/category/blog": "/blog", "/category/blog/patna": "/blog",
    "/available-city/muzaffarpur": "/shop", "/available-city/patna": "/shop", "/available-city/boringroad": "/shop", "/available-city/others": "/shop",
    "/product-category/same-day": "/same-day", "/product-category/used-books": "/used-books", "/product-category/uncategorized": "/shop",
}
GONE_PAGES = {"/text", "/emeryville-store", "/compare", "/dashboard", "/store-manager", "/author/kitabwalah"}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default="/tmp/kw-wp-redirects")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "wp-redirects.json"))
    ap.add_argument("--workers", type=int, default=3)
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True)
    old = fetch_old_urls(a.cache)
    ours = fetch_ours(a.cache)
    cats = fetch_categories()
    slugs = {o["slug"] for o in ours}
    bykey = {}
    for s in slugs: bykey.setdefault(ascii_key(s), []).append(s)
    prefixes = [(s, ascii_key(s)) for s in slugs]
    rawpath = f"{a.cache}/remote.json"
    raw = load(rawpath, {})

    out, stats = [], {}
    def add(frm, to, status, conf, method):
        stats[method] = stats.get(method, 0) + 1
        if status == 301 and to and to.rstrip("/") == frm.rstrip("/"): return  # same URL: nothing to do
        out.append({"from": frm, "to": to, "status": status, "confidence": conf, "method": method})

    products, todo = [], []
    for u in old:
        path = urllib.parse.unquote(urllib.parse.urlparse(u).path)
        if path.startswith("/product/"):
            wp = path.split("/product/", 1)[1].strip("/").lower()
            r = match_local(wp, slugs, bykey, prefixes)
            products.append((u, path, wp, r))
            if not r and u not in raw: todo.append((u, wp))
    print(f"old URLs {len(old)}, products {len(products)}, remote lookups {len(todo)}", file=sys.stderr)
    with ThreadPoolExecutor(a.workers) as ex:
        for n, (u, rec) in enumerate(ex.map(lambda t: (t[0], remote(*t)), todo)):
            raw[u] = rec
            if n % 50 == 0: json.dump(raw, open(rawpath, "w"))
    json.dump(raw, open(rawpath, "w"))

    for u, path, wp, r in products:
        frm = f"/product/{wp}"
        if r:
            add(frm, f"/product/{r[0]}", 301, r[2], r[1]); continue
        rec = raw.get(u, {})
        if rec.get("apiExact"):
            stats["api-exact"] = stats.get("api-exact", 0) + 1; continue
        title = rec.get("wpTitle") or wp.replace("-", " ")
        best, bs = None, 0.0
        for slug, t in (rec.get("cands") or {}).items():
            sc = title_score(title, t)
            if sc > bs: best, bs = slug, sc
        if best and bs >= 0.8: add(frm, f"/product/{best}", 301, bs, "title-search")
        else: add(frm, None, 410, round(bs, 3), "gone")

    for u in old:
        path = urllib.parse.unquote(urllib.parse.urlparse(u).path).rstrip("/") or "/"
        low = path.lower()
        if low.startswith("/product/"): continue
        if low in PAGES: add(low, PAGES[low], 301, 1.0, "page"); continue
        if low in GONE_PAGES or low.startswith(("/elementor-hf/", "/bookory-breadcrumb/", "/book-author/")): add(low, None, 410, 1.0, "wp-only"); continue
        if low.startswith("/product-category/"):
            slug = low.split("/")[-1]
            if slug in cats:
                parent = cats[slug]
                add(low, f"/product-category/{parent}/{slug}" if parent else f"/product-category/{slug}", 301, 1.0, "category")
            else: add(low, "/shop", 301, 0.5, "category-removed")
            continue
        if low.startswith("/store/"):
            add(low, "/stores", 301, 0.6, "store"); continue  # store slugs changed; the list page is the closest match
        if low.startswith(("/product-tag/", "/tag/")):
            tag = low.split("/")[-1]
            hit = next((s for s in cats if s == tag or s.replace("-", "") == tag.replace("-", "")), None)
            if hit: add(low, f"/product-category/{cats[hit]}/{hit}" if cats[hit] else f"/product-category/{hit}", 301, 0.8, "tag-category")
            else: add(low, None, 410, 1.0, "tag")
            continue
        # Remaining one-segment URLs are blog posts: kept at /blog/<slug> (the posts must be migrated, see SEO_STRATEGY.md).
        if low.count("/") == 1: add(low, f"/blog{low}", 301, 0.9, "blog-post"); continue
        add(low, None, 410, 0.5, "unknown")

    out.sort(key=lambda e: e["from"])
    json.dump(out, open(a.out, "w"), ensure_ascii=False, indent=0)
    print(json.dumps(stats, indent=1), file=sys.stderr)
    print(f"wrote {len(out)} entries to {a.out}", file=sys.stderr)

if __name__ == "__main__":
    main()
