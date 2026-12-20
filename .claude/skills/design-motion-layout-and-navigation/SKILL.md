---
name: design-motion-layout-and-navigation
description: Evaluate layout and navigation transitions against the design tips - tap pill glide (24), dark mode wipe (31), carousel depth (39), filter reflow (41), sticky header shrink (45), accordion glide (46) and underline sweep (50). Use when reviewing tabs, segmented controls, theme switching, carousels, filters, headers and accordions, or when design-principles-reviewer runs the motion layout group.
---

# Group: Motion - layout & navigation

Covers tips **24, 31, 39, 41, 45, 46, 50** from `docs/design-principles.md`. All are about elements moving or resizing between states instead of snapping: a selected tab, a theme, a list after filtering, a header on scroll, an opening panel.

These tips come from demo videos. Rules describe what the demos showed, with approximate code where small on-screen code was readable. The spoken explanation was not captured.

## Motion ground rules (apply to every tip here)

- Motion is polish. Default priority is **low**.
- **N/A** when the component does not exist. Do not suggest adding a component only to animate it.
- Check for a `prefers-reduced-motion` fallback on any animation found (extra check, not from the videos).

## How to evaluate

1. List the components in scope: tabs and segmented controls, theme toggle, carousels, filterable lists, sticky headers, accordions or FAQ.
2. Look in CSS for `transition`, `animation-timeline`, `view-transition`, `interpolate-size`, and in JS for `startViewTransition`.
3. Check the tip that fits each component.

## Tip 24. Tap pill glide

**Rule:** In a segmented control, the highlight pill glides to the chosen option instead of jumping.

Look for: selected option styled with a per-item background that appears instantly.
Search hints: `segmented`, `.pill`, `aria-selected`, `translateX`, `transition`
Verdict: **Pass** one pill element transitions position and width. **Fail** highlight jumps between items. **N/A** no segmented controls.

## Tip 31. Dark mode wipe

**Rule:** Switching theme reveals the new theme as a wipe from the toggle instead of an instant flash.

Look for: theme toggle that changes classes with no transition at all (every color flashes).
Search hints: `dark`, `theme`, `prefers-color-scheme`, `startViewTransition`, `clip-path`
Verdict: **Pass** animated theme switch. **Fail** abrupt flash on toggle. **N/A** no theme switch.

## Tip 39. Carousel depth

**Rule:** In a carousel, the center item is larger and sharp while side items shrink and blur, giving a sense of depth.

Look for: carousels where all items look identical regardless of position.
Search hints: `carousel`, `swiper`, `scroll-snap`, `scale(`, `blur(`, `.active`
Verdict: **Pass** focused item is clearly emphasized. **Fail** flat, no focus cue. **N/A** no carousels.

## Tip 41. Filter reflow

**Rule:** When a filter changes the list, the remaining items glide to their new positions instead of snapping.

Look for: filters that rebuild the list with `innerHTML` or toggle `display: none` with no transition.
Search hints: `filter`, `startViewTransition`, `view-transition-name`, `display: none`, `hidden`
Verdict: **Pass** items animate to new positions. **Fail** list snaps. **N/A** no filterable lists.

Fix (approximate, from small on-screen code):
```js
document.startViewTransition(() => showOnly('lamps')); // glide, don't snap
```
```css
::view-transition-group(*) { animation-duration: .5s; animation-timing-function: cubic-bezier(.2, .8, .2, 1); }
```

## Tip 45. Sticky header shrink

**Rule:** A sticky header shrinks as the page scrolls, tied to scroll position, so it keeps navigation without taking much space.

Look for: sticky header that stays full height on scroll; shrink done with a scroll listener that jitters instead of CSS scroll-driven animation.
Search hints: `position: sticky`, `animation-timeline: scroll()`, `scroll` event listener, `header`
Verdict: **Pass** header compacts smoothly on scroll. **Fail** large fixed header eats the screen, or shrink is janky. **N/A** header is not sticky.

Fix (approximate, from small on-screen code):
```css
header { position: sticky; top: 0; height: 100px;
  animation: shrink linear both; animation-timeline: scroll(); animation-range: 0 170px; }
@keyframes shrink { to { height: 56px; } }
```

## Tip 46. Accordion glide

**Rule:** An accordion panel opens and closes by animating its height, not by snapping.

Look for: FAQ or accordion that toggles `display` or `hidden` with no transition; `<details>` with no animation.
Search hints: `accordion`, `<details`, `aria-expanded`, `height: auto`, `interpolate-size`, `max-height`
Verdict: **Pass** animated open and close with `aria-expanded` kept in sync. **Fail** snaps. **N/A** no accordions.

Fix (approximate, from small on-screen code):
```css
:root { interpolate-size: allow-keywords; }
.answer { height: 0; overflow: hidden; transition: height .3s cubic-bezier(.2, .8, .2, 1); }
.open .answer { height: auto; }
```

## Tip 50. Underline sweep

**Rule:** A tab underline sweeps to the chosen tab, with the trailing edge lagging slightly behind the leading edge.

Look for: tab underline that appears per item instantly instead of one bar that moves.
Search hints: `tab`, `underline`, `.bar`, `left`, `right`, `transition-delay`
Verdict: **Pass** one underline element transitions to the active tab. **Fail** underline jumps. **N/A** no tabs.

Fix (approximate, from small on-screen code):
```css
.bar { transition: left .45s .06s cubic-bezier(.2, .8, .2, 1), right .45s cubic-bezier(.2, .8, .2, 1); }
/* JS sets bar.style.left / right from the active tab's offset; one edge lags */
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 24, 31, 39, 41, 45, 46, 50. Also report once: reduced-motion coverage.

## Adding a tip to this group

If a new tip is about a layout, selection indicator, theme, header or panel that animates between states, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
