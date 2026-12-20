---
name: principle-06-selected-states-obvious
description: Evaluate whether selected or checked options (plans, radio cards, toggles, tabs, chips) look clearly different from unselected ones without relying on color alone, and expose their state to assistive tech. Use when reviewing option pickers, radio groups, toggles, tabs, or when design-principles-reviewer checks principle 06.
---

# 06. Make selected states obvious

Source of truth: `docs/design-principles.md` (section 06).

## Rule

A selected option looks clearly different from an unselected one, without relying on color alone.

## What to look for

- Selected state shown only by a faint background tint.
- Selected state not exposed: no `aria-checked`, `aria-selected`, `aria-pressed`, or native `:checked` styling.
- Custom option controls (`div`/`button` acting as radios) with no state attribute.
- Low contrast between selected and unselected states.

Search hints:
- HTML/JS: `role="radio"`, `role="tab"`, `role="option"`, `aria-checked`, `aria-selected`, `aria-pressed`, `.selected`, `.active`, `.checked`, `type="radio"`
- CSS: `:checked`, `[aria-checked="true"]`, `.selected`, `.active`, `background` on option classes

## Verdict

- **Pass**: selected state uses a border, icon, or label change plus an accessible state attribute, with contrast that meets WCAG AA.
- **Fail**: color-only selection, or no state exposed to assistive tech.
- **N/A**: no option pickers or toggles.

## Suggested fix (when failing)

```css
.option[aria-checked="true"] {
  border: 2px solid #111;
}
.option[aria-checked="true"]::after {
  content: "✓";
}
```

Set `aria-checked` (or use native radios) in the markup so the state is real, not visual only.

## Report entry

```
06 Make selected states obvious — PASS | FAIL | N/A
Evidence: path:line — selected style or missing state attribute
Change: concrete edit (or "none")
Priority: high | medium | low
```
