# Kitabwalah SEO strategy (website relaunch, Dec 2026)

Owner: SEO workstream. Status: plan + first implementation (backend `feat/seo`, admin `feat/seo-fields`, web files listed in §14).
Rule for this document: no invented business facts. Anything we do not know is marked **[owner to confirm]**.

---

## 1. Where we start

| Fact | Source |
|---|---|
| Old site: WordPress + WooCommerce + Yoast, 5,009 URLs in its sitemaps: 4,048 products, 34 product categories, 753 product tags, 79 post tags, 10 blog posts, ~34 pages, 10 vendor stores, 16 demo "book-author" pages | Yoast sitemaps fetched 2026-12-09 |
| **Bug on the old site:** `/product-sitemap2.xml` … `/product-sitemap5.xml` return a 404 page (the rewrite is broken; only `/?sitemap=product&sitemap_n=2` works). Google has probably only been reading the first 1,000 product URLs from the sitemap. | Fetched 2026-12-09 |
| New catalogue: 2,747 public products, 31 active categories (same slugs as WordPress), 0 exams published yet | `api.kitabwalah.com` |
| Our own blog post "How online books and stationery shopping is transforming education in Patna, Muzaffarpur…" already ranks for "online book store Muzaffarpur" | Web search 2026-12-09 |
| Products already carry `meta_title`, `meta_description`, `seo` JSON (focus keyword, canonical, OG image, noindex, internal links) with an admin editor | backend + admin |

The redirect map (§10) is the most important single SEO task: 4,048 indexed product URLs are our main source of traffic.

## 2. Market and search intent

Who searches, and for what (Bihar first, then India):

| Segment | Typical queries (English / Hinglish / Hindi) | Intent | Our page type |
|---|---|---|---|
| School parents and students | "ncert books class 10", "class 9 ncert book set", "bihar board class 10 books", "bseb 12th books", "cbse class 8 books", "ncert books hindi medium", "एनसीईआरटी किताब कक्षा 10" | Buy a full set before the session (Mar–Apr peak, second peak Jun–Jul) | Class × board landing pages, set/combo products |
| Government job aspirants (largest category: 3,347 products) | "bpsc books", "bpsc 72nd books", "bpsc tre 4.0 book", "bssc inter level book", "bihar daroga book", "bihar police constable book", "ssc cgl books hindi", "railway group d book", "ctet book hindi", "lucent gk", "bihar samanya gyan", "बीपीएससी किताब" | Buy by exam, often in Hindi medium; edition year matters ("2026") | Exam landing pages (exam × medium), product pages with edition/year in title |
| JEE / NEET | "jee mains books", "neet books", "hc verma", "ncert exemplar", "mtg books" | Buy known titles | Exam pages + author/publisher pages |
| College | "b.a. books bihar university", "bcom books", "anm gnm book", "bsc nursing books" | Course/semester books, often local syllabus | College course pages **[owner to confirm which university syllabi we stock]** |
| Local buyers | "book shop in muzaffarpur", "book store patna", "books home delivery patna", "stationery shop near me", "print out near me patna" | Local pack / map results | City pages + Google Business Profile (only for real shop addresses) |
| Stationery and print | "classmate notebook price", "notebook set of 12", "spiral binding patna", "online printout delivery" | Price comparison / service | Stationery categories, /print |
| Used books | "second hand books patna", "sell old books", "used ncert books" | Save money / sell | /used-books, /used-books/sell |

Language: titles in WordPress are already mixed (Devanagari + English + Hinglish). Exam aspirants in Bihar search heavily in Hinglish ("samanya gyan", "vastunisht") and in Devanagari. Keep product titles as the publisher prints them (both scripts) and add the Hinglish name in the description/keywords.

Seasonality to plan content around: school session (Feb–Apr), board results (May), BPSC/BSSC notifications **[owner to confirm the 2027 exam calendar we target]**, JEE/NEET (Nov–Apr).

## 3. Competitors (what ranks and why)

| Competitor | What they do well | What we copy / where we win |
|---|---|---|
| Flipkart, Amazon | Dominate product queries ("ncert class 10 set"); huge authority, rich product schema, reviews | We cannot out-authority them on head terms. We win on **long-tail exam/edition titles in Hindi**, **Bihar Board** and **local delivery** queries, and on complete sets/combos. |
| PW Store (store.pw.live) | Exam collection pages (`/bpsc-books`, `/collections/bihar-board-class-10th`) with FAQ blocks in Hindi | Same pattern: one landing page per exam and per board+class with a short buying guide + real FAQ |
| Adda247, Testbook | Exam "book list" content pages that rank for "bpsc book list in hindi"; then sell kits | Blog/guides: "BPSC 72nd booklist (Hindi medium)" linking straight to products we stock |
| Sapna Online | Keyword URLs with ISBN, `/shop/author/{name}`, `/shop/publisher/{name}` hubs, exam hubs | Author and publisher pages (§4, phase 2) |
| Bookswagon | Huge catalogue pages, ISBN-led product pages | ISBN as GTIN in feeds + schema (done) |
| Local Patna shops (e.g. on IndiaMART, Ashok Rajpath stores) | Listings and Google Business Profiles | Our own Business Profile + city pages, only with real address data |

## 4. Site architecture

Principle: one indexable URL per search intent, everything reachable in ≤ 3 clicks from home, WordPress URLs kept.

```
/                                   home
/shop                               all products
/product-category/{cat}             top category  (kept from WordPress)
/product-category/{parent}/{child}  sub-category  (kept from WordPress)
/product/{slug}                     product       (kept from WordPress)
/exams/{exam}                       exam landing  (route exists; no exams published yet)
/store/{seller}                     seller store
/same-day, /print, /used-books, /book-request, /gift-cards, /blog, /blog/{slug}, /pages/{slug}
```

Landing pages to add (need UI from the Browse workstream; data mostly exists):

| Landing page | URL proposal | Data source | Status |
|---|---|---|---|
| NCERT by class | `/product-category/ncert/class-10` (sub-categories) | Create sub-categories Class 1–12 under NCERT in admin and file products | Admin data task, no code |
| Board × class | `/product-category/school-books/bihar-board/class-10`, `/cbse/class-10`, `/icse/class-10` | Third-level categories | Needs the category page to support 3 levels in breadcrumbs **[UI]** |
| Exam pages | `/exams/bpsc`, `/exams/bpsc-tre`, `/exams/bssc`, `/exams/bihar-police`, `/exams/ssc-cgl`, `/exams/railway-ntpc`, `/exams/ctet`, `/exams/jee-main`, `/exams/neet` | `competitive_exams` + exam collections (admin Exams section) | Route exists; owner must publish exams **[owner]** |
| Exam × medium | `/exams/bpsc?language=Hindi` is a filter (noindex). For the big ones make real pages: `/exams/bpsc-hindi-medium` | Exam collection filtered by language | **[UI + admin]** |
| Author pages | `/author/{slug}` (e.g. khan-sir, lucent, ritesh-kumar) | Product `author` field (free text today) | Phase 2: needs an authors table or slugified distinct authors **[UI + backend]** |
| Publisher pages | `/publisher/{slug}` (Lucent, Arihant, Drishti, Youth Competition Times, Rukmini, MTG, Prabhat) | Product `publisher` field | Phase 2 **[UI + backend]** |
| City pages | `/books-delivery-muzaffarpur`, `/books-delivery-patna` | Real delivery promise + same-day areas from the delivery rules | Only with real facts: delivery days, same-day cut-off, pickup point **[owner to confirm]** **[UI]** |
| Combos/sets | `/product-category/combo` (exists, 11 items) | Combo products | Add "NCERT class X full set" combos **[owner: catalogue]** |

Facets (author, publisher, language, price, rating, sort) stay **noindex + disallowed in robots** (done). Pagination `?page=2` stays indexable with self-canonical (done in `listingCanonical`).

## 5. On-page templates

The layout adds `| Kitabwalah` to every title. Admin overrides (product `meta_title`/`meta_description`, category SEO) win over templates (implemented in `lib/seo.ts`).

| Page | `<title>` | Meta description | H1 |
|---|---|---|---|
| Product (book) | `{Short title} by {Author}` (≤ 60 chars; first meaningful segment of the WordPress title) | `Buy {title} by {author} ({publisher}, {language}) online for Rs. {price} (MRP Rs. {mrp}, {n}% off). In stock. {first sentence of description}` | Full product title |
| Product (stationery) | `{Short title}` | same without author/publisher | Full title |
| Used copy | same, description starts "Buy used copy of …" | | |
| Category | `Buy {Category} Online` (page n: `…, page n`) | `Shop {count} {Category} in {Parent} on Kitabwalah. Compare MRP and our price, filter by author, publisher, language and rating, and order online with delivery across India.` | Category name, or admin H1 |
| Exam | `{Exam} Books and Study Material` → recommended `{Exam} Books {year}: Hindi and English Medium` once editions are tagged | exam description, else template | `{Exam} books` |
| Store | `{Store} store` | `Shop books and products sold by {store} on Kitabwalah.` | Store name |
| Blog post | post meta title | post meta description | post title |

Hindi variants (for admin overrides on exam/board pages, written by the shop, not machine-translated):
- `BPSC Books in Hindi \| बीपीएससी की किताबें ऑनलाइन`
- `Bihar Board Class 10 Books \| बिहार बोर्ड कक्षा 10 की किताबें`
- `NCERT Books Class 10 Hindi Medium \| एनसीईआरटी कक्षा 10`

Copy rules: one H1; category pages get a 150–300 word buying guide **below** the grid (`seo.bottomContent`, admin field added) and up to 15 real FAQs (`seo.faqs`). Never copy text from publishers or competitors.

## 6. Structured data

| Type | Where | Status |
|---|---|---|
| `Product` + `Book` (`isbn`, `gtin13`, `author` (split per person), `publisher`, `bookEdition`, `bookFormat` from binding, `numberOfPages`, `inLanguage`, `category`) | product | Done (`productLd`) |
| `Offer` (price, INR, availability, `itemCondition` new/used, seller, `hasMerchantReturnPolicy` from the product's real `returnable`/`returnWindow`) | product | Done |
| `AggregateRating` + up to 5 `Review` | product, only when real approved reviews exist | Done |
| `BreadcrumbList` | every catalogue page | Done (`Breadcrumbs`) |
| `ItemList` | listings | Done |
| `Organization` + `WebSite` + `SearchAction` | home | Done. Add `sameAs` (Play Store, Instagram, Facebook, YouTube) **[owner to confirm profile URLs]** and `contactPoint` **[owner: support phone/email]** |
| `FAQPage` | category pages with admin FAQs | Helper done (`faqLd`); category page must render FAQs + JSON-LD **[UI]**. Note: Google shows FAQ rich results only for authoritative sites; the content still helps. |
| `LocalBusiness` (`BookStore`) | contact page / city pages | **Only with real data**: legal name, street address, geo, opening hours, phone for each physical shop or pickup point **[owner to confirm]**. Not added. |
| `BlogPosting` | blog post | Done by content workstream |
| `shippingDetails` on Offer | product | Not added: delivery charges depend on pincode rules; add once a single public "standard" rate is agreed **[owner]** |

## 7. Internal linking

- Product → its category (breadcrumb), related products (exists), author/publisher hubs (phase 2), admin `seo.internalLinks` (data exists; render as "Related" links **[UI]**).
- Category → sub-categories (exists), sibling categories, top products; admin related links.
- Home → top categories, exams, same-day, print, used books (exists).
- Footer: link every top category and the main exam pages.
- Blog posts → the exact products and categories they discuss (every post links 3–10 products).
- Keep anchor text descriptive ("BPSC books in Hindi"), never "click here".

## 8. Images

- Images are already WebP on `images.kitabwalah.com` (4 sizes) and served with `next/image` (AVIF/WebP).
- `alt` = product title (+ "cover"); gallery images "… back cover / page sample" **[UI check]**.
- Image sitemap: up to 5 images per product in `/sitemaps/products-1.xml` (done), category tiles in `categories.xml` (done).
- Use `original` or `large` for Merchant feed and OG images (done).
- Old `wp-content/uploads` image URLs disappear at cutover; Google Images traffic for them will drop. Acceptable: product pages are redirected and new image URLs are in the image sitemap.

## 9. Core Web Vitals (targets: LCP < 2.5 s, INP < 200 ms, CLS < 0.1 on 4G mid-range Android)

- ISR for catalogue pages (done); keep `revalidate` ≥ 300 s.
- PDP: hero image `priority` + explicit width/height; fonts self-hosted with `display: swap` (done in layout).
- Keep third-party JS to GA4 (deferred) and Razorpay (checkout only).
- Proxy work per request is one Map lookup (no API calls).
- Measure with Search Console CWV report + PageSpeed Insights on: home, one category, one product, search.

## 10. Migration from WordPress

### 10.1 Redirect map (done: `web/data/wp-redirects.json`, served by `web/proxy.ts`)

Every URL in the Yoast sitemaps was matched to its new URL (method and confidence per entry). Rebuild with `python3 -I data/build-wp-redirects.py --cache /tmp/kw-wp` right before the DNS switch. Results: see the final stats in the build output and in the handover report.

Rules: products 301 to the matched product (exact, truncated, normalised, prefix, fuzzy slug, live under old slug, or old page title vs our search); unmatched products **410**; categories 301 to the same slug (parent/child); WordPress pages 301 per table in the script; tags 410 unless a category has the same name; demo `book-author`, `elementor-hf`, `bookory-breadcrumb` 410; blog posts 301 to `/blog/{slug}`; old sitemap files 301 to `/sitemap.xml`; `/?product=` and `/?s=` handled.

**Blockers before cutover:**
1. **Blog posts are not in our database** (no `/content/posts` API). The 10 WordPress posts (one already ranks for "online book store Muzaffarpur") must be migrated or `/blog/{slug}` will 404. **[backend/content: migrate the 10 posts]**
2. `next.config.ts` redirects run before the proxy: its `/product-tag/:tag → /search?q=` and `/available-city/:city → /shop` rules override the map. `/search` is disallowed in robots, so tag link equity goes nowhere; remove those two rules and let the map decide. **[lead]**
3. Root layout sets `alternates.canonical: "/"` as a default: any future page that forgets its own canonical tells Google it is the home page. Remove the default. **[lead]**
4. The product page should also try `GET /catalog/seo/slug-redirects/product/{slug}` before `notFound()` so admin slug renames 301 (backend ready). Same for categories. **[lead/Browse]**

### 10.2 Cutover checklist

1. 1 week before: freeze slug edits in WordPress; run the redirect builder; spot-check 50 random redirects (`curl -I`).
2. Apply backend SQL (`kw-09dec-seo-fields.sh`), deploy backend, deploy web.
3. Pre-switch crawl of the new site on the Amplify URL (Screaming Frog free ≤ 500 URLs, or `curl` over the redirect list): no 5xx, no redirect chains > 1 hop, canonicals self-referencing.
4. Switch DNS. Keep WordPress reachable on a private hostname for 90 days (reference only, `noindex`, password protected) **[owner]**.
5. Search Console: submit `/sitemap.xml`; do NOT use the Change of Address tool (same domain). Inspect 20 key URLs.
6. Keep the old WordPress sitemap URLs redirecting to `/sitemap.xml` (done in proxy).
7. Monitor daily for 2 weeks, weekly to 90 days (§12).

## 11. Hindi pages / hreflang decision

Decision: **no separate Hindi site or hreflang now.** Reasons: the catalogue content is already bilingual in the same page (Hindi and English titles), we have no translated UI copy, and duplicate thin Hindi pages would split signals. Instead: Hindi/Hinglish keywords in admin SEO fields and real Hindi copy on the main exam/board landing pages. Revisit when there is a translated UI (`/hi/...` with `hreflang="hi-IN"` + `en-IN` + `x-default`).

## 12. Google Merchant Center, Search Console, Bing

Merchant Center (free listings):
- Feed: `https://kitabwalah.com/feeds/google-merchant.xml` (hourly). Now with ISBN-13 as `gtin`, `brand` = publisher (only when set), `condition` new/used, up to 10 `additional_image_link`, numeric `google_product_category` (784 Books / 922 Office Supplies), `product_type` = category path, `identifier_exists=no` only when no GTIN and no brand; noindex products excluded.
- Owner: verify and claim `kitabwalah.com`, add the feed as a scheduled fetch (daily), set up **shipping** and **returns** in Merchant Center to match real policy **[owner: shipping rates by region; return window is 7 days per product data]**, enable free listings. Fix disapprovals (images with text overlays, price mismatch).

Search Console:
- Domain property `kitabwalah.com` via DNS TXT (Cloudflare/registrar) **[owner]**. Submit `/sitemap.xml`. Add the site in Bing Webmaster Tools (import from Search Console) and submit the same sitemap; Bing Merchant accepts the Google feed.
- Weekly checks: Pages report (404/410 counts falling, "Crawled, not indexed"), Sitemaps (indexed vs submitted), Merchant listings + Product snippets reports, CWV, Manual actions.

Google Business Profile: one per real shop/pickup location with exact address and hours **[owner to confirm locations]**; link to the city page.

## 13. Monitoring after launch

| Metric | Tool | Alert when |
|---|---|---|
| Clicks/impressions for top 200 old URLs | Search Console (compare 28 days pre/post) | > 20% drop on a page group |
| 404s on old URLs | Amplify access logs / Search Console Pages | any old URL 404 that is not in the map: add it |
| 410 count | Search Console | expected; falls off over 4–8 weeks |
| Index coverage | Sitemaps report | indexed < 80% of submitted after 6 weeks |
| Merchant item disapprovals | Merchant Center | > 5% |
| CWV | Search Console | any "poor" URL group |

## 14. What was implemented (2026-12-09)

Backend `feat/seo` (worktree `backend-seo`): `categories.meta_title/meta_description/seo`, `slug_redirects` + trigger, public `seo`/`isbn13` on product and category detail, `GET /catalog/seo/products|categories|slug-redirects/:type/:slug`, admin `GET/PUT /admin/categories/:id/seo`. SQL `docs/sql/2026-12-09-seo-fields.sql`, CloudShell `scripts/deploy/kw-09dec-seo-fields.sh`.

Admin `feat/seo-fields`: category SEO editor (Globe button per category).

Web: `lib/seo.ts` (overrides, templates, Product/Book/Offer/Review/FAQ JSON-LD), `components/seo/feed.ts|sitemaps.ts|sitemapXml.ts`, `app/sitemap.xml` (index) + `app/sitemaps/[name]` (pages, categories, products-n with images, stores; replaces `app/sitemap.ts`), `app/robots.ts`, `app/feeds/google-merchant.xml`, `proxy.ts`, `data/wp-redirects.json`, `data/build-wp-redirects.py`, `generateMetadata` in product and category pages.

Still needs UI (Browse workstream): render category `seo.h1`, `seo.bottomContent` (sanitised), `seo.faqs` + `faqLd`, product `seo.internalLinks`; slug-redirect fallback in product/category pages; landing pages in §4; used-books detail pages in the sitemap once there is a public list endpoint.

## 15. 90-day roadmap

| When | Work |
|---|---|
| Week 0 (before DNS) | Run SQL script, deploy backend + web; fix blockers §10.1 (blog migration, next.config tag rule, layout canonical, slug-redirect fallback); rebuild redirect map; Search Console + Bing + Merchant verification |
| Week 1 | DNS switch, submit sitemap + feed, daily 404 review, add missed URLs to the map |
| Weeks 2–3 | Admin data: NCERT Class 1–12 and Bihar Board/CBSE/ICSE class sub-categories; publish exam pages (BPSC, BPSC TRE, BSSC, Bihar Police, SSC, Railway, CTET, JEE, NEET) with collections |
| Weeks 3–5 | Category SEO copy + real FAQs for the top 15 categories/exams (owner writes or approves); product meta titles for the top 200 sellers (edition + year + medium) |
| Weeks 4–6 | Render category copy/FAQ/H1 + related links (UI); author and publisher pages (backend + UI) for the top 30 authors/publishers |
| Weeks 6–8 | Blog: 8 guides that match exam/school intent ("BPSC 72nd booklist Hindi medium", "Bihar Board class 10 books list 2027", "NCERT class 10 set: what's inside", "best books for Bihar Police constable") each linking to products; Google Business Profile(s) |
| Weeks 8–10 | City pages for Muzaffarpur and Patna with real same-day facts; `sameAs` + `contactPoint` in Organization; review collection drive after delivery (real reviews only) |
| Weeks 10–13 | Review Search Console queries: create pages for rising queries, improve titles with low CTR, prune or merge thin categories; decide on Hindi UI |

Sources consulted: Yoast sitemaps of kitabwalah.com; api.kitabwalah.com; web searches (Flipkart NCERT listings, PW Store BPSC/Bihar Board collections, Adda247, Testbook BPSC book list, Sapna Online homepage structure, IndiaMART Patna listings).
