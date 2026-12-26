---
title: You Never See What Claude Loads. Check Your CLAUDE.md
date: 2026-12-26
series: salesforce-qa-ai
tags: [claude-code, claude-md, ai-coding, testing, developer-tools]
summary: Claude Code reads your CLAUDE.md before you type anything. Keep it under 200 lines, write exact test, lint and typecheck commands, check that it loaded, and use a hook for anything that must never run.
linkedin: https://lnkd.in/p/gAqxcfgU
instagram: https://www.instagram.com/reel/DhX_ulDzWXX/
youtube: https://youtube.com/shorts/lDsIjITJhdo
---

Claude Code reads a file before you type your first prompt. It is your `CLAUDE.md`, and you do not watch it load. If it is long, vague or in the wrong place, the first sign is usually Claude doing something you thought you had told it not to do.

Here is what to put in it, how to check that it loaded, and where it stops being enough.

## Keep it under 200 lines

`CLAUDE.md` is loaded into context at the start of every session. The Claude Code memory docs give a size target: under 200 lines per file, because longer files use more context and reduce how closely Claude follows them.

So every line has a cost. Keep what Claude needs in every session and cut the rest.

## Write exact commands

The most useful lines are often the plainest ones:

```markdown
## Commands
- test: npm test
- lint: npm run lint
- typecheck: npm run typecheck

## Rules
- Run `npm test` before committing
```

Swap in your repo's real commands.

Compare these two rules:

- **Vague:** Test your changes
- **Exact:** Run `npm test` before committing

A quick test for any line: could you check whether Claude did it? If not, rewrite the line.

## Check what loaded

Writing the file is not the same as loading it. In Claude Code, run:

```
/context all
```

Look under **Memory files**. You should see your project `CLAUDE.md`, plus your personal one from `~/.claude` if you have it. If the file you expect is not listed, Claude cannot see it. Fix that before you rewrite any rules.

## The catch

The docs are direct about this: Claude treats `CLAUDE.md` as context, not as enforced configuration. Claude reads it and tries to follow it. Nothing forces it to.

If something must never happen, do not rely on a sentence in a Markdown file. Use a `PreToolUse` hook. It runs your script before the tool call, and if the script exits with code 2, the call is blocked.

Guidance goes in `CLAUDE.md`. Hard limits go in a hook.

## What developers and testers can do today

These are my own habits, not rules from the docs:

- **Open the file and count the lines.** If it is over 200, cut what Claude does not need every time.
- **Run each command in it yourself.** A stale test command sends Claude down the wrong path.
- **Run `/context all` once per repo.** It takes seconds.
- **Turn your one "never do this" rule into a hook.**

Is your `CLAUDE.md` under 200 lines? Yes or no?

Sources: Claude Code docs, [memory](https://code.claude.com/docs/en/memory), [hooks](https://code.claude.com/docs/en/hooks) and [context window](https://code.claude.com/docs/en/context-window).
