---
name: principle-08-empty-states-teach
description: Evaluate whether empty results (no search matches, empty lists, empty dashboards) explain what happened and offer a next step or suggested links, rather than a blank area or a bare "No results". Use when reviewing search, lists, tables, dashboards, or when design-principles-reviewer checks principle 08.
---

# 08. Use empty states to teach

Source of truth: `docs/design-principles.md` (section 08).

## Rule

An empty result explains why it is empty and offers a next step.

## What to look for

- Blank area, or only "No results." / "Nothing here" with no next step.
- Empty list rendered as nothing at all (no message).
- Empty state that gives no suggestion, tip, or link.
- Empty state that hides the search or filter the user needs to change.

Search hints:
- HTML/JS: `No results`, `No items`, `Nothing`, `empty`, `Empty`, `length === 0`, `results.length`, `.map(` on arrays without an empty branch
- CSS: `.empty`, `.empty-state`, `.no-results`

## Verdict

- **Pass**: empty state states what happened and gives one next step or suggested links.
- **Fail**: blank area, bare text with no next step, or list with no empty branch.
- **N/A**: no lists, searches, or result sets on the page.

## Suggested fix (when failing)

```html
<!-- empty state with a tip and suggested links -->
<p>No matches for "vegan cookies"</p>
<p>Try a shorter search, or browse:</p>
<a href="/popular">Popular</a>
```

Render the empty branch explicitly wherever a list or result set is rendered.

## Report entry

```
08 Use empty states to teach — PASS | FAIL | N/A
Evidence: path:line — list or search without empty branch / bare message
Change: concrete edit (or "none")
Priority: high | medium | low
```
