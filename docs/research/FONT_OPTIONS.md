# Font options: an Apple-like look for the Kitabwalah website

Status: **research only, nothing is wired in.** The current pair stays live (General Sans + Hind, see `docs/FONTS.md`) until the owner picks.
Date: 2026-12-09.

Brief: clean and premium like iOS. Hindi titles (Devanagari) must render well, ₹ must be correct, and text must look the same on every phone. So no `-apple-system` stack (Android shows Roboto), and no SF Pro (Apple's licence does not allow self-hosting).

## Specimens (look at these first)

Folder: `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/`. It is session-only; the files can be rebuilt from `tools/` next to it.

| # | Pairing | PNG |
|---|---|---|
| 1 | Glass: Reddit Sans + Mukta | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/1-glass.png` |
| 2 | Madefor: Wix Madefor Display / Text + Noto Sans Devanagari | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/2-madefor.png` |
| 3 | Soft Pro: Figtree + Mukta | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/3-soft-pro.png` |
| 4 | Keynote: Hanken Grotesk + Noto Sans Devanagari | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/4-keynote.png` |
| 5 | Orchard: Onest + Hind | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/5-orchard.png` |
| 6 | Ledger Plus: Golos Text + IBM Plex Sans Devanagari | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/6-ledger-plus.png` |
| 7 | Ledger (current, for comparison): General Sans + Hind | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/7-ledger-current.png` |
| - | 30 Latin + 13 Devanagari families side by side | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/overview.png` |
| - | Rejected pairings that were rendered in full | `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/out/rejected/` |

Each pairing shows the nav bar, a large Apple-style title, a section heading, a paragraph in English and Hindi, buttons, a segmented control, numerals 0 to 9, tabular prices, and four product cards (English, गोदान, श्रीमद्भगवद्गीता यथारूप, रश्मिरथी / Rashmirathi) with ₹289 / ₹1,299, a struck MRP and "17% off". The full page is `specimen.html` in the same folder.

How the Devanagari works: the Latin face comes first in `font-family`. The Devanagari face is a second `@font-face` with `unicode-range: U+0900-097F, U+1CD0-1CFF, U+200C-200D, U+20B9, U+25CC, U+A8E0-A8FF`, so the browser downloads it only on pages that show Hindi, and it fills in ₹ when the Latin face lacks one.

## Recommendation

### 1. Glass: Reddit Sans (all Latin) + Mukta (Devanagari)
- **Why:** the closest free match to SF Pro that we tested: a neo-grotesque with a large x-height, flat terminals, an SF-like `a` and `g`, and it stays tight and calm at 60px with -0.035em tracking. It has its own ₹, which matches the figures. Mukta's Devanagari has the same x-height and weight, so Hindi titles sit level with English ones on a card (see the रश्मिरथी / Rashmirathi card).
- **Features:** Reddit Sans has `tnum` `pnum` `lnum` `onum` `zero` `frac` `case` `ss01-04` `cv01-18` and a variable weight axis (200 to 900). Mukta has `tnum` and full conjunct shaping (क्ष, ज्ञ, द्भ and श्री all render correctly).
- **Licence:** both SIL OFL 1.1, with no Reserved Font Name, so subsetting is allowed. © Reddit Inc.; © Ek Type (Girish Dalvi).
- **Size after subsetting (woff2):** Reddit Sans variable 400 to 700, Latin + ₹: **33.8 KB** for every weight in one file. Mukta Devanagari subset: about 96 to 101 KB per weight, so about 297 KB for 400/600/700, loaded only when Hindi is on screen. To cut that, use 2 weights (400 and 600, about 196 KB), or swap Mukta for Noto Sans Devanagari (78.7 KB for all weights, but its letters are slightly wider).

### 2. Madefor: Wix Madefor Display (headings) + Wix Madefor Text (body) + Noto Sans Devanagari
- **Why:** this is the only free family here that, like Apple, has separate optical sizes: Display for big titles (tighter, sharper) and Text for small sizes (more open). It looks the most "iOS settings screen" of the set. Noto Sans Devanagari is one variable file that is neutral and very legible, and its weights line up with Wix.
- **Features:** Wix Madefor has `case` `frac` `sups`, but **no `tnum`** (prices use proportional figures, as they do today). Noto Sans Devanagari has a variable weight axis and full shaping, and its ₹ is not needed because Wix has its own.
- **Licence:** SIL OFL 1.1 for all three, with no Reserved Font Name.
- **Size:** Text 400 to 700 is **18.8 KB**, Display 600 to 800 is **19.0 KB**, Noto Sans Devanagari 400 to 700 (one variable file) is **78.7 KB**. The lightest Hindi pages of the top three.

### 3. Soft Pro: Figtree + Mukta
- **Why:** a softer, rounder geometric face that reads like SF Pro Rounded or the Blinkit and Zepto app feel, and it looks friendly in the Kitabwalah yellow. It has its own ₹ and `tnum`. It is slightly less "Apple" than 1 and 2, but the warmest of the three.
- **Features:** `tnum` `pnum` `frac` `case` `ss01` `ss02`, variable weight 300 to 900.
- **Licence:** SIL OFL 1.1, with no Reserved Font Name.
- **Size:** Figtree 400 to 700 is **18.7 KB**, plus Mukta as in option 1.

### Also good (not top 3)
- **Keynote (Hanken Grotesk + Noto Sans Devanagari):** very clean. But it has no ₹ of its own (Noto supplies it, with a small change of style), and the upright face has no `tnum`. 23.1 KB.
- **Orchard (Onest + Hind):** crisp, but the single-storey `y` reads a little quirky, and it has no ₹ (Hind supplies it).
- **Ledger Plus (Golos Text + IBM Plex Sans Devanagari):** solid, but heavier and more "fintech". Plex has a Reserved Font Name ("Plex"), so subset files are a grey area.
- **Ledger (current, General Sans + Hind):** still fine. General Sans has more character and less of the iOS feel, and it has no `tnum`.

## Rejected (and why)

| Family | Reason |
|---|---|
| Inter, Geist, Space Grotesk, Roboto, Open Sans, Lato, Montserrat, Poppins, DM Sans, Manrope, Plus Jakarta Sans, Outfit | Banned as AI or template defaults (anti-slop list) |
| Noto Sans (Latin + Devanagari in one family) | Wide, and reads as an Android fallback font. A 2 MB source file. Rendered: `rejected/noto-sans.png` |
| Instrument Sans + Hind | Too tight and condensed at title size, no ₹. Rendered: `rejected/instrument-sans-hind.png` |
| Schibsted Grotesk + Yantramanav | Its `tnum` figures look monospaced (₹1 , 299), newspaper tone. Yantramanav's Latin is Roboto. Rendered: `rejected/schibsted-yantramanav.png` |
| Public Sans + Martel Sans | A government-site feel. Martel's Devanagari is heavy next to it. Rendered: `rejected/public-sans-martel.png` |
| Albert Sans | Its ₹ is drawn oddly (double-bar wedge) |
| Mona Sans, Hubot Sans | GitHub's brand voice. Hubot is techy. Reserved Font Names ("Mona", "Hubot") |
| Familjen Grotesk, Rethink Sans, Host Grotesk, Funnel Sans, Gantari, Red Hat Text | Character quirks (Familjen's ink traps) or missing ₹ (Rethink, Funnel, Gantari, Red Hat). None feels more Apple than the top 3 |
| Golos Text, Atkinson Hyperlegible Next | Golos has no ₹. Atkinson's slashed zero and accessibility shapes are not "premium" |
| IBM Plex Sans | A corporate IBM voice, Reserved Font Name |
| Anek Latin | Condensed, its x-height is too small next to the cards |
| Satoshi, Switzer (Fontshare) | No ₹ glyph. Satoshi was close in feel otherwise |
| Supreme, Synonym, Cabinet Grotesk, Ranade, Excon (Fontshare) | Display-flavoured or geometric quirks, far from SF |
| Devanagari: Baloo 2, Gotu, Karma, Tiro Devanagari Hindi | Rounded or bookish or serif, wrong tone for iOS-clean UI |
| Devanagari: Palanquin | No ₹ |
| Devanagari: Anek Devanagari | Condensed. Pairs only with Anek Latin |
| Devanagari: Sarala, Martel Sans, Yantramanav | Usable, but heavier or less even than Mukta and Noto Sans Devanagari |

## Shipping notes (for whichever is picked)
- Subset with `pyftsubset`. Latin: `U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20B9,U+20AC,U+2122,U+2190-2193,U+2605`. Devanagari: `U+0900-097F,U+1CD0-1CFF,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF`. Keep `--layout-features='*'` (Devanagari conjuncts need `akhn` `half` `rphf` `blwf` `pres` and others).
- Variable Latin faces: limit `wght` to 400 to 700 with `fontTools.varLib.instancer` (the sizes above are measured this way). Ready subset files: `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/sub/`.
- Load with `next/font/local`. Preload only the Latin file. The Devanagari face goes in a second `src` entry with the `unicode-range` above, so English-only pages never download it.
- Add `font-variant-numeric: tabular-nums` on price columns only for Glass and Soft Pro (Madefor has no `tnum`).
- Licence files are beside each font in `/private/tmp/claude-501/s/713582248417/scratchpad/fonts2/dl/<family>/OFL.txt`. Copy the chosen ones into `app/fonts/`.
