---
name: design-accessibility-and-contrast
description: Evaluate keyboard and visual accessibility against the design tips - visible keyboard focus (18) and contrast in every state (19). Use when reviewing CSS for focus styles, outlines, placeholder, hover, disabled and button colors, or when design-principles-reviewer runs the accessibility group.
---

# Group: Accessibility & contrast

Covers tips **18** and **19** from `docs/design-principles.md`. Both are about whether a person can see and operate the UI with a keyboard or low vision, in every state, not just the default one.

## How to evaluate

1. Read the CSS in scope for `outline`, `:focus`, `:focus-visible`, colors of text, placeholders, hover and disabled states.
2. Check tip 18 across all interactive elements (links, buttons, inputs, custom controls).
3. Check tip 19 for each state: default, placeholder, hover, focus, disabled, selected.
4. If there is no CSS in scope, mark both N/A.

## Tip 18. Keep keyboard focus visible

**Rule:** Never remove focus outlines without a clear replacement. Every interactive element shows where focus is.

Look for:
- `outline: none`, `outline: 0`, or `*:focus { outline: … none }` with no replacement.
- `:focus-visible` missing on custom controls (`div` buttons, cards, tabs).
- Focus style too faint to see (low contrast, 1px, same color as background).
- `tabindex="-1"` on things that should be reachable.

Search hints: `outline: none`, `outline: 0`, `:focus`, `:focus-visible`, `outline-offset`, `tabindex`

Verdict: **Pass** a visible `:focus-visible` style on all interactive elements. **Fail** outlines removed without replacement, or focus too faint. **N/A** no interactive elements.

Fix:
```css
/* never remove outlines without a replacement */
:focus-visible {
  outline: 3px solid #e2702a;
  outline-offset: 3px;
}
```
The color is the one in the video's example; match it to the site palette.

## Tip 19. Check contrast in every state

**Rule:** Text meets contrast in every state, not only the default: placeholder, hover, disabled and selected states included. WCAG AA asks for about 4.5:1 for normal text.

Look for:
- Placeholder text in a pale gray.
- Hover state that lowers contrast (lighter background, lighter text).
- Disabled text so faint it cannot be read (disabled still needs readable text in the video's example, around 6:1).
- Colored buttons with white text on a light color (for example, pale orange).

Search hints: `::placeholder`, `:hover`, `:disabled`, `[disabled]`, `color:`, `background:`, `opacity:`

Verdict: **Pass** text in each state meets about 4.5:1. Compute ratios from the actual hex values and list them. **Fail** any state below that. **N/A** no text colors in scope.

Fix (approximate, from the video's example):
```css
::placeholder { color: #6b7280; }                       /* about 4.8:1 */
.btn:hover    { background: #33373e; }                  /* about 12:1 */
.btn:disabled { color: #4b5563; background: #e5e7eb; }  /* about 6:1 */
```

## Report entries

Return one entry per tip, in this format:

```
NN Tip name — PASS | FAIL | N/A
Evidence: path:line — what was found (with measured contrast ratios for 19)
Change: concrete edit (or "none")
Priority: high | medium | low
```

Tips: 18, 19. Missing focus styles are normally high priority.

## Adding a tip to this group

If a new tip is about keyboard use, screen readers, contrast, text size, touch target size or reduced motion, add a "Tip NN" section above in the same format, add it to "Covers" and the description, and add it to the group table in `docs/design-principles.md`.
