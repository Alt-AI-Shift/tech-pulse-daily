---
name: design-forms-and-inputs
description: Evaluate form fields and validation against the design tips for forms - labels above inputs (02), errors that explain the fix (03), password rules upfront (14), optional fields marked (15), format hints upfront (17), floating labels (44) and OTP auto-advance (49). Use when reviewing signup, login, contact, checkout or any page with inputs, or when design-principles-reviewer runs the forms group.
---

# Group: Forms & inputs

Covers tips **02, 03, 14, 15, 17, 44, 49** from `docs/design-principles.md`. All are about how a person fills in a field: what they are told before they type, while they type, and when it goes wrong. Review in one pass over every form in scope.

## How to evaluate

1. Find every form and field in scope: `<input>`, `<select>`, `<textarea>`, form components in JS, and templates in `lib/templates.mjs`.
2. For each field, check 02 (label), then the tips that fit its type: password - 14, mixed required/optional - 15, dates/phones/IDs - 17, label inside field - 44, code boxes - 49. Then 03 (errors).
3. If there are no fields, mark every tip N/A.

## Tip 02. Put labels above inputs

**Rule:** Each input has a visible label above it, tied to the input with `for` and `id`.

Look for:
- Input with no `<label>` pointing at it.
- Placeholder used as the only label.
- Label after the input, or beside it in a row layout that breaks on mobile.
- `for` that does not match `id`.
- Labels hidden with `display: none` (screen-reader-only is fine only if a visible one also exists).

Search hints: `<input`, `<textarea`, `<select`, `placeholder=`, `<label`, `for=`, `htmlFor`, `aria-label`, `.sr-only`

Verdict: **Pass** every input has a visible, linked label above it. **Fail** any input without one, or placeholder-only. **N/A** no inputs.

Fix:
```html
<label for="email">Email</label>
<input id="email" type="email">
```

## Tip 03. Make errors explain the fix

**Rule:** An error says what is wrong and how to fix it, next to the field, and is linked to the field.

Look for:
- Generic messages: "Invalid input", "Error", "Something went wrong".
- Error only in a toast or at the top of the form.
- No `aria-describedby` / `aria-errormessage`; no `aria-invalid`.
- Error that stays after the value is fixed.

Search hints: `Invalid`, `error`, `required`, `pattern=`, `setCustomValidity`, `checkValidity`, `aria-invalid`, `aria-describedby`, `.error`

Verdict: **Pass** message names the fix, sits by its field, is linked, and clears. **Fail** generic, unlinked or stale. **N/A** no validation.

Fix:
```html
<input id="email" aria-describedby="email-error" aria-invalid="true">
<p id="email-error">Enter a valid email, like name@example.com</p>
```

## Tip 14. Show password rules upfront

**Rule:** Show the password requirements before the person types, and tick each one as it is met. Do not reveal them only after a failed submit.

Look for:
- Password field with no visible rules.
- Rules that appear only in an error after submit ("Password doesn't meet requirements").
- Rules not linked to the field, or not updating as the person types.

Search hints: `type="password"`, `new-password`, `pw-rules`, `minlength`, `at least 8`, `one number`, `one symbol`

Verdict: **Pass** rules are visible upfront, linked, and update live. **Fail** rules hidden until an error. **N/A** no password creation field.

Fix:
```html
<input type="password" aria-describedby="pw-rules">
<ul id="pw-rules">
  <li>At least 8 characters</li>
  <li>One number</li>
  <li>One symbol</li>
</ul>
```

## Tip 15. Mark optional fields

**Rule:** Label optional fields "(optional)" so the person knows what they can skip.

Look for:
- Form with a mix of required and optional fields and no marker on the optional ones.
- `required` attribute with no visible cue for the rest.
- Inconsistent marking across forms.

Search hints: `required`, `optional`, `<label`, `Company`, `Phone`

Verdict: **Pass** optional fields are marked consistently. **Fail** mixed fields with no marker. **N/A** every field is required, or there is one field.

Fix:
```html
<label for="company">Company <span>(optional)</span></label>
<input id="company" name="company">
```

## Tip 17. Show format hints upfront

**Rule:** Show the expected format (dates, phone numbers, IDs) before the person types, linked to the field.

Look for:
- Date, phone or ID input with no format hint.
- Format revealed only by an error ("Invalid date").
- Hint present but not linked with `aria-describedby`.

Search hints: `type="date"`, `type="tel"`, `pattern=`, `MM/DD`, `DD/MM`, `format`, `mask`

Verdict: **Pass** hint is visible before typing and linked. **Fail** format only learned from an error. **N/A** no format-sensitive fields.

Fix:
```html
<label for="start">Start date</label>
<p id="start-hint">Format: DD/MM/YYYY</p>
<input id="start" aria-describedby="start-hint">
```

## Tip 44. Floating label

**Rule:** If the label starts inside the field, it floats up when the field has focus or a value, instead of disappearing. The label stays visible.

Look for:
- A placeholder acting as a label that vanishes on typing (fails 02 too).
- Floating label that does not move back down when the field empties.
- Floating label that overlaps typed text.
- No transition (label jumps).

Search hints: `placeholder=" "`, `:placeholder-shown`, `:focus-within`, `transform: translateY`, `.float`, `.floating`

Verdict: **Pass** label floats smoothly and stays visible. **Fail** label disappears, overlaps, or jumps. **N/A** labels sit above inputs and there is no floating pattern.

Fix (approximate, from small on-screen code):
```html
<input id="email" placeholder=" ">
<label for="email">Email address</label>
```
```css
label { transition: transform .2s cubic-bezier(.2, .8, .2, 1); }
input:focus ~ label,
input:not(:placeholder-shown) ~ label { transform: translateY(-12px) scale(.8); }
```

## Tip 49. OTP auto-advance

**Rule:** In a multi-box code input, focus moves to the next box as each digit is typed.

Look for:
- Several single-character inputs for a code with no `input` handler that moves focus.
- Person has to click each box.

Extras, not in the video: backspace moving back, paste filling all boxes, `inputmode="numeric"`, `autocomplete="one-time-code"`.

Search hints: `otp`, `code`, `maxlength="1"`, `.focus()`, `one-time-code`

Verdict: **Pass** focus advances on input. **Fail** boxes need manual clicks. **N/A** no code entry.

Fix (approximate):
```js
boxes.forEach((box, i) => box.addEventListener('input', () => {
  if (box.value) boxes[i + 1]?.focus(); // hop to the next box
}));
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 02, 03, 14, 15, 17, 44, 49. Motion-style tips (44, 49) default to low priority.

## Adding a tip to this group

If a new tip is about fields, labels, hints, validation or input behaviour, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
