---
name: design-controls-and-actions
description: Evaluate buttons and option controls against the design principles - obvious selected states (tip 06), separated destructive actions (tip 07) and explained disabled buttons (tip 09). Use when reviewing option pickers, toggles, tabs, settings, edit screens or gated submit buttons, or when design-principles-reviewer runs the controls group.
---

# Group: Controls & actions

Covers tips **06**, **07** and **09** from `docs/design-principles.md`. All three are about the state and safety of things a person clicks: what is selected, what is dangerous, and what is unavailable.

## How to evaluate

1. List the controls in scope: radio/option cards, toggles, tabs, chips, buttons, delete or cancel actions.
2. Check each against the tip that fits it: option pickers - 06, destructive buttons - 07, disabled buttons - 09.
3. If a tip has nothing to apply to, mark it N/A.

## Tip 06. Make selected states obvious

**Rule:** A selected option looks clearly different from an unselected one, without relying on color alone.

Look for:
- Selected state shown only by a faint background tint.
- No `aria-checked`, `aria-selected`, `aria-pressed`, or native `:checked` styling.
- Custom `div` or `button` radios with no state attribute.
- Low contrast between selected and unselected.

Search hints: `role="radio"`, `role="tab"`, `aria-checked`, `aria-selected`, `aria-pressed`, `.selected`, `.active`, `:checked`, `type="radio"`

Verdict:
- **Pass:** border, icon or label change plus an accessible state, contrast meets WCAG AA.
- **Fail:** color-only selection, or no state exposed.
- **N/A:** no option controls.

Fix:
```css
.option[aria-checked="true"] {
  border: 2px solid #111;
}
.option[aria-checked="true"]::after {
  content: "✓";
}
```

## Tip 07. Separate destructive actions

**Rule:** Destructive actions sit apart from the save action and look different.

Look for:
- Delete / Remove / Cancel subscription right next to Save / Submit.
- Destructive button styled like the primary button.
- No confirmation step and no undo.
- No warning color.

Search hints: `delete`, `remove`, `destroy`, `cancel subscription`, `danger`, `confirm(`, `Undo`, `.danger`, `.delete`, `.actions`

Verdict:
- **Pass:** spaced apart from save, warning color, confirmed or undoable.
- **Fail:** grouped with save, same styling, or no confirm or undo.
- **N/A:** no destructive actions.

Fix:
```css
.actions {
  display: flex;
  justify-content: space-between;
}
.delete {
  color: #c53d28;
  background: none;
}
```

## Tip 09. Explain disabled buttons

**Rule:** When a button is disabled, say why, and link the reason to the button.

Look for:
- `disabled` button with no visible reason.
- Reason in code but not visible, or not linked.
- No `aria-describedby` on the disabled button.
- Reason that stays after the blocker is fixed.

Search hints: `disabled`, `:disabled`, `aria-disabled`, `aria-describedby`, `button.disabled`, `cursor: not-allowed`

Verdict:
- **Pass:** every disabled button has a visible, linked reason that clears when fixed.
- **Fail:** no reason, unlinked reason, or stale reason.
- **N/A:** no disabled buttons.

Fix:
```html
<button disabled aria-describedby="why">Continue</button>
<p id="why">Accept the terms to continue</p>
```

## Report entries

Return one entry per tip:

```
06 Make selected states obvious — PASS | FAIL | N/A
07 Separate destructive actions — PASS | FAIL | N/A
09 Explain disabled buttons — PASS | FAIL | N/A
```

Each entry has: `Evidence: path:line — what was found`, `Change: concrete edit (or "none")`, `Priority: high | medium | low`.

## Adding a tip to this group

If a new tip is about the look, state, grouping or safety of buttons and interactive controls (hover, focus, loading, toggles, button hierarchy), add a "Tip NN" section above in the same format, add its report entry, and add it to the group table in `docs/design-principles.md`.
