# Design principles

A living list of UI/UX rules to apply when building or reviewing pages, forms and flows.

> **Status: work in progress.** Add principles as they come up. Use the template at the bottom for every new entry.

Sources (all @theecommguy):
- "10 Design tips for better UI/UX" - tips 01-10
- "10 design tips for better UX/UI" (continues the numbering) - tips 11-20
- "10 High Craft Transitions AI Won't Do Unless You Ask", Part 1 and Part 2 - tips 21-40
- "AI builds it fast. These 10 transitions will make it feel expensive." - tips 41-50
- Classic visual composition principles (alignment, balance, white space, hierarchy, color and so on) - tips 51-63. Written from common graphic design practice. The numeric thresholds in them are rules of thumb added here, not figures from a source.

Code samples are from the on-screen examples and are starting points, not finished implementations. The videos' spoken explanations were not captured (no audio transcription), so the motion tips (21-50) describe what the demos showed. Edit them as you learn more.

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
| 11 | Show real content first | Content & readability | No |
| 12 | Offer undo, don't ask to confirm | Controls & actions | No |
| 13 | Highlight only the differences | Content & readability | No |
| 14 | Show password rules upfront | Forms & inputs | No |
| 15 | Mark optional fields | Forms & inputs | No |
| 16 | Use descriptive button text | Controls & actions | No |
| 17 | Show format hints upfront | Forms & inputs | No |
| 18 | Keep keyboard focus visible | Accessibility & contrast | No |
| 19 | Check contrast in every state | Accessibility & contrast | No |
| 20 | Make tables readable on mobile | Content & readability | No |
| 21 | Toggle squash | Motion: feedback | No |
| 22 | Hold to confirm | Motion: feedback | No |
| 23 | Magnetic button | Motion: pointer & gesture | No |
| 24 | Tap pill glide | Motion: layout & navigation | No |
| 25 | Skeleton handoff | Motion: overlays & reveal | No |
| 26 | Button to progress | Motion: feedback | No |
| 27 | Origin-aware menu | Motion: overlays & reveal | No |
| 28 | Search expand | Motion: overlays & reveal | No |
| 29 | Velocity tilt | Motion: pointer & gesture | No |
| 30 | Liquid heart | Motion: feedback | No |
| 31 | Dark mode wipe | Motion: layout & navigation | No |
| 32 | Number odometer | Content & readability | No |
| 33 | Text decode | Content & readability | No |
| 34 | Drag lift | Motion: pointer & gesture | No |
| 35 | Avatar fan-out | Motion: overlays & reveal | No |
| 36 | Toast stack | Motion: overlays & reveal | No |
| 37 | Swipe actions | Motion: pointer & gesture | No |
| 38 | Checkmark draw | Motion: feedback | No |
| 39 | Carousel depth | Motion: layout & navigation | No |
| 40 | Delete collapse | Motion: overlays & reveal | No |
| 41 | Filter reflow | Motion: layout & navigation | No |
| 42 | Spotlight border | Motion: pointer & gesture | No |
| 43 | Bottom sheet spring | Motion: overlays & reveal | No |
| 44 | Floating label | Forms & inputs | No |
| 45 | Sticky header shrink | Motion: layout & navigation | No |
| 46 | Accordion glide | Motion: layout & navigation | No |
| 47 | Badge pop | Motion: feedback | No |
| 48 | Scroll reveal stagger | Motion: overlays & reveal | No |
| 49 | OTP auto-advance | Forms & inputs | No |
| 50 | Underline sweep | Motion: layout & navigation | No |
| 51 | Align to a common edge | Layout & spacing | No |
| 52 | Balance visual weight | Layout & spacing | No |
| 53 | Give content white space | Layout & spacing | No |
| 54 | Group related items (proximity) | Layout & spacing | No |
| 55 | Keep proportions consistent | Layout & spacing | No |
| 56 | Space on a steady rhythm | Layout & spacing | No |
| 57 | Build a clear hierarchy | Hierarchy & emphasis | No |
| 58 | Contrast through size and weight | Hierarchy & emphasis | No |
| 59 | One focal point per screen | Hierarchy & emphasis | No |
| 60 | Guide the eye path | Hierarchy & emphasis | No |
| 61 | Repeat styles from tokens | Consistency & color | No |
| 62 | Keep the whole page unified | Consistency & color | No |
| 63 | Use color with purpose | Consistency & color | No |

## Groups, skills and agent

Related tips are reviewed together. Each group has one skill in `.claude/skills/`, and the `design-principles-reviewer` agent in `.claude/agents/` runs them (one subagent per group when available) and writes the report.

| Group | Skill | Tips |
|-------|-------|------|
| Forms & inputs | `design-forms-and-inputs` | 02, 03, 14, 15, 17, 44, 49 |
| Flow & navigation | `design-flow-and-navigation` | 01, 04, 05 |
| Controls & actions | `design-controls-and-actions` | 06, 07, 09, 12, 16 |
| Content & readability | `design-content-and-readability` | 08, 10, 11, 13, 20, 32, 33 |
| Accessibility & contrast | `design-accessibility-and-contrast` | 18, 19 |
| Motion: feedback | `design-motion-feedback` | 21, 22, 26, 30, 38, 47 |
| Motion: pointer & gesture | `design-motion-pointer-and-gesture` | 23, 29, 34, 37, 42 |
| Motion: layout & navigation | `design-motion-layout-and-navigation` | 24, 31, 39, 41, 45, 46, 50 |
| Motion: overlays & reveal | `design-motion-overlays-and-reveal` | 25, 27, 28, 35, 36, 40, 43, 48 |
| Layout & spacing | `design-layout-and-spacing` | 51, 52, 53, 54, 55, 56 |
| Hierarchy & emphasis | `design-hierarchy-and-emphasis` | 57, 58, 59, 60 |
| Consistency & color | `design-consistency-and-color` | 61, 62, 63 |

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

## 11. Show real content first

**Rule:** Render text right away. Images keep their space and load lazily. Do not hide available content behind a spinner.

**Why:** A spinner over content that is already available makes the page feel slow. Reserved image space stops the layout jumping.

**Before:** A "Loading…" spinner where the section should be.

**After:** Text shows at once. Image slots are already sized.

```html
<!-- text renders first; images keep their space -->
<img src="whey.jpg" width="400" height="400" loading="lazy" alt="">
```

**Checklist**
- [ ] No spinner hides content that is already available
- [ ] Every `<img>` has `width` and `height` (or `aspect-ratio`)
- [ ] Below-the-fold images use `loading="lazy"`

**Implemented:** No

---

## 12. Offer undo, don't ask to confirm

**Rule:** For reversible actions, do the action and show an Undo, instead of an "Are you sure?" dialog.

**Why:** Confirm dialogs interrupt every time and people click through them anyway. Undo costs nothing when the action was intended and saves the user when it was not.

**Before:** A modal "Remove this item? Cancel / Remove".

**After:** The item is removed and a toast offers Undo.

```js
removeItem(id);
toast('Item removed', { action: 'Undo', onAction: () => restoreItem(id) });
```

**Checklist**
- [ ] Reversible actions run immediately
- [ ] A toast with a working Undo follows
- [ ] Irreversible actions still confirm, with descriptive buttons (tip 16)

**Implemented:** No

---

## 13. Highlight only the differences

**Rule:** In comparisons, offer a "Differences only" view that hides rows where every item matches and highlights the rows that differ.

**Why:** In a spec comparison most rows are identical. The decision sits in the few that are not.

**Before:** A long comparison table where every row looks the same.

**After:** A "Differences only" toggle shows just the rows that differ.

```js
// hide rows where every product matches
const diff = rows.filter(r => new Set(r.values).size > 1);
```

**Checklist**
- [ ] A differences-only toggle exists for comparisons
- [ ] Differing values are visually marked

**Implemented:** No

---

## 14. Show password rules upfront

**Rule:** Show the password requirements before the person types, and tick each one as it is met.

**Why:** Learning the rules from an error after submit ("Which requirements?") wastes an attempt.

**Before:** An error after submit: "Password doesn't meet requirements".

**After:** A live checklist: at least 8 characters, one number, one symbol.

```html
<input type="password" aria-describedby="pw-rules">
<ul id="pw-rules">
  <li>At least 8 characters</li>
  <li>One number</li>
  <li>One symbol</li>
</ul>
```

**Checklist**
- [ ] Rules are visible before typing
- [ ] Each rule ticks live
- [ ] Rules are linked with `aria-describedby`

**Implemented:** No

---

## 15. Mark optional fields

**Rule:** Label optional fields "(optional)".

**Why:** People should know what they can skip. An unmarked field looks required.

**Before:** Company and Phone look the same as required fields.

**After:**

```html
<label for="company">Company <span>(optional)</span></label>
<input id="company" name="company">
```

**Checklist**
- [ ] Every optional field is marked
- [ ] Marking is consistent across forms

**Implemented:** No

---

## 16. Use descriptive button text

**Rule:** Button labels say what will happen, not "OK" or "Yes".

**Why:** In a dialog like "Are you sure? Cancel / OK", people have to re-read the question to know what OK does.

**Before:** "Are you sure? Cancel / OK".

**After:** "Cancel your subscription?" with "Keep subscription" and "Cancel subscription".

```html
<!-- say what happens, not "OK" -->
<button>Keep subscription</button>
<button>Cancel subscription</button>
```

**Checklist**
- [ ] Dialog buttons name the outcome
- [ ] No generic OK / Yes / Submit on key actions

**Implemented:** No

---

## 17. Show format hints upfront

**Rule:** Show the expected format (dates, phone numbers, IDs) before the person types, linked to the field.

**Why:** An "Invalid date" error after typing 12/25/2026 teaches the format too late.

**Before:** A date field with no hint, then an error.

**After:**

```html
<label for="start">Start date</label>
<p id="start-hint">Format: DD/MM/YYYY</p>
<input id="start" aria-describedby="start-hint">
```

**Checklist**
- [ ] Format shown before typing
- [ ] Hint linked with `aria-describedby`

**Implemented:** No

---

## 18. Keep keyboard focus visible

**Rule:** Never remove focus outlines without a clear replacement.

**Why:** Keyboard users need to see where they are. Removing the outline leaves them lost.

**Before:** Tabbing through the page shows no focus marker.

**After:**

```css
/* never remove outlines without a replacement */
:focus-visible {
  outline: 3px solid #e2702a;
  outline-offset: 3px;
}
```

**Checklist**
- [ ] No `outline: none` without a replacement style
- [ ] Every interactive element, including custom controls, shows focus
- [ ] Focus style is easy to see on every background

**Implemented:** No

---

## 19. Check contrast in every state

**Rule:** Text meets contrast in every state: placeholder, hover, disabled and selected, not only the default.

**Why:** The default state is usually fine. The faint placeholder, the washed-out hover and the disabled text are where contrast fails. WCAG AA asks for about 4.5:1 for normal text.

**Before:** Placeholder, hover and disabled text near 1.8:1.

**After (ratios approximate, from the video's example):**

```css
::placeholder { color: #6b7280; }                       /* about 4.8:1 */
.btn:hover    { background: #33373e; }                  /* about 12:1 */
.btn:disabled { color: #4b5563; background: #e5e7eb; }  /* about 6:1 */
```

**Checklist**
- [ ] Placeholder text meets about 4.5:1
- [ ] Hover and focus states keep contrast
- [ ] Disabled text is still readable

**Implemented:** No

---

## 20. Make tables readable on mobile

**Rule:** On narrow screens, tables become stacked rows where every value keeps its label.

**Why:** Squeezing a table onto a phone means swiping sideways and losing the column names.

**Before:** A wide table: swipe, squint, swipe back.

**After:**

```css
@media (max-width: 600px) {
  tr, td { display: block; }
  td::before { content: attr(data-label) ": "; font-weight: 700; }
}
```

**Checklist**
- [ ] Tables stack on mobile
- [ ] Every `td` has a `data-label`

**Implemented:** No

---

## Motion and interaction tips (21-50)

These come from the "High Craft Transitions" and "feel expensive" videos. Most were shown as demos, so the entries are compact: what the demo showed, and what to check. Expand an entry into the full format (Rule, Why, Before, After, code, Checklist) when you add detail.

Shared checks for all motion tips (added, not from the videos): provide a `prefers-reduced-motion` fallback, never make motion the only way to do something, and treat motion as polish (low priority unless it blocks use).

### Motion: feedback (skill `design-motion-feedback`)

| # | Tip | What the demo shows | Check |
|---|-----|---------------------|-------|
| 21 | Toggle squash | Toggle thumb squashes and stretches as it moves | Thumb transitions with a press response |
| 22 | Hold to confirm | "Hold to delete" fills while held, fires when full | Destructive actions have hold, confirm or undo |
| 26 | Button to progress | "Upload" button turns into a progress bar with % | Busy or progress shows in place on the button |
| 30 | Liquid heart | Heart outline fills red with a liquid-like pop | Like state change animates and sets `aria-pressed` |
| 38 | Checkmark draw | Circle and check draw themselves as strokes | Success has an animated check, not an abrupt swap |
| 47 | Badge pop | Notification badge pops in with overshoot | Badge animates in (`cubic-bezier(.34,1.56,.64,1)`) |

### Motion: pointer & gesture (skill `design-motion-pointer-and-gesture`)

| # | Tip | What the demo shows | Check |
|---|-----|---------------------|-------|
| 23 | Magnetic button | CTA drifts toward the cursor, then eases back | Subtle pull, target stays easy to hit |
| 29 | Velocity tilt | Slider value bubble tilts with drag speed | Readout follows the thumb and settles |
| 34 | Drag lift | Dragged item lifts, others reorder | Grabbed item has lift cue, neighbours make room |
| 37 | Swipe actions | Swiping a row reveals Archive and Delete | Swipe is smooth and has a non-swipe alternative |
| 42 | Spotlight border | Card border glows around the cursor | Glow follows the pointer without hurting contrast |

### Motion: layout & navigation (skill `design-motion-layout-and-navigation`)

| # | Tip | What the demo shows | Check |
|---|-----|---------------------|-------|
| 24 | Tap pill glide | Day/Week/Month/Year pill glides between options | One pill element transitions position and width |
| 31 | Dark mode wipe | Theme switch wipes across the page from the toggle | Theme change is animated, not a flash |
| 39 | Carousel depth | Center card large and sharp, sides smaller and blurred | Focused item clearly emphasized |
| 41 | Filter reflow | Remaining items glide to new positions after filtering | Uses view transitions or equivalent, not a snap |
| 45 | Sticky header shrink | Header gets shorter as the page scrolls | Scroll-driven shrink (`animation-timeline: scroll()`) |
| 46 | Accordion glide | Panel animates its height open and closed | Height transition (`interpolate-size: allow-keywords`) |
| 50 | Underline sweep | Tab underline sweeps, trailing edge lags | One bar transitions `left` and `right` with offset timing |

### Motion: overlays & reveal (skill `design-motion-overlays-and-reveal`)

| # | Tip | What the demo shows | Check |
|---|-----|---------------------|-------|
| 25 | Skeleton handoff | Skeleton card cross-fades into the real card | Same layout, no jump on load |
| 27 | Origin-aware menu | Menu scales out from the "…" button | `transform-origin` set from the trigger |
| 28 | Search expand | Search pill expands into the field | Animated width, focus moves into the field |
| 35 | Avatar fan-out | Stacked avatars fan out into a row | Group expands, every member reachable |
| 36 | Toast stack | Toasts layer neatly, spread on hover | Multiple toasts stack and dismiss, `aria-live` set |
| 40 | Delete collapse | Deleted row highlights, then collapses | Height collapses, rest slides up |
| 43 | Bottom sheet spring | Sheet slides up with overshoot, then settles | Spring easing (`linear(...)` or spring curve) |
| 48 | Scroll reveal stagger | Rows fade and rise in as they scroll into view | Scroll-driven or observer reveal, visible without JS |

### Moved into other groups

These came from the motion videos but belong with other topics:

| # | Tip | Group | Note |
|---|-----|-------|------|
| 32 | Number odometer | Content & readability | Digits roll when a number changes |
| 33 | Text decode | Content & readability | Text resolves from scrambled characters; use sparingly |
| 44 | Floating label | Forms & inputs | Label floats up on focus or value, stays visible (works with tip 02) |
| 49 | OTP auto-advance | Forms & inputs | Focus moves to the next code box as each digit is typed |

---

## Visual composition tips (51-63)

These are the basics of how a page is laid out, weighted and styled. The other 50 tips are about interaction and motion, so a page can pass all of them and still look cluttered or flat. Entries are compact: what it means, and what to check.

Many of these need a look at the rendered page, not only the CSS. Where a check needs that, the skill measures it in a headless browser (element positions, computed styles) and marks anything it cannot measure as "judgment, not verified".

### Layout & spacing (skill `design-layout-and-spacing`)

| # | Tip | What it means | Check |
|---|-----|---------------|-------|
| 51 | Align to a common edge | Text and elements share a left edge, a center or a baseline, on a grid | Siblings in a section start at the same x; one container width and padding; no stray offsets |
| 52 | Balance visual weight | Heavy and light elements are spread so no side of the page feels lopsided | Symmetric or deliberately asymmetric layout; a large image or block is offset by something on the other side |
| 53 | Give content white space | Empty room around and between elements so the page can breathe | Padding and gaps on sections, cards and text blocks; dense areas are intentional, not accidental |
| 54 | Group related items (proximity) | Related things sit close together, unrelated groups sit further apart | Gap inside a group is clearly smaller than the gap between groups; a label is closer to its own field than to the next one |
| 55 | Keep proportions consistent | Sizes of related elements relate to each other; larger means more important | Icons, headings, images and buttons scale together; a logo or icon does not overpower the text next to it |
| 56 | Space on a steady rhythm | Repeated elements use regular, predictable spacing | Spacing comes from a scale (for example multiples of 4px or 8px) or tokens, not one-off values |

### Hierarchy & emphasis (skill `design-hierarchy-and-emphasis`)

| # | Tip | What it means | Check |
|---|-----|---------------|-------|
| 57 | Build a clear hierarchy | The most important content is first and biggest, the rest steps down | One h1; heading sizes step down visibly (about 1.2x or more per level); body text is smaller and lighter than headings |
| 58 | Contrast through size and weight | Important things differ from their surroundings in size, weight, color or shape, but not everywhere | Primary action is visibly stronger than secondary ones; not every element is bold, large or colored |
| 59 | One focal point per screen | Each screen has a single thing the eye lands on first | One primary button per view; one hero element; accent color used sparingly, not on everything |
| 60 | Guide the eye path | Content follows a natural reading path (top to bottom, Z or F pattern) | Key content and the main action sit along that path; nothing important is hidden in a corner |

### Consistency & color (skill `design-consistency-and-color`)

| # | Tip | What it means | Check |
|---|-----|---------------|-------|
| 61 | Repeat styles from tokens | The same fonts, colors, radii and shadows are reused, from one set of tokens | Colors and radii use `var(--...)`; few distinct hex values, font sizes and radii; no near-duplicates |
| 62 | Keep the whole page unified | All sections feel like one design | Same card, button, link and heading styles on every page and template; mascot, icon and image style match |
| 63 | Use color with purpose | A small palette where each color has a job, and color never carries meaning alone | A handful of palette colors with roles (primary, link, success, warning); status or errors also use text or an icon; no clashing accents. Text contrast itself is tip 19 |

---

## Template

Copy this block for each new principle. Put it above the Template heading and add a row to the Index.

````markdown
## NN. Short principle name

**Rule:** One sentence. What to do.

**Group:** Forms & inputs | Flow & navigation | Controls & actions | Content & readability | Layout & spacing | Hierarchy & emphasis | Consistency & color | (new group)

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
