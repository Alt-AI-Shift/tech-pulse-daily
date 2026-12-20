---
name: principle-07-separate-destructive-actions
description: Evaluate whether destructive actions (delete, remove, cancel subscription) are visually and spatially separated from save/submit actions, styled as warnings, and confirmed or undoable. Use when reviewing edit screens, settings, account or subscription pages, or when design-principles-reviewer checks principle 07.
---

# 07. Separate destructive actions

Source of truth: `docs/design-principles.md` (section 07).

## Rule

Destructive actions sit apart from the save action and look different.

## What to look for

- Delete / Remove / Cancel subscription placed right next to Save / Submit in the same group.
- Destructive button styled like the primary button (same color, same size).
- Destructive action with no confirmation step and no undo.
- Destructive action with no warning color.

Search hints:
- HTML/JS: `delete`, `remove`, `destroy`, `cancel subscription`, `danger`, `confirm(`, `Undo`
- CSS: `.danger`, `.delete`, `.destructive`, `.actions`, `justify-content: space-between`

## Verdict

- **Pass**: destructive action is spaced apart from save, uses a warning color, and asks for confirmation or can be undone.
- **Fail**: destructive action grouped with save, same styling, or no confirmation or undo.
- **N/A**: no destructive actions on the page.

## Suggested fix (when failing)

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

Put Delete on the left in a warning color, Save on the right, and add a confirm step.

## Report entry

```
07 Separate destructive actions — PASS | FAIL | N/A
Evidence: path:line — destructive action and its neighbours
Change: concrete edit (or "none")
Priority: high | medium | low
```
