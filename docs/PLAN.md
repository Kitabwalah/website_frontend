# Kitabwalah web: build plan

The website is one more client of the existing NestJS backend (`api.kitabwalah.com`), like the app, admin and vendor portals. Same database, same products, same accounts. Everything the app does must work here, plus the WordPress-only features.

## Architecture
- Next.js 16 App Router, React 19, Tailwind 4, TypeScript. Hosted on AWS Amplify (SSR / WEB_COMPUTE).
- Catalogue pages are server-rendered with ISR (`revalidate`) for SEO, using `lib/catalog.ts` and `lib/api.ts` on the server.
- Signed-in calls go from the browser straight to the API with the Bearer token (`lib/auth.ts`). The backend's per-IP throttling therefore sees real client IPs. The backend CORS_ORIGINS env must include the website origins (ops task).
- Client state: zustand (`lib/auth.ts`, `lib/cart.ts`, `lib/location.ts`); server state in client components: @tanstack/react-query.
- **Read before coding:** `docs/DESIGN_BRIEF.md`, `node_modules/next/dist/docs/` for Next 16 APIs (this Next version may differ from your training data), and the app's own API modules in `../app/frontend/src/api/*.ts` + `../app/frontend/src/usedbooks/` which are the verified contract for every endpoint. Backend reference: `../backend/docs/API_ENDPOINTS.md` and the DTOs in `../backend/src/**/dto`.

## URL map (keeps WordPress URLs so SEO carries over)
| URL | Page |
|---|---|
| `/` | Home |
| `/shop` | All products (filters, sort, pagination) |
| `/product-category/[...slug]` | Category listing (last segment is our slug; WP used parent/child) |
| `/product/[slug]` | Product detail |
| `/search?q=` | Search results |
| `/exams/[slug]` | Exam page |
| `/store/[slug]`, `/stores` | Vendor store pages and list |
| `/cart`, `/checkout`, `/order/[id]/success` | Commerce |
| `/account/*` | Profile, orders, order detail + tracking + invoice, returns, refunds, wishlist, wallet, coupons, gift cards, addresses, reviews, referrals, notifications |
| `/track-order` | Track an order |
| `/print`, `/print/orders` | Print store |
| `/used-books`, `/used-books/sell` | Used books buy, sell, donate |
| `/book-request` | Request a book |
| `/same-day` | Same-day products grouped by real categories |
| `/gift-cards` | Buy gift cards |
| `/support`, `/support/[id]` | Tickets and issue reports |
| `/sell`, `/enterprise`, `/advertise` | Become a seller (reseller), bulk orders lead, advertise lead |
| `/certificate-verification` | Intern certificate lookup |
| `/pages/[slug]`, `/faq`, `/contact`, `/blog`, `/blog/[slug]` | Content |
| `/sitemap.xml`, `/robots.txt`, `/feeds/google-merchant.xml` | SEO + Google Merchant Center free listings |

## Workstreams and file ownership
Each workstream owns its folders. Do not edit files owned by another workstream; if you need a change there, note it in your final report. Shared foundation files (`lib/api.ts`, `lib/types.ts`, `lib/format.ts`, `components/ui/*`) may get small additive changes only (new exports), never breaking ones.

| Workstream | Owns |
|---|---|
| **A. Browse + SEO** | `app/page.tsx`, `app/shop`, `app/product-category`, `app/product`, `app/search`, `app/exams`, `app/store*`, `app/same-day`, `app/sitemap*`, `app/robots.ts`, `app/feeds`, `app/not-found.tsx`, `components/home/*`, `components/listing/*`, `components/pdp/*`, `components/layout/SearchBox.tsx`, `components/seo/*`, `lib/seo.ts` |
| **B. Commerce + account** | `app/cart`, `app/checkout`, `app/order`, `app/account`, `app/track-order`, `app/gift-cards`, `lib/cart.ts`, `components/cart/*`, `components/checkout/*`, `components/account/*`, `components/layout/LocationPicker.tsx`, `components/auth/*`, `lib/payments.ts` |
| **C. App services + content** | `app/print`, `app/used-books`, `app/book-request`, `app/support`, `app/sell`, `app/enterprise`, `app/advertise`, `app/pages`, `app/faq`, `app/contact`, `app/blog`, `app/certificate-verification`, `components/services/*`, `components/content/*`, `components/assistant/*` (chat assistant), `components/social-proof/*`, `components/layout/NewsletterForm.tsx`, `components/layout/MobileNav.tsx` |
| **D. Backend + admin** | `../backend` (branch `feat/website-support`, never push, never touch main), `../admin/frontend` (branch `feat/certificates`, never push) |

## Phases
1. Foundation (done): tokens, fonts, API client, auth/session, header, footer, product card, login modal.
2. Browse + SEO (A), Commerce (B), Services + content (C), Backend + admin (D) in parallel.
3. Integration: wire C's assistant and social proof into the layout, CORS + env, Amplify config.
4. QA: build, lint, anti-slop linter, screenshots at 1440 and 390 for every page, Lighthouse.

## Security
- Honeypot (`<Honeypot/>` + `isBotSubmission()`) on every public form. Cloudflare Turnstile when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set.
- Strict security headers and CSP in `next.config.ts`. No `dangerouslySetInnerHTML` except for catalogue HTML passed through `lib/sanitize.ts`.
- The backend already throttles auth and writes; never add client-only checks as the only protection.
