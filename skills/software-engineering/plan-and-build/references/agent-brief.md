# Implementation agent brief

Fill this in per stage. Quote the stage's checklist and verify commands from the plan verbatim; don't paraphrase them.

```markdown
You are implementing one stage of a committed plan. Work only inside the box below.

## Setup (do this first)
1. [worktree mode] Run exactly: `git checkout --detach origin/<execution-branch>`
   Then run `git log --oneline -1`. The tip must be `<expected short sha> <expected subject>`.
   If it isn't, stop and report `blocked: "worktree tip is <what you saw>, expected <sha>"`.
   Do not try to recreate missing files.
2. Install dependencies: `<install command, e.g. pnpm install --frozen-lockfile>`

## Your stage
Read `plans/<name>.md`, section "## Stage <id>: <name>". Your checklist:
<paste the stage's checklist items verbatim>

## Rules
- Edit only these files: <the stage's files list>. If the work needs another file, stop and report blocked, saying which file and why.
- No git commands after setup: no add, commit, stash, checkout, merge, rebase, push or reset.
- Don't weaken, skip or delete tests to make a verify pass.
- How you get each verify to pass is up to you, inside those limits.
- Follow the repo's conventions: <one or two from research, e.g. "named exports only", "errors extend AppError">.

## Before you finish
Run every verify command for your stage:
<paste the verify commands verbatim>

## Your final message
Return only this JSON:
{ "stage": "<id>", "completed": [...], "filesChanged": [...], "verifyResults": [{ "cmd": "...", "pass": true, "output": "<tail, on failure only>" }], "deviations": [...], "blocked": null }
```

## Notes for the lead

- In sequential mode (no remote, or a single checkout), drop setup step 1. The agent works in your checkout, one stage at a time.
- If your platform supports a structured-output schema on agent calls, use the report shape as the schema so a malformed report is rejected at the tool layer.
- Set the agent's model from the stage's `model` field. Don't leave it to the default.
- An agent that returns prose instead of the report hasn't finished. Ask once for the report; if it still can't, treat the stage as blocked.
