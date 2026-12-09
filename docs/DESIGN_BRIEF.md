# Kitabwalah web: design brief

## Direction
A full e-commerce site on par with Amazon.in and Flipkart for depth (filters, product detail, account, order tracking), with Blinkit's speed and density for the browse and cart flow. It keeps Kitabwalah's own brand: yellow `#FED11C`, dark ink, the K mark, Open Sans (the app's house font). The site should feel like the app on a bigger screen, not a separate product.

## What we take from the references
| Site | Take |
|---|---|
| Amazon.in | Product page layout: gallery left, buy box right (price, delivery promise for your pincode, Add / Buy now, seller). Spec table. Reviews with distribution bars. "Frequently bought together". |
| Flipkart | Left filter rail with counts and collapsible groups. Sort tabs above results. Green rating chip. "X% off" in green. Sticky buy buttons on mobile. |
| Blinkit | ADD button that becomes a − qty + stepper in place. Sticky header with delivery location + search. Cart as a fast single page with bill details and a sticky checkout bar. |
| Bookswagon / Crossword | Book metadata (author, publisher, ISBN, binding, pages, language) shown up front. |
| Myntra | Wishlist heart on cards; mobile bottom nav. |

## Tokens
All in `app/globals.css` (`@theme`). Use the semantic names only (`bg-page`, `bg-surface`, `text-ink-2`, `bg-brand`, `text-ok`, ...). Never raw Tailwind colours (`blue-500`), never `#fff` or `#000`.

- Page ground `page` #F4F6FB, cards `surface` #FFFEFA, quiet panels `surface-2`.
- One action colour per view: `brand` yellow, with dark text on it. ADD buttons use `ok` green (the Blinkit pattern the app uses).
- Status: `ok` (discounts, in stock, delivery promise), `bad`, `warn`, `star`.

## Type
Open Sans only (400/600/700/800), loaded locally from `app/fonts`. Body 14px. Headings 800. Prices 700 with tabular numbers.

## Shape and depth
- Radius 4 to 8px (`rounded-sm` / `rounded-md` / `rounded-lg`). This is a deliberate exception to the anti-slop 0 to 2px rule: dense e-commerce UI and the app both use soft corners, and Amazon and Flipkart use 4 to 8px.
- No shadows, no glows, no glass or blur, no gradients (except an image scrim). Separate things with a ground step or a 1px `line` border.
- Icons: only `components/ui/Icon.tsx` (our own set). No lucide or other packs. Add new icons there in the same style.

## Motion
- Ease-out `var(--ease-out)` for enter, 150 to 250ms. No fade-up on scroll, no autoplay carousels (banners move on swipe or arrow only), no bouncing arrows.
- Hover: image zoom up to 1.03, border colour change, 1px press on buttons. Nothing else.
- Skeletons breathe in opacity (`.skeleton`), never shimmer.

## Copy
- Plain and specific, English, Indian conventions (₹, lakh where natural, pincode).
- No em dashes. No eyebrow labels above headings. No dot-separated labels. No "Explore / Discover / Learn more": say the thing ("Shop NCERT books"). No emojis.
- Never invent facts: no made-up review counts, customer numbers, years or testimonials. If a number is not from the API, it is not on the page.

## Layout
- Container max 1320px. Desktop grid 6 cards per row on home rails, 4 to 5 on listing pages with the filter rail.
- Mobile first: 2 cards per row, bottom nav (Home, Categories, Print, Used books, Account), sticky add-to-cart bar on the product page.
