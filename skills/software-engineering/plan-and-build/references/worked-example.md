# Worked example

**User:** "The nightly sync falls over on big imports, rate limits I think. Plan and build a fix: batch the writes and retry failures."

## 1. Scope

> Planning batched writes with retries for the sync job in `src/sync` → `plans/batched-sync.md`; proceeding.

## 2. Research (five explore agents, in parallel)

Condensed findings:

- **Structure:** `src/sync/writer.ts` (`writeRows`, 38 lines), `src/sync/config.ts`, `src/util/index.ts` barrel. No generated files.
- **Types:** `Row` in `src/sync/types.ts`; `client.insertMany(rows: Row[])` already exists in `src/db.ts:44` and is unused.
- **Tests:** `src/sync/writer.test.ts` has 2 tests, both single-row. **Nothing tests large inputs or failures** (finding).
- **Dependencies and config:** only `jobs/nightly.ts` calls `writeRows`. No env var for batch size; the provider docs in `docs/provider.md` say 500 rows per request max.
- **Conventions:** `CLAUDE.md`: named exports, errors extend `AppError`, run `pnpm lint && pnpm tsc --noEmit && pnpm vitest run && pnpm build`. Commits are Conventional. Remote `origin` exists.

Nothing changes the scope, so no checkpoint needed.

## 3–4. The plan

The full plan is `scripts/fixtures/good.md`. Its shape:

```mermaid
flowchart TD
  S0[S0: Chunk helper] --> S1A[S1A: Batched writer]
  S0 --> S1B[S1B: Batch size config]
  S1A --> S2[S2: Tests]
  S1B --> S2
  S2 --> S3[S3: Retry failed batches]
```

Parallelism decisions:
- S1A (`writer.ts`) and S1B (`config.ts`, `.env.example`) have disjoint files. Does either import something the other *creates*? S1A imports `BATCH_SIZE` from `config.ts`, but research shows it's already exported today (hard-coded to 100); S1B only changes how its value is read. Nothing new crosses between them: **parallel**. Had S1B been introducing `BATCH_SIZE` for the first time, S1A would depend on it and both would be sequential.
- S3 also edits `writer.ts` but depends on S1A, so it can't run at the same time.
- Models: S0 and S1B are mechanical (`haiku`); S1A, S2, S3 need judgement about the client API and test design (`sonnet`).

`plan-lint.mjs plans/batched-sync.md` → 0 errors. Plan committed as `docs(plans): add batched-sync` on `feat/batched-sync`.

```markdown
**Plan:** plans/batched-sync.md (committed on feat/batched-sync, lint: 0 errors)
**Stages:** 5 (2 parallel, 3 sequential). First wave: S0.
**Execution:** worktree agents from origin/feat/batched-sync
**Biggest risk:** no existing test covers multi-row writes, so S1A's verify only proves nothing broke; S2 is where batching is actually proven.
Approve to start building, or tell me what to change.
```

User: "go".

## 5. Execution

**Wave 1 (S0).** One stage, mechanical: the lead does it directly, runs `pnpm tsc --noEmit`, ticks S0's two boxes, commits `refactor(util): S0 chunk helper`, pushes.

**Wave 2 (S1A ∥ S1B).** Two agents in one message, worktree isolation, models from the index. Each brief starts:

```text
1. Run exactly: git checkout --detach origin/feat/batched-sync
   git log --oneline -1 must show: 4d5e6f7 refactor(util): S0 chunk helper
```

Reports:

```json
{ "stage": "S1A", "completed": ["Replace the per-row insert loop…"], "filesChanged": ["src/sync/writer.ts"],
  "verifyResults": [{ "cmd": "pnpm vitest run src/sync", "pass": true, "output": "" }], "deviations": [], "blocked": null }
{ "stage": "S1B", "completed": ["Read SYNC_BATCH_SIZE…"], "filesChanged": ["src/sync/config.ts", ".env.example", "src/sync/types.ts"],
  "verifyResults": [{ "cmd": "pnpm tsc --noEmit", "pass": true, "output": "" }],
  "deviations": ["Added a BatchSize type to types.ts"], "blocked": null }
```

S1B touched `src/sync/types.ts`, outside its declared set. The lead reads it: a one-line type alias nothing needs. Rejected: the lead drops that file from the merge and re-runs S1B's verify (still passes). If it had been needed, the lead would have accepted it and added it to S1B's files in the plan, noting the deviation.

The lead merges both worktrees, re-runs `pnpm vitest run src/sync` and `pnpm tsc --noEmit` (pass), then makes two commits, each ticking its own stage's boxes:

```text
fix(sync): S1A batch inserts
chore(sync): S1B configurable batch size
```

**Waves 3–4** (S2, then S3) run the same way. S3's manual verify is done by the lead reading the error message, not by the agent.

## 7. Finish

```markdown
**Built:** 5/5 stages, 6 commits (plan + 5 stages). Full check passes: lint, typecheck, 11 tests, build.
**Diff:** 6 files, +184 −21.
**Next:** run `clean-comments` (S1A and S3 added several "now batches…" comments), then `tidy-commits` to fold the stage commits into release-shaped ones. The plan's Motivation section is ready for the PR description when you open it.
```
