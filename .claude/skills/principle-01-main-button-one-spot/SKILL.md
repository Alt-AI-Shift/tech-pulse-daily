---
name: principle-01-main-button-one-spot
description: Evaluate whether the primary action stays in the same place on every step of a multi-step flow (sticky or fixed primary CTA, consistent placement). Use when reviewing forms, checkout, onboarding or wizards, or when design-principles-reviewer checks principle 01.
---

# 01. Keep the main button in one spot

Source of truth: `docs/design-principles.md` (section 01).

## Rule

The primary action stays in the same position on every step of a flow.

## What to look for

- Multi-step UI where the Continue / Next / Place order / Submit button moves between steps (it sits at the end of each step's content, so its y-position changes).
- Mobile flows with no sticky or fixed bottom CTA.
- A sticky CTA that is covered by content: the scroll container has no bottom padding to clear it.
- Different primary-button classes or containers per step (inconsistent placement).

Search hints:
- CSS: `position: sticky`, `position: fixed`, `bottom:`, `.cta`, `.primary`, `.btn-primary`
- HTML/JS: `type="submit"`, `Continue`, `Next`, `Place order`, `Submit`, `step`, `wizard`

## Verdict

- **Pass**: primary action uses the same position and container across steps, stays visible, and does not overlap content.
- **Fail**: position changes between steps, or the CTA can be hidden or covered.
- **N/A**: single-step page with no flow, or no primary action.

## Suggested fix (when failing)

```css
/* same spot on every step */
.cta {
  position: sticky;
  bottom: 16px;
  width: 100%;
}
```

Also add bottom padding to the scroll container so content is not hidden under the CTA.

## Report entry

```
01 Keep the main button in one spot — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```
