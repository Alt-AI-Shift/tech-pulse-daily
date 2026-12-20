---
name: principle-03-errors-explain-fix
description: Evaluate whether validation errors say what is wrong and how to fix it, sit next to the field, and are linked to the input for assistive tech. Use when reviewing form validation, error messages, or when design-principles-reviewer checks principle 03.
---

# 03. Make errors explain the fix

Source of truth: `docs/design-principles.md` (section 03).

## Rule

An error says what is wrong and how to fix it, next to the field, and is linked to the field.

## What to look for

- Generic messages: "Invalid input", "Error", "Something went wrong", "Required" with no context on format.
- Error text that is far from its field, or only shown in a toast or at the top of the form.
- Input with no `aria-describedby` / `aria-errormessage` linking to its error.
- No `aria-invalid` set when a field is invalid.
- Errors that never clear after the value is fixed.

Search hints:
- HTML/JS: `Invalid`, `Error`, `error`, `required`, `pattern=`, `setCustomValidity`, `checkValidity`, `aria-invalid`, `aria-describedby`, `aria-errormessage`
- CSS: `.error`, `.invalid`, `.is-invalid`

## Verdict

- **Pass**: each error names the expected format or fix (example where useful), sits by its field, is linked with `aria-describedby`, and clears when fixed.
- **Fail**: generic text, missing link, or error stays after the fix.
- **N/A**: no validation on the page.

## Suggested fix (when failing)

```html
<input id="email" aria-describedby="email-error" aria-invalid="true">
<p id="email-error">Enter a valid email, like name@example.com</p>
```

Rewrite generic messages to name the fix. Clear the error on valid input.

## Report entry

```
03 Make errors explain the fix — PASS | FAIL | N/A
Evidence: path:line — current message / missing link
Change: concrete edit (or "none")
Priority: high | medium | low
```
