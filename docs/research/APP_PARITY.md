# App parity research: web vs the Android app

Research date 2026-12-09. Research only: nothing in the app or backend was changed.

Paths:
- `app/…` means `/Users/adii/kitabwalah/tech infra/app/frontend/…` (a symlink to `/Users/adii/kitabwalah/kitabwalah-app/frontend`).
- `web/…` means `/Users/adii/kitabwalah/tech infra/web/…`.
- The `screenshots` were taken from the running site at `http://localhost:3917`. They are in `/private/tmp/claude-501/s/713582248417/scratchpad/r2/`, along with `artsheet.png`, a contact sheet of the app's illustration art. That folder is session-only.

Where the code and `app/DESIGN.md` disagree, **the code wins**. Every value below is taken from code unless it is marked "DESIGN.md".

---

## 0. Read this first: six findings that change the plan

1. **The web design brief and the owner's new request conflict.** `web/docs/DESIGN_BRIEF.md` v2 and `web/app/globals.css`, both dated today, set these rules:
   - warm paper ground `#F3F1EB` and surface `#FBFAF6`, "never #fff"
   - 2px corners
   - "no shadows, gradients, glass or blur"
   - no banner autoplay and no fade-up
   - a dark `#16181D` header
   - General Sans + Hind fonts

   The app does the opposite:
   - white `#FFFFFF` screens, with page grey `#F4F6FB` behind cards
   - 12–16 corners
   - a yellow gradient header
   - illustrated heroes, Lottie loaders, shadows on raised cards
   - an autoplaying hero carousel
   - Open Sans as the house font

   "Same colours, same patterns, same loaders" cannot be met inside brief v2. §1.6 gives the app-matching token map. The owner has to confirm which brief v2 rules to drop. Suggested split: drop the ground colours, radius, shadow, gradient and illustration rules. Keep the fonts the owner picked today, unless they also want Open Sans.
2. **Most "SVG" illustrations are now WebP images.** Commit `5133db7` ("SVG art as images") replaced 13 large vector components with `makeArt(require('./raster/X.webp'))` (`app/src/components/common/ArtImage.tsx`).
   - The WebPs are about 4× the 375pt design width (for example `HeroPrintSvg.webp` is 1505×959), so they are sharp on the web up to about 750 CSS px at 2× DPR.
   - The original vectors are still in git: `git -C /Users/adii/kitabwalah/kitabwalah-app show 5133db7^:frontend/src/assets/<Name>.tsx`. Sizes are in §2.1.
3. **DESIGN.md is out of date in several places.** Use these code values instead:
   - Cart flight: **220 ms**, a slide in from the left edge (`CART_FLIGHT_MS`, `app/src/context/CartAnimationContext.tsx`). DESIGN.md says 650 ms.
   - Banner autoplay: **3500 ms**, with a **600 ms** slide on `inOut(ease)` (`app/src/components/Banner/BannerCarousel.tsx:61-64`). DESIGN.md says 2.5 s.
   - Splash total: **600 ms** (`app/src/config/splashConfig.ts`). DESIGN.md says 1.1 s.
   - View-cart pill: fill `#FFEEAB`, edge `#FFCE08` (`ViewCartBar.tsx:29-30`). DESIGN.md §17.4 says solid yellow with a `#E0AE00` edge.
   - Category gradients: 4-stop hex values (`app/src/config/categoryConfig.ts`). DESIGN.md §8.1 lists older rgba pairs.
   - `src/utils/layoutAnimation.ts` **no longer exists**.
   - The Print FAQ chevron **is** animated now: 200 ms, `out(cubic)`.
4. **The "Prints delivered for FREE" headline needs checking before it is copied.** The app's PrintHero hard-codes it (`app/src/components/Print/PrintHero.tsx`). Charges phase 1, live since 2026-12-05, added a per-pincode print delivery charge. On the web, show "free" only when `quote.delivery` / the charge for the pincode really is zero. Do not copy the string as it is.
5. **No silent defaults.** The app pre-selects B&W, A4, single sided, no binding and portrait (`PrintStoreScreen.tsx` `useState('bw')` etc.). The web's `PrintStore.tsx` correctly starts these as `null`. Keep the web behaviour. Copy the app's look, not its defaults.
6. **There may be a 390 px overflow on the web.** In headless Chrome at 390 px, `/` and `/print` render wider than the viewport: the search field, the category grid and the print cards are cut off on the right (`home-390.png`, `print-390.png`). Check this in DevTools device mode. Headless Chrome can misreport narrow windows, but if it is real it is a P0.

---

## 1. Design tokens

### 1.1 Colour palette: FIGMA_COLORS, the source of truth (`app/src/theme/colors.ts`)

| Token | Hex | Where the app uses it |
|---|---|---|
| grey50 | `#F0F0F0` | OTP box default background |
| grey100 | `#D0D0D0` | Card borders (product image box, TimerCard, tiles, LoginPopup) |
| grey200 | `#B9B9B9` | OTP default border |
| grey300 | `#989898` | Inactive bottom-tab label/icon, radio ring, search icon |
| grey400 | `#858585` | RevisionCTA headings, chevrons, muted captions |
| grey500 | `#666666` | PrintHero bullets and helper text, section subtitles, used-books sub-lines |
| grey600 | `#5D5D5D` | Welcome subtitle, OTP resend |
| grey700 | `#484848` | Struck MRP on cards |
| grey800 | `#383838` | Section subtitle (old), toast message text |
| grey900 | `#2B2B2B` | **Main dark ink**: titles, print headings, labels on yellow buttons, active tab |
| pageGrey | `#F4F6FB` | Page behind white cards (lists, settings, checkout, PrintOrders) |
| yellow50 | `#FFF9EE` | Icon tiles (used-books "sell" card), PDP category badge, OTP success |
| yellow100 | `#FFEBC9` | Gold icon box background (50% alpha) |
| yellow400 | `#FFCC73` | — |
| yellow500 | `#FFBF50` | Rating bars, OTP success border, gold icon border |
| yellow600 | `#E8AE49` | — |
| yellow900 | `#6B5022` | — |
| brandYellow | `#FED11C` | **The brand colour**: CTAs, spinners, cart, avatar, TimerCard strip, heart on RevisionCTA |
| green50 | `#E7F8F0` | Success surfaces |
| green400 | `#41C588` | — |
| green500 | `#12B76A` | OTP verified tick, NumberVerified tick |
| green600 | `#10A760` | Discount text, delivered, savings, order stepper |
| green700 | `#0D824B` | — |
| green900 | `#084D2D` | — |
| red50 | `#FEECEB` | OTP error background |
| red400 | `#F36960` | — |
| red500 | `#F04438` | Errors, Profile danger row, unread badge |
| red600 | `#DA3E33` | — |
| primaryRed600 | `#D92D20` | — |
| redDamask | `#D86843` | — |
| orange400 / 500 | `#F9A63A` / `#F79009` | — |
| blue900 | `#133C69` | — |
| textSubtext500 / primaryGray500 | `#717680` | Sub-text |
| textTags700 | `#414651` | Tags |
| codGray | `#1A1A1A` | Primary text (`COLORS.primaryText`) |
| doveGray | `#6B6B6B` | — |
| whites50 / 200 / 800 / 900 | `#FFFFFE` `#FDFDFC` `#8A8A88` `#696968` | Bottom tab bar background (`#FFFFFE`) |
| m3OnSurface / Variant | `#1D1B20` / `#49454F` | — |

### 1.2 Colours outside FIGMA_COLORS that the print, home and cart screens use

| Hex | Role | Source |
|---|---|---|
| `#FED11F` | AppButton primary background (one channel off brand yellow). Disabled: `rgba(254,209,28,0.52)` | `Buttons/AppButton` |
| `#F4C300` | Product-card "+" border and glyph (`ADD_YELLOW`) | `Products/ProductCard.tsx:102` |
| `#FBECC4` → `#FFCD06` | Product stepper radial fill (stop 0.27 → 1) | `ProductCard.tsx:144-147` |
| `#FFC72C` | Amber: print option selected border, Print spinner, pull-to-refresh, "Buy again"/"Track" | `PrintStoreScreen.tsx` |
| `#FFFDF9` | Print option selected background | `PrintStoreScreen.tsx` `optionCardSelected` |
| `#FFC000` | Catalog accent (older "+", View All) | DESIGN.md §4.1 |
| `#EAB308` | Focus border, selected picker row, current timeline step | `COLORS.accentYellowDark` |
| `#F5B800` | Gold selection border, Profile badge | `COLORS.yellowAccent` |
| `#FFEEAB` / `#FFCE08` | View-cart pill fill / edge; thumbnail shadow `#7A5A00` | `Cart/ViewCartBar.tsx` |
| `#FFDB4A` | Wishlist toast background (text `#212529`, heart `#F04438`) | `Toast/WishlistToast.tsx` |
| `#252C37` | Section title ink (`SECTION_TITLE_COLOR`, BigBasket), OrnateHeading, stepper ink | `Header/SectionHeader.tsx:41` |
| `#E2E8F0` | **Default border**; skeleton base | `COLORS.border` |
| `#E5E7EB` | Instructions textarea border, ProgressFill track | Print, Motion |
| `#F1F5F9` | Muted surface, dividers, modal row divider | — |
| `#F8FAFC` | Subtle surface (icon tile on "My print orders", guest circle) | — |
| `#64748B` / `#94A3B8` | Secondary text / chevrons and placeholders | — |
| `#7E7E7E` | Print secondary text (`COLORS.secondaryText` from theme.ts) | — |
| `#EF4444` | Print errors, trash icon | — |
| `#15803D` | Print delivery-promise line (time icon and text) | `PrintStoreScreen.tsx`, `PrintOrdersScreen.tsx` |
| `#E53E3E` | Address pin in PrintAddressPicker | `Print/PrintAddressPicker.tsx` |
| `#0066FF` | Upload source sheet action text (iOS style) | `UploadBottomSheet/SourceSelection.tsx` |
| `#0052FF` | Upload progress fill and "Cancel Upload" | `UploadingDocument.tsx` |
| `#EEF2F6` | Upload progress track | same |
| `#1E2026` | Floating round dark close button | same |
| `#B8EC9B`, `#F4F6F8`, `#E1E7EC`, `#DBEAFE` | Scan illustration: clip bar, paper, text lines, accent line | `UploadDocumentIllustration.tsx` |
| `#A2E085` / `#80E060` | Scan beam / its glow | same |
| `#8E9AAF`, `#475569` | Source sheet subtitle / title | `SourceSelection.tsx` |
| `#707070`, `#757575` | Uploading counter / policy line | `UploadingDocument.tsx` |
| `#D9D9D9` @ 0.79 | Ellipse behind the printer art | `Print/RevisionCTA.tsx` |
| `rgba(144,144,144,0.16 / 0.19)` | Graph-paper grid stroke (SafeHands / Revision) | `ColumnRowBoxSvg` |
| `#FBD96C`, `#C21807` | TimerCard sunburst, colon | DESIGN.md §4.2 |
| `#0C0C0C` | Splash background | `COLORS.backgroundDark` |
| `#E4E4E4` | Banner placeholder until the image loads | `BannerCarousel.tsx:455` |
| `#EBEDDA` + `#10A760` | Card discount chip background + border/text | ProductCard |
| `#8A8A8A` + `#FFCC00` | Card rating chip background + star | ProductCard |

Print-order status tones (`app/src/screens/PrintOrdersScreen.tsx`):

| Status | Label | Background | Text |
|---|---|---|---|
| pending | Awaiting payment | `#FFFBEB` | `#B45309` |
| confirmed / printing / ready | Confirmed / Printing / Ready | `#EFF6FF` | `#1D4ED8` |
| completed | Completed | `#ECFDF5` | `#047857` |
| cancelled | Cancelled | `#FEF2F2` | `#B91C1C` |
| fallback | — | `#F1F5F9` | `#334155` |

Gradients:

| Where | Value |
|---|---|
| Home header | `rgba(251,199,20,0.45)` → `rgba(255,255,255,0.95)` at stops 0.275 / 0.911. Home now takes a tint of the current banner; DESIGN.md §17.6 |
| Print header and hero fade | `rgba(254,214,51,0.33)` (`PRINT_HEADER_TOP`) → `rgba(254,214,51,0.26)` (`PRINT_HERO_FADE_FROM`) → `#FFFFFF` over 89pt (`Header/PrintHeader.tsx:13-14`, `PrintHero.tsx`) |
| Cart header wash | `#FFF3B0` → `#FFFBEA` → `#FFFFFF` at [0, 0.45, 1], 240 tall |
| Category headers | 4 stops at [0, .3, .6, .8] (`categoryConfig.ts`): Used Books `#99C3FF #BED8FF #E5F0FF #FFF` · Same Day `#FFD2A6 #FFE1C3 #FFF3E6 #FFF` · Stationery `#FFC0D4 #FFD7E4 #FFEFF4 #FFF` · Notebooks `#B9E5DF #CFEEEA #ECF8F6 #FFF` · Novels `#DCCBF7 #E8DCFA #F5EFFD #FFF` · Gift `#F6C5EA #F9D8F1 #FDEFFA #FFF` · Combo `#C9E7B5 #D9F0CB #EFF8E8 #FFF` · Deals `#FFBFA8 #FFD3C3 #FFEDE5 #FFF` · School Books `#A0C6FF #BDD8FF #ECF4FF #FFF` · New Books `#F2B4B4 #F6CFCF #FCECEC #FFF` · Fiction `#CCCFFF #CCCFFF #EEEFFF #FFF` · IIT/JEE `#FFEFAD #FFF4CB #FFFCEA #FFF` · Toys `#D1FFCC #D6FFD1 #E9FFE7 #FFF` · NCERT `#F0E7E6` flat · College `#A6D3C4 #BBD9CB #D9E2D7 #F3EBE2 #F6EDE4` · Gov Jobs `#EADDD0 #ECE1D4 #F1E5DA #F2E7DC #F4EAE0` · Non-Fiction `#F1CFC0 #F1E4DB #F2F3EE #F4FAF6` · fallback `#DCE3EE #E8EDF4 #F5F7FA #FFF` |
| Category directory tiles (no image yet) | Cycled `#FFF4D6 #E8F1FB #FDECEF #E9F6EE #F1ECFB #FFF0E3` (`components/Home/CategoryDirectory.tsx`) |
| Skeleton sweep | white at 0 / .35 / .75 / .35 / 0, horizontal, skewX −20°, on base `#E2E8F0` |
| PrintCarSvg glow | radial `#FED11C` @ 0.12 at 0/45/80 %, then 0 |

Scrims:

| Value | Use |
|---|---|
| `rgba(0,0,0,0.45)` | Sheets |
| `rgba(0,0,0,0.4)` | Picker and confirm dialogs (the print paper and binding pickers) |
| `#000` at 0.48 | Upload sheet |
| `rgba(0,0,0,0.5)` | Centred dialogs |
| `rgba(255,254,254,0.68)` | White scrim behind LoginPopup |

### 1.3 Typography (app)

- House font: **Open Sans**. `common/ScaledText` draws every Text in Open Sans at the requested weight, using the nearest of 400/600/700/750/800 (500 maps to 600).
- Display extras:
  - **Lora Bold Italic**: OrnateHeading "Shop by Category", 24/32 `#252C37`
  - **Anton**: TimerCard "EXAM COUNTDOWN", 30/36, ls 3.8
  - **Montserrat**: TimerCard subline, 10, ls 0.7
  - **Playwrite US Trad**: splash tagline "More Than Just Books", 15, white, 0.88 opacity
  - **Happy Monkey**: welcome speech bubble, 14.22/20.3
  - **DM Sans Medium**: loader messages, 14 `#4B5563`

Roles used on the print, home and cart screens:

| Role | Spec |
|---|---|
| Home section title | Open Sans 750 18/24 ls −0.3 `#252C37` (`SECTION_TITLE_TYPE`) |
| Section subtitle | 400 12/16 `#666666` |
| Screen title | 800 18 (`ScreenHeader`) |
| Print section title ("Uploaded Files", "Printing options", "Your print details") | 800 16/22 `#2B2B2B` |
| Print hero heading | 700 16/22 ls −0.3 `#2B2B2B`; "FREE" 800 |
| Print bullets and helper | 400 10/14 ls −0.1 `#666666` |
| Option card title / price | 700 13 `#1A1A1A` / 11 `#7E7E7E` |
| Option group label | 600 12.5 `#1A1A1A` |
| Details row | label 500 13 `#7E7E7E`, value 600 13 `#1A1A1A`; Grand Total label 700 15, value 800 17 `#2B2B2B` |
| FAQ heading | 800 18/24.5 ls −0.3 `#212121` |
| Revision CTA | "Last minute" 800 18.5/25.2 ls −0.29; "revision sessions!" 800 28/38.1 ls −0.47; footer 600 12/16.3; all `#858585` |
| Category tile label | 600 11.5/15 `#2B2B2B`; group title 700 15/20 |
| Product card | title 600 11 `#17120F` (2 lines); price 600 16 `#1A1A1A`; MRP 400 12 `#484848` struck |
| Sheet title (upload) | 700 20 (uploading) / 22 (success) `#2B2B2B` |

The web fonts chosen today are General Sans for display and Hind for text (`web/docs/FONTS.md`). Open Sans was rejected there as an "anti-slop banned default". **This is the owner's call.** The roles above carry over to any family. On the web, step sizes up for desktop:

| Role | Mobile | ≥1024 |
|---|---|---|
| Section title | 18/24 | 22/28 |
| Page title | 22/28 | 32/40 |

### 1.4 Radius, spacing and shadow (app)

**Radius:**

| Value | Use |
|---|---|
| 12 | **Default**: buttons, inputs, file rows, option cards, details card, steppers |
| 16 | Hero upload card, "My print orders" card, order cards, toast |
| 14 | Category tiles |
| 10 | Upload button, small CTAs, image box |
| 8 | Icon tiles |
| 22 / 20 | iOS source sheet cards |
| 24 | Sheet top corners |
| 999 | Pills, search bar, round buttons |

**Spacing:**
- Scale: 2 / 4 / 6 / 8 / 10 / 12 / 14 / 16 / 20 / 24 / 32, with **16 as the anchor**.
- 16 page gutter, 12 between cards, 12–16 card padding.
- Print section gap 24 (`sectionSpacing`).

**Shadows** (React Native recipes, translated to CSS):

| Name | CSS | App use |
|---|---|---|
| hairline | `0 1px 3px rgba(0,0,0,.04)` | small cards |
| soft | `0 2px 10px rgba(0,0,0,.08)` | **PrintHero upload card** (exact) |
| raised | `0 4px 8px rgba(0,0,0,.08)` | banner card, "+" button |
| floating | `0 4px 10px rgba(0,0,0,.12)` | menus, dialogs, toast |
| sheet | `0 -4px 10px rgba(0,0,0,.10)` | bottom sheets, upload cards |
| ios-card | `0 4px 10px rgba(0,0,0,.10)` / cancel `0 2px 6px rgba(0,0,0,.08)` | upload source sheet |
| dark-button | `0 4px 6px rgba(0,0,0,.20)` | floating close |
| yellow-glow | `0 2px 6px rgba(254,209,28,.25)` | Place-order and primary CTAs |
| status-glow | `0 0 10px 0 <c>` ↔ `0 0 14px 2px <c>`, 700 ms half-cycle | current order step |

### 1.5 Interaction primitives (`app/src/components/Motion/*`)

These five components are the app's whole motion vocabulary. They map to CSS or Motion one for one.

| App primitive | Spec | Web port |
|---|---|---|
| `PressableScale` | scale to 0.96 by default (0.97 cards, 0.88 icon buttons, 0.85 page steppers) in **90 ms**; release spring `damping 14, stiffness 320, mass 0.6` | CSS `:active{transform:scale(.96)}` with `transition: transform 90ms`; or Motion `whileTap={{scale:.96}}` with `transition={{type:'spring',damping:14,stiffness:320,mass:.6}}` |
| `FadeInView` | opacity 0→1, translateY 8→0, **240 ms** `out(cubic)`, stagger `index×40 ms` capped at 240 ms | `@keyframes kw-rise` + `animation: kw-rise 240ms cubic-bezier(.215,.61,.355,1) both; animation-delay: calc(var(--i)*40ms)` |
| `PopOnChange` | 1 → scale (1.25 by default; 1.2 radio dot, 1.12 page count, 1.1 total) in 110 ms, then spring `damping 9, stiffness 280, mass 0.6`; never on mount | Motion `animate={{scale:[1,s,1]}}` keyed on the value; or a CSS class toggled for 300 ms with `cubic-bezier(.34,1.56,.64,1)` |
| `AnimatedCount` | digits roll: the old value leaves 12 px up/down in 140 ms, the new one enters in **180 ms** `out(cubic)`; direction follows the sign; tabular numbers | Motion `AnimatePresence` + `key={value}`; or two stacked spans with `overflow:hidden` |
| `ProgressFill` | fill 320 ms, filled `#1E8E3E`, track `#E5E7EB`, 4 px track, 10 px dots that pop when reached (spring 10/300/0.6) | CSS `transform: scaleX()` on a fill |

Easing conversions:

| React Native | CSS |
|---|---|
| `out(quad)` | `cubic-bezier(.25,.46,.45,.94)` |
| `out(cubic)` | `cubic-bezier(.215,.61,.355,1)` |
| `inOut(quad)` | `cubic-bezier(.455,.03,.515,.955)` |
| `in(quad)` | `cubic-bezier(.55,.085,.68,.53)` |
| `inOut(ease)` | `cubic-bezier(.42,0,.58,1)` |
| `bezier(.25,.1,.25,1)` | `ease` |

React Native `Animated.spring({tension, friction})` converts to `stiffness = (tension−30)×3.62+194` and `damping = (friction−8)×3+25`:

| tension / friction | stiffness / damping |
|---|---|
| 65 / 8 (upload sheet) | **321 / 25** |
| 65 / 11 (standard sheet) | **321 / 34** |
| 40 / 4 (tab icon pop) | **230 / 13** |

### 1.6 Proposed web token map (replaces the `@theme` block in `web/app/globals.css`)

Semantic names, matched to the app. Where an app colour fails WCAG AA for small text on white, the AA-safe stand-in is noted. "Better than the app" means keeping the brand look and passing AA.

```css
@theme {
  /* Grounds */
  --color-page: #ffffff;            /* app screen bg */
  --color-page-grey: #f4f6fb;       /* FIGMA pageGrey: lists, account, checkout, print orders */
  --color-surface: #ffffff;         /* cards */
  --color-surface-subtle: #f8fafc;  /* icon tiles, read-only fields, zebra rows */
  --color-surface-muted: #f1f5f9;   /* chips, dividers, secondary buttons */
  --color-surface-warm: #faf8f5;    /* sticky bottom bars, tracking card */
  --color-plate: #f7f7f7;           /* product image box hsl(0,0%,97%) */

  /* Ink */
  --color-ink: #1a1a1a;             /* codGray, body text */
  --color-ink-strong: #2b2b2b;      /* grey900, headings, labels on yellow */
  --color-ink-heading: #252c37;     /* section titles */
  --color-ink-2: #484848;           /* grey700 */
  --color-ink-3: #666666;           /* grey500, 5.7:1 on white */
  --color-ink-4: #717680;           /* textSubtext500, 4.6:1; use instead of #7E7E7E/#858585/#94A3B8 for small text */
  --color-ink-muted: #858585;       /* grey400, only >=18px or decorative (Revision CTA) */
  --color-placeholder: #717680;     /* app uses #94A3B8 (2.6:1, fails) */

  /* Lines */
  --color-line: #e2e8f0;            /* canonical border */
  --color-line-card: #d0d0d0;       /* grey100: product image box, timer card */
  --color-line-strong: #cbd5e1;     /* dashed dividers, unchecked boxes */

  /* Brand */
  --color-brand: #fed11c;           /* brandYellow */
  --color-brand-deep: #f4c300;      /* ADD "+" border/glyph */
  --color-brand-amber: #ffc72c;     /* print selected border, print spinner */
  --color-brand-focus: #eab308;     /* focus ring, selected picker row */
  --color-brand-gold: #f5b800;
  --color-brand-50: #fff9ee;        /* yellow50 icon tiles */
  --color-brand-100: #ffebc9;
  --color-brand-select: #fffdf9;    /* selected option card bg */
  --color-brand-pill: #ffeeab;      /* view-cart pill */
  --color-brand-pill-edge: #ffce08;
  --color-brand-toast: #ffdb4a;
  --color-on-brand: #2b2b2b;        /* never white on yellow */

  /* Status */
  --color-ok: #10a760;              /* green600: fills, icons, >=18px text (3.1:1) */
  --color-ok-text: #0d824b;         /* green700 for small text (4.9:1) */
  --color-ok-promise: #15803d;      /* delivery promise line */
  --color-ok-ground: #ecfdf5;
  --color-bad: #f04438;  --color-bad-strong: #dc2626;  --color-bad-ground: #fef2f2;
  --color-warn: #b45309; --color-warn-ground: #fffbeb; --color-warn-line: #fde68a;
  --color-info: #1d4ed8; --color-info-ground: #eff6ff;
  --color-star: #ffcc00;

  /* Upload flow (app-specific, kept for parity) */
  --color-upload: #0052ff;  --color-upload-track: #eef2f6;
  --color-scan: #a2e085;    --color-scan-glow: #80e060;
  --color-close-dark: #1e2026;

  /* Radius */
  --radius-xs: 6px; --radius-sm: 8px; --radius-md: 12px; --radius-lg: 16px;
  --radius-tile: 14px; --radius-sheet: 24px; --radius-pill: 999px;

  /* Shadow */
  --shadow-hairline: 0 1px 3px rgb(0 0 0 / .04);
  --shadow-soft: 0 2px 10px rgb(0 0 0 / .08);
  --shadow-raised: 0 4px 8px rgb(0 0 0 / .08);
  --shadow-float: 0 4px 10px rgb(0 0 0 / .12);
  --shadow-sheet: 0 -4px 10px rgb(0 0 0 / .10);
  --shadow-cta: 0 2px 6px rgb(254 209 28 / .25);

  /* Gradients */
  --grad-header: linear-gradient(180deg, rgb(254 214 51 / .33), rgb(254 214 51 / .26) 60%, #fff);
  --grad-cart: linear-gradient(180deg, #fff3b0 0, #fffbea 45%, #fff 100%);

  /* Motion */
  --ease-out-quad: cubic-bezier(.25,.46,.45,.94);
  --ease-out-cubic: cubic-bezier(.215,.61,.355,1);
  --ease-in-out-quad: cubic-bezier(.455,.03,.515,.955);
  --ease-pop: cubic-bezier(.34,1.56,.64,1);
  --dur-press: 90ms; --dur-fast: 180ms; --dur-base: 240ms; --dur-sheet: 250ms;
}
```

Keep `--container-site: 1320px`. Keep `.hit-44`, `:focus-visible` (but switch to a 2 px `--color-brand-focus` ring) and the reduced-motion block.

---

## 2. Illustrations, Lottie, loaders and animations worth porting

### 2.1 Illustrations (static art)

Recommended path: copy the existing WebP to `web/public/art/<name>.webp` and render it with `next/image`, using an `alt` that says what it shows (or `alt=""` when the art is decorative). For art that must scale past about 750 px, or be recoloured, recover the vector from `5133db7^` and convert it with a script:
- `Svg`→`svg`, `Path`→`path`, `Defs`/`Stop`/`RadialGradient`/`LinearGradient`/`G`/`Ellipse`/`Rect` → lower case
- `strokeWidth`/`fillOpacity`/`stopColor` are already valid in React DOM
- put the result in `web/components/art/<Name>.tsx` as an `<img src>` of a static `.svg` file, not inline, because the files are 50–260 KB

| Art | App file | What it shows | Where the app uses it | Raster / vector size | Web target |
|---|---|---|---|---|---|
| HeroPrintSvg (= PrintHeroSvg) | `app/src/assets/HeroPrintSvg.tsx` → `raster/HeroPrintSvg.webp` | Large outlined "PRINT STORE" type in pale yellow, with the boy mascot holding a printed photo and winking | Print hero, 375×239, top 18pt cropped | 1505×959 webp 67 KB / vector 97 KB | `/print` hero art (right column on desktop, full-bleed on mobile) |
| PrintCarSvg | `raster/PrintCarSvg.webp` | Yellow delivery van "PRINTS ON THE WAY!", the mascot driving, papers flying, soft radial yellow glow | Inside the upload card, behind the text | 669×646 / vector 81 KB (viewBox 20 15 150 145) | Upload card art, Print service card on Home |
| PrintContentSvg | `raster/PrintContentSvg.webp` | "Your Documents are in Safe Hands", three tilted sticky notes (Your Privacy / Secure Printing / No Unauthorised Access), K logo and wordmark | SafeHandsSection, 375×294, over the grid | 1504×1180 / 257 KB | `/print` trust band |
| ColumnRowBoxSvg | `app/src/assets/ColumnRowBoxSvg.tsx` (vector, 2.8 KB) | Graph-paper grid, stroke prop | Behind SafeHands and Revision | viewBox 375×262 | CSS background instead: `background-image: linear-gradient(rgb(144 144 144/.16) 1px, transparent 1px), linear-gradient(90deg, …)`, cell size taken from the SVG |
| PrintMachineSvg | `assets/images/print-machine-pattern.webp` | Cream "kitabwalah" desktop printer printing a page, yellow sparkle marks | RevisionCTA, on a grey ellipse | 630×546 | `/print` closing band |
| PrintNotAvailableSvg | `raster/PrintNotAvailableSvg.webp` | Mascot looking worried; speech bubble with a crossed-out van; map with a pin | Print "not available in your area" | 592×392 | `/print` unavailable state |
| PopHeroSvg | `raster/PopHeroSvg.webp` | Mascot holding a "Sign up!" board, paper plane, map pin | LoginPopup hero | 781×490 | `web/components/auth/LoginModal.tsx` header; `/print` signed-out card |
| EmptyOrdersSvg | `raster/EmptyOrdersSvg.webp` | Mascot reading in an open box of books | Orders empty state | 735×671 | Account orders empty state, print orders empty state |
| CartEmptySvg | `app/src/assets/CartEmptySvg.tsx` (vector 25 KB, viewBox 128×117) | Empty-cart illustration | ViewCart empty state | vector | `web/components/cart/CartPage.tsx` empty state (the web shows a line icon today) |
| HeroWishlistSvg | `raster/HeroWishlistSvg.webp` | "Wishlist" outlined type, mascot with a heart | Wishlist header | 1505×959 | `/account/wishlist` header |
| GiftHeroSvg | `raster/GiftHeroSvg.webp` | "Gift Card / Give them something to smile about.", mascot with a gift card, confetti | Gift card step 1 | 1505×959 | `/gift-cards` hero |
| GiftCardSvg | `raster/GiftCardSvg.webp` | Yellow gift card, ribbon and bow, "kitabwalah GIFT CARD" | Gift card preview, success, payment card | 1330×752 | `/gift-cards`, account gift cards |
| CouponHeroSvg | `app/src/assets/CouponHeroSvg.tsx` (vector + `images/coupon-hero-pattern.webp`) | Coupons hero | Coupons screen | 375×239 | `/account/coupons` header |
| PaymentRedirectionHeroSvg | `raster/PaymentRedirectionHeroSvg.webp` | Mascot sitting with a phone showing a lock, ₹ sign, paper plane | Payment pending ("Approve in …") | 1054×809 | Checkout and print payment pending overlay |
| LocationSvg | `raster/LocationSvg.webp` | Location prompt art | First-run LocationCard | 1005×358 | `web/components/layout/LocationPicker.tsx` empty state |
| WaveLineSvg | `raster/WaveLineSvg.webp` | Decorative wave line | School Essentials background | 1313×266 | Only if School Essentials is ported |
| TimerCardSvg | `app/src/assets/TimerCardSvg.tsx` (vector 3.6 KB, viewBox 383×258) | Sunburst `#FBD96C` with a yellow gradient | TimerCard background | vector | `web/components/home/TimerCard.tsx` (the web card is plain dark ink today) |
| KIconSvg + KitabwalahSplashSvg | `assets/SplashIcons/*` (vectors) | White K mark; wordmark | Splash | 63×62, 180×49 | Login modal and success moments (see 2.3) |
| CharacterAIChatSvg / Lite | `assets/CharacterAIChatLite.tsx` (3 webp layers + animated eyes) | The Kitabwalah boy, head and shoulders | Floating "Help" mascot, CommonPopup, UPI view | 186×216 per layer | Already on the web (`web/public/brand/mascot/*`, `components/assistant/Mascot.tsx`); add the blink and wave (2.3) |
| CharacterSadSvg | `assets/CharacterSadSvg.tsx` (vector, animated tear + blink) | Sad boy with a falling tear | Payment failed (`payment/components/PaymentMomentLayout.tsx`) | viewBox 31×36 | Payment failed page |
| BookStackSvg | `assets/WelcomeCard/BookStackSvg.tsx` | Small book stack | ExploreMoreButton | 19×12 | "See all" pill |
| Category strip icons | `assets/CategoryNavigationIcons/*.tsx` (vectors 1.6–17 KB, `isActive` outline/filled) | Line icons: All, Fiction, Non-Fiction, New Books, School Books, NCERT, IIT/JEE, College, Gov Jobs, Stationery, Notebooks, Novels, **Same Day** (36×19 speed lines), Gift, Combo, Deals, **Used Books** (26×28), Toys | Category strip | vector | `web/components/layout/HeaderClient.tsx` category strip, and the service cards (§4) |
| Bottom tab icons | `assets/BottomIcons/{Home,Printer,Bag,UsedBooks}IconSvg.tsx` (animated outline→filled) | Tab icons | Bottom tabs | vector | `web/components/layout/MobileNav.tsx` |
| PrintNotesSvg, DonateBooksSvg, BuyAgainSvg | `assets/*.tsx` (12×12, 14×14, 10×9) | Small quick-action glyphs | Profile QuickActions | vector | Account overview quick actions |

### 2.2 Lottie files

All three are plain JSON. Each has a single precomp and **no images**, and `Loading.json` has no mattes or masks (the comment in `KWLoader/index.tsx` says so). Port with **`lottie-web`**, loading the `lottie_light` SVG renderer by dynamic import. Mount it only while it is visible. Under `prefers-reduced-motion`, show the first frame (or the last frame for the tick). `@lottiefiles/dotlottie-react` also works: convert to `.lottie` to cut the file size, at the cost of a WASM player. Both are free and MIT-licensed, so neither is a paid service. Put the files in `web/public/lottie/`.

| File | Canvas / fps / length | What it shows | App use | Web use |
|---|---|---|---|---|
| `app/src/assets/Loading/Loading.json` (159 KB) | 300×223.35, 60 fps, 120 frames (2.0 s loop), 97 layers: "Bag", "Rotating Icons", "Notebook Animation", "Paint Brush animation" | The brand loader: a school bag with stationery icons circling and popping out | `KWLoader` with `useBreather`: full-page and section loading, print tab first check (size 220, messages) | `web/components/ui/KwLoader.tsx`: route `loading.tsx`, the print availability check, checkout "placing order" |
| `app/src/assets/GreenTick.json` (17 KB) | 3000×3000, 60 fps, 109 frames (1.82 s, play once), layers: tick, Circle 1–3, Confetti 1–7 | Green tick drawing in with rings and confetti burst | Upload success (140 box), payment verifying/success | Print upload success, `web/components/checkout/OrderSuccess.tsx`, print order placed |
| `app/src/assets/WelcomeCard/WelcomeCharcter.json` (191 KB) | 322×369, 60 fps, 120 frames (2 s loop), "Open Book animation" | Mascot with an opening book | NumberVerified welcome card | First successful login in `LoginModal` (2.3) |

**Breather policy** (port it exactly; `app/src/hooks/useBreather.ts`): this decides when the bag loader shows.
- Guard: **100 ms**. A load that finishes inside the guard never shows the loader.
- Fade in: **120 ms**.
- Minimum hold: **450 ms**.
- Fade out **180 ms**, cross-faded with the content (also 180 ms).
- Never shown when data is already cached.

Messages rotate every **1400 ms** with a **180 ms** fade, DM Sans Medium 14 `#4B5563`, 14 below the animation. Print messages: "Printing for you…", "Warming up the printer…", "Checking delivery to your area…", "Almost there…". Default messages: "Picking the best books for you…", "Stacking the shelves…", "Packing your school bag…", "Almost there…".

### 2.3 Animated sequences

| Sequence | App source | Exact spec | Web port and target |
|---|---|---|---|
| **Add to cart: "+" to stepper** | `app/src/components/Products/ProductCard.tsx` `CartStepper` | Square 32 (r8, corner r12), border 1.5 `#F4C300`, white, "+" glyph two bars 3.69/51 of the box. On add, the width springs to `size×132/61` (`damping 19, stiffness 260, mass .6`, about 160 ms, one overshoot to the left). The radial fill `#FBECC4`→`#FFCD06` and the "− n +" controls appear on the same frame. Closing fades in 160 ms. The count pops to 1.3 in 90 ms `out(quad)`, then spring 10/300. Ink `#252C37`, Open Sans 800 | `web/components/product/AddToCartButton.tsx`. Today it is a green outlined "ADD" button that swaps to a green stepper with no motion. Use Motion `layout` width or a CSS `width` transition with `--ease-pop` |
| **Fly to cart** | `app/src/context/CartAnimationContext.tsx` | A cart bitmap (`Cart/assets/cart-fly.png`) with the product thumbnail inside starts off-screen left at scale 1.15. It slides straight along the cart bar's level to the bar's cart icon in **220 ms** `out(quad)` and scales to 1. On landing the real icon bounces 1→1.12 (70 ms `out(quad)`)→1 (110 ms `inOut(quad)`) and the flyer fades in 60 ms. At most 5 at once. Waits up to 400 ms for the target | Web: a fixed-position clone of the cover image flies from the card's ADD button to the header cart button (desktop) or the floating cart pill (mobile). Use a FLIP with the Web Animations API: `element.animate([{transform: from}, {transform: to, scale: .4}], {duration: 450, easing: 'cubic-bezier(.25,.46,.45,.94)'})`. Then bounce the cart button (scale 1.12, 70+110 ms) and pop the badge (1.35 in 80 ms, spring 10/200). A longer path on desktop needs about 450 ms rather than 220. **Web addition:** the curved arc. Target: `web/components/cart/CartFly.tsx` with a Zustand event |
| **View-cart pill** | `app/src/components/Cart/ViewCartBar.tsx` | Slides in 200 ms `out(quad)`, holds 30 ms, expands from 55 to the content width in 150 ms with bezier(.25,.1,.25,1). Fill `#FFEEAB`, edge `#FFCE08`. Thumbnails fanned 8 apart (17×23, r3, white border, `#7A5A00` shadow). "View cart" over "N items · ₹total". Exits 250 ms `in(quad)` | Mobile only (<1024): `web/components/cart/CartPill.tsx`, sitting above `MobileNav`. Desktop keeps the header cart button with a count badge |
| **Upload scan** | `app/src/components/Print/UploadBottomSheet/UploadDocumentIllustration.tsx` | 120×120 viewBox: clip bar (38,12,44×7 r3.5 `#B8EC9B`), paper (32,17,56×72 r7 `#F4F6F8`), 4 rows of lines `#E1E7EC` + one `#DBEAFE`. Lines pulse opacity 0.6↔1, 800 ms each way. Beam 3 px `#A2E085` with a `#80E060` glow sweeps translateY 0→54 units, 1200 ms each way `inOut(quad)`, clipped to x 30–70 %, y 20–72 % | Plain inline SVG + CSS keyframes (`kw-scan 2.4s cubic-bezier(.455,.03,.515,.955) infinite alternate`; `kw-pulse 1.6s infinite`). Glow: `box-shadow: 0 1px 4px #80E060` on a div, or an SVG `filter: drop-shadow`. Target: `web/components/services/print/ScanIllustration.tsx` |
| Upload progress | `UploadingDocument.tsx` | Track 85 % (max 360) × 8, r4 `#EEF2F6`; fill `#0052FF` moved by translateX in 300 ms `out(quad)` on each progress tick | `transform: translateX(calc(var(--p) - 100%))` with `transition 300ms` |
| Upload sheet | `UploadBottomSheet.tsx` | Backdrop 0→0.48 in 250 ms; sheet springs up (tension 65 / friction 8 = stiffness 321, damping 25). Close: translate 250 ms, fade 200 ms | Mobile: bottom sheet (`web/components/checkout/Sheet.tsx` exists; add the spring). Desktop: centred dialog, scale .96→1 + fade 200 ms |
| **Skeleton shimmer** | `app/src/components/Skeleton/SkeletonShimmer.tsx` | Base `#E2E8F0`, radius 4 by default. One shared 1500 ms `inOut(ease)` loop sweeps a white gradient (0/.35/.75/.35/0) skewed −20°. Paused in the background | Replace `.skeleton` breathe in `globals.css`: `background: linear-gradient(100deg, #e2e8f0 30%, rgb(255 255 255/.75) 50%, #e2e8f0 70%) 0/300% 100%; animation: kw-shimmer 1.5s cubic-bezier(.42,0,.58,1) infinite`. Composite layouts to mirror: `HomeSkeletonLayout`, `BannerSkeleton`, `ExploreSkeleton`, `CollectionsSkeleton`, `TimerCardSkeleton`, CategoryDirectory skeleton (160×20 title + 8 square tiles r14) |
| **Toast** | `app/src/components/Toast/WishlistToast.tsx` | Pill 346 wide, min 36, r16, bg `#FFDB4A`, heart art 43×42 with a glow, text Open Sans 700 12/16.3 ls −0.3 `#383838`, "View" in `#2B2B2B`. Springs in (`damping 18, stiffness 180, mass .9`) with a 200 ms fade, holds about 2800 ms, leaves 350/300 ms. Lifted above the cart bar by 63 | `web/components/ui/Toast.tsx`: restyle the success/wishlist variant to this; keep the neutral and error variants on white with `--shadow-float`. Motion spring with the same parameters |
| **TimerCard** | `app/src/components/TimerCard/TimerCard.tsx` | 365×240 r13 card on the TimerCardSvg sunburst. "EXAM COUNTDOWN" Anton 30/36 ls 3.8, subline Montserrat 10. A white inner card 320×135 r13, border `#D0D0D0`, with a split top strip (150 `#FED11C` + rest `#D0D0D0`, 6 high), a 34 icon circle `#FED11C`, and 4 units (Days / Hrs / Min / Sec, 30×38 white boxes) with `#C21807` colons, updated every 1000 ms. Button via `TimerCardButton` | `web/components/home/TimerCard.tsx`: rebuild on the sunburst art. **Web addition:** roll the seconds digit with `AnimatedCount` (180 ms) |
| **Splash** | `app/src/screens/SplashScreen.tsx`, `config/splashConfig.ts` | On `#0C0C0C`: K icon fades in and scales 0.6→1 in 120 ms; the wordmark slides from +400 px in 260 ms; the tagline "More Than Just Books" (Playwrite) fades in 140 ms from −20 px; holds 80 ms. Total 600 ms | **Not a web splash** (it would delay LCP). Reuse the sequence in two places: (a) the header logo on first load, wordmark only, 260 ms; (b) the `LoginModal` success moment |
| **Welcome / NumberVerified** | `components/Welcome/WelcomeGrid/SingleColumn.tsx`, `WelcomeIllustrationCard.tsx`, `screens/NumberVerifiedScreen.tsx` | Welcome: 4 columns of book covers (91×95, r24, yellow-tint gradient `rgba(254,209,28,.30)`→`rgba(242,242,247,.25)`) scroll forever (24 s / 28 s linear) with 40 px white edge fades. Verified: `#FBCC47` backdrop + `#FEEBBA` layers, green tick spring (`damping 12, mass .8, stiffness 90`), then the WelcomeCharcter Lottie card (322×369, r27, border `#FED11F`) with a typewriter speech bubble (Happy Monkey 14.22, caret blink). Moves on after about 2.2 s | `web/components/auth/LoginModal.tsx`: the cover columns as the modal's left panel on ≥768 (CSS `translateY` loop, paused under reduced motion); the verified moment after OTP success (tick + Lottie, 2.2 s, skippable) |
| **Mascot** | `app/src/components/Mascot/FloatingMascot.tsx`, `assets/CharacterAIChatLite.tsx` | Tab 54 wide docked to the right edge; tucks to a 14 peek while scrolling (200 ms `out(cubic)`), comes back after 700 ms (260 ms `out(back(1.4))`); waves every 6000 ms (rotate ±8°: 140/180/180/140 ms); blinks at random 3–6 s (eye scaleY 0.05 for 70+70 ms); hides while the cart has items | `web/components/assistant/*`: the web button is a static yellow "Ask Kitabwalah" box. Add the blink (CSS on layer L1), the wave every 6 s and the tuck on scroll. Respect reduced motion |
| Status glow | `app/src/components/Orders/StatusGlow.tsx` | `box-shadow: 0 0 10px 0 c` (opacity .45) ↔ `0 0 14px 2px c` (.7), 700 ms half-cycle; off under reduced motion | Order timeline current step on `account/orders/[id]` |
| Banner carousel | `app/src/components/Banner/BannerCarousel.tsx` | Full-bleed, autoplay 3500 ms, slide 600 ms `inOut(ease)`, placeholder `#E4E4E4`, image fade 200 ms | `web/components/home/BannerCarousel.tsx` never autoplays (brief v2). For parity: autoplay 3500/600, paused on hover, focus, hidden tab and reduced motion |
| Section entrance | `app/src/screens/HomeSections.tsx:625` | The first 4 Home rows fade and rise 14 px in 260 ms, once per session | Optional (brief v2 bans fade-up). If allowed: first viewport only, `kw-rise` 260 ms |
| Category tab slide | `components/Tabs/CategoryNavigation/CategoryNavigation.tsx` | White active tile slides 110–240 ms `out(quad)` (110 + 0.5/pt), colours cross-fade 120 ms | Web header strip: underline/tile slide with a CSS transform |
| FAQ accordion | `app/src/components/Print/FAQItem.tsx` | Chevron rotates 180° in 200 ms `out(cubic)`; answer fades in over 180 ms, rising 4 px; several can be open | `<details>` + CSS `grid-template-rows: 0fr→1fr` 200 ms |
| Sad character | `assets/CharacterSadSvg.tsx` | Tear falls 3.2 units in 1300 ms `in(quad)` after a 500 ms delay; opacity 0→1 (500), hold 800, →0 (500); blink as above | Payment failed state |

Web dependencies this needs: `motion` (MIT) and `lottie-web` (MIT). Everything else is CSS.

---

## 3. Print store

### 3.1 The app's print flow, screen by screen

Sources:
- `app/src/screens/PrintStoreScreen.tsx` (1582 lines)
- `app/src/components/Print/**`
- `app/src/screens/SelectPaymentMethodScreen.tsx` (PRINT context)
- `app/src/screens/PrintOrdersScreen.tsx`

**A. Entry and availability**
- **Header.** As a tab: `PrintHeaderTopBar` (address and wallet) plus `PrintHeaderSearch` (sticky) on `rgba(254,214,51,0.33)`. As a pushed route: `ScreenHeader` titled "Print Store" on the same tint.
- **Availability check.** The screen checks serviceability for the selected address's pincode, then the header location, then the fallback `110001`. The form shows only where `printEnabled` is true.
- **First check.** The bag Lottie shows at 220 wide with the print messages, through the breather policy (§2.2).
- **States:**
  - *Guest:* a 96 circle `#F8FAFC` with border `#F1F5F9` and lock icon 44 `#94A3B8`; "Login required" 800 20/27; "Please log in to access this feature." 14/20; AppButton "Continue" (max 280).
  - *Unavailable:* PrintNotAvailable art at 170×112; "Sorry, we currently do not deliver in your area"; "We're working on expanding our delivery network."; an outline "Change Delivery Location" button (h40, r10, 12 text); padding 24/32.
  - *Error:* `alert-circle-outline` 48 `#EF4444`, "Serviceability check failed", the message, "Retry".
- **Refresh.** Pull to refresh in `#FFC72C`. Coming back to the tab after the stale interval re-checks serviceability and prices silently.

**B. Landing (available).** The four blocks fade in with `FadeInView` index 0–3: 240 ms, 8 px rise, 40 ms stagger.

1. **PrintHero** (`components/Print/PrintHero.tsx`)
   - HeroPrintSvg at full width (max 375), height `w×239/375 − 18`, with its empty top 18 cropped off. A gradient `rgba(254,214,51,0.26)`→white, 89 tall, continues the header colour.
   - Upload card, 16 below: mx16, white, **r16**, border 0.5 `rgba(0,0,0,.08)`, shadow `0 2 10 rgba(0,0,0,.08)`, padding 12 / 18 / 9 / 17, overflow hidden.
   - The van (PrintCarSvg 150×145 card units) sits absolute at left `(20+175.69−7.2)·k`, top `1·k`, so it shows at the right, behind the text.
   - Heading: "Prints delivered for **FREE**" (see §0.4).
   - Bullets, 18 below: two rows, 4 px `#666` dots, gap 6: "Paper quality: 75 GSM" and "Prints starting at ₹{rate}/page". The rate is the cheapest live *single-side* rate from `GET /print/pricing`; "Low per-page prices" is the fallback.
   - Button, 25 below: "Upload Document" ("Uploading..." while busy), h39, r10, `#FED11F`, label 600 12/16 `#2B2B2B`.
   - Helper: "* PDF & DOCX · Max 50 MB/file", 10/14 `#666`, centred.
2. **"My print orders" link card**: mt12, mx16, h60, r16, border 0.5 `rgba(0,0,0,.12)`; icon tile 40, r8, `#F8FAFC`, `receipt-outline` 20; label 700 15 `#2B2B2B`; chevron 18 `#64748B`; press scale 0.96 / opacity 0.85.
3. **Upload sheet**, in three states (§2.3 has the motion):
   - *Source:* iOS action sheet, px12 pb16.
     - Main card r22 (shadow `0 4 10 .1`) with "Select a source" 700 16 `#475569`, then "Upload document(s) up to 50 MB each" and "PDF and DOCX supported" (500 13.5 `#8E9AAF`).
     - A `#E2E8F0` divider, then a row h54 "Upload Documents" 600 17 `#0066FF`.
     - A separate Cancel card r20, 10 below, 700 17 `#0066FF`.
     - Photo and Scan rows exist in code but are hidden (PDF and DOCX only).
   - *Uploading:*
     - A dark round close button (52, `#1E2026`) floats 26 above the card, which has top r24, pt38 px20 pb24.
     - "Uploading Document" 700 20 `#2B2B2B`; "{done} of {total}" 500 14 `#707070`.
     - The scan illustration (120) with 18 above and below; the progress bar; "We don't print offensive or explicit content!" 500 14 `#757575`.
     - A `#F0F3F6` divider, then "Cancel Upload" 700 17 `#0052FF`.
   - *Success:* "Uploaded successfully" 700 22; "1 document" / "N documents" 500 15 `#666`; GreenTick Lottie in a 140 box, played once; pb40.
   - Upload rules: PDF or DOCX only, ≤50 MB each, at most `limits.maxItems` per order, uploaded one by one (`POST /print/documents`). Rejected files are listed in one alert, "Some files were not added".
4. **Configuration block** (shows once there is at least one file): px16, mt20.
   - **"Uploaded Files"** (800 16/22):
     - File rows: r12, border `#E2E8F0`, p12, gap 8, each fading in.
     - Each row has a doc icon 20, the name 600 13 (one line), and the size 11 `#7E7E7E` + " · set page count" when the server could not count pages.
     - A page stepper with −/+ icons 16 (scale 0.85 on press); "{n} pages" 600 12, minimum width 55, pops 1.12.
     - Trash 18 `#EF4444` in a 40 box (scale 0.88).
   - **"Printing options"** (24 above):
     - "Print Type": two option cards side by side, gap 12: h58, r12, border 1.5 `#E2E8F0`, white, px12. Selected: `#FFC72C` on `#FFFDF9`.
     - Each card has a radio 18 (ring 1.5 `#989898`; selected ring `#1A1A1A` with a 10 dot that pops 1.2), the title ("Black and white" / "Colour", 700 13) and the price "₹{rate}/ page" (11 `#7E7E7E`). Press scale 0.97.
     - "More Options" / "Less Options" toggle: h44, r12, border `#E2E8F0`, 700 13.5, chevron.
     - When expanded (fades in 200 ms, 6 px):
       - Paper Size and Binding dropdown fields (h44, r12). Each opens a fade modal picker: 80 % wide, r12, p20, overlay 0.4, title 800 16, rows py12 with a `#F1F5F9` divider. Rows show "A4 · ₹x/ page" / "Spiral · ₹y". The selected row is 700 `#EAB308` with a checkmark.
       - Then Print Sides cards (Single / Double sided) and Orientation cards (Portrait / Landscape). Orientation travels in `instructions`.
     - "Number of copies": a stepper h44, r12, with 44 wide −/+ buttons (scale 0.88) and an `AnimatedCount` number (700 14.5). Range 1 to `limits.maxCopies`.
     - "Instructions (optional)": textarea min 64, r10, border `#E5E7EB`, 13, placeholder "e.g. print pages 4–20 only", max 400 characters.
   - **"Your print details"**: card r12, border `#E2E8F0`, p16.
     - One line per file: "{name} ({pages} pages × ₹{unit} + ₹{binding} binding) × {copies}" and the line total.
     - Total pages; the discount line (label and %) when there is one; "GST ({x}%, included)".
     - A divider, then "Grand Total" with the value 800 17, which pops 1.1 when it changes.
     - The delivery promise: `time-outline` 14 + 700 13 `#15803D` (`printDeliveryLine(quote.delivery)`).
     - Below the minimum, a red line: "Minimum print order is ₹x".
     - While quoting: `ActivityIndicator #FFC72C`. Errors in red with a "Retry" link (`#EAB308`).
     - The quote is `POST /print/quote`, debounced 400 ms, GST included.
   - **Place Order**: AppButton, full width, 16 above, label Open Sans 700 15 `#2B2B2B`. Disabled until there are files, the area is available, a quote has arrived, nothing is quoting, and the minimum is met.
5. **SafeHandsSection**: 25 above; the 375×294 art over the grid (stroke 0.16).
6. **FAQ**: "FAQ" 800 18. Seven items, in this order:
   - What files can I upload…
   - How much does printing cost… (with the live starting rate)
   - How quickly will my prints be delivered… ("Same day if you order before 2 PM, otherwise the next day — always within 2 days.")
   - Are my documents safe…
   - What paper and print options… (A4, 75 GSM)
   - What happens to my uploaded file… (deleted after delivery; unordered files after 24 h)
   - Can I cancel or get a refund…
7. **RevisionCTA**: 40 above; the 375×285 frame.
   - Grid at 0.19.
   - Ellipse 171×163 `#D9D9D9` @ .79 at (101, 20); printer 164×141 at (102, 16.5).
   - "Last minute" / "revision sessions!" at y 195.
   - Heart 14 `#FED11C` + "Print with Kitabwalah" at y 271.

**C. Payment** (`SelectPaymentMethod`, `paymentContext: 'PRINT'`)
- **Summary card:** each document with its quote line, then the options summary, for example "Colour · A4 · Double sided · Spiral · Landscape · 2 copies". Then the discount, the amount, "GST (x%, included)" and the total.
- **Deliver to** (`PrintAddressPicker`): a card with a red pin `#E53E3E` 18, the address type, a 2-line address, and "Change" / "Select". It opens the shared `AddressSelectSheet`: "Add new address" on top, then the saved addresses, one tap to select.
- **Methods** (COD is refused for print):
  - "Pay by any UPI": UPI
  - "Cards": Credit / debit card
  - "Wallets": Kitabwalah Wallet
- **After paying:** `PaymentRedirection`. Pending shows PaymentRedirectionHeroSvg, "Approve in {method}", the amount in 42 OpenSans-Bold and a countdown in `#9E7E00`. Verifying and success use the GreenTick Lottie. Failure uses CharacterSadSvg plus icons 64 (`#F59E0B` cancelled, `#EF4444` failed).
- **After success:** the uploaded files are attached server-side. On refocus the store drops attached files and resets copies, instructions and More Options.

**D. Orders and status** (`PrintOrdersScreen`)
- **Page:** page grey `#F4F6FB` with white cards. The loader messages are "Fetching your print orders…" and "Almost there…". Pages hold 20 orders and load more as you scroll.
- **Card:**
  - "Order #{printOrderNumber}", "Placed {date}", and a status pill (tones in §1.2).
  - Per file: a 20 doc icon tile, the name, and a summary such as "12 pages · 2 copies · B&W · A4 · Single sided · Spiral".
  - An outline "View" button opens a five-minute presigned link. A 410 means the file was purged after completion.
  - The delivery promise line, the cancellation reason when cancelled, and the Total.
  - For paid orders, an outline "Download invoice" button (h40, r10, border `#E2E8F0`).
- **Empty state:** circle, "No print orders yet", subtitle, button.
- **There is no separate print status timeline screen in the app.** Status is the pill plus the promise line. Do not build a timeline for print on the web unless the backend sends steps.

### 3.2 The web print page today

From `web/components/services/print/PrintStore.tsx` and `print-1440.png` / `print-390.png`:
- Title "Print documents" and an underlined "My print orders" link.
- A "Delivery pincode" panel (a 6-digit field + "Check"), then a "Log in to print" panel and a numbered "How printing works" panel.
- A right-hand "Price" panel that says "Upload a document to see the price.".
- After login:
  - a dashed dropzone, with drag and drop
  - documents with a thin `ink-2` progress bar
  - options as radio groups and `<select>`s with **no defaults** (correct)
  - copies stepper, orientation and instructions
  - `PriceBox`, then `PrintCheckout` ("Deliver and pay": address + Razorpay / wallet)
- What it lacks:
  - no illustration, no yellow, no shadow
  - the only motion is the progress `width` and an opacity transition
  - 2px corners on warm paper
  - the FAQ, SafeHands and Revision bands are missing
  - no scan, success or loader moments
- `PrintOrders.tsx` has no "Download invoice" button (the app has one).

### 3.3 Web print-page spec (at least as good as the app)

Route `web/app/print/page.tsx`, component `web/components/services/print/PrintStore.tsx`. Keep the data logic and the no-defaults rule; replace the presentation.

**Bands, top to bottom:**

| # | Band | 1440 (container 1320, 12 columns, gap 24) | 390 (gutter 16) |
|---|---|---|---|
| 1 | **Hero** | Full-bleed `--grad-header` background, about 440 tall. Columns 1–7: H1 "Print store" (32/40, 800, `--color-ink-strong`); two bullet chips ("Paper quality: 75 GSM", "Prints starting at ₹{rate}/page" from pricing, hidden until loaded); then the **upload card**. Columns 8–12: HeroPrintSvg (`HeroPrintSvg.webp`, rendered 520×331, `alt="Print store"`, `priority`) | Art first, full width (390×249, top 18 cropped with `object-position` + a negative margin), then the upload card overlapping it by 18 (mx16) |
| 2 | **Upload card** | White, r16, border .5 `rgb(0 0 0/.08)`, `--shadow-soft`, p24. Inside, a **dropzone** (r12, dashed 1.5 `--color-line`, min-h 184, bg white) holding: headline (700 18/24; the "FREE" wording only when the delivery charge is 0, §0.4); bullets; "Upload document" button (h48, r12, `--color-brand`, 700 15 `--color-on-brand`, `--shadow-cta`); helper "PDF & DOCX · Max 50 MB/file" (12 `--color-ink-3`). PrintCarSvg 190×184 at the right edge, absolute, with its yellow glow | Same card at full width, p16; van 120×116 top-right; button full width h48 |
| 3 | **My print orders** link | Small link card in the hero, right under the upload card: h56, r16, border .5, icon tile 40 r8 `--color-surface-subtle`, label 700 15, chevron | h60 card, mt12, exactly as the app |
| 4 | **Workspace** (when signed in and available) | Two columns. **Left (cols 1–8):** "Uploaded files" list, then "Printing options". **Right (cols 9–12), sticky at `top: 128px`:** availability chip, "Your print details", "Deliver to", payment method, Place order | One column in the app's order; plus a sticky bottom bar (web addition, below) |
| 5 | **Trust band** | Full-bleed white with the CSS graph-paper grid. PrintContentSvg centred at 640×503 | Art at full width (390×306) |
| 6 | **FAQ** | Columns 2–11, `<details>` rows (py16, border-b `--color-line`, question 600 16, answer 15/24 `--color-ink-3`); heading "FAQ" 800 22. The app's 7 items with the live starting rate. Add `FAQPage` JSON-LD | Same, heading 18 |
| 7 | **Revision band** | Full-bleed grid; ellipse + PrintMachine art at 256×212; "Last minute" 800 24 and "revision sessions!" 800 40 in `--color-ink-muted`; heart + "Print with Kitabwalah" 600 14 | The app's 375×285 frame at 390 width |

**Workspace components (1440 / 390):**
- **File row:** r12, border `--color-line`, p12–14.
  - Doc icon tile 40 (r8, `--color-brand-50`), the name (600 14, ellipsis), and "{size} · {n} pages" (13 `--color-ink-4`).
  - A page stepper (h32, r8, buttons with `.hit-44`) with "{n} pages" in `AnimatedCount`.
  - Trash (`--color-bad`) with a confirm-free undo toast (web addition: "Removed {name}. Undo", 4 s).
  - Rows enter with `kw-rise` 240 ms, 40 ms stagger. On remove: height collapse 180 ms + fade.
- **Option groups:**
  - Each group is labelled (600 13) and holds option cards in a grid (desktop: 2 columns for Colour / Sides / Orientation; Paper size and Binding are **also option cards** on desktop, 3–4 per row with their price, instead of the app's modal pickers).
  - Card: min-h 58, r12, border 1.5 `--color-line`, p12, radio 18. Selected: border `--color-brand-amber`, bg `--color-brand-select`, radio dot pop (110 ms to 1.2, then `--ease-pop` 200 ms). Hover: border `--color-line-strong`. Press: scale .97, 90 ms.
  - **Nothing is selected at first.** Each group shows a "Choose one" hint in `--color-ink-4` until it is answered.
  - 390: Colour, then a "More options" toggle (h44, r12) that reveals Paper size, Binding, Sides and Orientation. Revealed with `grid-rows 0fr→1fr` in 200 ms plus an opacity 0→1, 6 px rise. **Exception:** Sides is required, so it stays visible above the toggle.
- **Copies:** stepper h44, r12, 44 px buttons, `AnimatedCount` (180 ms roll); limits from pricing.
- **Instructions:** textarea min-h 72, r12, border `--color-line`; focus border 1.5 `--color-brand-focus`; counter "{n}/400" bottom-right.
- **Your print details:** card r16, border `--color-line`, p16, white.
  - The rows as in the app; while quoting, the values drop to opacity .6 (no layout jump).
  - Grand total 800 20 with `AnimatedCount` + a pop of 1.1.
  - Delivery promise line in `--color-ok-promise`; the minimum-order warning in `--color-bad-strong`.
  - Until colour and sides are chosen: "Choose colour and sides to see your price".
- **Deliver to:** the app's PrintAddressPicker card (pin `#E53E3E`, type 700 14, 2-line address, "Change") opening the existing `web/components/checkout/AddressPicker.tsx` as a sheet (390) or popover dialog (1440).
- **Pay with:** two option cards with logos, "UPI, cards, netbanking (Razorpay)" and "Kitabwalah Wallet" (balance shown), neither pre-selected. No COD.
- **Place order:** full width, h52, r12, `--color-brand`, 700 16 `--color-on-brand`, `--shadow-cta`. Disabled: `rgb(254 209 28/.52)` with the text at opacity .8. Loading: a 20 px spinner in `--color-on-brand`.
- **390 sticky bar** (web addition; the app keeps the button inline): white, top hairline, safe-area padding, above `MobileNav`, holding "₹{total}" (800 18, `AnimatedCount`) over "{pages} pages" and a 52 high Place-order button. It slides up in 250 ms `--ease-out-quad` once a quote exists.

**States:**
- **Signed out:** the workspace becomes a card with PopHeroSvg (280×176), "Log in to print", one line, and a "Log in" button (opens `LoginModal`). The hero, upload card and FAQ stay visible. Upload opens the login modal first.
- **Checking availability:** KwLoader (bag Lottie at 220) in the workspace area with the four print messages, through the breather policy. On repeat visits with cached availability, nothing shows.
- **Pincode:** use the header's selected location (`web/components/layout/LocationPicker.tsx`) when it has a pincode. Otherwise the availability chip shows an inline 6-digit field + "Check" (as now). Chip states:
  - available: green dot + "Printing available at {pin}" + "Change"
  - checking: spinner
  - unavailable: band 4 becomes the PrintNotAvailable art (296×196), "Sorry, we currently do not deliver in your area", "We're working on expanding our delivery network.", an outline "Change delivery location" button (h44, r12)
- **Error:** alert icon in `--color-bad`, the message, and a "Retry" button.

**Upload flow (the app's three states):**
- Desktop: a centred dialog, 440 wide, r24, backdrop `rgb(0 0 0/.48)` fading in 250 ms, dialog scaling .96→1 in 200 ms `--ease-out-cubic`.
- 390: a bottom sheet with top r24, a spring (stiffness 321, damping 25), and the floating `#1E2026` close button 52 at −26.
- The source step only appears on mobile (one "Upload documents" action plus Cancel). Desktop goes straight to the file picker, or takes a drop.
- **Uploading:** "Uploading document", "{done} of {total}", the **scan illustration** (2.4 s alternate beam, 1.6 s line pulse), the progress bar (`--color-upload` on `--color-upload-track`, translateX 300 ms), "We don't print offensive or explicit content!", and "Cancel upload" (`--color-upload`).
- **Success:** "Uploaded successfully", "{n} documents", GreenTick Lottie 140 (1.82 s, once). It closes itself 600 ms after the Lottie ends, and the new file rows rise in.
- **Drag over the dropzone** (web only): border to `--color-brand-amber`, bg `--color-brand-select`, card scale 1.01 (150 ms). The van nudges 6 px to the right with `--ease-out-cubic` 300 ms. Under reduced motion: colour change only.

**Load choreography (first paint, ≥ no-preference motion):**

| t (ms) | Element | Animation |
|---|---|---|
| 0 | Hero background | none (static) |
| 0 | H1, bullets | `kw-rise` 240 ms |
| 40 | Upload card | `kw-rise` 240 ms |
| 80 | Hero art | opacity 0→1 + scale .98→1, 320 ms `--ease-out-cubic` |
| 200 | Van | translateX −24→0 + opacity, 420 ms `--ease-out-cubic` (web addition, runs once) |
| 120 | My print orders card | `kw-rise` 240 ms |
| in view | Trust band, FAQ, Revision | `kw-rise` 240 ms when 20 % visible (IntersectionObserver), once per session |

All loops (scan, pulse, Lottie) stop under `prefers-reduced-motion: reduce` and when the tab is hidden.

**Print orders page** (`web/app/print/orders/page.tsx`, `web/components/services/print/PrintOrders.tsx`):
- `--color-page-grey` background, white r16 cards with no outline.
- Status pills in the exact app tones (§1.2). File rows with an outline "View" button (h36, r10).
- Add the **"Download invoice"** outline button (h40, r10) for paid orders.
- Empty state: EmptyOrdersSvg (240×219), "No print orders yet", "Upload a PDF or DOCX and we print and deliver it.", and a "Print documents" button.
- Loading: KwLoader with "Fetching your print orders…".

---

## 4. Home service cards and category tiles

### 4.1 What the app does

**The app has no "service cards" row on Home.** Services are reached like this:

| Service | App entry point | Visuals |
|---|---|---|
| Print | Bottom tab 2 (`PrinterIconSvg`, animated outline→filled), Profile quick action "Print notes" (`PrintNotesSvg`), banners with `https://kitabwalah.com/app/print` | Print tab header tint `rgba(254,214,51,.33)`; hero art HeroPrintSvg + PrintCarSvg |
| Used books | Bottom tab 4 (`BottomIcons/UsedBooksIconSvg`), the "Used Books" category icon (`CategoryNavigationIcons/UsedBooksIconSvg` 26×28) | Category header gradient `#99C3FF → #BED8FF → #E5F0FF → #FFF`. The Used Books home has a "Have books to sell?" card (min-h 56, r12, border `#E2E8F0`, icon tile 36 r8 `#FFF9EE`, `pricetag-outline`, 700 14 / 400 12 `#666`, chevron `#858585`) and rails ("Like new", "Budget picks", each category) |
| Same-day | "Same Day" tab in the category strip (`SameDaySvg` 36×19, a monochrome line icon with speed lines, stroke `#2B2B2B`); same-day badges on cards (`ProductCard/SameDayIconSvg`, `GreenScooterIconSvg`) | Category gradient `#FFD2A6 → #FFE1C3 → #FFF3E6 → #FFF`; the strip tile is that colour lifted 30 % toward white (`stripTileTint`) |
| Request a book | `components/BookRequests/RequestProductCta.tsx` in search and no-results: a row ("Can't find it? **Request a product**", `add-circle-outline` 20, arrow `#858585`), a button ("We don't have it yet — request it") or a pill ("Request"); also from Profile and Help | No illustration; `#2B2B2B` ink, outline style |

**Category tiles** (`app/src/components/Home/CategoryDirectory.tsx`):
- Heading: **OrnateHeading** "Shop by Category" (Lora Bold Italic 24/32 `#252C37`, between two tapering rules with an 8-point sparkle 18 at each inner end).
- Groups: one per parent category ("All {name}" first, then its children), then "More to explore" for categories without children. Group title Open Sans 700 15/20 `#2B2B2B`.
- Grid: **4 columns**, gutter 16, column gap 10, row gap 14. The tile width is floored so the 4th tile never wraps.
- Tile: square, **r14**, admin image `cover` (120 ms fade), or a tint from `#FFF4D6 #E8F1FB #FDECEF #E9F6EE #F1ECFB #FFF0E3` with the initial letter (800 26 `rgba(43,43,43,.35)`) when there is no image.
- Label 600 11.5/15, 2 lines, 6 below. Press scale 0.95, opacity 0.85.
- Skeleton: a 160×20 title bar + 8 shimmer squares (r14).

### 4.2 The web today

- `web/components/home/Shortcuts.tsx` is a ruled strip: four 20 px line icons (`printer`, `recycle`, `bolt`, `book`) with a title and sub-line, hairline dividers, no colour, no art, no motion except underline on hover (`home-1440.png`).
- `web/components/home/CategoryGrid.tsx` is 4/6/**12** columns, 2px tiles, all on `#FFF3C2`, plain 17–20 px title, image zoom 1.03.

### 4.3 Web spec: service cards (`web/components/home/Shortcuts.tsx`)

Built only from app assets and app colours: the tints are the app's own category and print header colours, and the art is the app's.

| Card | Background | Art (bottom-right, `aria-hidden`) | Title / sub (keep the current web copy) |
|---|---|---|---|
| Print store | `linear-gradient(160deg, rgb(254 214 51/.33), #FFF9EE 55%, #fff)` | PrintCarSvg webp, 112×108 (desktop) / 72×70 (390) | "Print store" / "Upload a PDF, get prints delivered" |
| Used books | `linear-gradient(160deg, #99C3FF 0, #BED8FF 30%, #E5F0FF 60%, #fff 80%)` | `UsedBooksIconSvg` as an SVG, 48 px, stroke `#2B2B2B`, on a 64 white circle with `--shadow-hairline` | "Used books" / "Buy, sell or donate" |
| Same-day delivery | `linear-gradient(160deg, #FFD2A6 0, #FFE1C3 30%, #FFF3E6 60%, #fff 80%)` | `SameDaySvg` as an SVG, 56×30, on a 64 white circle | "Same-day delivery" / "Where your pincode allows" |
| Request a book | `linear-gradient(160deg, #DCE3EE 0, #E8EDF4 30%, #F5F7FA 60%, #fff 80%)` (app fallback tint) | Ionicons `add-circle-outline` (the app's request glyph), 32, on a 64 white circle | "Request a book" / "Tell us what you cannot find" |

Option (needs the owner's OK, because DESIGN.md §9.5 says "do not swap an icon for a different-looking one without approval"): use EmptyOrdersSvg (boy in a box of books) for Used books instead of the line icon.

- **Layout:**
  - 1440: 4 columns, gap 16, card h 132, r16, p20.
  - 768: 2×2.
  - 390: a 2×2 grid, gap 10, card h 112, p14; art scaled ×0.65; the sub-line is shown (the current web hides it below `sm`).
- **Type:** title 700 16/22 `--color-ink-strong` (390: 14/19); sub 400 13/18 `--color-ink-3` (390: 12/16), with a 2-line clamp.
- **Interaction:**
  - Hover (pointer devices): translateY −2 px and `--shadow-raised` in 180 ms `--ease-out-cubic`; the art nudges 4 px right (van) or rotates −6° (circle icons) in 240 ms.
  - Press: scale .97, 90 ms (`PressableScale`).
  - Focus: 2 px `--color-brand-focus` ring, offset 2.
- **Entrance:** none (the cards are above the fold; no fade-up).
- **Position:** keep it after the category grid, as now. The app reaches print and used books from the bottom tabs; the web's `MobileNav` already has Print and Used books, so on 390 this row is a second, richer entry.

### 4.4 Web spec: category tiles (`web/components/home/CategoryGrid.tsx`)

- **Heading:** port OrnateHeading as `web/components/home/OrnateHeading.tsx`. It is inline SVG: the star path is generated exactly as in `app/src/components/Header/OrnateHeading.tsx` (16 points with radii 12 / 6.2 / 2.4 around (12,12)), and each rule is `M0,2 L100,0 L100,4 Z` (left) / `M0,0 L100,2 L0,4 Z` (right) with `preserveAspectRatio="none"`, height 2.6. The title is Lora Bold Italic 24/32 (desktop 28/36) `--color-ink-heading`. Lora is not loaded on the web: either add it (OFL, about 25 KB for one subset weight) or ask the owner.
- **Grid:**
  - 390: 4 columns, gap 10 / row gap 14.
  - 768: 6 columns.
  - 1440: **8 columns**, not 12 (12 makes tiles about 96 px, smaller than the app's 80–90 pt × 1.6 desktop scale), gap 16 / row gap 20.
  - Grouping like the app: parent groups ("All {name}" first) and "More to explore" when the tree has children; otherwise one group.
- **Tile:**
  - Square, **r14**. Admin image `object-cover`, fading in over 120 ms on load.
  - Without an image: the cycled app tints `#FFF4D6 #E8F1FB #FDECEF #E9F6EE #F1ECFB #FFF0E3` + the initial (800 26, `rgb(43 43 43/.35)`). Replaces the single `#FFF3C2` and the generic book icon.
  - Label 600 12.5/16 (390: 11.5/15) `--color-ink-strong`, 2 lines, 6–8 below.
  - Hover: image scale 1.04 (300 ms `--ease-out-cubic`) + tile `--shadow-raised`. Press: scale .95, 90 ms.
- **Skeleton:** a title bar 160×20 r6 + 8 squares r14 with the shimmer (§2.3).

---

## 5. Gap list: app features vs web routes

Web routes checked from `web/app/**`. Priority:
- **P0**: blocks parity the owner asked for, or a likely bug
- **P1**: visible parity gap
- **P2**: nice to have

| App feature / screen | App source | Web | Status | Priority |
|---|---|---|---|---|
| Design tokens (white, r12–16, shadows, header gradient) | `src/theme/*` | `web/app/globals.css` (paper, 2px, flat) | **Different** (§0.1) | P0 (owner decision) |
| Possible 390 px horizontal overflow | — | `/`, `/print` | Seen in headless | P0 (verify) |
| Print store landing (hero art, van card, trust band, FAQ, revision) | `PrintStoreScreen`, `components/Print/*` | `/print` | Functional, unstyled; no art, FAQ or bands | **P0** |
| Print upload sheet (source / scan / success Lottie) | `UploadBottomSheet/*` | Inline dropzone + thin bar | Missing visuals | **P0** |
| Print option cards with live per-page price | `PrintOptionCard` | radios / selects | Restyle (keep no-defaults) | P0 |
| Print price card (line breakdown, pop, promise) | `PrintStoreScreen` details card | `PriceBox` | Partly there | P1 |
| Print not-available state with art | `PrintNotAvailable` | text only | Missing art | P1 |
| Print orders: status tones, View file | `PrintOrdersScreen` | `/print/orders` | Present | — |
| Print orders: **Download invoice** | `PrintOrdersScreen` `canDownloadPrintInvoice` | no invoice in `components/services/print` | **Missing** | P1 |
| Brand loader (bag Lottie + messages + breather) | `KWLoader`, `useBreather` | skeleton breathe only | **Missing** | P0 |
| Success tick Lottie | `GreenTick.json` | none (`OrderSuccess.tsx` is static) | **Missing** | P1 |
| Skeleton shimmer | `SkeletonShimmer` | opacity breathe | Different | P1 |
| Add-to-cart "+"→stepper spring | `ProductCard` `CartStepper` | green ADD / stepper, no motion | Different | P0 |
| Fly-to-cart + cart bounce + badge bump | `CartAnimationContext`, `ViewCartBar` | none | **Missing** | P0 |
| Floating View-cart pill (mobile) | `ViewCartBar`, `GlobalViewCartBar` | none | **Missing** | P1 |
| Wishlist toast (yellow pill, spring) | `WishlistToast` | generic `ui/Toast.tsx` | Different | P1 |
| Home service cards | (tabs, strip, CTA; §4.1) | `Shortcuts.tsx` plain strip | Restyle | **P0** |
| Category directory (OrnateHeading, groups, tints, r14) | `CategoryDirectory` | `CategoryGrid` 12 columns, one tint | Restyle | **P0** |
| Category strip with icons and per-category tints | `CategoryNavigation` + `CategoryNavigationIcons/*` | text-only strip (brief v2: "Myntra text strip") | Different | P1 |
| Category page header gradients | `categoryConfig.ts` | `web/components/listing/CategoryHero.tsx` | Check tints | P1 |
| Hero banner autoplay (3500 / 600) | `BannerCarousel` | `BannerCarousel` no autoplay | Different (brief v2) | P1 (owner decision) |
| TimerCard sunburst design | `TimerCard`, `TimerCardSvg` | `home/TimerCard.tsx` dark plain | Restyle | P1 |
| School Essentials (gradient + gradient title + WaveLine) | `components/SchoolEssentials` | not found | **Missing** | P2 |
| Trending near you (gradient section) | `components/Trending` | "Trending now" plain rail | Restyle | P2 |
| Exam season checklist | `components/Home/ExamChecklistSection.tsx` | not found ("checklist" only in FilterRail) | **Missing** | P2 |
| Endless feed + "You've explored every shelf" + See-all pill with 3 covers | `FeedSection`, `SeeAllPill` | rails + CategoryShowcase | Different | P2 |
| Mascot: blink, wave every 6 s, tuck on scroll | `FloatingMascot`, `CharacterAIChatLite` | static "Ask Kitabwalah" | Restyle | P1 |
| Welcome cover grid + verified moment | `Welcome*`, `NumberVerifiedScreen`, `WelcomeCharcter.json` | `LoginModal` | Missing visuals | P2 |
| LoginPopup hero (PopHeroSvg) | `common/LoginPopup` | `LoginModal` | Missing art | P1 |
| Empty states with art (cart, orders, wishlist) | `CartEmptySvg`, `EmptyOrdersSvg`, `HeroWishlistSvg` | line icons (`cart-1440.png`) | Missing art | P1 |
| Payment moments (pending hero, sad character on failure) | `payment/*` | checkout | Missing art | P2 |
| Coupons scratch card | `Coupons/components/ScratchSurface.tsx` | `/account/coupons`, no "scratch" in web | **Missing** | P2 |
| Gift card hero / card art | `GiftHeroSvg`, `GiftCardSvg` | `/gift-cards`, `/account/gift-cards` | Missing art | P2 |
| Home, PDP, search, listing, cart, checkout | various | `/`, `/product/[slug]`, `/search`, `/product-category/[...slug]`, `/shop`, `/cart`, `/checkout` | Present | — |
| Same-day screen grouped by real categories | `useSameDayAvailable`, Same-day screen | `/same-day` | Present | — |
| Used books home, detail, search | `usedbooks/screens/*` | `/used-books`, `/used-books/[slug]` | Present | — |
| List / sell / donate used books, my listings, my donations, donation certificates | `ListUsedBookScreen`, `MyUsedBookListings`, `DonateBooks`, `DonationCertificates` | `/used-books/sell` (`SellDonate.tsx`), `/certificate-verification` | Present | — |
| Reseller hub (register, sales, referrals, order detail) | `Reseller*` | `/sell` (`SellHub.tsx`) | Present (detail depth not checked) | — |
| Book requests (form, list, detail) | `BookRequests/*` | `/book-request` | Present | — |
| Orders, order detail, tracking, returns, refunds, reviews | `OrdersScreen`, `Returns/*`, `Refunds`, `MyReviews` | `/account/orders[/id]`, `/track-order`, `/account/returns`, `/account/refunds`, `/account/reviews` | Present | — |
| Wallet (top-up), coupons, gift cards, referrals | `WalletScreen`, `Coupons`, `GiftCard*`, `ReferEarn` | `/account/wallet`, `/account/coupons`, `/gift-cards`, `/account/gift-cards`, `/account/referrals` | Present | — |
| Addresses, map pin picker | `AddAddressDetails`, `PickAddressLocation` | `/account/addresses`, `checkout/AddressForm.tsx` | Present (no map pin; not checked further) | P2 |
| Notifications inbox and preferences, GST billing | `Notifications*`, `BillingProfile` | `/account/notifications`, `/account/billing` | Present | — |
| Help & support, tickets, report issue | `HelpSupport`, `SupportTicket`, `ReportIssue`, `IssueReports` | `/support`, `/support/[id]` | Present | — |
| FAQ, policies, about, advertise, enterprise | static screens | `/faq`, `/privacy`, `/terms`, `/pages/[slug]`, `/advertise`, `/enterprise` | Present | — |
| Wishlist | `ViewWishlistScreen` | `/account/wishlist` | Present (no hero art) | P1 (art) |
| Delete account | Profile | `/account/delete` | Present | — |

### Suggested build order

1. Owner decision on §0.1, then tokens (§1.6), and add `motion` + `lottie-web`.
2. Motion primitives as web components (`web/components/motion/{FadeIn,PressScale,PopOnChange,AnimatedCount}.tsx`), shimmer, KwLoader + breather, GreenTick.
3. `/print` rebuild (§3.3) with the scan upload dialog and sheet, then the print orders invoice.
4. Home: service cards and category tiles (§4.3–4.4), ADD stepper spring and fly-to-cart, mobile cart pill, toast.
5. Empty-state art, TimerCard, mascot motion, login hero; then the P2 items.
