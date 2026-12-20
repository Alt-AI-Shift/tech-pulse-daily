---
name: principle-02-labels-above-inputs
description: Evaluate whether every form input has a visible label above it, linked by for/id, and does not rely on placeholder text as the label. Use when reviewing forms, inputs, signup or contact pages, or when design-principles-reviewer checks principle 02.
---

# 02. Put labels above inputs

Source of truth: `docs/design-principles.md` (section 02).

## Rule

Each input has a visible label above it, tied to the input with `for` and `id`.

## What to look for

- `<input>`, `<select>`, `<textarea>` with no `<label>` pointing at it.
- Placeholder used as the only label.
- Label placed after the input, or to the side in a row layout that breaks on mobile.
- `id` on the input that does not match the label's `for`.
- Labels hidden with `display: none`, `visibility: hidden`, or off-screen positioning (screen-reader-only is fine only if a visible label also exists).

Search hints:
- HTML/JS: `<input`, `<textarea`, `<select`, `placeholder=`, `<label`, `for=`, `htmlFor`, `aria-label`
- CSS: `label {`, `display: flex` on form rows, `.sr-only`

## Verdict

- **Pass**: every input has a visible label above it, linked by `for`/`id` (or wrapping `<label>`).
- **Fail**: any input has no visible label, placeholder is its only label, or the link is broken.
- **N/A**: no form inputs on the page.

## Suggested fix (when failing)

```html
<label for="email">Email</label>
<input id="email" type="email">
```

Keep labels in normal flow above the field. Do not rely on `placeholder`.

## Report entry

```
02 Put labels above inputs — PASS | FAIL | N/A
Evidence: path:line — input without label / placeholder-only
Change: concrete edit (or "none")
Priority: high | medium | low
```
