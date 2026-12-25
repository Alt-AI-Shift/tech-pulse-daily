---
name: design-consistency-and-color
description: Evaluate visual consistency and color use against the design tips - styles repeated from tokens (61), a unified look across pages (62) and color used with purpose, never alone (63). Use when reviewing CSS variables, palettes, hex values, repeated components, templates and status colors, or when design-principles-reviewer runs the consistency group.
---

# Group: Consistency & color

Covers tips **61**, **62** and **63** from `docs/design-principles.md`. They ask whether the whole site looks like one design made from a small set of repeated parts. Text contrast ratios are not here: they belong to tip 19 in `design-accessibility-and-contrast`.

## How to evaluate

1. Read the `:root` custom properties and then scan the rest of the CSS for raw hex, `rgb()`, `hsl()`, `px` radii, shadows and font sizes.
2. Count distinct values with a quick script (Bash is allowed) and list the near-duplicates.
3. Compare the markup produced for each page type in `lib/templates.mjs` (home, post, series, projects, skills, about). If a browser is available, load a few and compare computed styles of the same component.
4. Palette harmony and brand fit are judgment calls. Mark them "judgment, not verified".
5. If the scope has no CSS or templates, mark all three N/A.

## Tip 61. Repeat styles from tokens

**Rule:** Colors, radii, shadows and fonts come from one set of tokens, and are reused.

Look for:
- Many raw hex values in rules instead of `var(--...)`.
- Near-duplicates (`#17301e` next to `#18311f`, 10px, 12px and 13px radii in the same kind of card).
- More than two font families, or font sizes that are not on a scale.
- A token defined but not used, or used in only one place.

Method: count distinct colors, radii, font sizes and shadows; list those that appear once and are within a small distance of a token.

Search hints: `:root`, `--`, `#[0-9a-f]{3,6}`, `rgb(`, `border-radius`, `box-shadow`, `font-family`

Verdict: **Pass** most values come from tokens, few distinct raw values. **Fail** many one-off values and near-duplicates. List counts as evidence.

Fix: add tokens for repeated values, replace near-duplicates with the nearest token, and delete unused tokens.

## Tip 62. Keep the whole page unified

**Rule:** All sections and page types feel like one design. The same component looks the same everywhere.

Look for:
- A card, button, link or heading styled differently on one page type.
- Inline `style="..."` in templates that overrides the shared CSS.
- Mixed illustration, icon or image styles (outline icons next to filled ones, photos next to flat art) without a reason.
- Different spacing or radius between similar sections.

Method: compare each page type's markup for the same component; search templates for `style="`.

Verdict: **Pass** shared classes, no overrides. **Fail** the same component styled several ways. Mixed icon or image style is judgment: report it, do not fail on it alone.

Fix: move inline styles into shared classes; reuse the component class on every page.

## Tip 63. Use color with purpose

**Rule:** A small palette in which each color has a job (primary action, link, success, warning, error). Color is never the only signal, so people who cannot tell certain colors apart still get the meaning.

Look for:
- More than about five or six distinct hues across the site.
- Several different colors doing the same job (two kinds of link color, three orange tones).
- Status shown only by color (red or green text, a colored dot) with no text, icon or pattern.
- Links distinguished from body text only by color and with no underline or other cue.
- Accent colors that clash or vibrate together.

Search hints: `color:`, `.error`, `.success`, `.warning`, `.status`, `text-decoration`, `:root`

Verdict: **Pass** small palette with clear roles, status always has a second cue. **Fail** color doing several jobs, or meaning carried by color alone. Palette taste and brand fit are "judgment, not verified".

Fix: give each role one token; add an icon or label to every status color; underline links in running text.

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found (include counts, or "judgment, not verified")
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 61, 62, 63. Meaning carried only by color is medium; the rest are low.

## Adding a tip to this group

If a new tip is about design tokens, repeated components, palette, color roles or look-and-feel across pages, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
