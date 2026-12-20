---
name: design-motion-pointer-and-gesture
description: Evaluate pointer-driven and gesture motion against the design tips - magnetic button (23), velocity tilt (29), drag lift (34), swipe actions (37) and spotlight border (42). Use when reviewing hover effects, sliders, sortable lists, swipeable rows and cards, or when design-principles-reviewer runs the motion pointer group.
---

# Group: Motion - pointer & gesture

Covers tips **23, 29, 34, 37, 42** from `docs/design-principles.md`. All react to where the cursor or finger is and how it moves.

These tips come from demo videos. Rules describe what the demos showed. The spoken explanation was not captured.

## Motion ground rules (apply to every tip here)

- Motion is polish. Default priority is **low**.
- **N/A** when the component does not exist. Do not suggest adding a component only to animate it.
- Pointer effects must not be the only way to do something: touch and keyboard users need an equivalent (extra check, not from the videos).
- Check for a `prefers-reduced-motion` fallback on any animation found (extra check).

## How to evaluate

1. List interactive elements in scope: primary CTA buttons, sliders, sortable lists, swipeable rows, feature cards.
2. Look in JS for `pointermove`, `mousemove`, `pointerdown`, drag handlers, and in CSS for `transform`, `transition`, custom properties like `--x`/`--y`.
3. Check the tip that fits each element.

## Tip 23. Magnetic button

**Rule:** A key button shifts slightly toward the cursor as it approaches, then eases back.

Look for: hero or CTA button with no pointer response at all (miss), or a magnetic effect that moves the click target so far it is hard to hit.
Search hints: `pointermove`, `mousemove`, `getBoundingClientRect`, `translate`, `.cta`
Verdict: **Pass** subtle pull with an eased return. **Fail** effect shifts the target far or never returns. **N/A** effect not used; do not suggest adding it.

## Tip 29. Velocity tilt

**Rule:** A slider's value bubble tilts with drag speed and settles when the drag slows or stops.

Look for: range sliders whose value readout is static; readouts that jitter.
Search hints: `type="range"`, `slider`, `input` event, `velocity`, `rotate`
Verdict: **Pass** readout follows the thumb and responds to speed. **Fail** readout absent or janky. **N/A** no sliders.

## Tip 34. Drag lift

**Rule:** A dragged item lifts (scale and shadow) and the other items make room as it moves.

Look for: sortable lists or draggable cards with no visual change on grab; no gap shown while dragging.
Search hints: `draggable`, `dragstart`, `pointerdown`, `sortable`, `box-shadow`, `.dragging`
Verdict: **Pass** grabbed item is visibly lifted and neighbours move aside. **Fail** no grab cue. **N/A** no drag interactions.

## Tip 37. Swipe actions

**Rule:** Swiping a row reveals its actions (for example Archive and Delete), with the row following the finger.

Look for: list rows with actions only behind a tiny menu on mobile; swipe action with no way to do it by keyboard or button (extra check).
Search hints: `touchstart`, `touchmove`, `pointermove`, `swipe`, `translateX`
Verdict: **Pass** swipe reveals actions smoothly and an alternative exists. **Fail** swipe is the only path, or it jumps. **N/A** no swipeable rows. Destructive swipe actions follow tips 07 and 12.

## Tip 42. Spotlight border

**Rule:** A card's border or background glows around the cursor position (radial gradient that follows the pointer).

Look for: pointer-following highlight that is too bright, hurts text contrast (see tip 19), or runs on touch devices where it does nothing.
Search hints: `radial-gradient`, `--x`, `--y`, `pointermove`, `setProperty`
Verdict: **Pass** glow follows the pointer and keeps text readable. **Fail** glow hurts contrast or lags. **N/A** effect not used.

Fix (approximate idea, not exact code from the video):
```js
card.addEventListener('pointermove', e => {
  const r = card.getBoundingClientRect();
  card.style.setProperty('--x', `${e.clientX - r.left}px`);
  card.style.setProperty('--y', `${e.clientY - r.top}px`);
});
```
```css
.card { background: radial-gradient(240px at var(--x) var(--y), rgb(255 255 255 / .12), transparent 70%); }
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 23, 29, 34, 37, 42. Also report once: reduced-motion coverage and touch/keyboard alternatives.

## Adding a tip to this group

If a new tip is about motion that reacts to pointer position, dragging, swiping or velocity, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
