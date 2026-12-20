---
name: principle-10-keep-line-length-readable
description: Evaluate whether body text stays around 45 to 75 characters per line with comfortable line height and still reads well on mobile. Use when reviewing article, post, or long-text layouts and typography CSS, or when design-principles-reviewer checks principle 10.
---

# 10. Keep line length readable

Source of truth: `docs/design-principles.md` (section 10).

## Rule

Body text runs about 45 to 75 characters per line, with comfortable line height.

## What to look for

- Body text containers with full width and no `max-width` (lines run past about 90 characters on desktop).
- `max-width` set in pixels that is far too wide for the font size.
- `line-height` below about 1.4 on body text.
- Very narrow columns on desktop that force lines under about 30 characters.
- Long-form text (post body, article, descriptions) with no max-width.

Search hints:
- CSS: `max-width`, `ch`, `line-height`, `font-size`, `.post`, `.prose`, `.body`, `article`, `main p`, `p {`
- Content: `content/posts/*/post.md` rendering via `build.mjs` (check the rendered wrapper's CSS)

## Verdict

- **Pass**: body text container has max-width around 60 to 70ch (or equivalent) and line-height about 1.5 to 1.6.
- **Fail**: unbounded long-form text, or line-height clearly too tight.
- **N/A**: no long-form body text on the page.

## Suggested fix (when failing)

```css
/* 45–75 characters per line */
p {
  max-width: 65ch;
  line-height: 1.6;
}
```

Apply to the long-form wrapper (for example `.post-body`) rather than every `p` if the site has other text blocks.

## Report entry

```
10 Keep line length readable — PASS | FAIL | N/A
Evidence: path:line — container width and line-height
Change: concrete edit (or "none")
Priority: high | medium | low
```
