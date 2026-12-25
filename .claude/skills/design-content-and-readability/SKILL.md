---
name: design-content-and-readability
description: Evaluate content and text against the design tips - empty states that teach (08), readable line length (10), real content first (11), differences-only comparisons (13), mobile-readable tables (20), number odometer (32) and text decode (33). Use when reviewing search results, lists, tables, dashboards, loading states, articles, posts, counters or typography CSS, or when design-principles-reviewer runs the content group.
---

# Group: Content & readability

Covers tips **08, 10, 11, 13, 20, 32, 33** from `docs/design-principles.md`. All are about what the page says and how easy it is to read: what shows when there is nothing, while loading, how data and text are set, and how they change.

## How to evaluate

1. Result sets and lists (tip 08), loading states and images (tip 11), comparison and data tables (tips 13, 20).
2. Long-form text containers (tip 10), including how `lib/templates.mjs` wraps rendered `post.md` content.
3. Counters, prices and emphasis text that change on screen (tips 32, 33).
4. If a tip has nothing to apply to, mark it N/A.

## Tip 08. Use empty states to teach

**Rule:** An empty result explains why it is empty and offers a next step.

Look for:
- Blank area, or only "No results." with no next step.
- Empty list rendered as nothing (no empty branch).
- No tip, suggestion or link in the empty state.

Search hints: `No results`, `No items`, `empty`, `length === 0`, `results.length`, `.map(` with no empty branch, `.empty-state`

Verdict: **Pass** states what happened and gives a next step or suggested links. **Fail** blank, bare text, or no empty branch. **N/A** no lists or result sets.

Fix:
```html
<p>No matches for "vegan cookies"</p>
<p>Try a shorter search, or browse:</p>
<a href="/popular">Popular</a>
```

## Tip 10. Keep line length readable

**Rule:** Body text runs about 45 to 75 characters per line, with comfortable line height.

Look for:
- Long-form container at full width with no `max-width`.
- `max-width` in pixels far too wide for the font size.
- Body `line-height` below about 1.4.
- Very narrow desktop column forcing lines under about 30 characters.

Search hints: `max-width`, `ch`, `line-height`, `font-size`, `.post`, `.prose`, `article`, `p {`

Verdict: **Pass** about 60 to 70ch wide, line-height about 1.5 to 1.6. **Fail** unbounded text or tight line-height. **N/A** no long-form text.

Fix:
```css
/* 45–75 characters per line */
p { max-width: 65ch; line-height: 1.6; }
```
Apply to the long-form wrapper (for example `.post-body`) if other text blocks exist.

## Tip 11. Show real content first

**Rule:** Render text right away. Images keep their space and load lazily. Do not hide available content behind a spinner.

Look for:
- Full-page or full-section "Loading…" spinner that hides text that is already available.
- `<img>` with no `width` and `height` (layout jumps when it loads).
- Below-the-fold images with no `loading="lazy"`.
- Text that waits on a script before rendering.

Search hints: `spinner`, `Loading`, `skeleton`, `<img`, `width=`, `height=`, `loading="lazy"`, `aspect-ratio`

Verdict: **Pass** text is readable immediately and images reserve space. **Fail** spinner blocks content, or images shift layout. **N/A** no images or loading states.

Fix:
```html
<!-- text renders first; images keep their space -->
<img src="whey.jpg" width="400" height="400" loading="lazy" alt="">
```

## Tip 13. Highlight only the differences

**Rule:** In comparisons, offer a "Differences only" view that hides rows where every item matches and highlights the rows that differ.

Look for:
- Comparison or spec table where most rows are identical and there is no way to filter.
- Differences not visually marked.

Search hints: `compare`, `comparison`, `<table`, `spec`, `differences`

Verdict: **Pass** differences-only toggle or equivalent. **Fail** long comparison with no filter. **N/A** no comparison tables.

Fix (approximate):
```js
// hide rows where every product matches
const diff = rows.filter(r => new Set(r.values).size > 1);
```

## Tip 20. Make tables readable on mobile

**Rule:** On narrow screens, tables become stacked rows where every value keeps its label.

Look for:
- Tables that need horizontal scrolling on mobile.
- No `@media (max-width: …)` rule for tables.
- Cells with no `data-label`, so stacked values lose their column name.

Search hints: `<table`, `<td`, `data-label`, `@media`, `overflow-x`, `display: block`

Verdict: **Pass** tables stack with labels on mobile. **Fail** table is squeezed or needs side scroll. **N/A** no tables.

Fix:
```css
@media (max-width: 600px) {
  tr, td { display: block; }
  td::before { content: attr(data-label) ": "; font-weight: 700; }
}
```

## Tip 32. Number odometer

**Rule:** When a shown number changes (count, price, stat), the digits roll to the new value instead of jumping.

Look for:
- Counters, prices or stats that change through plain text replacement with no transition.
- Rolling digits that shift layout width (use tabular numbers).

Search hints: `textContent =`, `innerText =`, `counter`, `price`, `toLocaleString`, `tabular-nums`

Verdict: **Pass** changing numbers animate smoothly. **Fail** a visibly changing number snaps. **N/A** numbers are static. Priority is low: polish only.

## Tip 33. Text decode

**Rule:** For emphasis moments, text can resolve from scrambled characters into the final text.

Look for:
- Use of the effect on important text that must be readable at once (a miss).
- No final text exposed to assistive tech while scrambling (extra check, not in the video).

Search hints: `scramble`, `decode`, `random character`, `setInterval` on text

Verdict: **Pass** effect is used sparingly and the final text is exposed. **Fail** key text unreadable while it scrambles. **N/A** effect not used; do not suggest adding it. Priority is low.

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 08, 10, 11, 13, 20, 32, 33. Tips 32 and 33 are polish: low priority, N/A when absent.

## Adding a tip to this group

If a new tip is about copy, empty or loading messaging, typography, tables, data display or how text and numbers are set or change, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
