---
name: design-motion-feedback
description: Evaluate press, toggle and success feedback animations against the design tips - toggle squash (21), hold to confirm (22), button to progress (26), liquid heart (30), checkmark draw (38) and badge pop (47). Use when reviewing toggles, like buttons, upload or submit buttons, success states and notification badges, or when design-principles-reviewer runs the motion feedback group.
---

# Group: Motion - feedback

Covers tips **21, 22, 26, 30, 38, 47** from `docs/design-principles.md`. All answer one question: "did my action register?" with a short animation on the control itself.

These tips come from demo videos. Rules below describe what the demos showed. The spoken explanation was not captured, so treat them as a reading of the demos.

## Motion ground rules (apply to every tip here)

- Motion is polish. Default priority is **low** (medium if the control is the main action).
- A tip is **N/A** when the component does not exist. Do not suggest adding a component only to animate it.
- Check for a `prefers-reduced-motion` fallback on any animation you find. This is an extra check, not from the videos.

## How to evaluate

1. List the controls in scope: toggles/switches, destructive buttons, upload or submit buttons, like/favorite buttons, success states, notification badges.
2. For each, check the tip that fits it.
3. Look in CSS for `transition`, `animation`, `@keyframes`, `:active`, `transform`, and in JS for class toggles and `animate(`.

## Tip 21. Toggle squash

**Rule:** A toggle's thumb squashes or stretches while pressed or moving, then settles, instead of sliding rigidly.

Look for: custom switch (`role="switch"`, styled checkbox) where the thumb moves with no `transition` and no `:active` size change.
Search hints: `role="switch"`, `.toggle`, `.switch`, `.thumb`, `:active`, `transition`
Verdict: **Pass** thumb transitions with a press response. **Fail** thumb jumps or only the color changes. **N/A** no custom toggles.

## Tip 22. Hold to confirm

**Rule:** For a destructive action, the button fills while held and fires only when the fill completes (for example "Hold to delete").

Look for: delete or other destructive buttons that act on a single click with no confirm, undo (tip 12) or hold. Hold is one valid option.
Search hints: `pointerdown`, `pointerup`, `hold`, `setTimeout`, `delete`, `animation-duration`
Verdict: **Pass** hold-to-confirm, undo, or confirm exists on destructive actions. **Fail** one-click destructive action with none. **N/A** no destructive actions. Cross-check with tips 07 and 12.

## Tip 26. Button to progress

**Rule:** An action button turns into its own progress indicator (for example "Upload" becomes a bar with a percentage) instead of staying static while work happens.

Look for: upload/submit/save buttons that give no in-place progress or busy state; progress shown somewhere far from the button.
Search hints: `Uploading`, `aria-busy`, `progress`, `loading`, `spinner`, `disabled` on submit
Verdict: **Pass** button shows busy or progress in place. **Fail** no feedback during a slow action. **N/A** no slow actions.

## Tip 30. Liquid heart

**Rule:** A like/favorite toggle responds with a fill animation (the demo fills the heart red with a liquid-like pop) instead of swapping icons instantly.

Look for: like/favorite/save buttons that swap an outline icon for a filled one with no transition.
Search hints: `like`, `favorite`, `heart`, `bookmark`, `aria-pressed`, `fill`
Verdict: **Pass** animated state change plus `aria-pressed`. **Fail** instant swap. **N/A** no like-style controls.

## Tip 38. Checkmark draw

**Rule:** Success is shown by a check that draws itself (stroke animation), ideally replacing the spinner in place.

Look for: success states using a static icon or plain text; spinner that disappears with no completion cue.
Search hints: `stroke-dasharray`, `stroke-dashoffset`, `checkmark`, `success`, `<svg`, `@keyframes`
Verdict: **Pass** success has a drawn or animated check. **Fail** abrupt success state. **N/A** no success states.

Fix (standard SVG technique, not shown in the video):
```css
.check path { stroke-dasharray: 24; stroke-dashoffset: 24; animation: draw .4s ease forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
```

## Tip 47. Badge pop

**Rule:** A notification badge pops in with a small overshoot when its count appears or changes.

Look for: badge or counter that appears with no animation.
Search hints: `.badge`, `count`, `notification`, `@keyframes pop`, `cubic-bezier`
Verdict: **Pass** badge animates in with overshoot easing. **Fail** badge snaps in. **N/A** no badges.

Fix (approximate, from small on-screen code):
```css
.badge { animation: pop .3s cubic-bezier(.34, 1.56, .64, 1) both; }
@keyframes pop { from { transform: scale(.8); } }
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 21, 22, 26, 30, 38, 47. Also report once: reduced-motion coverage for the animations found.

## Adding a tip to this group

If a new tip is about an animation on a control that confirms a press, toggle, progress or success, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
