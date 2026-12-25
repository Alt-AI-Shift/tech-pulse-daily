---
name: design-hierarchy-and-emphasis
description: Evaluate visual hierarchy against the design tips - a clear importance order (57), contrast through size and weight (58), one focal point per screen (59) and an eye path that fits how people read (60). Use when reviewing headings, type scale, primary and secondary buttons, hero sections, accent colors and page structure, or when design-principles-reviewer runs the hierarchy group.
---

# Group: Hierarchy & emphasis

Covers tips **57** to **60** from `docs/design-principles.md`. All four are about what a person notices first, second and third.

## How to evaluate

1. Read the generated HTML structure (`lib/templates.mjs` templates) and the CSS for headings, `font-size`, `font-weight`, button classes and accent colors.
2. If a browser is available, load the key pages at 400px and 1200px and read `getComputedStyle` for `h1..h6`, `p`, `.btn*`. Take a screenshot of the first screen and say what draws the eye first.
3. Tips 59 and 60 are partly visual. Report anything you could not measure as "judgment, not verified".
4. If the scope has no rendered content, mark all four N/A.

## Tip 57. Build a clear hierarchy

**Rule:** The most important content comes first and is the largest. Other content steps down in size and weight.

Look for:
- More than one `h1` on a page, or none.
- Skipped heading levels (`h2` straight to `h4`).
- Heading sizes that barely differ (for example 20px, 22px, 24px). Aim for about 1.2x or more per step.
- Body text as large or as bold as headings.
- Secondary information (dates, meta, captions) as prominent as the title.

Search hints: `<h1`, `<h2`, `font-size`, `font-weight`, `h1 {`, `.meta`, `.lede`

Verdict: **Pass** one `h1`, visible size steps, meta text smaller or lighter than titles. **Fail** flat or inverted hierarchy. **N/A** no text content.

Fix: set a type scale (for example 14, 16, 20, 28, 40px) and apply it; demote meta text with a smaller size or the muted color.

## Tip 58. Contrast through size and weight

**Rule:** Important things stand out from their surroundings in size, weight, color or shape. Not everything does.

Look for:
- Primary and secondary buttons that look the same.
- Everything bold, or everything in an accent color.
- A call to action smaller or paler than the text around it.
- Only color separating levels (the difference disappears in grayscale).

Check: compare computed `font-size`, `font-weight` and background of the primary action against other actions in the same view.

Verdict: **Pass** the main action is clearly the strongest element in its area. **Fail** no difference between levels, or too many strong elements competing. This is about emphasis, not text contrast; contrast ratios belong to tip 19.

Fix: make one variant filled and strong, others outlined or ghost; reduce weight on supporting text.

## Tip 59. One focal point per screen

**Rule:** Each screen has one thing the eye lands on first, usually a headline, an image or a primary button.

Look for:
- Several filled primary buttons visible together.
- A hero with two or three competing large elements.
- The accent color used on many unrelated elements.
- Animation or a mascot pulling attention from the main content or call to action.

Method: count visible `.btn` primary buttons in the first viewport, and count elements using the accent color there.

Verdict: **Pass** one clear focal point in the first viewport. **Fail** several equal competitors. This is mostly visual: say "judgment, not verified" if you did not render the page.

Fix: keep one primary button per view; demote others to ghost or links; reserve the accent color for the focal element.

## Tip 60. Guide the eye path

**Rule:** Content follows the natural reading path (top to bottom, left to right; a Z pattern on landing pages, an F pattern on text pages). The main action sits on that path.

Look for:
- The main call to action placed in a corner or far from the headline.
- Important links only in the footer.
- Content order in the HTML that differs from the visual order (CSS `order`, absolute positioning).
- A large decorative element that leads the eye away from the content.

Search hints: `order:`, `position: absolute`, `float`, `grid-area`

Verdict: **Pass** headline, support text and main action in a natural order. **Fail** key content hidden away from the path. **N/A** single block with no path.

Fix: move the key content to the top or left of the section; keep DOM order equal to visual order.

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found (include measured sizes, or "judgment, not verified")
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 57, 58, 59, 60. A missing `h1` or a screen with no clear action is medium; the rest are low.

## Adding a tip to this group

If a new tip is about heading structure, type scale, emphasis, focal point or reading order, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
