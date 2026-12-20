---
name: principle-09-explain-disabled-buttons
description: Evaluate whether disabled buttons show a visible reason nearby, linked to the button for assistive tech, and whether that reason clears once the blocker is fixed. Use when reviewing consent checkboxes, gated forms, submit buttons, or when design-principles-reviewer checks principle 09.
---

# 09. Explain disabled buttons

Source of truth: `docs/design-principles.md` (section 09).

## Rule

When a button is disabled, say why, and connect the reason to the button.

## What to look for

- `disabled` on a button with no visible text explaining the blocker.
- Reason text present in code but not visible, or not linked.
- No `aria-describedby` on the disabled button.
- Blocker reason never cleared when the condition is fixed.
- Disabled button with no way to discover why (no hint on hover, focus, or tap).

Search hints:
- HTML/JS: `disabled`, `:disabled`, `aria-disabled`, `aria-describedby`, `.disabled`, `setAttribute('disabled'`, `button.disabled`
- CSS: `:disabled`, `[disabled]`, `.disabled`, `cursor: not-allowed`

## Verdict

- **Pass**: every disabled button has a visible, linked reason that disappears when the blocker is fixed.
- **Fail**: disabled button with no reason, unlinked reason, or stale reason.
- **N/A**: no disabled buttons.

## Suggested fix (when failing)

```html
<button disabled aria-describedby="why">Continue</button>
<p id="why">Accept the terms to continue</p>
```

Toggle the reason's visibility with the same state that controls `disabled`.

## Report entry

```
09 Explain disabled buttons — PASS | FAIL | N/A
Evidence: path:line — disabled control and reason status
Change: concrete edit (or "none")
Priority: high | medium | low
```
