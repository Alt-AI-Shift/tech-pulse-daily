---
name: principle-04-preserve-scroll-position
description: Evaluate whether returning to a long list or page restores the user's scroll position (saved on leave, restored on return, works with back button). Use when reviewing navigation, lists, feeds, detail pages, or when design-principles-reviewer checks principle 04.
---

# 04. Preserve scroll position

Source of truth: `docs/design-principles.md` (section 04).

## Rule

When a user leaves a long page and comes back, the page restores where they were.

## What to look for

- Navigation from a long list to a detail page and back that lands at the top.
- Scroll restoration disabled (`history.scrollRestoration = 'manual'`) with no manual restore.
- Single-page navigation that replaces content without saving scroll.
- Restore logic that runs before content loads (position applied to a short page).

Search hints:
- JS: `scrollRestoration`, `scrollTo`, `scrollY`, `pagehide`, `pageshow`, `sessionStorage`, `localStorage`, `popstate`
- Links: list pages with many items linking to detail pages (`href=`, `<a`)

## Verdict

- **Pass**: returning to a long list or page restores scroll, including via back button, with a fallback to top when nothing is saved.
- **Fail**: a long list or feed returns to top after navigation, or restore is broken.
- **N/A**: short single-screen page, or no navigation away from long content.

## Suggested fix (when failing)

```js
addEventListener('pagehide', () => sessionStorage.y = scrollY);
addEventListener('pageshow', () => scrollTo(0, sessionStorage.y || 0));
```

For SPA routing, save scroll per route key before navigating and restore after render.

## Report entry

```
04 Preserve scroll position — PASS | FAIL | N/A
Evidence: path:line — navigation or restore logic found
Change: concrete edit (or "none")
Priority: high | medium | low
```
