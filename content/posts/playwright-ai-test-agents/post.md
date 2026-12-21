---
title: Playwright's AI Fixes Your Broken Tests. Should You Trust It?
date: 2026-12-21
series: salesforce-qa-ai
tags: [playwright, test-automation, ai-agents, qa, healer, claude-code]
summary: Playwright ships three AI test agents: a planner, a generator and a healer. Here is what each one does, how to set them up with one command, and the catch that testers should check before they merge a healed test.
instagram: https://www.instagram.com/share/GHtto2B4M
youtube: https://youtube.com/shorts/wdRhJeBHi18
---

Playwright now ships three AI agents for your tests. One of them repairs failing tests for you: it replays the failure, finds what changed and proposes a patch. The catch is in what it does when it cannot fix a test, and that is the part worth knowing before you trust it.

This is a quick tour of the three agents, the one-command setup, and what to check in review.

## The three agents

The Playwright docs describe three test agents that come out of the box, each handing its output to the next:

- **Planner.** Explores your app and produces a Markdown test plan. You give it a request and a seed test, and optionally a product requirements doc. The plan is a file you can read and edit.
- **Generator.** Turns that Markdown plan into Playwright test files. It checks selectors and assertions against the live app while it writes.
- **Healer.** Runs the suite and repairs failing tests. It replays the failing steps, inspects the UI, suggests a patch and re-runs until the test passes, or until its guardrails stop the loop.

The order matters. The planner gives you something to review first, the generator turns it into real tests, and the healer keeps those tests alive when the UI changes.

## Setup is one command

```bash
npx playwright init-agents --loop=claude
```

The `--loop` value picks the AI tool that drives the agents. The docs list VS Code, Claude Code, Codex and OpenCode. The agent definitions are collections of instructions and tools that Playwright provides, and the docs say to regenerate them whenever you update Playwright.

The test agents arrived in **Playwright 1.56**. If you are on an older version, update first. For VS Code, the docs also call for a recent VS Code release, so check the requirements on the page before you start.

## What a healed test looks like

A typical break is a selector that no longer matches after a UI change. The test fails, the healer replays the steps, finds the element by a more stable locator, and proposes a patch:

```diff
- await page.click('#buy-btn');
+ await page.getByRole('button', { name: 'Pay' }).click();
```

The test goes from red to green. This example is illustrative, but it is exactly the kind of repair the healer is built for: brittle CSS selectors replaced by role-based locators.

## The catch

The docs say the healer produces one of two outcomes: **a passing test, or a skipped test if the healer believes that functionality is broken.**

So a suite can finish with fewer red tests, and the reason is a test that was *skipped*, not fixed. A skip is a decision the agent made for you. It might be right, because the feature really is broken. It might also be wrong, because the healer misread the page.

Either way, a skip is a question, not a pass.

Two more things to keep in mind:

- The docs say generated tests "may include initial errors" that the healer can fix. That is a reason to read what the generator wrote, not only what the healer changed.
- The docs do not tell you how to review agent output. That part is on you.

## What testers should do

These are my own review habits, not rules from the docs:

- **Read the plan before the generator runs.** Fixing a wrong plan costs a minute. Fixing a wrong suite costs an afternoon.
- **Review every patch like a pull request.** Check that the new locator targets the right element, not just any element that makes the test pass.
- **Count skips separately from passes.** Fail the build, or at least raise a flag, when a healer run adds skipped tests.
- **Keep assertions strict.** A healed test that no longer asserts the original behaviour is green and useless.
- **Never merge a test you have not read.** If you cannot explain what it checks, it is not coverage.

## Takeaway

Playwright's agents take the slowest part of UI automation, fixing locators after every release, and make it a review job instead of a typing job. That is a real saving, as long as the review actually happens.

Would you merge a test you never read? Yes or no?

Sources: Playwright docs, "Playwright Test Agents" (playwright.dev/docs/test-agents) and the Playwright 1.56 release notes (playwright.dev/docs/release-notes).
