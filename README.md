# Agent Skills

A small set of skills I actually use with coding agents and personal agents (Claude Code, Codex, OpenClaw and others). Each one encodes a process a plain prompt usually wouldn't follow. They're lifted from my own setup and generalised: most work out of the box, but some assume things about how I work (where notes live, how I plan, how I write), so read a skill before installing it and adapt it to yours.

## Structure

```
skills/
├── personal-agents/             # Capture, recall and reflect on your notes; keep memory tidy; harvest sessions
├── thinking-and-communication/  # Understand, check, rehearse, research, write, challenge
├── software-engineering/        # Plan, build, clean up and ship changes; supply chain; screenshots
└── cli-tools/                   # Agent-friendly CLIs: UK public data, ClassCharts
```

Categories are directory-based, so no frontmatter is needed. Skills that depend on your setup include an "Adapting to your setup" section with Claude Code, Codex and OpenClaw examples.

## Install via Skills CLI

```bash
# List skills in this repo
npx skills add shan8851/agent-skills --list

# Install all skills globally
npx skills add shan8851/agent-skills -g --all

# Install selected skills globally
npx skills add shan8851/agent-skills --skill plain-english --skill rehearse -g -y

# Install to project scope (no -g)
npx skills add shan8851/agent-skills --skill research
```

Useful commands:

```bash
npx skills list
npx skills remove <skill-name>
npx skills update
```

## Personal Agents

A simple, portable "second brain" loop for any agent with access to a notes folder: capture → recall → reflect, plus long-term memory hygiene.

- `capture` — Cleans up dictated or quick notes in your own voice, files them in your notes folder and confirms in one line.
- `recall` — Answers "what did I decide about…" questions from your saved notes and memory, with the source, date, confidence and anything newer that changes it.
- `reflect` — Looks back over your recent notes when you ask, citing them: progress, real patterns and open follow-ups, with no forced advice.
- `memory-curation` — Keeps the agent's long-term memory small and accurate: always saves what you ask it to remember, updates rather than duplicates, refuses secrets and tells you what changed.
- `harvest` — Before a long session ends, mines it for decisions, gotchas and corrections, checks each against what's already written and against the live code, and proposes numbered edits to memory, instructions, docs or notes. Nothing is written until you approve; issues and PRs come back as drafts for you to file.

## Thinking & Communication

Understand things, check you've understood them, and say them well. Useful to anyone, not just developers.

- `plain-english` — Explains confusing letters, documents, contracts and official messages in everyday language: what it says, what to do and by when, with every key point tied to the source.
- `check-my-understanding` — You explain it back in your own words; it credits what's right and fixes misunderstandings one at a time with questions, not lectures.
- `rehearse` — Prepares and role-plays important conversations (pay rises, difficult feedback, landlords, boundaries) with adjustable difficulty, "time out" coaching and a specific debrief.
- `challenge-me` — Stress-tests an idea, plan, product or design with a one-question-at-a-time grilling, then gives a verdict with risks, alternatives and a strength score.
- `research` — A quick take on any link (TL;DR and read/skim/skip verdict) or sourced deep research on a topic, tool or repo, with safe read-only defaults.
- `writing-voice` — Drafts, humanises and critiques posts and emails so they sound like you, learning your voice from your own writing samples. Drafts only; never sends.

## Software Engineering

- `plan-and-build` — Plans a multi-file change from read-only research (a committed plan with a PR-ready motivation, a stage graph, a lintable stage index and verifiable checklists), then builds it in waves of isolated agents with one green commit per stage. Resumable from the plan's checkboxes.
- `clean-comments` — Before a PR, trims the comments this branch added or changed: history narrative, comments that restate the code, stale ticket references and verbose rationale. Diff-scoped, comment-only edits, then a summary.
- `tidy-commits` — Rebuilds a messy branch into a few atomic commits grouped by meaning, with your approval of the grouping, a backup branch and an empty-diff integrity check. Handles changesets. Never force-pushes.
- `product-planning-doc-pack` — Turns a fuzzy product or feature idea into two short docs: a PRD (problem, users, scope, surface, risks and thin end-to-end milestones) and an architecture doc (shape, data sources, key decisions). Each milestone is sized for one `plan-and-build` run.
- `javascript-supply-chain-hardening` — Locks down npm, pnpm, yarn or bun installs with release-age delays, install-script allowlists, frozen installs in CI and Docker, SHA-pinned actions and trusted publishing.
- `local-app-screenshots-and-gif` — Captures same-sized screenshots of a local web app, checks them for private data, and builds a small looping tour GIF for the README.

### Engineering flow

The skills are separate on purpose; each one suggests the next.

1. **Plan the product** (optional): `product-planning-doc-pack` when the idea itself is still fuzzy. Each milestone in its PRD is one run of the next step.
2. **Build:** `plan-and-build` researches, writes and lints a plan, then executes it stage by stage.
3. **Clean comments:** `clean-comments` trims what the build added.
4. **Tidy commits:** `tidy-commits` turns stage checkpoints into review-ready commits, and asks whether to keep the plan file.

Opening the PR stays with you.

## CLI Tools

- `uk-public-data` — Answers questions about UK trains, London transport, Parliament, companies and fuel prices using five free, JSON-first CLIs built for agents: [rail](https://github.com/shan8851/rail-cli), [tfl](https://github.com/shan8851/tfl-cli), [parliament](https://github.com/shan8851/parliament-cli), [ch](https://github.com/shan8851/companies-house-cli) (Companies House) and [fuel](https://github.com/shan8851/fuel-cli).
- `classcharts` — Answers a parent's school questions (homework, timetable, announcements, behaviour, detentions, attendance, a daily digest) from ClassCharts using the read-only [classcharts-agent](https://github.com/shan8851/classcharts-agent) CLI. The master copy of the skill lives in that repo (`classcharts skill` prints it); this is the discoverable copy.

## Credits

- `challenge-me`'s one-question-at-a-time loop is inspired by the "grill me" pattern popularised by Matt Pocock's grill-me skill.
- `product-planning-doc-pack` borrows ideas such as tracer bullets and deep modules from Matt Pocock's skills.
- `plan-and-build` and `tidy-commits` are rewritten from scratch from team skills my colleagues built at work; the staged-plan, worktree-wave and rebuild-with-integrity-check ideas are theirs. `clean-comments` and `harvest` generalise skills I wrote for my team.

## Licence

MIT. See [LICENSE](LICENSE).

## Site

Browse the skills at [shan8851.com/skills](https://www.shan8851.com/skills).
