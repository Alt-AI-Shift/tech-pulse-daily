# Design principles

A living list of UI/UX rules to apply when building or reviewing pages, forms and flows.

> **Status: work in progress.** Add principles as they come up. Use the template at the bottom for every new entry.

Seeded from the "10 Design tips for better UI/UX" video (@theecommguy). Code samples are from the on-screen examples in that video and are starting points, not finished implementations.

## How to use this file

1. Pick the principles that match the screen you are building.
2. Check each "Checklist" item against the page before you ship.
3. When a principle is implemented in the site, set its **Implemented** field to the file or PR that does it.
4. Keep entries short. Put long reasoning in the "Why" section, not in the rule itself.

## Index

| # | Principle | Group | Implemented |
|---|-----------|-------|-------------|
| 01 | Keep the main button in one spot | Flow & navigation | No |
| 02 | Put labels above inputs | Forms & inputs | No |
| 03 | Make errors explain the fix | Forms & inputs | No |
| 04 | Preserve scroll position | Flow & navigation | No |
| 05 | Show progress in multi-step flows | Flow & navigation | No |
| 06 | Make selected states obvious | Controls & actions | No |
| 07 | Separate destructive actions | Controls & actions | No |
| 08 | Use empty states to teach | Content & readability | No |
| 09 | Explain disabled buttons | Controls & actions | No |
| 10 | Keep line length readable | Content & readability | No |

## Groups, skills and agent

Related tips are reviewed together. Each group has one skill in `.claude/skills/`, and the `design-principles-reviewer` agent in `.claude/agents/` runs them (one subagent per group when available) and writes the report.

| Group | Skill | Tips |
|-------|-------|------|
| Forms & inputs | `design-forms-and-inputs` | 02, 03 |
| Flow & navigation | `design-flow-and-navigation` | 01, 04, 05 |
| Controls & actions | `design-controls-and-actions` | 06, 07, 09 |
| Content & readability | `design-content-and-readability` | 08, 10 |

### Adding a new principle

1. Add the entry below using the Template, and a row in the Index with its group.
2. If it fits an existing group, add a "Tip NN" section and a report entry to that group's skill, and add the number to the table above and in the agent's group table.
3. If it fits no group, create a new skill `.claude/skills/design-<group>/SKILL.md` in the same format, and add a row to the agent's group table.

---

## 01. Keep the main button in one spot

**Rule:** The primary action stays in the same place on every step of a flow.

**Why:** Users stop hunting for the next button. The thumb and eye know where to go.

**Before:** The Continue or Place order button moves with the content, so its position changes from step to step.

**After:** The primary button is pinned to the bottom of the viewport and full width.

```css
/* same spot on every step */
.cta {
  position: sticky;
  bottom: 16px;
  width: 100%;
}
```

**Checklist**
- [ ] Primary action is in the same position on every step
- [ ] It stays visible while the user scrolls the step
- [ ] It does not cover required content on small screens

**Implemented:** No

---

## 02. Put labels above inputs

**Rule:** Each input has a visible label above it, tied to the input with `for` and `id`.

**Why:** Placeholder text disappears once the user types. Labels above inputs stay readable, are easier to scan, and work with screen readers.

**Before:** Placeholder text is the only label.

**After:**

```html
<label for="email">Email</label>
<input id="email" type="email">
```

**Checklist**
- [ ] Every input has a visible `<label>` above it
- [ ] `for` on the label matches `id` on the input
- [ ] Placeholder is not used as the only label

**Implemented:** No

---

## 03. Make errors explain the fix

**Rule:** An error message says what is wrong and how to fix it, next to the field, and is linked to the field.

**Why:** "Invalid input" tells the user nothing. "Enter a valid email, like name@example.com" tells them what to do.

**Before:** A generic "Invalid input" message.

**After:** The message names the expected format and is tied to the input for screen readers.

```html
<input id="email" aria-describedby="email-error">
<p id="email-error">Enter a valid email, like name@example.com</p>
```

**Checklist**
- [ ] Error text says what to change, with an example where useful
- [ ] Error sits next to the field it belongs to
- [ ] Input is linked to its error with `aria-describedby`
- [ ] Error clears as soon as the input is valid

**Implemented:** No

---

## 04. Preserve scroll position

**Rule:** When a user leaves a long page and comes back, restore where they were.

**Why:** Losing your place in a product list is frustrating and makes users re-scan from the top.

**Before:** Going back to the list jumps to the top.

**After:** Save the scroll position on leave, restore it on return.

```js
addEventListener('pagehide', () => sessionStorage.y = scrollY);
addEventListener('pageshow', () => scrollTo(0, sessionStorage.y || 0));
```

**Checklist**
- [ ] Returning from a detail page lands the user where they were
- [ ] Works with the browser back button
- [ ] Falls back to the top when there is no saved position

**Implemented:** No

---

## 05. Show progress in multi-step flows

**Rule:** Show where the user is in a multi-step flow, both as text and as a bar.

**Why:** Users commit more easily when they know how many steps are left.

**Before:** A form with no sense of how long it is.

**After:** "Step 2 of 3" with a progress bar.

```html
<p>Step 2 of 3</p>
<progress value="2" max="3"></progress>
```

**Checklist**
- [ ] Current step and total steps are shown as text
- [ ] A progress bar or indicator matches the text
- [ ] Completed steps can be seen as done

**Implemented:** No

---

## 06. Make selected states obvious

**Rule:** A selected option looks clearly different from an unselected one, without relying on colour alone.

**Why:** Faint highlights get missed. Users need to confirm what they picked before they move on.

**Before:** A faint background change on the selected plan.

**After:** A strong border and a check mark.

```css
.option[aria-checked="true"] {
  border: 2px solid #111;
}
.option[aria-checked="true"]::after {
  content: "✓";
}
```

**Checklist**
- [ ] Selected state has a border, icon or label, not only a colour change
- [ ] Selected state is also set for assistive tech (`aria-checked`, `aria-selected`)
- [ ] Contrast between selected and unselected meets WCAG AA

**Implemented:** No

---

## 07. Separate destructive actions

**Rule:** Destructive actions (delete, cancel subscription) sit apart from the save action and look different.

**Why:** Placing Delete next to Save causes accidental taps. Distance and colour reduce mistakes.

**Before:** Delete and Save sit together with similar styling.

**After:** Delete is on the left in red. Save is on the right. Delete asks for confirmation.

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

**Checklist**
- [ ] Destructive action is visually separated from the primary action
- [ ] Destructive action uses a warning colour
- [ ] Destructive action asks for confirmation or can be undone

**Implemented:** No

---

## 08. Use empty states to teach

**Rule:** An empty result explains why it is empty and offers a next step.

**Why:** A blank screen looks broken. A helpful message keeps the user moving.

**Before:** "No results." and nothing else.

**After:** "No matches for 'vegan cookies'", a tip to try a shorter search, and popular suggestions.

```html
<!-- empty state with a tip and links -->
<Empty query={q} tip="Try a shorter search" links={popular} />
```

**Checklist**
- [ ] Empty state says what happened
- [ ] Empty state gives one next step or suggested links
- [ ] Empty state is not the only feedback when the user should act

**Implemented:** No

---

## 09. Explain disabled buttons

**Rule:** When a button is disabled, say why, and connect the reason to the button.

**Why:** A greyed-out button with no reason makes users guess what they missed.

**Before:** A greyed-out Continue button with no explanation.

**After:** The button is disabled and linked to a visible reason, such as "Accept the terms to continue".

```html
<button disabled aria-describedby="why">Continue</button>
<p id="why">Accept the terms to continue</p>
```

**Checklist**
- [ ] Disabled button has a visible reason nearby
- [ ] Reason is linked with `aria-describedby`
- [ ] Reason disappears once the blocker is fixed

**Implemented:** No

---

## 10. Keep line length readable

**Rule:** Body text runs about 45 to 75 characters per line, with comfortable line height.

**Why:** Long lines make the eye lose its place. Short lines make reading choppy.

**Before:** Paragraph text spans the full width of a wide container.

**After:** Text is capped at about 65 characters with a line height of 1.6.

```css
/* 45–75 characters per line */
p {
  max-width: 65ch;
  line-height: 1.6;
}
```

**Checklist**
- [ ] Body text stays within about 45 to 75 characters per line
- [ ] Line height is around 1.5 to 1.6
- [ ] Still readable at mobile width

**Implemented:** No

---

## Template

Copy this block for each new principle. Put it above the Template heading and add a row to the Index.

````markdown
## NN. Short principle name

**Rule:** One sentence. What to do.

**Group:** Forms & inputs | Flow & navigation | Controls & actions | Content & readability | (new group)

**Why:** One or two sentences. What goes wrong without it.

**Before:** What the bad version looks like.

**After:** What the good version looks like.

```code
// optional code or markup sample
```

**Checklist**
- [ ] Testable item
- [ ] Testable item

**Implemented:** No  (or link to file / PR)

---
````
