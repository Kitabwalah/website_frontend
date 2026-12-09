# Fonts

**Chosen (owner, 2026-12-09): "Ledger" = General Sans + Hind.**

| Role | Family | Weights | File | Licence |
|---|---|---|---|---|
| Headings, prices, nav, buttons | General Sans (Indian Type Foundry, via Fontshare) | 500, 600, 700 | `app/fonts/GeneralSans-*.woff2` | ITF Free Font Licence (`app/fonts/GeneralSans-FFL.txt`), free for commercial use |
| Text, Hindi titles | Hind (Indian Type Foundry, via Google Fonts) | 400, 600, 700 | `app/fonts/Hind-*.woff2` | SIL OFL (`app/fonts/OFL-Hind.txt`) |

- Subset with fontTools: General Sans to Latin-1 + punctuation + ₹ € ™ arrows ★ (≈17KB each); Hind to the same plus Devanagari (≈82KB each).
- Loaded with `next/font/local` in `app/layout.tsx` (`--font-gs`, `--font-hind`), mapped to `--font-display` and `--font-sans` in `globals.css`. Arial metric fallback via `adjustFontFallback`.
- Neither family has tabular figures; prices use proportional figures.

## Alternates shown to the owner
- **Mandi:** Anek Devanagari + Mukta. Strong and condensed; dropped by the owner's choice.
- **Counter:** Bricolage Grotesque + Mukta. Friendly but quirky; no Devanagari in the display face.

## Rejected
- Open Sans (previous): on the anti-slop banned list as a template default.
- Inter, Poppins, DM Sans, Plus Jakarta Sans (used in the app's font folder): banned defaults.

Specimen: `scratchpad/fonts/specimen.html` (session-only); re-create from the files above if needed.
