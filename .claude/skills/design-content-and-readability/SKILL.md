---
name: design-content-and-readability
description: Evaluate content and text against the design principles - empty states that teach (tip 08) and readable line length (tip 10). Use when reviewing search results, lists, dashboards, articles, posts or typography CSS, or when design-principles-reviewer runs the content group.
---

# Group: Content & readability

Covers tips **08** and **10** from `docs/design-principles.md`. Both are about what the page says and how easy it is to read: what shows when there is no content, and how the content is set.

## How to evaluate

1. Find result sets and lists (search, tables, feeds, dashboards) for tip 08.
2. Find long-form text containers (post body, article, descriptions) for tip 10, including how `build.mjs` wraps rendered `post.md` content.
3. If a tip has nothing to apply to, mark it N/A.

## Tip 08. Use empty states to teach

**Rule:** An empty result explains why it is empty and offers a next step.

Look for:
- Blank area, or only "No results." with no next step.
- Empty list rendered as nothing (no empty branch).
- No tip, suggestion or link in the empty state.
- Empty state that hides the search or filter the person needs to change.

Search hints: `No results`, `No items`, `empty`, `length === 0`, `results.length`, `.map(` on arrays with no empty branch, `.empty-state`, `.no-results`

Verdict:
- **Pass:** states what happened and gives one next step or suggested links.
- **Fail:** blank area, bare text, or list with no empty branch.
- **N/A:** no lists or result sets.

Fix:
```html
<!-- empty state with a tip and suggested links -->
<p>No matches for "vegan cookies"</p>
<p>Try a shorter search, or browse:</p>
<a href="/popular">Popular</a>
```

## Tip 10. Keep line length readable

**Rule:** Body text runs about 45 to 75 characters per line, with comfortable line height.

Look for:
- Long-form container at full width with no `max-width` (lines past about 90 characters on desktop).
- `max-width` in pixels far too wide for the font size.
- Body `line-height` below about 1.4.
- Very narrow desktop column forcing lines under about 30 characters.

Search hints: `max-width`, `ch`, `line-height`, `font-size`, `.post`, `.prose`, `article`, `main p`, `p {`

Verdict:
- **Pass:** long-form container about 60 to 70ch wide with line-height about 1.5 to 1.6.
- **Fail:** unbounded long-form text, or line-height clearly too tight.
- **N/A:** no long-form body text.

Fix:
```css
/* 45–75 characters per line */
p {
  max-width: 65ch;
  line-height: 1.6;
}
```

Apply to the long-form wrapper (for example `.post-body`) rather than every `p` if other text blocks exist.

## Report entries

Return one entry per tip:

```
08 Use empty states to teach — PASS | FAIL | N/A
10 Keep line length readable — PASS | FAIL | N/A
```

Each entry has: `Evidence: path:line — what was found`, `Change: concrete edit (or "none")`, `Priority: high | medium | low`.

## Adding a tip to this group

If a new tip is about copy, empty or loading messaging, typography, spacing, hierarchy or how text is set, add a "Tip NN" section above in the same format, add its report entry, and add it to the group table in `docs/design-principles.md`.
