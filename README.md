# Tech Pulse Daily

A blog for LinkedIn carousel posts. Each post becomes a page with the original slides, the full write-up, and a shareable link. Built as a static site and deployed with GitHub Pages. The page builder needs no packages; the optional `sharp` package makes small versions of the images.

## Add a post

```bash
npm run new -- my-post-slug
```

This creates `content/posts/my-post-slug/` with a `post.md` and an empty `slides/` folder.

1. Edit `post.md`. The text under the front matter supports headings, lists (nested too), bold, italic, links, quotes, tables, images and code blocks. Name the language after the three backticks (` ```yaml `, ` ```diff `) to get colours. Numbered steps keep their numbers when a code block sits between them. To show an image, put it next to `post.md` and write `![what it shows](my-image.png)`. A link to another page of the site starts with a slash: `[skills](/skills/)`. `<!-- notes -->` are not published.
2. Export your carousel slides as images and put them in `slides/` named `01.png`, `02.png` and so on. PNG, JPG, WebP and SVG all work.
3. Optional: add `slides.txt` next to `post.md`, one line per slide, saying what each slide shows. Leave a line empty for a slide without text. Screen readers read it out, because they cannot read text inside a picture.
4. Set `linkedin:`, `instagram:` and `youtube:` to the addresses of the same post there. Each one you fill in is listed under the slides as "Also on".
5. Set `series:` to one of the ids in `site.config.json`.
6. Look at it with `npm run dev` (see [Preview locally](#preview-locally)).
7. Publish it: commit the new folder and get it onto `main`, either with a pull request or directly. The site updates a few minutes later.

```bash
git add content/posts/my-post-slug
git commit -m "Add post: my-post-slug"
git push
```

Front matter fields: `title`, `date` (YYYY-MM-DD), `series`, `tags`, `summary`, `linkedin`, `instagram`, `youtube`, and `draft: true` to hide a post from the live site (`npm run dev` still shows it). The build stops with a clear message if the title, date, series or summary is missing or wrong, an image is missing or damaged, or a code block or note is not closed, so the live site stays as it was.

## What readers get

- **Search** (`/` or Ctrl+K): titles, tags and full article text, plus projects and skills. Small typos are corrected, and a result opens at the section that matched. The filter box on the home page looks at titles, topics and summaries, and can be shared as a link, like `/?q=playwright` or `/?series=tech-news`. Tags on a post link there. Both use `src/assets/search.js`; `tests/search.test.mjs` lists the searches that must keep working.
- **Slides:** rest the pointer on a cover, then move sideways to flip through. On the post, swipe or open them full screen, and link to one slide with `#slide-3`.
- **Articles:** list of sections that follows the reader on wide screens, reading progress, a clean print version, copy buttons on code, related posts.
- **Calm:** "Stop animations" and "Hide the mascot" in the footer are remembered. The system's reduced-motion setting stops everything too.
- **Share cards:** each post gets a 1200x630 image for LinkedIn and chat previews. The feed carries full articles.

## Images

`npm run media` reads the originals and writes small versions to `.cache/media` (not committed): WebP slides, share cards and transparent mascot clips. `npm run dev`, `npm run build` and the deploy workflow run it for you, and only changed files are made again. If `sharp` is not installed, the site still builds with the original images.

To add a mascot clip, drop a green-screen `.gif` into `src/assets/pet/`.

## Skills page

`/skills/` shows one tile per skill folder in the skills repo set in `site.config.json` (`skillsRepo`). Each folder under `skills/` with a `SKILL.md` (`name` and `description` in its front matter) becomes a tile, and the mascot pose is picked from the skill's text.

```bash
node scripts/sync-skills.mjs   # refresh content/skills.json from GitHub
```

The deploy workflow runs the sync before every build, and also runs on its own every 4 hours, so a new skill shows up within 4 hours with no action. If GitHub does not answer or the list comes back empty, the page keeps the last good list. For instant updates, add `.github/workflows/notify-site.yml` to the skills repo:

```yaml
name: Notify site
on:
  push:
    branches: [main]
    paths: ["skills/**"]
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: >
          curl -fsS -X POST
          -H "Authorization: Bearer ${{ secrets.SITE_DISPATCH_TOKEN }}"
          -H "Accept: application/vnd.github+json"
          https://api.github.com/repos/alt-ai-shift/tech-pulse-daily/dispatches
          -d '{"event_type":"skills-updated"}'
```

`SITE_DISPATCH_TOKEN` is a fine-grained token with **Contents: read and write** on `tech-pulse-daily` only, saved as a secret in the skills repo.

Note: scheduled workflows stop after 60 days without repo activity. A new post or any commit resets that. Run it yourself and commit `content/skills.json` if you want the snapshot updated. Pose rules live in `MASCOT_RULES` in `lib/templates.mjs`.

## Mascot poses

`src/assets/mascot/poses/` holds 29 poses, shown with `mascot('poses/<id>', 'css-class')` in `lib/templates.mjs`. `content/mascot-poses.json` lists each pose with tags and a use hint. The full source library (`content/mascot/mascot_poses_library.json`) and the contact sheet next to it are kept for reference and are not published.

## Preview locally

```bash
npm install     # once
npm run dev
```

Opens a preview at http://localhost:4173/ and reloads when you save a file. Needs Node 20 or newer.

```bash
npm test        # Markdown, posts, build, checks, skills sync and preview tests
npm run build && npm run check   # broken links, missing or damaged files, alt text, page details, feed
```

The same checks run on every pull request (`.github/workflows/ci.yml`), and the deploy workflow runs `npm run check` before it publishes.

## Publish with GitHub Pages

1. Push this repo to GitHub.
2. Go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Merge to `main`. The workflow in `.github/workflows/pages.yml` builds the site and deploys it.

The site appears at `https://<username>.github.io/<repo-name>/`.

## Customize

- `site.config.json`: site title, tagline, intro (the line under the home page heading), author, LinkedIn and Instagram URLs and series (name, description, accent color).
- `src/assets/style.css`: colors and layout. The palette matches the carousel design system.
- `src/assets/bg.js`: the animated background. It respects reduced-motion settings.

## Project layout

```
content/posts/<slug>/post.md   post text and front matter
content/posts/<slug>/slides/   slide images
content/posts/<slug>/slides.txt  what each slide shows, one line per slide (optional)
src/assets/                    CSS, JavaScript, fonts and mascot art
build.mjs                      writes dist/
lib/                           Markdown, content loading and page templates
scripts/                       new post, preview server, images, checks, skills sync
tests/                         unit tests
```
