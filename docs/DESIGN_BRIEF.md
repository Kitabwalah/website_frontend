# Kitabwalah web: design brief (v2, 2026-12-09)

Decided with the owner: **clean marketplace** mood, all pages, dark header, 2px corners, the Ledger type pairing. The mascot stays (assistant button). The K mark and the "kitab" + yellow "walah" wordmark stay; the owner is sending the wordmark file, until then the header sets it in type.

## References (screenshots taken 2026-12-09)
| Site | What we take |
|---|---|
| Amazon.in | Dark header band with search in the middle; product page buy box; price-led deal tiles. |
| Flipkart | Filter rail with counts, sort tabs, green rating chip, green "% off". |
| Blinkit, Zepto | ADD that turns into a stepper; category grid of product photos on tinted plates; single-page cart. |
| BigBasket | Add control on the card itself. |
| Crossword | Yellow and black book brand: book covers on quiet plates, wishlist on the cover. |
| Bookswagon | Book metadata up front; discount on the cover row. |
| Myntra, Nykaa | Text-only category strip under the header. |
| Meesho, Croma, Sapna Online | Did not render headless (bot walls); not used. |

## Tokens (`app/globals.css`)
- Grounds: page `#F3F1EB` warm paper, surface `#FBFAF6` (never `#fff`), surface-2 `#EEEBE2` for image plates.
- Header band `#16181D` (`bg-header`) with white text, yellow pin and a yellow cart button. Category strip on surface below it.
- Ink `#16181D`, ink-2 `#243F5E`, ink-3 `#5F6168`, ink-4 `#6E6C65` (4.5:1 on surface).
- One action colour per view: brand yellow `#FED11C` with dark text. ADD and discounts use `ok` green (marketplace convention, kept on purpose).
- Radius: 2px everywhere (`rounded-sm` is the maximum). `.circle` only for radios, spinners, toggles, progress bars and status dots.
- No shadows, gradients, glass or blur. Separate with a ground step or a 1px line.

## Type (see docs/FONTS.md)
- General Sans (Indian Type Foundry, FFL): headings, prices, nav and labels. Weights 500/600/700.
- Hind (OFL): body text, 15px base, with Devanagari for Hindi titles and ₹.
- Headings use `h1-h4` or `.font-display`. Sentence case.

## Motion
- 150 to 250ms, ease-out. Image zoom up to 1.03 on hover, underline on text links, 1px press on buttons.
- No autoplay (banners move on swipe or arrows), no fade-up on scroll. Skeletons breathe in opacity.

## Copy
- No em dashes, no eyebrows, no dot-separated labels, no "Explore / Discover / Learn more", no emojis.
- Never invent numbers, reviews or testimonials. Social proof shows real orders only.

## Deliberate exceptions to the anti-slop rulebook
| Rule | Why we differ |
|---|---|
| "No percentage-off badges" (rules.md §7) | The owner asked for Amazon/Flipkart level; Indian marketplace buyers compare on % off. |
| British spelling (copy-us-spelling) | The 39 hits are "check"/"checkout" false positives; Indian English otherwise follows British spelling. |
| One authored moment per page | Home's moment is the admin-controlled hero banner; listing and product pages stay plain so shopping stays fast. |
| Scroll snap on rails and gallery | Horizontal product rails are a core marketplace pattern on touch screens. |
