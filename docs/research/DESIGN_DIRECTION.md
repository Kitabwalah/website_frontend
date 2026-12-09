# Kitabwalah web: design direction v3 (Apple / iOS)

Research date: 2026-12-09. Status: proposal for the owner. When the owner approves it, it replaces `docs/DESIGN_BRIEF.md` v2 (dark header, warm paper, 2px corners, no depth).

What the owner asked for: the site should look and feel like Apple: clean, premium, iOS-style controls, motion that reacts to scroll and touch, colourful but disciplined. It should stay on the app's brand (yellow `#FED11C` and the app's palette). The current site reads as "colourless and cheap", most of all the four service cards and the print page.

Fonts are chosen by another agent. This document names type **roles and sizes** only.

Evidence lives in `/private/tmp/claude-501/s/713582248417/scratchpad/r1/` (screenshots `kw-*.png`, `apple-*.png`, `blinkit.png`, `te.png`, `aesop.png`, `nothing.png`; VP0 manifests in `vp0/`; Apple CSS in `applecss/all.css`; HIG text in `hig/`). The scratchpad is temporary.

---

## 0. Contents

1. Critique of the current site
2. What we take from each reference
3. Design principles
4. Where we break the anti-slop rulebook, and where we keep it
5. Colour system
6. Radius, depth and materials
7. Type roles and scale
8. Spacing, grid and breakpoints
9. Icons
10. Component specs
11. Motion spec
12. Libraries
13. Page layouts
14. VP0 and 21st.dev references
15. Tokens to paste (`globals.css`, `motion.ts`)
16. Build order and checks
17. Open items for the owner

---

## 1. Critique of the current site (screenshots 2026-12-09, localhost:3917)

### 1.1 Across the site
| Problem | Where you see it | Why it reads cheap |
|---|---|---|
| Everything sits in the same 1px-bordered, 2px-cornered box, inside another bordered box. | Home sections, product cards inside section cards, filter rail, PDP panels | There is only one surface level, so there is no hierarchy. It looks like a spreadsheet, not a shop. |
| Warm paper `#F3F1EB` page, `#FBFAF6` cards and beige `#EEEBE2` image plates | Every page | Beige plates under colourful book covers make them look dusty. Paper on paper has almost no contrast, so the page looks grey and flat. This is the "colourless" complaint. |
| Brand yellow shows up only on the cart button, "Shop now" and "Log in". | Header, print page | The app's main colour is missing from the experience, so the site doesn't read as Kitabwalah. |
| No depth or motion at all | Whole site | Nothing reacts to hover, scroll or adding to cart. Apple and Blinkit both give feedback on every tap. |
| The category strip is clipped at 1440. | Header strip ends in "Used boc" | A visible bug at the most common desktop width. |
| The dark `#16181D` header band | All pages | A heavy black band on a beige page is the opposite of Apple's light, translucent bar. The app's shopping headers are yellow, not black. |

### 1.2 Service strip (Print store, Used books, Same-day, Request a book)
- It is one 68px-tall ruled strip: a 20px grey outline icon, a 14px title and a 13px grey line, on off-white with hairlines (`components/home/Shortcuts.tsx`).
- No colour, no imagery, no hover state except an underline. It reads as a table footer, not as four services.
- On mobile it becomes a 2x2 table with clipped text ("Request a boo"), and the subtitle is hidden.
- The app already has illustrations for these services that the web doesn't use: `PrintHeroSvg`, `PrintMachineSvg`, `PrintNotesSvg`, `PrintCarSvg`, `DonateBooksSvg`, `GreenScooterIconSvg`, plus `images/print-machine-pattern.webp` (all under `app/frontend/src/assets/`).

### 1.3 Print page
- A 32px title, then three stacked bordered boxes in an 840px column: pincode, "Log in to print", "How printing works". The right column holds one box, "Price: Upload a document to see the price".
- About 850px of empty beige between the content and the footer at 1440.
- The disabled grey "Check" button looks broken, not disabled.
- The steps use 20px yellow squares holding a number. That is the only colour on the page apart from the "Log in" button.
- There is no picture of the service: no paper, no upload target, no idea of the output. The page asks you to log in before it shows anything you'd want.

### 1.4 Home
- The hero is two banners side by side, with a hard black square arrow button overlapping the right banner.
- "Shop by category" photos sit on squares with 2px corners. The labels are fine, but the plates are inconsistent pastel photos with no shared treatment.
- The rails are good marketplace density. Each card is bordered inside a bordered section, the ADD button is a green outline (good, keep it), and the price row is cramped (₹ price, struck MRP and % off squeezed into 130px).

### 1.5 Category page
- The filters are 2px-boxed chips in a bordered rail, and sort is a row of plain text tabs. Both work but look like a form, not a control.
- The dark sub-category block next to the banner is a heavy black slab.
- The grid density is right (5 columns at 1440); keep it.

### 1.6 Product page
- The gallery isn't sticky, so the left column is empty from about y=720 to y=1240 while you read the description.
- The details table has a beige key column. ADD (green) and Buy now (yellow) are two different action colours side by side.

### 1.7 Used books
- Every card shows the same navy "Like new" tag, so the grade carries no colour meaning.
- The condition and price filters are tiny 2px boxes. The density is good.

### 1.8 Narrow widths
- At 390px headless Chrome clamps the layout width to about 500px, so `kw-*-390.png` are cropped on the right. The header search and rails look cut off. Confirm on a real phone before you treat that as a bug.
- The mobile tab bar (Home, Categories, Print, Used books) exists; keep it.

---

## 2. What we take from each reference

| Reference | Seen | Take | Leave |
|---|---|---|---|
| apple.com/in/store | Screenshot, CSS pulled | Light grey page `#F5F5F7` with white cards. Large 28px-radius "ccard" posters on tinted grounds in horizontal rails with peeking next card. Hover: `scale3d(1.01)` + shadow `2px 4px 12px #00000014` → `2px 4px 16px #00000029`, `.3s cubic-bezier(0,0,.5,1)`. Round 36px paddle buttons under rails. A product nav row of cut-out images with 14px labels. Coloured heading phrase + grey continuation ("The latest. Wonderful and colourful choices."). | SF Pro (licence covers Apple platforms only). Uppercase micro-labels ("NEW", "FREE ENGRAVING"): they conflict with the eyebrow ban, see §4. |
| apple.com/in/iphone | Screenshot | Huge large title (80px), product nav strip, one giant rounded stage card (radius about 28) with the product, two CTAs (filled pill + text link "Buy >"). Colour dots under each product. | Video-scale hero for every page: only the home hero earns it. |
| apple.com/in/shop/bag | Screenshot | Empty state: 48px title "Your bag is empty.", one line, two equal 56px buttons (filled + outline), radius 12. Hairline-ruled help row. | Blue as action colour (ours is yellow). |
| Apple product configurator (/shop/buy-iphone redirected to "Shop iPhone"; pattern from memory of the configurator) | Partial | Step-by-step option cards: each choice is a 2-line card (title + price delta) with a 2px selected ring, and a sticky summary that updates live. Used for **Print options**. | |
| Apple HIG (materials, sheets, segmented controls, tab bars, motion, toggles, steppers) | Text pulled | Materials: Liquid Glass only for the *functional layer* (bars, tab bars), never in content. Use material sparingly; respect Reduce Transparency. Sheets: one at a time; Cancel/Done/Back roles; for long flows use full screen. Segmented: equal-width segments, a single choice, about 5 segments max on iPhone. Tab bars: navigation not actions; never hide them. Motion: purposeful, brief, cancellable; avoid motion on very frequent interactions; make it optional. | |
| Blinkit web | Screenshot | 4-up coloured service posters right under the hero ("Get printouts delivered" is a deep blue tile with a printer photo and an "Order Now" button). 10-column category grid of product cut-outs on tinted plates. ADD outline green → stepper. Dense rails with small meta row. | Its fonts, its green brand and its location modal blocking the page. |
| Zepto web | Did not render (bot wall) | | |
| Teenage Engineering store | Screenshot | Product on `#F4F4F4` plates with no borders, a 2-line name + price under it, a "+" quick add at the right of the name row, one black pill badge ("launch offer"). Big type, no boxes. | Its extreme minimalism (too sparse for a marketplace). |
| Aesop | Screenshot (US error page + modal) | Restraint: one muted ground per section, full-width dark "Add to cart" bars, generous 32px gutters. | Its square dark buttons. |
| Nothing | Screenshot (cookie modal) | A floating, inset header capsule that sits over the hero: our desktop header on scroll borrows the idea of an inset bar. | Dot-matrix type, grey-on-grey. |
| Allbirds, Glossier | Captured, not studied in depth | Full-bleed photography and soft tints per collection. | |
| Amazon.in / Flipkart (from brief v2) | Earlier screenshots | Density, % off, rating chip, buy box. Keep these marketplace conventions. | |
| The Kitabwalah app (`app/frontend/DESIGN.md`) | Read | Yellow family, white cards radius 16 on `#F4F6FB`, sheets with top radius 24, ADD bounce + fly-to-cart, View-cart pill, yellow header tinted from the banner, Lottie tick. This is the brand source; the web must feel like the same product. | |

---

## 3. Design principles

1. **Two surface levels, clearly stepped.** The page is a cool light grey `#F4F6FB` (the app's `pageGrey`). Content sits on white cards (`#FFFFFF`, radius 16 to 28) with no outline. Hairlines only *inside* a card (between list rows). Never a bordered box inside a bordered box.
2. **Colour comes from content and service hues, not from chrome.** Chrome (header, tab bar, page) is neutral. Colour lives in posters, service tiles, category plates and status chips. Each service owns one hue family taken from the app palette (§5.4).
3. **One action colour per view: yellow with dark text.** Primary buttons, cart, the selected tab. ADD on product cards stays marketplace green (kept from v2). "Buy now" is ink, not a second yellow.
4. **Depth means something.** Flat at rest for content. Shadow only for things that float (sheets, popovers, sticky bars, toasts, the cart pill) and for poster/service hover. Translucent material only on the functional layer (header, tab bar, sticky bars, controls over images).
5. **Every tap answers.** Press scale, ADD → stepper morph, badge bump, number roll, sheet springs. Durations 100–400ms; nothing makes the user wait.
6. **Scroll does work, it doesn't decorate.** Scroll-linked motion is reserved for one authored moment per page (§11.4) plus functional effects (header condense, large-title collapse, sticky buy bar). No fade-up on every section.
7. **iOS control vocabulary on the web.** Segmented controls, grouped inset lists, sheets with grabbers, steppers, toggles, large titles, a capsule tab bar. Same names and behaviours as iOS so app users feel at home.
8. **Real facts only.** No invented counts, delivery times, reviews or prices. Any copy placeholder is written `[like this]` for the owner.

---

## 4. Where we break the anti-slop rulebook, and where we keep it

The owner's explicit Apple/iOS request takes priority over `client-30.md` and `claude-tells.md` for the items below. Every exception is scoped; outside its scope the rule still applies. Mark each exception in code with a `slop-ok[<rule>]: <reason>` comment so the linter passes knowingly.

| Rule (source) | Decision | Scope of the exception | Stays banned |
|---|---|---|---|
| #19 Soft radius, 0–2px (client-30; claude-tells §4) | **Break.** iOS and the app both use 10–28px. | The radius scale in §6.1 only. Concentric: inner radius = outer radius − padding. | Random radii; full pills on cards; radius above 28 except capsules (buttons, chips, tab bar, toasts). |
| #5 Drop shadows | **Break, narrowly.** | The 4 elevation recipes in §6.2: floating layers, poster/service hover, the segmented thumb, the toggle knob. | Shadows on product cards at rest, on section cards, on text; coloured glows (except the app's yellow CTA glow on one primary button per page, §6.2 e3). |
| #8 Liquid glass, backdrop blur | **Break, narrowly** (HIG: material for the functional layer only). | The header bar, mobile tab bar, sticky bottom bars, the toast, round controls over imagery (wishlist heart, carousel paddles over posters). All with an opaque fallback under `prefers-reduced-transparency: reduce` and without `backdrop-filter` support. | Glass cards, glass panels in content, glass on the hero text, frosted dropzones. |
| #3 Pure white background | **Break.** iOS grouped style is white cards on grey. | Cards, sheets, inputs on grey (`#FFFFFF`). The page is never white. | A white page ground. |
| #1 Gradients | **Break, only for named effects.** | (a) The home top wash: the app's cart header wash `#FFF3B0 → #FFFBEA → page`, behind the header and hero only. (b) Image scrims under text on posters. (c) The "Read more" fade on the PDP description. (d) Skeletons use opacity, never shimmer. | Gradient buttons, gradient text, mesh/orb backgrounds, gradient service tiles (tiles are flat tints). |
| #2 lucide icons | **Keep.** | Draw our own SF-Symbols-like set (§9). The VP0 sources use lucide; don't copy that part. | lucide, heroicons, sparkle icons. |
| #28 Generic hover | **Adjust.** | Apple's exact card hover (scale 1.01 + shadow) on posters and service tiles; image zoom 1.03 on product plates; press scale 0.97 on buttons. | Lift above 2px, scale above 1.03, tilt/3D, glow. |
| #25 Animated arrows | **Keep.** | Chevrons never nudge. | |
| #21 Skeletons (add) | **Keep.** Layout-matched, breathing opacity. | | Shimmer. |
| Eyebrow labels (claude-tells §1) | **Keep the ban.** Apple's uppercase "NEW" micro-labels are not copied. | A label only when it is data: "New" (if the API flags it), "Like new" (grade), "Bestseller" (if it is a real rank). Sentence case, 12px semibold, coloured text, no dot separators. | Uppercase tracked eyebrows, section-name labels, step counters like "01 / 03". |
| Two-fragment headings (claude-tells §3) | **Allow one pattern**, Apple's "Title. Qualifier." | Only where the grey qualifier is data from the API (e.g. "School Books. Bihar Board, CBSE, ICSE"). Never written slogans. | Slogan pairs ("Short menu. Long list."). |
| One authored moment per page (claude-tells §4) | **Keep.** | §11.4 names it per page. Functional motion (header, sheets, steppers) doesn't count. | |
| #6 Three feature cards in a row | **Keep.** The four service tiles are four distinct services with imagery, not a features row; "How printing works" stays a ruled list. | | Icon + heading + paragraph card trios. |
| #20 Purple; #29 Neon | **Keep.** No violet in the tint palette. `#FED11C` keeps its existing `slop-ok[neon-hex]` note. | | |

---

## 5. Colour system

All values come from the app palette (`app/frontend/DESIGN.md` §4) unless marked "derived" (a tint or shade of an app colour, computed for contrast). Use semantic tokens only; never raw Tailwind palette classes.

### 5.1 Grounds and surfaces
| Token | Hex | Source | Use |
|---|---|---|---|
| `page` | `#F4F6FB` | app `pageGrey` | Page ground on every route. |
| `surface` | `#FFFFFF` | app `backgroundLight` | Cards, sheets, inputs on the page, popovers. |
| `surface-2` | `#F8FAFC` | app subtle surface | Image plates for product covers, read-only fields, zebra rows. |
| `surface-3` | `#F1F5F9` | app muted surface | Search field fill, secondary button fill, segmented track, chip at rest, skeleton blocks. |
| `wash-1` / `wash-2` | `#FFF3B0` / `#FFFBEA` | app cart header wash | Home top wash only (§4). |
| `scrim` | `rgba(15, 23, 42, 0.40)` | derived from `#0F172A` | Behind sheets and dialogs. |
| `material-bar` | `rgba(255, 255, 255, 0.78)` + `backdrop-filter: saturate(180%) blur(20px)` | Apple globalnav values | Header, tab bar, sticky bars. Fallback `#FFFFFF`. |
| `material-dark` | `rgba(28, 28, 30, 0.88)` + `blur(20px)` | iOS dark material | Toast capsule. Fallback `#1C1C1E`. |
| `material-control` | `rgba(255, 255, 255, 0.72)` + `blur(12px)` | derived | Round buttons over imagery (heart, paddles on posters). |

### 5.2 Ink and lines
| Token | Hex | Contrast on `#FFFFFF` / on `#F4F6FB` | Use |
|---|---|---|---|
| `ink` | `#1A1A1A` | 17.4 / 16.0 | Titles, prices, body. |
| `ink-2` | `#475569` | 7.6 / 7.0 | Secondary body, meta that must be read. |
| `ink-3` | `#64748B` | 4.8 / 4.4 | Captions, struck MRP. On `page` use it only at 14px semibold or larger, else use `ink-2`. |
| `ink-4` | `#94A3B8` | 2.6 | Placeholders, disabled glyphs, chevrons. Never for information. |
| `line` | `#E2E8F0` | | Input borders, card-internal dividers. |
| `line-soft` | `#F1F5F9` | | List row separators inside grouped cards (inset 16px or 60px past an icon tile). |
| `line-strong` | `#CBD5E1` | | Unchecked radio/checkbox, grabber, dashed bill divider. |
| `link` | `#2563EB` | 5.2 | Text links ("See all", "My print orders", policy links). The app's link colour. |

### 5.3 Brand and action
| Token | Hex | Source | Use |
|---|---|---|---|
| `brand` | `#FED11C` | app brand yellow | Primary button fill, cart button, selected tab capsule, active progress, focus-ring fill on yellow controls. |
| `brand-hover` | `#F2C100` | app popup primary | Hover on primary. |
| `brand-press` | `#E0AE00` | app View-cart pill edge | Pressed primary; 1px inner edge on the cart pill. |
| `brand-focus` | `#EAB308` | app focus | 2px focus ring on inputs and search. |
| `brand-tint` | `#FFF3C4` | derived (brand at 25% on white) | Selected chip ground, selected option card ground, tab capsule. |
| `brand-tint-2` | `#FFF9EE` | app yellow50 | Highlight rows (free item, applied coupon). |
| `brand-ink` | `#1A1A1A` | | Text and icons on yellow. Never white on yellow. |
| `brand-disabled` | `rgba(254, 209, 28, 0.52)` | app AppButton disabled | Disabled primary (text stays `#1A1A1A` at 60%). |
| `accent-buy` | `#1A1A1A` | | The "Buy now" button (ink fill, white text). |

### 5.4 Service hues (the fix for "colourless")
Each service owns one hue family. It is used on that service's home tile, page hero band, illustrations and selected states inside that page. The **action colour on every page is still yellow.**

| Service | Hue source in the app | `tint` (tile/hero ground) | `accent` (icons, illustration fills, selected ring) | `deep` (text on tint, ≥ 4.5:1 on tint) |
|---|---|---|---|---|
| Print store | Upload sheet blue `#0052FF` / `#0066FF`, blue900 `#133C69` | `#EAF1FF` | `#0052FF` | `#133C69` |
| Used books | Profile "library card" browns `#3A2C20` / `#2B2118`, gold `#F5B800` | `#F6EFE6` (derived) | `#F5B800` | `#3A2C20` |
| Same-day delivery | orange `#F79009` / `#F9A63A`; Trending wash `rgb(234,100,48)` | `#FFF1E0` (derived) | `#F79009` | `#9A3F07` (derived) |
| Request a book | ExploreCard new-launch teal `#268F88` | `#E3F3F1` (derived) | `#268F88` | `#14524E` (derived) |

Rules:
- A tile uses **tint + deep + accent** only: no white text on accent fills (accent fails contrast at small sizes).
- At most three hue families per screen (client-30 #4): page neutral + yellow action + one service hue. Home is the exception that shows all four services, each confined to its own tile.

### 5.5 Category plate tints
Category tiles and posters without their own art get a deterministic tint: `tints[categoryId % 8]`. All are app colours or their 50-level steps.

| # | Tint | Source |
|---|---|---|
| 1 | `#FFF3C7` | ExploreCard box `hsl(47,100%,89%)` |
| 2 | `#E7F8F0` | green50 |
| 3 | `#EAF1FF` | derived from `#0052FF` |
| 4 | `#FEECEB` | red50 |
| 5 | `#FFF1E0` | derived orange |
| 6 | `#E3F3F1` | derived teal |
| 7 | `#F6EFE6` | derived brown |
| 8 | `#F1F5F9` | slate |

### 5.6 Status
| Token | Text/icon | Tint | Use |
|---|---|---|---|
| `ok` | `#0D824B` (green700, 4.9:1) | `#E7F8F0` | % off, in stock, savings, ADD outline/text, delivered. `#10A760` (3.0:1) only for fills and icons ≥ 20px, never small text. |
| `ok-fill` | `#0D824B` | | ADD stepper fill (white text 4.9:1). |
| `bad` | `#D92D20` | `#FEECEB` | Errors, remove, out of stock. |
| `warn` | `#B54708` | `#FEF3C7` | Pending, "Change" links, low stock. |
| `info` | `#1D4ED8` | `#EFF6FF` | Informational banners. |
| `star` | `#F5B800` icon, rating chip `#0D824B` fill with white text | | Rating chip (Flipkart style, kept). |
| `sale` | `#D92D20` | `#FEECEB` | Deal timer and "Deal" badge only (the app's `#FF4040` darkened for contrast). |

### 5.7 Used-book grade colours
Grades as the site lists them: Like new, Good, Acceptable, Poor.

| Grade | Badge text | Badge ground |
|---|---|---|
| Like new | `#0D824B` | `#E7F8F0` |
| Good | `#14524E` | `#E3F3F1` |
| Acceptable | `#B54708` | `#FEF3C7` |
| Poor | `#475569` | `#F1F5F9` |

### 5.8 Colour per page
| Page | Ground | Where colour appears |
|---|---|---|
| Home | `page` + yellow wash behind header/hero (0–520px) | Posters (their own art), 4 service tiles (§5.4), category plates (§5.5), deal timer red, green % off. |
| Category | `page` | Category hero poster; sub-category plates in the category's tint; selected chips `brand-tint`. |
| Product | `page`, white buy box | Cover art; green % off pill; yellow Add to cart. |
| Cart / checkout | `page`, white grouped cards | Green savings row; yellow primary; `brand-tint-2` applied coupon row. |
| Print | Print tint `#EAF1FF` hero band (0–320px), then `page` | Blue illustrations and selected option ring `#0052FF`; yellow primary. |
| Used books | Used tint `#F6EFE6` hero band, then `page` | Grade badges (§5.7), gold accents in illustrations. |
| Same-day | Same-day tint `#FFF1E0` hero band | Orange accents. |
| Request a book | Request tint `#E3F3F1` hero band | Teal accents. |

Dark mode: out of scope for v3 (the app is light only).

---

## 6. Radius, depth and materials

### 6.1 Radius scale
| Token | px | Use |
|---|---|---|
| `r-xs` | 6 | Badges, grade tags, the % off pill, the rating chip, keyboard focus outline offset. |
| `r-sm` | 10 | Product image plate, ADD button and stepper, small buttons (h32–36), thumbnails, inputs h40. |
| `r-md` | 12 | Buttons h44–52, inputs h44+, search field, option cards, list-row icon tiles (40px). |
| `r-lg` | 16 | Product cards, grouped inset cards, filter rail, buy box, cart summary, popovers. The app's card radius. |
| `r-xl` | 20 | Service tiles, category plates (120px), print dropzone, PDP gallery stage on mobile. |
| `r-2xl` | 28 | Hero posters, PDP gallery stage on desktop, category hero poster. Apple's `rf-ccard` value. |
| `r-sheet` | 24 (top corners only) | Bottom sheets (app value). Desktop dialogs use `r-2xl`. |
| `r-full` | 999 | Capsules only: chips, toasts, tab bar, segmented on mobile, cart pill, location pill, round icon buttons. |

Concentric rule: a child inset by `p` inside a parent of radius `R` gets `max(R − p, 6)`. Product card `r-lg` 16 with 6px padding gives a 10px plate (`r-sm`). On desktop the padding is 8 (16 − 8 = 8); keep the plate at `r-sm` 10 there too, so the plate looks the same at both sizes.

### 6.2 Elevation (the only shadows allowed)
| Level | CSS | Use |
|---|---|---|
| e0 | none | All content at rest: product cards, grouped cards, category plates. Separation comes from the white-on-grey step. |
| e1 (rest, posters and tiles only) | `0 1px 2px rgba(16,24,40,.04), 2px 4px 12px rgba(0,0,0,.06)` | Hero posters and service tiles at rest (lighter than Apple's `#00000014` because our page is greyer). |
| e1-hover | `2px 4px 16px rgba(0,0,0,.14)` + `transform: scale(1.01)`, transition `transform .3s cubic-bezier(0,0,.5,1), box-shadow .3s cubic-bezier(0,0,.5,1)` | Posters, service tiles, category plates on hover/focus-within (`(hover: hover)` only). Apple values, shadow alpha .16 → .14. |
| e2 (floating) | `0 8px 24px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.06)` | Popovers, search suggestions, cart pill, toasts, sticky bottom bars (upward: `0 -4px 16px rgba(15,23,42,.08)`). |
| e3 (overlay) | `0 -8px 40px rgba(15,23,42,.18)` | Bottom sheets, dialogs. |
| control | `0 3px 8px rgba(0,0,0,.12), 0 3px 1px rgba(0,0,0,.04)` | Segmented thumb, toggle knob, stepper thumb (iOS values). |
| cta-glow | `0 4px 12px rgba(254,209,28,.35)` | One primary button per page (Place order, Pay, Place print order). The app's yellow CTA glow. |

### 6.3 Materials
| Material | Where | Spec | Fallback |
|---|---|---|---|
| Bar | Header (desktop + mobile), tab bar, sticky bottom bars (cart, PDP, print, checkout) | `background: rgba(255,255,255,.78); backdrop-filter: saturate(180%) blur(20px)`; 1px bottom (header) or top (bars) hairline `rgba(15,23,42,.08)` that fades in after 4px of scroll. | `@media (prefers-reduced-transparency: reduce)` and `@supports not (backdrop-filter: blur(1px))` → `#FFFFFF` opaque. |
| Control | Wishlist heart on covers, paddles on posters, close buttons over images | 36px circle, `rgba(255,255,255,.72)` + `blur(12px)`, icon `ink`. | `#FFFFFF` at 100%. |
| Dark capsule | Toast | `rgba(28,28,30,.88)` + `blur(20px)`, text `#FFFFFF`, action `#FED11C`. | `#1C1C1E`. |
| Scrim | Behind sheets | `rgba(15,23,42,.40)`, no blur (blurring the page is heavy on low-end Android). | Same. |

Never: material on product cards, posters, service tiles, the dropzone, filter rail, or any text block.

---

## 7. Type roles and scale

The font agent picks the faces. Two roles: **Display** (titles, prices, buttons, labels) and **Text** (body, meta, Devanagari-capable). Sizes follow the iOS Dynamic Type "Large" scale, stepped up on desktop like apple.com. Letter-spacing values are Apple's SF values; re-tune after the fonts are chosen (tighten only if the chosen display face is loose).

| Role | Face | Mobile size/line | Desktop size/line | Weight | Tracking | Use |
|---|---|---|---|---|---|---|
| Display XL | Display | 40/44 | 64/68 | 700 | -0.015em | Home hero headline (only if a banner has no baked-in text), service page large titles on desktop. |
| Large title | Display | 34/40 | 48/52 | 700 | -0.012em | Page titles: "Cart", "Print documents", category name, "Used books". Collapses to Headline in the bar on scroll (§11.3). |
| Title 1 | Display | 28/34 | 32/38 | 700 | -0.008em | PDP product name, section titles on home ("Bestsellers"). |
| Title 2 | Display | 22/28 | 24/30 | 700 | -0.004em | Service tile titles, card group titles, empty-state titles. |
| Title 3 | Display | 20/25 | 21/26 | 600 | 0 | Sheet titles, buy-box price label, sub-section titles. |
| Headline | Display | 17/22 | 17/22 | 600 | -0.022em | List row titles, button labels (lg), nav bar title. |
| Body | Text | 16/24 | 17/26 | 400 | -0.01em | Descriptions, paragraphs. |
| Callout | Text | 15/20 | 15/22 | 400 | 0 | Form help, service tile subtitle, row subtitles. |
| Subhead | Text | 14/20 | 14/20 | 400/500 | -0.016em | Product card title (2 lines, 500), chips, filter labels. |
| Footnote | Text | 13/18 | 13/18 | 400 | -0.01em | Meta: author, language, delivery line, captions. |
| Caption | Text | 12/16 | 12/16 | 500/600 | 0 | Badges, % off, struck MRP, tab labels (desktop). |
| Caption 2 | Text | 11/13 | 11/13 | 600 | 0.01em | Tab bar labels (mobile), counter badges. |
| Price L | Display | 28/32 | 34/40 | 700 | -0.01em | PDP price. `font-variant-numeric: tabular-nums`. |
| Price M | Display | 17/22 | 18/24 | 700 | 0 | Card price, cart line price. Tabular nums. |

Rules: sentence case everywhere; at most 2 weights per element group; numbers that change (prices, counts, totals) always tabular; ₹ and Devanagari rendered and checked at every size before ship (claude-tells §2). Keep the app's "same text on every phone" policy (DESIGN.md §5.5): one global text component, no per-screen size patches.

---

## 8. Spacing, grid and breakpoints

- Base unit 4. Steps: 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Container: max 1280px content (down from 1320), side gutters 32px ≥1280, 24px 768–1279, 16px < 768 (the app's 16pt gutter).
- Grid: 12 columns, 24px gutters on desktop, 16px on tablet; 4 columns, 12px gutters on mobile.
- Section rhythm: 56px between home sections on desktop, 32px on mobile. 12px between cards in a stack (app value).
- Breakpoints: `sm 480`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`.
- Hit targets: 44×44 minimum (HIG); keep the `.hit-44` utility for visually smaller controls.
- Sticky offsets: header 64 desktop / 56 mobile (+ 44 category strip on desktop when shown). Update `scroll-padding-top` to match.

---

## 9. Icons

SF Symbols are licensed for Apple platforms only and can't ship on a website. Draw a bespoke set in the SF style (the anti-slop ban on stock packs still stands):
- 24px grid, 1.75px stroke ("regular" weight), **round caps and joins** (SF style; overrides the "square caps" note in client-30 #2 for this brand).
- Each glyph has an outline and a filled variant; filled = selected (tab bar, wishlist, selected option).
- Optical sizes: 17px in list rows, 20px in buttons, 24px in tab bar and header, 28px in service tiles' corner badges.
- Colour: `ink` default, `ink-3` inactive, service `accent` inside service pages, `ok` for success.
- Needed set (extend `components/ui/Icon.tsx`): search, pin, chevron-right/left/down, cart (bag), heart, share, close, plus, minus, check, filter, sort, printer, document, upload, book, book-stack, bolt (same-day), scooter, recycle, gift, user, home, grid (categories), wallet, info, lock, trash, camera, star.
- Animated glyphs (SF "symbol effects" on the web): heart fill bounce, cart bump, check draw. See §11.2.

---

## 10. Component specs

Sizes are desktop / mobile where they differ. "Spring" names refer to §11.1.

### 10.1 Header with search
**Desktop (≥1024)**
- Bar 64px tall, full width, `material-bar`, sticky top 0, z 50. Content inside the 1280 container.
- Left: wordmark 28px high. A light-background version of the wordmark is needed: the current `kitabwalah-logo-dark-bg.svg` is for dark grounds (owner is sending the file).
- Location pill: h40, `r-full`, `surface-3` fill, pin icon 20, two lines: "Delivering to" Caption `ink-3`, address Subhead 600 `ink` with chevron-down 12. Opens the address sheet/popover. If no location, "Select location".
- Search field: flex 1, max 640, h44, `r-md`, `surface-3` fill, no border; magnifier 20 `ink-3` at 12px inset; placeholder Callout `ink-3`. Focus: fill `surface`, 2px `brand-focus` ring, suggestions popover (e2, `r-lg`) 8px below, full field width.
- Rotating placeholder: live top-level category names (as the app), crossfade 200ms + 6px rise, hold 3000ms; off with reduced motion and while focused.
- Right: "Log in" text button (Subhead 600), heart icon button 40, cart button h40 `r-full` `brand` fill, cart glyph + "Cart" + count badge (18px circle, `ink` fill, white Caption 2).
- Category strip below: h44, sits *inside* the same material (one continuous bar, 108px total). Items Subhead 500 `ink-2`, 20px apart, active item `ink` 600 with a 2px yellow underline 16px wide centred. Horizontally scrollable with edge fade masks (allowed scrim) and paddles when it overflows. **Fixes the "Used boc" clipping.**
- On scroll down past 120px the category strip slides up under the bar (translateY −44, 240ms ease-standard); on scroll up it returns. The hairline fades in after 4px.

**Mobile (<768)**
- Row 1 (48px): location pill (left, truncates) + account avatar 32.
- Row 2 (52px): search field h44 full width (the app's `SearchBarButton`). It is a button that opens the full-screen search route, like the app (`DESIGN.md` §17.1).
- On scroll, row 1 fades (opacity 1→0 over 0–48px of scroll) and scrolls away; the search stays pinned. Same as the app's header collapse.
- Home only: behind the header, the yellow wash (`wash-1` → `wash-2` → `page`, 0→520px).

### 10.2 Category chips (filter chips and the used-books category row)
- h36 desktop / h34 mobile, `r-full`, padding 0 14px, Subhead 500.
- Rest: `surface` fill on `page`, or `surface-3` fill on white; no border.
- Selected: `brand-tint` fill, `ink` text 600, a 16px check glyph appears (width animates 0→16 with spring.snappy).
- Count suffix (filter chips): Caption `ink-3` ("CBSE 272") from the API.
- Removable active-filter chip: selected style + 16px close glyph; tap removes with a 160ms scale-out.
- Row: horizontal scroll, 8px gap, snap `x proximity`, 16px edge padding on mobile.

### 10.3 Product card
| Part | Desktop (rail card 184 wide; grid card fills its column) | Mobile (2-col grid, about 171 wide at 390) |
|---|---|---|
| Card | `surface`, `r-lg`, padding 8, e0, no border | padding 6 |
| Image plate | aspect 4:5, `surface-2`, `r-sm`, cover image `object-fit: contain`, 8px inner padding | same |
| Heart | 32px `material-control` circle, top-right inset 6; filled red `#D92D20` when saved | same |
| Badge | top-left inset 6: grade (used books, §5.7) or "Deal" (`sale`), Caption 600, `r-xs`, h20 | same |
| Title | Subhead 500, 2 lines clamp, `ink`, margin-top 8 | same |
| Meta | Footnote `ink-3`, 1 line: author or language, from the API | hidden if empty |
| Rating | rating chip: h20, `r-xs`, `ok` fill, white Caption 600 "4.9 ★" + `(8)` Caption `ink-3`; only when reviews exist | same |
| Price row | Price M `ink`; below it struck MRP Caption `ink-3` + "17% off" Caption 600 `ok`. Price on its own line fixes the cramped row. | same |
| ADD | right-aligned on the price row: 72×32, `r-sm`, 1px `ok` border, `ok-tint` `#F3FBF6` fill, "ADD" Caption 700 `ok`, letter-spacing 0.02em | 64×32 |
| Stepper (after ADD) | same 72×32 box, `ok-fill`, white "−  n  +", glyphs 16 | 64×32 |
| Hover | image scales 1.03 (300ms ease-apple-out) inside the plate; title underline; no card shadow | none |
| Press | card scale 0.98 on pointer down (spring.press) | same |

Out of stock: plate at 60% opacity, ADD replaced by "Notify me" text button (only if the backend supports it; otherwise "Out of stock" Caption `bad`).

### 10.4 Service tiles (Print store, Used books, Same-day, Request a book)
Four separate tiles, each a small poster in its own hue (§5.4). Copy stays as now (it's real): "Upload a PDF, get prints delivered", "Buy, sell or donate", "Where your pincode allows", "Tell us what you cannot find".

| Part | Desktop (4 columns, about 302×208 at 1280) | Mobile (2×2, about 171×168) |
|---|---|---|
| Tile | `tint` fill, `r-xl`, e1 at rest, e1-hover, padding 20, overflow hidden, whole tile is the link | padding 14 |
| Title | Title 2, `deep`, top-left | Headline 17/22 600 |
| Subtitle | Callout, `deep` at 80% opacity, max 2 lines, below the title | Footnote, 2 lines |
| Illustration | the app's SVG (Print: `PrintMachineSvg` + `PrintNotesSvg`; Used: `DonateBooksSvg`; Same-day: `GreenScooterIconSvg` recoloured to the orange family; Request: book-stack + search glyph drawn to match). 150px tall, anchored bottom-right, bleeding 12px off the tile edge | 96px tall |
| Affordance | 32px circle bottom-left, `surface` fill, chevron-right 16 `deep` (Apple's round "›" on ccards). Never animates sideways | 28px |
| Optional live fact | only from the backend, e.g. "Delivers to 8xxxxx" after the user sets a pincode (Same-day), "670 used books" (count from the API). No invented numbers. | same |
| Hover | e1-hover (scale 1.01 + shadow). The illustration moves −4px up over 300ms (part of the tile, not the page) | none |
| Scroll moment (home's authored moment) | §11.4 Home | §11.4 Home |

Do not put the four tiles in a single bordered strip again.

### 10.5 Banner / poster hero
- Admin banners are 2:1 (1600×800, app §17.6). Show them whole (`contain` with the banner's edge colour from the backend `colors` field filling any bars), never cropped.
- Desktop: a horizontal rail of posters, each 760×380 (2:1), `r-2xl`, e1, 20px gap. The next poster peeks; the rail starts aligned with the container's left edge and bleeds off the right edge (Apple store rail).
- Mobile: a full-width swipeable carousel, poster width `100vw − 32px`, 2:1, `r-xl`, 12px gap, scroll-snap `x mandatory`, page indicator dots below (6px dots, 8px gap, active dot 20px wide capsule `ink`, inactive `line-strong`; the active dot width animates with spring.snappy).
- Paddles (desktop): two 36px circles bottom-right under the rail, `rgba(210,210,215,.64)` fill (Apple paddle), chevron `ink` at 56%; disabled at 36% opacity. Replace the current black square arrow.
- No autoplay (brief v2 rule kept; HIG "let people cancel motion"). Drag/swipe and paddles only.
- Header tint: as in the app, the top wash takes the light tint of the banner on screen (backend `colors`), cross-fading 400ms on slide change. The default is `wash-1`.

### 10.6 Category tiles ("Shop by category")
- Apple product-nav style: a 120×120 plate (`r-xl`, tint from §5.5 or the admin image), the cut-out image filling 84%, label below: Footnote 500 `ink`, 2 lines max, centred, 8px gap.
- Desktop: one row, horizontal scroll with paddles; 16px gap.
- Mobile: 4-column grid (Blinkit/app), plates 76×76 `r-lg`, label Caption 500.
- Hover: plate e1-hover.

### 10.7 Segmented control (sort, print options, condition filter)
- Track: h36 (desktop) / h32 (compact), `r-md` 10 (desktop) or `r-full` (mobile compact), `surface-3` fill (`#E9EDF2` on white surfaces, so it shows), padding 2.
- Segments equal width; label Footnote 500 `ink-2`, selected 600 `ink`.
- Thumb: `surface`, radius track−2, shadow `control`, slides with spring.snappy using a shared layout id (Motion `layoutId`).
- Keyboard: it is a radiogroup; arrows move the selection; focus ring 2px `brand-focus` around the track.
- Max 5 segments on mobile (HIG). Category sort has 6 options, so: desktop shows a 6-segment control (fits at ≥1024); mobile uses a "Sort" button that opens a sheet with a radio list (§10.9).

### 10.8 Filter sheet (mobile) and filter rail (desktop)
**Desktop rail**: 264px column, `surface`, `r-lg`, padding 20, sticky top 120. Sections are collapsible rows: Headline title + chevron (rotates 180° in 200ms ease-standard); content height animates with spring.smooth (`height: auto` via Motion layout). Price: two inputs h40 `r-sm` + chips for preset ranges. Language and publisher: checkbox rows (iOS-style round checkboxes 22px, `brand` fill with `ink` check when on).

**Mobile sheet**: opened from a "Filter" button in the sticky results bar (shows the count of active filters: "Filter · 2" is banned for the dot, use "Filters (2)").
- Large detent: 92vh. Grabber 36×5 `line-strong`, `r-full`, 6px from top.
- Header row: "Filters" Title 3 centred, "Clear" text button left (`link`), close 32px circle right.
- Body: grouped inset sections (§10.12) with chips and checkbox rows.
- Footer: sticky `material-bar`, primary button "Show N results" full width, where N is the live count from the API (debounced 250ms; number rolls, §11.2).

### 10.9 Bottom sheet (generic)
- Mobile: from the bottom, full width, top corners `r-sheet` 24, `surface`, e3, scrim `rgba(15,23,42,.40)`.
- Detents: `medium` (50vh) and `large` (92vh); content decides which. Drag the grabber or the header to resize/dismiss; dismiss when dragged > 30% of its height or flicked faster than 500px/s.
- Open: spring.sheet. Close: 220ms ease-in (`cubic-bezier(.4,0,1,1)`). Scrim fades 200ms.
- One sheet at a time (HIG). A step inside a sheet pushes within the sheet (slide 24px + fade, 240ms), never a second sheet.
- Desktop (≥768): the same component renders as a centred dialog (max 560 wide, `r-2xl`) or, for filters and cart, a right-side panel 420 wide; opens with scale 0.96→1 + opacity, spring.smooth.
- Focus is trapped; Esc closes; focus returns to the trigger; `aria-modal`.
- Uses: address picker, sort, filters (mobile), login, print option detail, used-book grade explainer, share.

### 10.10 Stepper
- **Card stepper** (ADD → stepper): §10.3.
- **Large stepper** (PDP, cart lines, print copies): h40, width 120, `surface-3` fill, `r-md`; − and + are 40×40 hit areas with 18px glyphs; value Headline tabular centred. At min the − becomes a trash glyph (cart line) or is disabled (print copies at 1). Long-press repeats every 120ms after 400ms.
- The value change uses the number roll (§11.2).

### 10.11 Toasts
- Position: bottom centre, 24px above the safe area (desktop) or 12px above the tab bar / sticky bar (mobile).
- Capsule: min-h 44, `r-full`, `material-dark`, padding 10 16, 20px icon + Callout white; optional action (Callout 600 `brand`, e.g. "View cart", "Undo").
- In: y 16→0 + opacity 0→1, spring.toast. Out: opacity → 0 + y 8, 160ms ease-in. Visible 2800ms (app value), paused on hover/focus. One at a time; a new one replaces the old with a crossfade.
- `role="status"`, `aria-live="polite"`. No emojis.

### 10.12 Grouped inset list (cart summary, checkout, PDP details, account, print summary)
- Card: `surface`, `r-lg`, no border.
- Row: min-h 52 (with subtitle 60), padding 0 16. Optional leading 32px icon tile (`r-sm` 8, service tint fill, accent glyph 18). Title Headline/Callout; subtitle Footnote `ink-3`; trailing value Callout 600 tabular or a chevron 14 `ink-4`.
- Separator: 1px `line-soft`, inset to the text start (16px, or 60px with an icon tile).
- Section title above the card: Title 3 `ink`, 8px gap (inside the card for checkout, as in the app §17.3).
- Pressed row: `surface-3` background, 0ms in / 150ms out.

### 10.13 Buttons
| Variant | Height | Radius | Fill / text | Hover | Press | Disabled |
|---|---|---|---|---|---|---|
| Primary | 52 (lg), 44 (md), 36 (sm) | `r-md` 12 (lg, md), `r-sm` 10 (sm); `r-full` for header cart and CTAs on posters | `brand` / `brand-ink`, Headline 600 | `brand-hover` | `brand-press`, scale 0.97 (spring.press) | `brand-disabled`, text 60% |
| Buy / dark | same | same | `#1A1A1A` / white | `#2B2B2B` | scale 0.97 | 40% opacity |
| Secondary | same | same | `surface-3` / `ink` | `#E9EDF2` | scale 0.97 | 50% |
| Outline | same | same | transparent, 1px `line` / `ink` | `surface-2` | scale 0.97 | 50% |
| Text / link | auto | none | `link` or `ink`, 600 | underline | opacity .6 | 40% |
| Icon (round) | 40 (36 compact) | `r-full` | `surface-3` / `ink` | `#E9EDF2` | scale 0.92 | 40% |

Loading: the label crossfades to a 18px spinner (`brand-ink` on yellow), width stays fixed. Full-width primary in sticky bars.

### 10.14 Toggle
- 51×31, `r-full`; off track `#E2E8F0`; on track `#10A760` (fill-sized, so 3:1 is fine); knob 27px white with shadow `control`; knob travel 20px with spring.snappy; track colour 200ms.
- Use for binary settings only (e.g. "Use wallet balance", "Gift wrap" if offered). Never for filters (chips) or print colour choice (segmented).

### 10.15 Search field (inside pages, e.g. used books)
- h44, `r-md`, `surface` on `page` (or `surface-3` on white), magnifier 18 `ink-3`, clear button (16px `ink-4` circle with ×) appears when typed. iOS "Cancel" text button slides in on mobile focus (spring.snappy, width 0→auto).

### 10.16 Skeletons
- Layout-matched: the same boxes and radii as the real component (card plate `r-sm`, title 2 bars 90% and 60% wide, 12px tall, `r-xs`; price bar 40%).
- Fill `#E9EDF2` on white, `#E2E8F0` on page. Opacity breathes 1 → 0.55 → 1, 1200ms ease-in-out, infinite; all skeletons on screen share one phase (a CSS animation on a common class).
- Reduced motion: static at 0.75. No shimmer gradient.
- Show after 150ms delay (avoid flash); minimum 300ms once shown.

### 10.17 Empty states
- Centred column max 420: illustration 160px (app assets: `CartEmptySvg` for cart, `CharacterSadSvg` for errors/no results, mascot `CharacterAIChat_L*.webp` for search with no results, `PrintNotAvailableSvg` for print unavailable at a pincode, `no-reviews.png` for reviews), Title 2 (Apple bag style: "Your cart is empty."), Callout `ink-2` one line, then one or two 52px buttons side by side (primary + outline), each min 200 wide on desktop, full width stacked on mobile.
- Optional Lottie: `GreenTick` only for success states, not for empty states.

### 10.18 Mobile tab bar
- Keep the current four tabs: Home, Categories, Print, Used books. Cart lives in the header and in the View-cart pill (as the app does).
- Floating capsule (iOS 26 style): inset 12px left/right, bottom 8px + `env(safe-area-inset-bottom)`, h62, `r-full`, `material-bar`, e2.
- Each tab: 24px glyph (outline; filled when active) + Caption 2 label. Inactive `ink-3`; active `ink`, with a `brand-tint` capsule (h50, inset 6) behind it that slides between tabs (layoutId, spring.snappy).
- Hidden on pushed routes that have their own sticky bar (PDP, cart, checkout, print options). Visible on tab roots, as HIG says.
- **View-cart pill** (app §17.4): appears above the tab bar when the cart has items. h56, `r-full`, `brand` fill, 1px `brand-press` edge, e2; left: up to 3 overlapping 28px cover circles; centre: "View cart" Headline 700 over "N items, ₹total" Footnote; right: 36px `ink` circle with a white chevron. Enters y 80→0 with spring.sheet; the total rolls on change. The comma replaces the app's "·" (dot labels are banned).

### 10.19 Price block (PDP)
- "Special price" label only if the API says so (Caption 600 `ok`).
- Price L `ink`, then struck "MRP ₹110" Callout `ink-3`, then a pill "10% off" (Caption 700 `ok` on `ok-tint`, `r-xs`, h22).
- "Inclusive of all taxes" Footnote `ink-3` if the business confirms it.

### 10.20 Sticky bottom bars (PDP, cart, checkout, print)
- `material-bar`, top hairline, padding 12 16 + safe area, e2 upward.
- Left: total or price (Price M) with a secondary line (Footnote: "N items" or "Incl. delivery" if true). Right: primary button h48, min 160.
- PDP: appears only when the inline Add to cart scrolls out of view (IntersectionObserver), y 100%→0, spring.sheet; hides again when it returns.

### 10.21 Upload dropzone (print)
- `surface` card, `r-xl`, padding 24; inner drop area: `print tint` `#EAF1FF` fill, 1.5px dashed `#9DB8F5` border (derived), `r-md`, min-h 220 (desktop) / 180 (mobile).
- Centre: the app's `PrintHeroSvg` / paper-stack illustration 96px, Title 3 "Upload your file", Callout `ink-2` "PDF or Word (DOCX), up to 50 MB" (current facts), primary button "Choose file" (yellow, md).
- Drag over: border becomes solid 2px `#0052FF`, fill darkens to `#DCE7FF`, the illustration lifts 6px (spring.snappy).
- Uploading: the area morphs (Motion layout) into a file row: document glyph 32 on print tint, file name Callout 600 (1 line), "N pages, 2.4 MB" Footnote (page count from the backend), a 4px progress bar `#0052FF` on `#DCE7FF` `r-full`, cancel 32px icon button.
- Done: progress becomes a `GreenTick` Lottie (40px, plays once) then a static check; actions "Replace" and "Remove" as text buttons.
- Guest: the area shows a lock glyph, "Log in to upload" and a primary "Log in" button (opens the login sheet). It's still visible, so the page shows the service before asking for login.
- Accessibility: a real `<input type="file" accept=".pdf,.docx">` behind the button; drop is an enhancement; errors (wrong type, >50 MB) inline in `bad` with the reason.

### 10.22 Option cards (print binding and any choice with more than 5 options or with a price delta)
- Grid of cards, 2 columns on mobile, 3–4 on desktop; each h72, `surface`, 1px `line`, `r-md`, padding 12; title Callout 600, delta Footnote `ink-3` ("+ ₹20", from the backend); optional 32px illustration on the left.
- Selected: 2px `#0052FF` ring (print hue) on the print page, `brand-tint-2` fill, check glyph top-right; transition 150ms.
- Radiogroup semantics, as segmented.

### 10.23 Checkout progress (cart → address → pay)
- Not a numbered stepper (step counters are banned). A 3-segment capsule bar (each 1/3 width, 4px tall, gap 4, `r-full`): done `brand`, current `brand` filling with a 300ms width tween, upcoming `line`. Labels under it: "Cart", "Address", "Payment" (Caption, current `ink` 600).

---

## 11. Motion spec

### 11.1 Tokens
Durations (ms): `instant 100`, `fast 160`, `base 240`, `slow 320`, `deliberate 480`.

Easings:
| Name | Value | Source / use |
|---|---|---|
| `ease-standard` | `cubic-bezier(.4, 0, .6, 1)` | Apple's most used curve (88 uses in store CSS). Moves, collapses, strip show/hide. |
| `ease-apple-out` | `cubic-bezier(0, 0, .5, 1)` | Apple ccard hover. Hovers, image zoom. |
| `ease-out` | `cubic-bezier(.22, 1, .36, 1)` | Existing token. Entrances, number roll. |
| `ease-in` | `cubic-bezier(.4, 0, 1, 1)` | Exits (sheet close, toast out). |

Springs (Motion `visualDuration` + `bounce`, the same model as SwiftUI's `.smooth`, `.snappy`, `.bouncy`):
| Name | Motion config | Use |
|---|---|---|
| `spring.press` | `{ type: "spring", visualDuration: 0.15, bounce: 0 }` | Press-down scale (0.97 buttons, 0.98 cards, 0.92 icon buttons) and release. |
| `spring.snappy` | `{ type: "spring", visualDuration: 0.3, bounce: 0.15 }` | Segmented thumb, tab capsule, chip check, toggle knob, page dots. |
| `spring.smooth` | `{ type: "spring", visualDuration: 0.4, bounce: 0 }` | Accordions, layout morphs (dropzone → file row), desktop dialogs. |
| `spring.sheet` | `{ type: "spring", visualDuration: 0.4, bounce: 0.1 }` | Bottom sheet open, View-cart pill, sticky bar enter. |
| `spring.bouncy` | `{ type: "spring", visualDuration: 0.35, bounce: 0.35 }` | Small celebrations only: ADD tap, heart fill, cart badge bump. |
| `spring.toast` | `{ type: "spring", visualDuration: 0.35, bounce: 0.2 }` | Toast in. |

Only `transform` and `opacity` are animated, apart from `height` (Motion layout), the progress-bar `width` and `background-color` on toggles.

Rule from claude-tells §5: never put a Tailwind `translate-*` or `scale-*` class on an element that Motion also transforms. Start hidden with `invisible` or Motion's `initial`, not CSS translate.

### 11.2 Named interactions
| Name | Trigger | Spec |
|---|---|---|
| `press` | pointerdown on buttons, cards, tiles | scale to 0.97 / 0.98 / 0.92 with spring.press; back on pointerup/leave. Not on text links. |
| `hover-lift` | hover on posters, service tiles, category plates (`(hover:hover)`) | e1 → e1-hover, scale 1.01, 300ms `ease-apple-out`. |
| `image-zoom` | hover on product card | plate image scale 1.03, 300ms `ease-apple-out`. |
| `add-to-cart` | tap ADD | (1) button scale 0.92 (80ms) → 1.06 → 1 with spring.bouncy; (2) the ADD label crossfades to the stepper and the fill colours in 160ms; the stepper box keeps its size (no layout shift); (3) a 40px copy of the cover flies along a quadratic curve to the header cart (desktop) or the View-cart pill (mobile), scale 1 → 0.3, opacity 1 → 0.6, 650ms `ease-out` (app value); (4) on landing, the cart badge scales 1 → 1.35 → 1 (spring.bouncy) and the count rolls; (5) toast "Added to cart" with "View cart" only on desktop, where there is no pill. Reduced motion: (1) and (2) only, no flight. |
| `stepper-change` | tap − / + | number roll: the old digit exits y 0 → −8px + opacity, the new enters from +8px, 160ms `ease-out`, per digit (direction flips for −). Totals in the cart and the price summary roll the same way. |
| `heart` | tap wishlist | glyph outline → filled: scale 0.8 → 1.2 → 1 with spring.bouncy, colour to `#D92D20` in 100ms. Unsave: scale 1 → 0.9 → 1, no bounce. |
| `segment-change` | select a segment, tab or sort | thumb slides with layoutId + spring.snappy; label weight changes at the midpoint. |
| `chip-toggle` | select a chip | fill crossfades 150ms; check glyph width 0 → 16 with spring.snappy. |
| `sheet-open` / `sheet-close` / `sheet-drag` | §10.9 | Open with spring.sheet; close 220ms `ease-in`; drag follows the finger 1:1, with rubber-band resistance (0.3×) past the top detent; release velocity decides the detent. |
| `toast` | §10.11 | |
| `skeleton-breathe` | loading | §10.16. |
| `accordion` | filter sections, FAQ, PDP "More details" | height auto with spring.smooth; chevron rotates 180° in 200ms `ease-standard`. |
| `header-condense` | scroll | §10.1: hairline fades in over 0–4px; the desktop category strip hides on scroll down after 120px and shows on scroll up (240ms `ease-standard`); mobile row 1 fades out over 0–48px. |
| `large-title-collapse` | scroll on category, cart, print, used books (mobile) | the Large title (34px) scrolls with the page; once it passes under the bar (scrollY 0 → 52) a Headline-size title fades into the bar (opacity 0 → 1 over the last 16px). Scroll-linked (`useScroll`), no timers. Desktop keeps the large title in the page. |
| `poster-paddle` | paddles | the rail scrolls by one poster width with CSS `scroll-behavior: smooth`; the snap point decides the stop. |
| `placeholder-rotate` | idle search field | §10.1. |
| `route-change` | navigation | No page-transition animations (an e-commerce site must feel instant). A 2px yellow top progress bar appears only if navigation takes > 300ms. |

### 11.3 Scroll-linked rules
- Use Motion `useScroll` + `useTransform` (or CSS `animation-timeline: view()` as a progressive enhancement inside `@supports (animation-timeline: view())`). Always give a complete static layout when neither runs.
- Map scroll to transform/opacity only; clamp every range; no scroll hijacking, no smooth-scroll libraries, no pinning longer than one viewport.
- Each scroll moment runs once per element visit, is cancellable by scrolling back, and never blocks a click target.

### 11.4 One authored moment per page
| Page | Moment | Spec |
|---|---|---|
| Home | **Service tiles assemble.** | As the services row enters the viewport (`useScroll({ target, offset: ["start end", "center center"] })`), each tile's illustration moves from 24px lower and 0.96 scale to rest; the tiles are offset by 0.06 of progress each (left to right). Printer tile: the paper sheets in `PrintNotesSvg` slide up out of the printer by 18px. Used: the book stack's top book slides 10px left. Same-day: the scooter moves 16px right. Request: the search glyph scales 0.9 → 1. Tile frames don't move, only the art inside. Reduced motion: art at rest. |
| Category | **Sub-category plates fan in.** | The Bihar Board / CBSE / ICSE plates (data from the API) in the category hero: on first paint they sit stacked 12px apart and spread to their grid positions with spring.smooth, 60ms stagger. Once per visit. Reduced motion: no stagger, no fan. |
| Product | **Cover settles.** | The gallery stage: as the page scrolls 0 → 240px, the cover image scales 1 → 0.94 and the stage colour stays. The gallery is sticky on desktop (top 132) until the end of the details column. Mobile: none (the gallery swipes). |
| Cart | **Savings counter.** | When the cart loads or changes, the "You save ₹N" row rolls its number (stepper-change) and its green tint flashes from `#E7F8F0` to `#D1F2E1` and back over 480ms. Only if the saving is > 0. |
| Checkout | **Progress fill.** | §10.23 capsule fills when a section completes. |
| Print | **Paper stack fan.** | The hero illustration (paper stack, app `PrintHeroSvg`/`PrintNotesSvg` art) sits at the right of the blue hero band. As the page scrolls 0 → 320px, the top 3 sheets fan out (rotate −6°, 0°, 6°; translateY −24px, −12px, 0) and the stack moves 40px up, so the hero hands off to the dropzone. Reduced motion: static fanned state. |
| Used books | **Grade switch.** | Changing the condition segmented control filters the grid with Motion `layout` + `AnimatePresence`: leaving cards fade + scale 0.96 (160ms), staying cards glide to new positions (spring.smooth), new cards fade in (200ms). Reduced motion: instant swap. |
| Same-day / Request | **Hero illustration nudge.** | Scooter (Same-day) moves 0 → 40px right over the first 240px of scroll; book + magnifier (Request) magnifier moves across the book. |

### 11.5 Lottie
The app ships three Lottie files (`app/frontend/src/assets/`):
| File | Size (JSON) | Web use |
|---|---|---|
| `GreenTick.json` | 17 KB | Order placed, payment success, upload complete, request submitted. Plays once, holds the last frame. 64px (pages), 40px (inline). |
| `Loading/Loading.json` | 159 KB | Payment redirect / "Placing your order" full-screen wait only (not for normal loading: use skeletons). |
| `WelcomeCard/WelcomeCharcter.json` | 191 KB | Optional: the "Get the app" block or first-visit welcome. Lazy-load below the fold only. |

Rules:
- Convert each to `.lottie` (zipped, smaller) with LottieFiles' converter; host under `public/lottie/`.
- Player choice: see §12. Load the player with `next/dynamic` (`ssr: false`) only on the routes that use it; never in the shared layout.
- Reduced motion: render the final frame as a static image (`goToAndStop(lastFrame)`), or ship a matching static SVG (the app has `GreenTickSvg.tsx`).
- Pause off-screen (IntersectionObserver); never loop except `Loading`.

### 11.6 Reduced motion and accessibility
- Wrap the app in `<MotionConfig reducedMotion="user">`: Motion then disables transform and layout animations for users with Reduce Motion and keeps opacity and colour.
- CSS: `@media (prefers-reduced-motion: reduce)` sets the skeleton to static, removes the rotating placeholder, disables `scroll-behavior: smooth`, and turns off all scroll-linked transforms (§11.4 shows the final state).
- `@media (prefers-reduced-transparency: reduce)`: every material becomes opaque (§6.3).
- No information is conveyed only by motion (HIG): every animated state also changes text or icon (e.g. ADD → "1" with an `aria-live` count).
- Focus: 2px `brand-focus` ring + 2px offset on everything focusable; never removed.

---

## 12. Libraries

Sizes are bundlephobia, whole package, minified + gzip (2026-12-09). Tree-shaken real cost is lower; measure with `next build` output after adding.

| Library | Version | Size (gzip, whole) | Verdict | Where |
|---|---|---|---|---|
| **Motion** (`motion`, import from `motion/react`) | 15.0.2 | 70.5 KB whole; the docs say `LazyMotion` brings the initial cost down to about 5 KB plus async features (`domAnimation` for animations/gestures, `domMax` adds layout + drag) | **Use.** One library for springs, gestures, layout (`layoutId`), `AnimatePresence`, `useScroll`, reduced motion. | Every interactive component. Use `LazyMotion` + `m` components; load `domMax` (needed for sheets' drag and segmented `layoutId`) with a dynamic import. |
| GSAP + ScrollTrigger | 3.15.1 | 27.4 KB (core) + plugin | **Don't add now.** Free for commercial use since Webflow's April 2025 change, but Motion's `useScroll` covers every moment in §11.4. Revisit only for a long pinned storytelling page. | none |
| Lenis | 1.3.30 | 6.3 KB | **Don't use.** Smooth-scroll hijacking fights native momentum on Android/iOS, sticky bars, scroll-snap rails and `scroll-padding`; it adds risk to a shop for no buyer benefit. | none |
| lottie-web | 5.13.0 | 76.8 KB (full) | **Use the light SVG build** (`lottie-web/build/player/lottie_light`, no expressions) via dynamic import, for the 3 files. Measure its size after import. | Success screens, payment wait. |
| @lottiefiles/dotlottie-web / -react | 0.83.2 / 0.22.3 | 31–32 KB JS + about 500 KB WASM fetched from a CDN on first use (README) | **Avoid** for three small files: the WASM download is too heavy for budget phones on mobile data. | none |
| vaul (drawer) | 1.1.2 | 18.5 KB | Not needed: build the sheet on Motion `drag` (VP0's `Sheet` structure, §14). Alternative if time is short: Base UI Drawer (`@base-ui/react`, swipe-to-dismiss). | none |
| CSS scroll-driven animations | native | 0 KB | **Use as enhancement** for simple reveals (e.g. the header hairline) inside `@supports (animation-timeline: scroll())`. Check Safari support at build time; the static fallback must be complete. | Header hairline, print paper fan (optional). |

Do not install anything globally. Add `motion` (and `lottie-web` when a Lottie route is built) to `web/package.json` only when building.

---

## 13. Page layouts

Desktop dimensions at 1440 (container 1280). Mobile at 390 (gutters 16).

### 13.1 Home
**Desktop**
1. Header + category strip (108px, material) over the yellow wash.
2. Hero poster rail: posters 760×380, `r-2xl`, peek; paddles under the rail right; 32px top margin.
3. **Service tiles**: 4 columns × 208px, 24px gap, 40px top margin (§10.4). Authored moment (§11.4).
4. **Shop by category**: Title 1 "Shop by category"; 120px plates in one scrolling row with paddles.
5. **Bestsellers** rail: Title 1 + "See all" (`link`, Callout 600, chevron). Cards 184 wide, gap 12, rail bleeds right; paddles appear on hover over the rail.
6. Category showcases (existing `CategoryShowcase`): a 2:1 poster (`r-2xl`, 5 of 12 columns) next to a rail of cards (7 of 12), alternating sides by section index. Heading: Title 1 + optional grey data qualifier (sub-category names from the API, §4).
7. Deals: the existing timer card (`TimerCard`) in `sale` red on a `#FEECEB` tile `r-xl`, with a rail.
8. Endless feed sections (as the app §17.5), 3 or 6 cards in whole rows.
9. "Get the app" block: white `r-2xl` card, text + Play Store badge + optional Welcome Lottie (lazy).
10. Footer: keep the dark footer (`#1A1A1A`) for contrast at the end of the page; links Footnote `#CBD5E1`, headings Subhead 600 white. It is the only dark block.

**Mobile**
1. Header (2 rows) over the yellow wash.
2. Poster carousel with dots.
3. Service tiles 2×2 (12px gap).
4. Category 4-col grid (3 rows visible, "See all categories" row link).
5. Rails as horizontal scroll (cards 148 wide) or 2-col grids for feed sections.
6. Tab bar + View-cart pill.

### 13.2 Category (`/product-category/[slug]`)
**Desktop**
1. Breadcrumb Footnote `ink-3` (Home › School Books).
2. Large title row: "School Books" (Large title) + count "471 products" (Callout `ink-3`, from the API) on the baseline.
3. Category hero: 2:1 banner poster (7 of 12 columns, `r-2xl`) + sub-category plates panel (5 of 12): a white `r-2xl` card holding 3 plates (`r-xl`, category tints, labels Headline). Replaces the black slab. Authored moment (§11.4).
4. Body: filter rail (264, sticky) + results column.
5. Results header (sticky under the header, `page` ground with a fade-in hairline): left "All School Books" Title 3 + "Showing 1–40 of 471" Footnote; right the 6-option segmented sort. Active filter chips row below it (removable).
6. Grid: 5 columns, 16px gap, cards as §10.3. "Show more" button (outline, lg, centred) or infinite scroll, as now.

**Mobile**
1. Large title + count (collapses into the bar, §11.2).
2. Sub-category plates: a horizontal row of 76px plates.
3. Sticky results bar (56px, material): "Sort" and "Filters (n)" buttons (secondary sm, `r-full`) + result count.
4. 2-col grid, 8px gap.

### 13.3 Product (`/product/[slug]`)
**Desktop**: 12 columns.
- Left 6: gallery stage, `surface-2` fill, `r-2xl`, aspect 1:1 max 560, cover `contain` with 40px padding; thumbnails (64px, `r-sm`, 2px `ink` ring when active) below; sticky top 132 until the end of the details column. Authored moment (§11.4).
- Right 6: a white `r-lg` buy box (padding 24):
  1. Title 1 product name; author / publisher as `link` rows (if present).
  2. Rating chip + review count (only if reviews exist).
  3. Price block (§10.19).
  4. Stock line ("In stock", Callout 600 `ok`).
  5. Buttons: "Add to cart" primary lg, full width of the box half (becomes a large stepper after adding), "Buy now" dark lg next to it. 12px gap.
  6. Grouped list: Delivery (pincode row with inline input + "Check" text button; result as a row "Delivers by …" only if the API returns a date), Sold by (shop name), Returns ("Returnable within 7 days of delivery", the current text).
- Below, full width in white `r-lg` cards: "Product details" grouped key/value list (key Footnote `ink-3` 40% column, value Callout `ink`; no beige column); "Description" with a 6-line clamp and a "Read more" text button over a 48px fade scrim; "Ratings and reviews"; "You may also like" rail.

**Mobile**: gallery carousel (full width, `r-xl`, dots), then the buy box without a card frame (direct on `surface`), then grouped lists; sticky bottom bar (§10.20) when the inline button scrolls away.

### 13.4 Cart (`/cart`)
**Desktop**: 12 columns.
- Large title "Cart" + "N items" Callout `ink-3`.
- Left 8: one white `r-lg` card per **parcel** (the backend splits orders into one parcel per shop; show "From <shop name>" as the card title when there is more than one parcel). Rows: cover 76×100 `r-sm` (app value), title Callout 600 2 lines, meta Footnote, price Price M + MRP strike + % off, large stepper (trash at 1), "Save for later" text button only if the API supports it. Row separators `line-soft`.
- Right 4 (sticky top 132): "Bill details" grouped list: Item total, Delivery (the real charge from the backend zone rules; show "Free" only when the backend says so), Discounts in `ok`, coupon row (`brand-tint-2` when applied), divider, "To pay" Title 3 tabular. "You save ₹N" row in `ok` on `#E7F8F0` (authored moment). Primary "Proceed to checkout" lg full width with cta-glow.
- Empty: §10.17 Apple-bag style ("Your cart is empty.", "Log in" primary + "Continue shopping" outline when signed out; only "Continue shopping" when signed in), then a "Bestsellers" rail.

**Mobile**: single column; sticky bottom bar with "To pay ₹N" + "Checkout".

### 13.5 Checkout (`/checkout`)
Single page with grouped sections (Blinkit/app §17.3); desktop 8/4 like the cart.
1. Progress capsule (§10.23).
2. "Delivery address" card: the selected address as a row (icon tile pin, name + address 2 lines, "Change" `link`), opening the address sheet ("Select delivery address": "Add new address" first, then saved addresses; tap selects and closes, as the app).
3. "Delivery" card: one row per parcel (shop name, courier/estimate only if the backend returns them).
4. "Payment" card: radio rows with real bank/method logos (app uses Razorpay's logo CDN), wallet toggle (§10.14) if the user has a balance.
5. "Bill details" (as cart) on the right (desktop) or at the end (mobile).
6. Primary "Pay ₹N" (lg, cta-glow) in the summary (desktop) / sticky bar (mobile).
7. Success screen: `GreenTick` Lottie 96px, Large title "Order placed", the order number (format TYPE-YYYY-MM-SERIAL, from the backend), buttons "Track order" primary + "Continue shopping" outline.

### 13.6 Print (`/print`)
**Desktop**
1. **Hero band**: full-width print tint `#EAF1FF`, 320px tall, header material over it. Inside the container: Large title "Print documents" (`#133C69` deep), Body `ink-2` "Upload your notes, assignments or project files. We print them and deliver to your door." (current copy), "My print orders" `link` top-right. Right side: paper-stack illustration (authored moment, §11.4).
2. **Body**, 12 columns, overlapping the band by 80px (cards start inside the blue):
   - Left 7, a stack of white `r-xl` cards, 16px apart:
     a. **Upload** (§10.21). Guest state shows "Log in to upload" in place.
     b. **Print options** (disabled at 50% opacity with "Upload a file to choose options" until a file is in; then enabled with spring.smooth). Rows, each a label (Headline) + control:
        - Colour: segmented "Black and white | Colour".
        - Paper size: segmented with the sizes the backend offers.
        - Sides: segmented "Single side | Both sides".
        - Binding: option cards (§10.22) with the backend's binding types and price deltas.
        - Copies: large stepper (min 1).
        Only options the backend actually returns are shown; no option is pre-selected unless the backend gives a default (no silent defaults: the owner's rule). Until every required option is chosen, the price card says which one is missing.
     c. **Delivery pincode**: input h44 + "Check" secondary button (enabled only at 6 digits, so it never looks broken), result row: "Printing available" (`ok`) or `PrintNotAvailableSvg` + message (`bad`). The per-pincode print charge comes from the backend.
     d. **How printing works**: grouped inset list with 3 rows (icon tiles in print tint: upload, options, delivery), using the current three texts. No numbered squares.
   - Right 5, sticky top 132: **Price summary** white `r-xl` card:
     - Before upload: the file glyph in print tint and "Your price shows here after you upload a file." Callout `ink-2`.
     - After: grouped rows: "N pages × copies" with the per-page rate, binding, delivery (per pincode), divider, total Title 2 tabular (number roll). Primary "Place print order" lg full width with cta-glow, disabled with the missing-option reason as helper text. Below: "Pay online or with your wallet" Footnote (current fact).
3. Then the FAQ (accordion) and the print orders entry.

**Mobile**: hero band 220px with Large title; cards stack full width; the price summary becomes a sticky bottom bar (total + "Place order"), tap the total to open the breakdown sheet.

### 13.7 Used books (`/used-books`)
**Desktop**
1. Hero band in used tint `#F6EFE6`, 280px: Large title "Used books" (`#3A2C20`), Body "Pre-owned books graded by condition, so you know what you get before you order." (current copy). Right: primary "Sell or donate books" + outline "Request a book" (current actions), and the `DonateBooksSvg` illustration.
2. Search field (§10.15), full container width, overlapping the band by 22px.
3. Controls row: condition segmented "All | Like new | Good | Acceptable | Poor" (authored moment) + price chips ("Under ₹199", "Under ₹499", "Under ₹999") + Sort menu right. A small "What the grades mean" `link` opens a sheet with the grade definitions `[owner to supply the definitions]`.
4. Category chips row (School Books, NCERT, Competitive Exams, IIT JEE, Novels, Others, NEET and Medical, College Books, Government Jobs: from the API).
5. Count "670 used books" (from the API) Footnote.
6. Grid: 6 columns, cards §10.3 with grade badges in grade colours (§5.7).
7. The refund note as a Footnote row with the `link` to the refund policy (current text).

**Mobile**: band 200px; search; segmented scrolls horizontally if it doesn't fit (or becomes a chip row with the same colours); 2-col grid.

### 13.8 Same-day and Request a book
Same pattern as Used books: hero band in the service tint, Large title in the service `deep`, current copy, illustration with its §11.4 nudge, then the page's existing content in white grouped cards. Request a book's form: grouped inset form rows (label left 140px on desktop, stacked on mobile), inputs h44 `r-md`, primary "Send request".

---

## 14. VP0 and 21st.dev references

### 14.1 VP0 (Expo React Native iOS starters; read for structure and motion only)
The registry (`https://api.vp0.com/registry.json`, 45 designs) has **no shop, cart or checkout design**. The relevant ones and what was read in their source (`ui/kit.tsx` is shared across designs):

| Slug | URL | What to borrow |
|---|---|---|
| `shelf-reading` | https://vp0.com/source/shelf-reading | Book cover grid + search + filters; the shared kit: iOS type scale (34/28/22/20/17/15/13/12/11), `Segmented` (h36, r11, track `#E2E2E8`, thumb r9 with `0 2px 4px rgba(0,0,0,.12)`, spring), `Toggle` 51×31, `SearchBar` h40 r12, `Group` inset list with hairline inset 60, `Row` with a 40px r12 icon tile, `Sheet` (top radius 28, grabber 36×5, scrim black 45%, open spring, close 220ms ease-in cubic), `TabBar` (white 96% + hairline), `usePressScale` (0.96 in, spring out), `Card` press (scale 0.985, opacity .86). |
| `roast-coffee-rewards` | https://vp0.com/source/roast-coffee-rewards | Menu item with size options and a sheet to configure → the **print options** pattern (choices + live total). |
| `haven-real-estate` | https://vp0.com/source/haven-real-estate | Filter chips over listing cards, save heart over the image in a dark translucent circle, saved list. |
| `thread-lookbook` | https://vp0.com/source/thread-lookbook | Grid of tiles with prices and "pairs well with" rails → PDP "You may also like". |
| `simmer-recipe` | https://vp0.com/source/simmer-recipe | Hero of the day + category chips + search on one screen → home rhythm on mobile. |
| `welcome-onboarding` | https://vp0.com/source/welcome-onboarding | Animated intro slides with a progress dot bar → poster dots, first-visit welcome. |
| `tab-split-bills` | https://vp0.com/source/tab-split-bills | Add-expense sheet with segmented equal/custom split → sheet + segmented composition. |

Don't copy: lucide icons, emoji illustrations, gradient cards, accent purple defaults (`#7C5CFF`), dark-first themes. VP0 code is React Native (`View`, `Animated`), so port the values, not the code.

### 14.2 21st.dev (React + Tailwind; source needs a free API key to install, so only metadata was read)
| Component | URL | Use as reference for |
|---|---|---|
| Segmented Control (Théo Balick, MIT, motion) | https://21st.dev/@balick/components/segmented-control | Sliding pill with Motion; radiogroup semantics. |
| Quantity (YoucefBnm, motion, "no-license": reference only, don't copy code) | https://21st.dev/@youcefbnm/components/quantity | E-commerce stepper with animated value and min/max. |
| Number Flow (Eduardo Calvo, SmoothUI, MIT) | https://21st.dev/@educalvolpz/components/number-flow | Rolling digits for steppers and totals (§11.2 `stepper-change`). |
| Animated File Upload (Eduardo Calvo, SmoothUI, MIT, motion) | https://21st.dev/@educalvolpz/components/animated-file-upload | Dropzone states, file list, size validation (§10.21). |
| Halo Dropzone (cult/ui, MIT, motion) | https://21st.dev/@cult-ui/components/halo-dropzone | Drag-over feedback only; skip its glow and frosted ground (banned). |
| Drawer (Base UI, MIT, `@base-ui/react`) | https://21st.dev/@base-ui/components/drawer-base | Swipe-to-dismiss sheet if we don't hand-build it on Motion. |
| Bottom Drawers (Ruixen) | https://21st.dev/@ruixen.ui/components/bottom-drawers | Bottom sheet composition. Licence unknown: reference only. |
| File Upload search (129 components) | https://21st.dev/community/components/s/file-upload.md | More dropzone patterns. |

Check each licence before copying any code; "no-license" and "unknown" mean reference only.

---

## 15. Tokens to paste

### 15.1 `app/globals.css` (replaces the v2 `@theme` block when the owner approves)
```css
@theme {
  /* Grounds */
  --color-page: #f4f6fb;
  /* slop-ok[pure-white]: iOS grouped style, white cards on grey (owner asked for Apple/iOS, v3) */
  --color-surface: #ffffff;
  --color-surface-2: #f8fafc;
  --color-surface-3: #f1f5f9;
  --color-wash-1: #fff3b0;
  --color-wash-2: #fffbea;

  /* Ink and lines */
  --color-ink: #1a1a1a;
  --color-ink-2: #475569;
  --color-ink-3: #64748b;
  --color-ink-4: #94a3b8;
  --color-line: #e2e8f0;
  --color-line-soft: #f1f5f9;
  --color-line-strong: #cbd5e1;
  --color-link: #2563eb;

  /* Brand */
  /* slop-ok[neon-hex]: the brand yellow from the Kitabwalah logo, the one action colour */
  --color-brand: #fed11c;
  --color-brand-hover: #f2c100;
  --color-brand-press: #e0ae00;
  --color-brand-focus: #eab308;
  --color-brand-tint: #fff3c4;
  --color-brand-tint-2: #fff9ee;
  --color-brand-ink: #1a1a1a;

  /* Services */
  --color-print-tint: #eaf1ff;   --color-print: #0052ff;   --color-print-deep: #133c69;
  --color-used-tint: #f6efe6;    --color-used: #f5b800;    --color-used-deep: #3a2c20;
  --color-sameday-tint: #fff1e0; --color-sameday: #f79009; --color-sameday-deep: #9a3f07;
  --color-request-tint: #e3f3f1; --color-request: #268f88; --color-request-deep: #14524e;

  /* Status */
  --color-ok: #0d824b;      --color-ok-tint: #e7f8f0;  --color-ok-fill: #10a760;
  --color-bad: #d92d20;     --color-bad-tint: #feeceb;
  --color-warn: #b54708;    --color-warn-tint: #fef3c7;
  --color-info: #1d4ed8;    --color-info-tint: #eff6ff;
  --color-star: #f5b800;

  /* Radius (slop-ok[soft-radius]: iOS/app radius scale, owner request v3) */
  --radius-xs: 6px;
  --radius-sm: 10px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-2xl: 28px;
  --radius-sheet: 24px;

  /* Elevation (slop-ok[drop-shadow]: floating layers and poster hover only, see DESIGN_DIRECTION §6.2) */
  --shadow-e1: 0 1px 2px rgba(16,24,40,.04), 2px 4px 12px rgba(0,0,0,.06);
  --shadow-e1-hover: 2px 4px 16px rgba(0,0,0,.14);
  --shadow-e2: 0 8px 24px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.06);
  --shadow-e2-up: 0 -4px 16px rgba(15,23,42,.08);
  --shadow-e3: 0 -8px 40px rgba(15,23,42,.18);
  --shadow-control: 0 3px 8px rgba(0,0,0,.12), 0 3px 1px rgba(0,0,0,.04);
  --shadow-cta: 0 4px 12px rgba(254,209,28,.35);

  /* Motion */
  --ease-standard: cubic-bezier(.4, 0, .6, 1);
  --ease-apple-out: cubic-bezier(0, 0, .5, 1);
  --ease-out: cubic-bezier(.22, 1, .36, 1);
  --ease-in: cubic-bezier(.4, 0, 1, 1);
  --duration-instant: 100ms;
  --duration-fast: 160ms;
  --duration-base: 240ms;
  --duration-slow: 320ms;
  --duration-deliberate: 480ms;

  --container-site: 1280px;
}

/* slop-ok[glass]: functional layer only (header, tab bar, sticky bars), HIG materials */
.material-bar { background: rgba(255,255,255,.78); -webkit-backdrop-filter: saturate(180%) blur(20px); backdrop-filter: saturate(180%) blur(20px); }
.material-control { background: rgba(255,255,255,.72); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
.material-dark { background: rgba(28,28,30,.88); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); color: #fff; }
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .material-bar, .material-control { background: #fff; }
  .material-dark { background: #1c1c1e; }
}
@media (prefers-reduced-transparency: reduce) {
  .material-bar, .material-control { background: #fff; backdrop-filter: none; -webkit-backdrop-filter: none; }
  .material-dark { background: #1c1c1e; backdrop-filter: none; -webkit-backdrop-filter: none; }
}

.skeleton { background: #e9edf2; animation: breathe 1.2s ease-in-out infinite; }
@keyframes breathe { 0%, 100% { opacity: 1 } 50% { opacity: .55 } }
@media (prefers-reduced-motion: reduce) {
  .skeleton { animation: none; opacity: .75; }
  html { scroll-behavior: auto; }
}
```

### 15.2 `lib/motion.ts`
```ts
export const spring = {
  press:  { type: "spring", visualDuration: 0.15, bounce: 0 },
  snappy: { type: "spring", visualDuration: 0.3,  bounce: 0.15 },
  smooth: { type: "spring", visualDuration: 0.4,  bounce: 0 },
  sheet:  { type: "spring", visualDuration: 0.4,  bounce: 0.1 },
  bouncy: { type: "spring", visualDuration: 0.35, bounce: 0.35 },
  toast:  { type: "spring", visualDuration: 0.35, bounce: 0.2 },
} as const;

export const ease = {
  standard: [0.4, 0, 0.6, 1],
  appleOut: [0, 0, 0.5, 1],
  out:      [0.22, 1, 0.36, 1],
  in:       [0.4, 0, 1, 1],
} as const;

export const ms = { instant: 0.1, fast: 0.16, base: 0.24, slow: 0.32, deliberate: 0.48 } as const;

export const press = { button: 0.97, card: 0.98, icon: 0.92 } as const;
export const flyToCart = { duration: 0.65, ease: ease.out, endScale: 0.3 } as const;
export const toastHoldMs = 2800;
```
Wrap the root in `<LazyMotion features={() => import("./motion-features").then(m => m.default)} strict><MotionConfig reducedMotion="user">…</MotionConfig></LazyMotion>` where `motion-features.ts` exports `domMax`.

---

## 16. Build order and checks

1. Tokens (§15) + materials + the font agent's faces. Swap the header to the light material version; fix the category strip overflow.
2. Primitives: Button, IconButton, Chip, Segmented, Stepper, Toggle, Sheet, Toast, Skeleton, GroupedList, Row. One Storybook-like `/dev/ui` page (not linked, `noindex`) to review them.
3. Product card + ADD/stepper + fly-to-cart + View-cart pill + tab bar.
4. Home: posters, service tiles (with the app's SVGs ported), category plates, rails.
5. Print page (§13.6), then cart/checkout, category, PDP, used books, same-day, request.
6. Lottie on success screens.

Checks before calling any page done (pre-ship gate + this spec):
- Screenshots at 1440, 1024, 768 and a **real** 390 device (headless clamps width); scroll moments captured mid-scroll.
- Lighthouse mobile: LCP < 2.5s on the home hero (`priority` on the first poster), CLS < 0.05 (the ADD → stepper swap must not shift layout), INP < 200ms.
- `next build` JS: Motion + Lottie on first load ≤ 40 KB gzip extra; Lottie only on its routes.
- Reduced Motion and Reduce Transparency on: every page fully usable, materials opaque, no scroll transforms.
- Contrast: every text token on every ground in §5 (`ink-3` on `page` only at 14px semibold+; never small `#10A760` text).
- Keyboard: segmented, chips, sheets, stepper, tab bar, dropzone all reachable; visible focus ring.
- Anti-slop linter passes with each exception carrying its `slop-ok[...]` reason.

---

## 17. Open items for the owner

1. Approve replacing brief v2 (dark header, warm paper, 2px corners) with this direction.
2. Send the light-background wordmark (the header becomes light).
3. Grade definitions for used books (Like new, Good, Acceptable, Poor) for the explainer sheet.
4. Confirm whether "Inclusive of all taxes" may be shown on prices.
5. Confirm the print options the backend exposes (paper sizes, binding types, rates) so the option controls show only real choices.
6. Optional: product photography or renders for service tiles beyond the app's SVG illustrations.
