---
name: design-controls-and-actions
description: Evaluate buttons and option controls against the design tips - obvious selected states (06), separated destructive actions (07), explained disabled buttons (09), undo instead of confirm (12) and descriptive button text (16). Use when reviewing option pickers, toggles, tabs, settings, edit screens, dialogs or gated submit buttons, or when design-principles-reviewer runs the controls group.
---

# Group: Controls & actions

Covers tips **06, 07, 09, 12, 16** from `docs/design-principles.md`. All are about the state, wording and safety of things a person clicks.

## How to evaluate

1. List the controls in scope: radio/option cards, toggles, tabs, chips, buttons, delete or cancel actions, confirm dialogs.
2. Check each against the tip that fits: option pickers - 06; destructive buttons - 07, 12; disabled buttons - 09; any button label - 16.
3. If a tip has nothing to apply to, mark it N/A.

## Tip 06. Make selected states obvious

**Rule:** A selected option looks clearly different from an unselected one, without relying on color alone.

Look for:
- Selected state shown only by a faint background tint.
- No `aria-checked`, `aria-selected`, `aria-pressed`, or native `:checked` styling.
- Custom `div` or `button` radios with no state attribute.
- Low contrast between selected and unselected.

Search hints: `role="radio"`, `role="tab"`, `aria-checked`, `aria-selected`, `aria-pressed`, `.selected`, `.active`, `:checked`, `type="radio"`

Verdict: **Pass** border, icon or label change plus an accessible state, contrast meets WCAG AA. **Fail** color-only, or no state exposed. **N/A** no option controls.

Fix:
```css
.option[aria-checked="true"] { border: 2px solid #111; }
.option[aria-checked="true"]::after { content: "✓"; }
```

## Tip 07. Separate destructive actions

**Rule:** Destructive actions sit apart from the save action and look different.

Look for:
- Delete / Remove / Cancel subscription right next to Save / Submit.
- Destructive button styled like the primary button.
- No confirmation step and no undo (see tip 12).
- No warning color.

Search hints: `delete`, `remove`, `destroy`, `cancel subscription`, `danger`, `confirm(`, `Undo`, `.danger`, `.delete`, `.actions`

Verdict: **Pass** spaced apart, warning color, confirmed or undoable. **Fail** grouped with save, same styling, or no confirm or undo. **N/A** no destructive actions.

Fix:
```css
.actions { display: flex; justify-content: space-between; }
.delete { color: #c53d28; background: none; }
```

## Tip 09. Explain disabled buttons

**Rule:** When a button is disabled, say why, and link the reason to the button.

Look for:
- `disabled` button with no visible reason.
- Reason in code but not visible, or not linked.
- No `aria-describedby` on the disabled button.
- Reason that stays after the blocker is fixed.

Search hints: `disabled`, `:disabled`, `aria-disabled`, `aria-describedby`, `button.disabled`, `cursor: not-allowed`

Verdict: **Pass** visible, linked reason that clears when fixed. **Fail** no reason, unlinked, or stale. **N/A** no disabled buttons.

Fix:
```html
<button disabled aria-describedby="why">Continue</button>
<p id="why">Accept the terms to continue</p>
```

## Tip 12. Offer undo, don't ask to confirm

**Rule:** For reversible actions, do the action and show an Undo, instead of a "Are you sure?" dialog.

Look for:
- `confirm(` or a modal ("Remove this item? Cancel / Remove") on an action that could be undone.
- A "removed" toast with no Undo action.
- Undo that does not actually restore the item.

Truly irreversible actions can still ask for confirmation (see tip 07), with descriptive buttons (tip 16).

Search hints: `confirm(`, `Are you sure`, `modal`, `toast(`, `Undo`, `restore`, `onAction`

Verdict: **Pass** reversible actions run immediately with a working Undo. **Fail** confirm dialog on a reversible action, or Undo missing or broken. **N/A** no remove/delete actions.

Fix (approximate):
```js
removeItem(id);
toast('Item removed', { action: 'Undo', onAction: () => restoreItem(id) });
```

## Tip 16. Use descriptive button text

**Rule:** Button labels say what will happen ("Keep subscription", "Cancel subscription"), not "OK", "Yes" or "Submit".

Look for:
- Dialog buttons labelled OK / Yes / No / Confirm.
- Generic Submit on forms where a specific verb fits ("Request a quote", "Create account").
- Pairs where the two labels do not make the choice clear.

Search hints: `>OK<`, `>Yes<`, `>No<`, `>Submit<`, `>Confirm<`, `>Click here<`, `<button`

Verdict: **Pass** labels name the outcome. **Fail** generic labels on dialogs or key actions. **N/A** no buttons or dialogs.

Fix:
```html
<!-- say what happens, not "OK" -->
<button>Keep subscription</button>
<button>Cancel subscription</button>
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 06, 07, 09, 12, 16.

## Adding a tip to this group

If a new tip is about the look, state, wording, grouping or safety of buttons and interactive controls (hover, loading, toggles, button hierarchy), add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
