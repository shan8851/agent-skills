---
name: plan-and-build
description: Plan a multi-file change to an existing codebase, then build it in stages with parallel agents. Researches the code with read-only explore agents, writes a committed plan (plans/<name>.md) with a PR-ready motivation, a stage graph diagram, a machine-checkable stage index and checklists where every item says how it's verified, then executes the stages in waves of isolated agents with one green commit per stage and the plan's checkboxes as resume state. Use when the user says "plan and build this", "plan this refactor", "break this into stages", "make an implementation plan and do it", "resume the plan", or describes a feature, refactor or migration that spans several files and concerns. Not for one-file fixes.
---

# Plan and build

Big changes go wrong in two ways: the agent starts coding before it understands the code, or it does everything in one long pass that nobody can review or resume. This skill separates the two jobs. First a plan you can read, check and commit. Then execution in small, verified, committed stages, in parallel where it's provably safe.

The plan file is the contract. It's what the user approves, what each agent is briefed from, what a lint script checks, and (through its checkboxes) where a later session resumes.

## When to use

- A feature, refactor or migration that touches several files across several concerns (types, logic, persistence, tests).
- "Plan and build this", "plan this refactor", "break this into stages", "make an implementation plan", "execute / resume plans/<name>.md".
- A milestone from a `product-planning-doc-pack` implementation plan that's ready to build (use it as the input; this skill doesn't need it).

Do not use when:
- it's a one-file change, a rename or a small fix. Just do it;
- the product itself is still unclear. Plan the product first (`product-planning-doc-pack`) or challenge the idea;
- the user wants a plan only. Do phases 1–4 and stop.

## Rules that matter most

1. **Research before planning, plan before code.** No implementation until the user approves the plan.
2. **Every checklist item is verifiable.** Each has Action, Files and Verify. Verify is either `` `command` → expected result `` or explicitly `Verify (manual): …`. "Cannot verify" stops the stage; it never becomes a note.
3. **Parallel only when provably safe.** Two stages may run in parallel only if their file sets are disjoint **and** neither imports anything the other creates. When unsure, sequential.
4. **The stage graph is mandatory.** Mermaid `flowchart TD` by default; an ASCII diagram where Mermaid won't render. It must show the same edges as the Stage Index.
5. **Agents never touch git** (one exception: the setup step in rule 6). The lead checks, merges, verifies and commits.
6. **Isolated agents start from the execution branch.** Worktree isolation usually branches from the default branch, not your branch. Each brief's first step is `git checkout --detach origin/<execution-branch>` and checking the tip matches the expected commit; on mismatch the agent reports blocked. This needs a remote you can push the branch to before each wave. **Without a remote, run the stages one at a time in the single checkout** instead.
7. **One green commit per stage**, with that stage's checkboxes ticked in the same commit. Never `--no-verify`, never commit a failing stage.
8. **Pin a model tier per stage** in the Stage Index, by tier name, never a dated model ID.

## Process

### 1. Confirm scope (one line)
"Planning <goal> in <repo/package> → `plans/<kebab-name>.md`; proceeding." If the request is ambiguous or could mean two jobs, ask one question first. If `plans/<name>.md` already exists, read it and ask: execute it, update it, or replace it?

### 2. Research (fan out)
Launch 4–5 **read-only** explore agents in parallel, each with one brief and asked for paths and line numbers, not prose:

1. **Structure:** affected directories, entry points, exports, generated files.
2. **Types and contracts:** types, interfaces, schemas, API shapes the change touches; type escape hatches (`any`, casts).
3. **Tests:** what covers the affected code, helpers and fixtures, how tests are run, and the gaps.
4. **Dependencies and config:** who imports the affected modules and what they import; env vars, config values, external services, magic numbers.
5. **Conventions:** the repo's `CLAUDE.md` / `AGENTS.md` / `CONTRIBUTING`, lint and format rules, commit style, and the install, build and test commands.

**An empty category is a finding** ("no tests cover the writer"), not a reason to pad the plan. If research shows the job is materially bigger, smaller or different from what was confirmed, check back with the user before writing the plan.

### 3. Write the plan
Write `plans/<kebab-name>.md` following `references/plan-format.md`: Motivation (written to paste into the PR), Stage graph, Stage Index, Stage definitions, then Execution notes. Name real files and types from the research, never "the relevant types". Put tests in their own stage after implementation unless a stage needs its tests to be green.

### 4. Assign parallelism and models, then lint
For each pair of stages, apply rule 3. Pin each stage's model tier: the cheapest you're confident will get it right; raise it for subtle cross-cutting work and say why in the stage. Then run:

```bash
node <skill-dir>/scripts/plan-lint.mjs plans/<name>.md
```

Fix every error. Then commit the plan on a fresh branch off the base (`docs(plans): add <name>`) and report in the plan output format. **Stop and wait for approval.** Approval to execute is the go-ahead for the per-stage commits; it isn't permission to push anywhere except the execution branch, and never to open a PR.

### 5. Execute in waves
A wave is every stage whose dependencies are committed. For each wave:

1. **Push the execution branch** (if using worktrees) so `origin/<branch>` has the latest stage commits. Note the expected tip commit.
2. **Dispatch** one implementation agent per stage, all in one message so they run in parallel, each with worktree isolation and its pinned model. A one-stage wave is a single agent, or just do it yourself. Brief each agent with `references/agent-brief.md`: the setup step, the stage's checklist and file set, the install and verify commands, and the report shape. Agents may only edit their declared files.
3. **Check each report** (`completed`, `filesChanged`, `verifyResults`, `deviations`, `blocked`). Compare `filesChanged` to the declared files; anything outside the set is rejected or explicitly accepted with a note. Read the diff. An agent's "verified" is not proof.
4. **Merge** each worktree's changes into the execution branch (in the main session, never delegated), resolve conflicts, then **re-run every verify command yourself**.
5. **Commit each stage** once its verifies pass: code plus the plan with that stage's boxes ticked (`- [x]`) and any deviations written in. Conventional message, e.g. `feat(sync): S1B batch inserts`.
6. **Blocked or failed stage:** don't commit or tick it. Re-brief, pull the smallest piece of a later stage forward, or amend the plan and tell the user.

### 6. Resume
To resume, read the plan: ticked stages are done. Spot-check that their files exist and that `git log` has their commits (`plan-lint.mjs --check-resume .` helps), report any drift, then continue from the first unticked wave.

### 7. Finish
Report stages done, verify results and the overall diff stat. Suggest **`clean-comments`** next (agents over-comment), then **`tidy-commits`** to turn the stage commits into release-shaped ones (it'll offer to keep or drop the plan file). Opening a PR is the user's call; the plan's Motivation section is ready to paste.

## Output format

After planning (step 4):

```markdown
**Plan:** plans/batched-sync.md (committed on feat/batched-sync, lint: 0 errors)
**Stages:** 5 (2 parallel, 3 sequential). First wave: S0.
**Execution:** worktree agents from origin/feat/batched-sync | sequential in this checkout (no remote)
**Biggest risk:** [one line, from research]
Approve to start building, or tell me what to change.
```

After each wave: one line per stage, `S1A ✓ committed a1b2c3d (3/3 verifies)` or `S1B ✗ blocked: <reason>`.

## Adapting to your setup

- **Claude Code:** explore agents are the `Explore` subagent; implementation agents are general-purpose `Agent` calls with `isolation: "worktree"` and a `model` per stage, all sent in one message for a parallel wave. Worktrees branch from the default branch, hence rule 6. Long runs: plan on the strongest model, execute in a fresh session from the committed plan.
- **Codex:** use its subagents or parallel tasks if available; otherwise run stages sequentially in one checkout. The plan format and lint don't change.
- **OpenClaw and similar:** if there are no subagents, do the research yourself in the same categories and execute stages sequentially. The value is still the plan, the verify gates and the per-stage commits.
- **No remote / local-only repo:** sequential execution in one checkout, same gates and commits. Don't create a remote just for this.
- **Mermaid doesn't render** (some terminals, plain-text viewers): use the ASCII graph form in `references/plan-format.md`.

## Common failure modes

- **Planning from vibes:** stages that name no files because research was skipped or skimmed.
- **Unverifiable items:** "Verify: works correctly". Lint catches the form; you have to catch the substance.
- **Optimistic parallelism:** two stages editing the same barrel file or lockfile, or one importing what the other creates.
- **Agents on a stale tree:** a worktree based on `main` without earlier stages, and an agent "recreating" the missing files from memory.
- **Trusting the report:** committing because the agent said tests passed, without re-running them after the merge.
- **Unticked commits:** a stage committed without ticking its boxes, which breaks resume.
- **Red commits:** "break it here, fix it two stages later". Draw stage boundaries so every commit is green.
- **Scope drift:** research found a bigger job and the plan quietly covers it without asking.

## References

- `references/plan-format.md`: the plan structure, Stage Index schema, checklist and verify forms, ASCII fallback.
- `references/agent-brief.md`: the implementation-agent brief template and report shape.
- `references/worked-example.md`: a complete small plan, and how its first two waves ran.
- `references/edge-cases.md`: no remote, no tests, monorepos, lockfile changes, blocked agents, plan/diff drift.
- `scripts/plan-lint.mjs`: dependency-free Node check for the plan format. `scripts/fixtures/` has one good and several bad plans.
