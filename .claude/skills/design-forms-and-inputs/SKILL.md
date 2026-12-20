---
name: design-forms-and-inputs
description: Evaluate form fields and validation against the design principles for forms - visible labels above inputs (tip 02) and errors that explain the fix (tip 03). Use when reviewing signup, contact, checkout or any page with inputs, or when design-principles-reviewer runs the forms group.
---

# Group: Forms & inputs

Covers tips **02** and **03** from `docs/design-principles.md`. Both are about how a person fills in a field and what they are told when it goes wrong. Review them in one pass over every form on the page.

## How to evaluate

1. Find every form and field in scope: `<input>`, `<select>`, `<textarea>`, form components in JS, and templates in `build.mjs`.
2. For each field, check tip 02 (label), then tip 03 (error handling).
3. If there are no fields, mark both tips N/A.

## Tip 02. Put labels above inputs

**Rule:** Each input has a visible label above it, tied to the input with `for` and `id`.

Look for:
- Input with no `<label>` pointing at it.
- Placeholder used as the only label.
- Label placed after the input, or beside it in a row layout that breaks on mobile.
- `for` on the label that does not match `id` on the input.
- Labels hidden with `display: none` or `visibility: hidden` (a screen-reader-only label is fine only if a visible one also exists).

Search hints: `<input`, `<textarea`, `<select`, `placeholder=`, `<label`, `for=`, `htmlFor`, `aria-label`, `.sr-only`

Verdict:
- **Pass:** every input has a visible label above it, linked by `for`/`id` or by wrapping.
- **Fail:** any input with no visible label, placeholder-only label, or broken link.
- **N/A:** no inputs.

Fix:
```html
<label for="email">Email</label>
<input id="email" type="email">
```

## Tip 03. Make errors explain the fix

**Rule:** An error says what is wrong and how to fix it, next to the field, and is linked to the field.

Look for:
- Generic messages: "Invalid input", "Error", "Something went wrong".
- Error shown only in a toast or at the top of the form, far from its field.
- No `aria-describedby` / `aria-errormessage` linking field to error.
- No `aria-invalid` on an invalid field.
- Error that stays after the value is fixed.

Search hints: `Invalid`, `error`, `required`, `pattern=`, `setCustomValidity`, `checkValidity`, `aria-invalid`, `aria-describedby`, `.error`, `.invalid`

Verdict:
- **Pass:** message names the fix (example where useful), sits by its field, is linked, and clears when fixed.
- **Fail:** generic text, missing link, or stale error.
- **N/A:** no validation.

Fix:
```html
<input id="email" aria-describedby="email-error" aria-invalid="true">
<p id="email-error">Enter a valid email, like name@example.com</p>
```

## Report entries

Return one entry per tip:

```
02 Put labels above inputs — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low

03 Make errors explain the fix — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

## Adding a tip to this group

If a new tip is about fields, labels, hints, validation or input behaviour, add a "Tip NN" section above in the same format, add its report entry, and add it to the group table in `docs/design-principles.md`.
