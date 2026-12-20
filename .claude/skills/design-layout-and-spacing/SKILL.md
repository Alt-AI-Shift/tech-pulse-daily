---
name: design-layout-and-spacing
description: Evaluate page layout against the design tips - common edge alignment (51), balanced visual weight (52), white space (53), proximity grouping (54), consistent proportions (55) and a steady spacing rhythm (56). Use when reviewing CSS or rendered pages for grids, containers, padding, gaps, margins, card layouts and spacing, or when design-principles-reviewer runs the layout group.
---

# Group: Layout & spacing

Covers tips **51** to **56** from `docs/design-principles.md`. All six are about where things sit and how far apart they are.

## How to evaluate

1. Read the CSS in scope for `display: grid|flex`, `gap`, `padding`, `margin`, `max-width`, container classes and media queries.
2. Collect the spacing values in use (padding, margin, gap) and count the distinct ones. This feeds tips 53, 54 and 56.
3. If a browser is available (Playwright is normally installed; launch chromium headless, no options), load the page at 400px and 1200px wide and measure with `getBoundingClientRect` and `getComputedStyle`. Use it for tips 51, 52 and 54. A screenshot helps for 52 and 55.
4. A check you could only judge by eye goes under "judgment, not verified" in the report, never as a hard FAIL.
5. If the scope has no visual layout, mark all six N/A.

## Tip 51. Align to a common edge

**Rule:** Elements in a section share a left edge (or center, or baseline). One container width and padding per page.

Look for:
- Siblings whose left `x` differs by a few pixels (measure `left` of headings, paragraphs and cards in the same section).
- Different `max-width` or horizontal padding on each section.
- Mixed text alignment (left heading, centered paragraph) without a reason.
- Icons and text not centered on the same line (`align-items` missing in a flex row).

Search hints: `max-width`, `margin: 0 auto`, `margin-inline`, `padding-inline`, `text-align`, `align-items`, `.container`, `.wrap`

Verdict: **Pass** shared container and edges, differences under 1px. **Fail** visible drift or several unrelated container widths. **N/A** no layout in scope.

Fix: move the shared width and padding into one container class and use it in every section; use `align-items: center` on icon-and-text rows.

## Tip 52. Balance visual weight

**Rule:** Large, dark or busy elements are offset by something on the other side, or the layout is clearly symmetric.

Look for:
- A heavy image or block on one side with empty space opposite (in a two-column hero or row).
- A page where all dense content sits in one corner.
- Mobile layouts where a large image pushes the text far below the fold.

Verdict: **Pass** weight spread evenly, or a deliberate asymmetric layout. **Fail** one side clearly heavier with nothing to balance it. This tip is mostly visual: say "judgment, not verified" if you did not render the page.

Fix: put a supporting element, text block or white space on the light side; reduce the size of the heavy element; stack columns on small screens.

## Tip 53. Give content white space

**Rule:** Sections, cards and text blocks have room around them. Dense areas are on purpose.

Look for:
- Cards or sections with no padding, or text touching container edges.
- Sections separated by less space than the gap inside them.
- Very small `gap` values (under 8px) between blocks of text.
- Text blocks with `line-height` under 1.4.

Search hints: `padding: 0`, `gap:`, `margin: 0`, `line-height`, `section`, `.card`

Verdict: **Pass** padding and gaps give breathing room everywhere. **Fail** content packed edge to edge. **N/A** no layout in scope.

Fix: add padding of at least 16px to cards and sections; use a larger gap between sections (for example 48px or more) than inside them.

## Tip 54. Group related items (proximity)

**Rule:** The gap inside a group is smaller than the gap between groups. A label is nearer to its own control than to the next one.

Look for:
- Equal spacing between every element, so groups cannot be told apart.
- A heading nearer to the previous section than to its own content.
- A form label nearer to the field above than to its own field.
- Related buttons or links split far apart.

Measure: gap above a heading versus gap below it. The space above should be larger.

Verdict: **Pass** inside-group gap is clearly smaller than between-group gap (about 1.5x or more). **Fail** equal spacing everywhere, or a heading closer to the wrong block. 

Fix: reduce the margin below headings and inside cards; increase the margin between sections.

## Tip 55. Keep proportions consistent

**Rule:** Sizes of related elements relate to each other. Bigger means more important, and nothing overpowers its neighbours by accident.

Look for:
- An icon or logo much larger or smaller than the text beside it.
- Buttons of different heights in the same row.
- Images in one grid with different aspect ratios (check `aspect-ratio`, `object-fit`).
- A small label next to a very large number or heading with no link in size between them.

Search hints: `aspect-ratio`, `object-fit`, `width:`, `height:`, `font-size:`, `.icon`

Verdict: **Pass** related elements scale together. **Fail** visibly mismatched sizes in one group. A deliberate exaggeration (a hero mascot) is fine if the page is otherwise consistent.

Fix: set sizes from one scale; give grid images the same `aspect-ratio`; align button heights with `min-height`.

## Tip 56. Space on a steady rhythm

**Rule:** Spacing comes from a scale (for example multiples of 4px or 8px) or from tokens, so repeated elements are spaced the same way.

Look for:
- Many distinct spacing values (more than about 8 to 10 across the stylesheet).
- Odd one-off values such as 13px, 17px, 22px next to a scale of 8, 16, 24.
- The same kind of component (card, list item) with different padding on different pages.
- No spacing variables at all.

Method: list every `padding`, `margin` and `gap` value in the CSS, count them, and show the ones that are off the scale.

Search hints: `padding:`, `margin:`, `gap:`, `--space`, `--gap`

Verdict: **Pass** values come from a scale or tokens. **Fail** many off-scale values with no pattern. Some off-scale values for optical alignment are fine; list them rather than failing the tip.

Fix: define `--space-1..6` tokens (4, 8, 16, 24, 32, 48) and replace repeated one-off values.

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found (include measured values, or "judgment, not verified")
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 51, 52, 53, 54, 55, 56. Layout problems that break the mobile view are medium; everything else is low, because these are about polish and clarity.

## Adding a tip to this group

If a new tip is about alignment, spacing, grouping, proportions or the placement of blocks, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
