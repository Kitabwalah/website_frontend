# Kitabwalah for Business: shared contract (web, backend, admin)

Owner's goal: one strong "Kitabwalah for Business" section. Schools, companies, sellers, resellers and advertisers raise requests; every request reaches the admin and the team by email; the admin turns a request into a quote, sends it by email and WhatsApp with a quote code, and the customer can open and accept it on the website. Every contact is usable for email marketing (with consent).

Who it serves:
- **Schools: end-to-end solutions.** Uniforms (blazer, tie, belt, shirt, trousers/skirt, socks, sweater, badge, ID card and lanyard), school books and notebooks (custom printed), stationery kits, bags, diaries/almanacs, report cards and printing, trophies/medals, sports kits, furniture, smart-class/IT, school ERP, school website, admission forms. The list is **admin-managed data** (catalog), not hard-coded copy.
- **Enterprises / bulk (B2B):** corporate gifting, bulk books and stationery, printing, office supplies, customised merchandise.
- **Sellers / vendors:** register as a seller on the vendor portal (existing vendor registration), resellers via the existing reseller hub (`/sell`).
- **Advertisers:** ads on the website and app (home ad slots, sponsored products, brand tiles).

## Backend API (NestJS; all responses use the usual `{ success, data }` envelope)

### Catalog (public read, admin write)
- `GET /business/catalog` → `{ segments: [{ slug: 'school'|'enterprise'|..., name, description, imageUrl, categories: [{ id, slug, name, description, imageUrl, items: [{ id, name, unit, imageUrl, minQuantity? }] }] }] }`
- Admin: `GET/POST/PATCH/DELETE /admin/business/catalog/...` for segments, categories, items (image via the existing upload API).
- Seed (SQL in the deploy script, owner-run): the school and enterprise lists above, all editable.

### Requests (leads)
- `POST /business/requests` (public, optional Bearer, throttled, honeypot field `website` must be empty):
  `{ segment: 'school'|'enterprise'|'advertise'|'seller'|'reseller'|'other', organization, contactName, phone, email?, city?, pincode?, message?, marketingOptIn: boolean, source?: string, items: [{ catalogItemId?: number, name: string, quantity?: number, notes?: string }] }`
  → `{ requestNumber: 'KWB-YYYY-MM-SERIAL', id }`
  Side effects: email to the team list (`B2B_NOTIFY_EMAILS`, comma-separated, **no default in code**) with the full request and an admin link; acknowledgement email to the customer if an email was given; optional WhatsApp acknowledgement only via an approved template.
- Admin: `GET /admin/business/requests?status&segment&q&page`, `GET /admin/business/requests/:id`, `PATCH /admin/business/requests/:id` `{ status: 'new'|'contacted'|'quoted'|'won'|'lost', assignee?, internalNotes? }`.

### Quotes
- `POST /admin/business/requests/:id/quotes` → creates a draft prefilled from the request items: `{ lines: [{ name, description?, quantity, unit?, unitPrice, gstRate }], discount?, deliveryCharge?, validUntil, notes?, terms? }`
- `PATCH /admin/business/quotes/:id`, `GET /admin/business/quotes/:id`, `GET /admin/business/quotes/:id/pdf` (pdfkit, GST-inclusive/exclusive shown clearly).
- `POST /admin/business/quotes/:id/send` `{ channels: ('email'|'whatsapp')[] }` → emails the PDF + link; WhatsApp sends the quote code + link (approved template or the existing WhatsApp provider; record failures). Quote code: `KWQ-YYYY-MM-SERIAL`; the public link carries an unguessable token.
- Public: `GET /business/quotes/:code?t=<token>` → quote view (no internal notes); `POST /business/quotes/:code/accept?t=<token>` `{ name, note? }` → status `accepted`, team emailed.

### Marketing contacts
- Every request and newsletter signup upserts a contact `{ email?, phone?, name, organization, segment, source, marketingOptIn, optInAt, lastRequestAt }`.
- Admin: `GET /admin/business/contacts?optIn=true&segment&q` + `GET /admin/business/contacts/export.csv` (opt-in only by default) + unsubscribe link handling `GET /business/unsubscribe?t=`.

## Website routes (Next.js, design v3)
- `/business`: Kitabwalah for Business landing (hero with art; segments: Schools, Enterprises, Sellers, Advertisers; how it works; catalog teaser; request CTA).
- `/business/schools`: school solutions catalog from `GET /business/catalog` (category grid with art; pick items + quantities into a request basket; submit).
- `/business/enterprise`: bulk/corporate catalog + request.
- `/business/sell`: become a seller (vendor portal registration link) and reseller hub (`/sell`).
- `/business/advertise`: ad placements explained + request.
- `/business/request`: the request form (prefilled from the basket) → success with request number.
- `/business/quote/[code]`: public quote view with accept.
- Old `/enterprise` and `/advertise` redirect into `/business/...`; header/footer get a "For business" entry.

## Admin portal
- "Business" area: Requests (list, filters, detail with items, status, notes, timeline), Quote builder (prefilled lines, prices, GST, totals, PDF preview, send by email/WhatsApp, status), Catalog manager, Contacts (opt-in list, export CSV).
