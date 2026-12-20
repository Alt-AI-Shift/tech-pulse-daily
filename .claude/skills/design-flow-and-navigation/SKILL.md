---
name: design-flow-and-navigation
description: Evaluate multi-step flows and navigation against the design principles - main button in one spot (tip 01), preserved scroll position (tip 04) and visible progress (tip 05). Use when reviewing checkout, onboarding, wizards, long lists or back-navigation, or when design-principles-reviewer runs the flow group.
---

# Group: Flow & navigation

Covers tips **01**, **04** and **05** from `docs/design-principles.md`. All three keep a person oriented while they move through steps and pages: where to click, where they are, and where they were.

## How to evaluate

1. Identify flows in scope: multi-step forms, checkout, onboarding, and list-to-detail navigation.
2. For each flow, check tip 01, then tip 05. For each long list or feed that links away, check tip 04.
3. If a tip has nothing to apply to, mark it N/A.

## Tip 01. Keep the main button in one spot

**Rule:** The primary action stays in the same position on every step.

Look for:
- Continue / Next / Place order button that moves between steps because it follows the content.
- No sticky or fixed bottom CTA in a mobile multi-step flow.
- Sticky CTA that covers content (no bottom padding on the scroll area).
- Different button containers or classes per step.

Search hints: `position: sticky`, `position: fixed`, `bottom:`, `.cta`, `.btn-primary`, `type="submit"`, `Continue`, `Next`, `Place order`, `step`

Verdict:
- **Pass:** same position and container on each step, stays visible, covers nothing.
- **Fail:** position changes, or CTA can be hidden or covered.
- **N/A:** single-step page.

Fix:
```css
/* same spot on every step */
.cta {
  position: sticky;
  bottom: 16px;
  width: 100%;
}
```

## Tip 04. Preserve scroll position

**Rule:** Returning to a long page restores where the person was.

Look for:
- List or feed that links to detail pages and returns to the top on back.
- `history.scrollRestoration = 'manual'` with no manual restore.
- Single-page navigation that swaps content without saving scroll.
- Restore that runs before content has loaded.

Search hints: `scrollRestoration`, `scrollTo`, `scrollY`, `pagehide`, `pageshow`, `sessionStorage`, `popstate`

Verdict:
- **Pass:** scroll is restored on return, including via back button, with a fallback to top.
- **Fail:** long list returns to top, or restore is broken.
- **N/A:** short page, or no navigation away from long content.

Fix:
```js
addEventListener('pagehide', () => sessionStorage.y = scrollY);
addEventListener('pageshow', () => scrollTo(0, sessionStorage.y || 0));
```

## Tip 05. Show progress in multi-step flows

**Rule:** Show the current step and total steps as text and as a bar.

Look for:
- Flow with two or more steps and no "Step X of Y".
- Progress bar with no matching text, or text that disagrees with the bar.
- Completed steps not shown as done.
- Progress indicator with no accessible name or value.

Search hints: `step`, `Step`, `<progress`, `aria-valuenow`, `role="progressbar"`, `wizard`, `stepper`, `.progress`

Verdict:
- **Pass:** each step shows "Step X of Y" and a matching indicator; done steps are marked.
- **Fail:** no progress, or text and bar disagree.
- **N/A:** single-step page.

Fix:
```html
<p>Step 2 of 3</p>
<progress value="2" max="3"></progress>
```

## Report entries

Return one entry per tip:

```
01 Keep the main button in one spot — PASS | FAIL | N/A
04 Preserve scroll position — PASS | FAIL | N/A
05 Show progress in multi-step flows — PASS | FAIL | N/A
```

Each entry has: `Evidence: path:line — what was found`, `Change: concrete edit (or "none")`, `Priority: high | medium | low`.

## Adding a tip to this group

If a new tip is about moving through steps or pages (orientation, back behaviour, step controls, loading between pages), add a "Tip NN" section above in the same format, add its report entry, and add it to the group table in `docs/design-principles.md`.
