---
name: principle-05-show-progress
description: Evaluate whether multi-step flows show the current step and total steps as text plus a matching progress indicator. Use when reviewing wizards, checkout, onboarding, multi-page forms, or when design-principles-reviewer checks principle 05.
---

# 05. Show progress in multi-step flows

Source of truth: `docs/design-principles.md` (section 05).

## Rule

Show where the user is in a multi-step flow, as text and as a bar or indicator.

## What to look for

- A flow with two or more steps and no "Step X of Y" text.
- A progress bar or indicator with no matching text, or text that disagrees with the bar.
- Completed steps not shown as done.
- Progress bar with no accessible name or value.

Search hints:
- HTML/JS: `step`, `Step`, `of`, `progress`, `<progress`, `aria-valuenow`, `role="progressbar"`, `wizard`, `stepper`
- CSS: `.progress`, `.step`, `.stepper`

## Verdict

- **Pass**: each step shows "Step X of Y" and a matching `<progress>` or accessible progress indicator; done steps are marked.
- **Fail**: multi-step flow without progress, or progress and text disagree.
- **N/A**: single-step page.

## Suggested fix (when failing)

```html
<p>Step 2 of 3</p>
<progress value="2" max="3"></progress>
```

Update both from the same state value so they cannot drift.

## Report entry

```
05 Show progress in multi-step flows — PASS | FAIL | N/A
Evidence: path:line — flow found, progress missing or mismatched
Change: concrete edit (or "none")
Priority: high | medium | low
```
