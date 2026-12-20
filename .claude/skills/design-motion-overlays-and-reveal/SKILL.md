---
name: design-motion-overlays-and-reveal
description: Evaluate how things appear and disappear against the design tips - skeleton handoff (25), origin-aware menu (27), search expand (28), avatar fan-out (35), toast stack (36), delete collapse (40), bottom sheet spring (43) and scroll reveal stagger (48). Use when reviewing menus, popovers, sheets, toasts, search, loading skeletons, list removal and scroll-in content, or when design-principles-reviewer runs the motion overlays group.
---

# Group: Motion - overlays & reveal

Covers tips **25, 27, 28, 35, 36, 40, 43, 48** from `docs/design-principles.md`. All are about entrances and exits: content that loads in, overlays that open from where you tapped, items that join or leave a list.

These tips come from demo videos. Rules describe what the demos showed, with approximate code where small on-screen code was readable. The spoken explanation was not captured.

## Motion ground rules (apply to every tip here)

- Motion is polish. Default priority is **low**.
- **N/A** when the component does not exist. Do not suggest adding a component only to animate it.
- Check for a `prefers-reduced-motion` fallback on any animation found (extra check, not from the videos).
- Overlays must keep focus handling and Escape-to-close working (extra check).

## How to evaluate

1. List the components in scope: loading placeholders, dropdown/context menus, bottom sheets and modals, search bars, toasts, avatar groups, list rows that can be removed, content that appears on scroll.
2. Look in CSS for `transform-origin`, `@keyframes`, `transition`, `animation-timeline: view()`, `linear(`, and in JS for `.animate(`.
3. Check the tip that fits each component.

## Tip 25. Skeleton handoff

**Rule:** A skeleton placeholder has the same layout as the real content, and fades into it without a layout jump.

Look for: skeleton shapes that do not match the final card; spinner replaced by content that shifts the page (see tip 11).
Search hints: `skeleton`, `placeholder`, `shimmer`, `aria-busy`
Verdict: **Pass** same layout, cross-fades to real content. **Fail** content pops in and shifts the layout. **N/A** no loading placeholders.

## Tip 27. Origin-aware menu

**Rule:** A menu or popover scales out from the button that opened it, not from the center of the screen.

Look for: dropdowns with no `transform-origin` set, so they grow from the wrong point; menus that appear with no animation.
Search hints: `transform-origin`, `menu`, `popover`, `dropdown`, `role="menu"`
Verdict: **Pass** opens from the trigger. **Fail** wrong origin or abrupt. **N/A** no menus.

## Tip 28. Search expand

**Rule:** A search icon or pill expands into the full search field with a smooth width change.

Look for: search that swaps between icon and field with no transition; field that covers neighbouring controls.
Search hints: `search`, `width`, `transition`, `focus-within`, `⌘K`
Verdict: **Pass** animated expand, focus moves into the field. **Fail** snaps open. **N/A** search is always expanded or absent.

## Tip 35. Avatar fan-out

**Rule:** A stack of avatars fans out into a row on hover or click, so each person is visible.

Look for: overlapping avatar groups with no way to see everyone.
Search hints: `avatar`, `.stack`, `margin-left: -`, `:hover`
Verdict: **Pass** group expands and every member is reachable. **Fail** hidden members, no expand. **N/A** no avatar stacks.

## Tip 36. Toast stack

**Rule:** Several toasts stack neatly with layering (and expand on hover) instead of overlapping or replacing each other.

Look for: toasts that overlap, replace one another, or never dismiss; no `role="status"` or `aria-live` (extra check).
Search hints: `toast`, `snackbar`, `notification`, `aria-live`, `role="status"`
Verdict: **Pass** multiple toasts stack and dismiss. **Fail** overlap or lose messages. **N/A** no toasts.

## Tip 40. Delete collapse

**Rule:** A deleted row highlights, then collapses its height so the rest of the list slides up, instead of vanishing and leaving a gap or snapping.

Look for: list item removal done with immediate DOM removal.
Search hints: `remove()`, `splice`, `delete`, `height`, `transitionend`
Verdict: **Pass** row collapses smoothly. **Fail** items snap. **N/A** no removable list items. Pairs with tip 12 (undo).

## Tip 43. Bottom sheet spring

**Rule:** A bottom sheet slides up with a spring (slight overshoot, then settle).

Look for: sheet or modal that appears instantly or with plain linear easing.
Search hints: `sheet`, `translate`, `animate(`, `linear(`, `cubic-bezier`, `dialog`
Verdict: **Pass** spring entrance. **Fail** abrupt or flat. **N/A** no sheets.

Fix (approximate, from small on-screen code):
```js
sheet.animate(
  [{ translate: '0 100%' }, { translate: '0 0' }],
  { duration: 600, easing: 'linear(0, .35 15%, 1.05 40%, .99 85%, 1)' } // overshoot, then settle
);
```

## Tip 48. Scroll reveal stagger

**Rule:** Rows or cards fade and move in as they scroll into view, one after another.

Look for: content that is fully visible on load with no entrance (fine) versus heavy entrances that hide content until scrolled (a miss if text stays invisible without JS).
Search hints: `IntersectionObserver`, `animation-timeline: view()`, `animation-range`, `@keyframes reveal`
Verdict: **Pass** reveal is applied with CSS scroll-driven animation or an observer, and content is visible without JS. **Fail** content stays hidden if the script fails. **N/A** effect not used.

Fix (approximate, from small on-screen code):
```css
.row { animation: reveal ease-out both; animation-timeline: view(); animation-range: entry 10% entry 60%; }
@keyframes reveal { from { opacity: 0; translate: 0 16px; } }
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 25, 27, 28, 35, 36, 40, 43, 48. Also report once: reduced-motion coverage.

## Adding a tip to this group

If a new tip is about how something enters, opens, exits or is removed (menus, sheets, toasts, skeletons, scroll-in content), add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
