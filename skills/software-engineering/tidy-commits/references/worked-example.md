# Worked example

Branch `feat/batched-sync`, built with `plan-and-build`, then `clean-comments`. The repo uses changesets. `main` has moved on by four commits since the branch was cut.

```text
$ git log --oneline origin/main..HEAD
f9e8d7c docs: trim branch comments
e8d7c6b feat(sync): S3 retry failed batches
d7c6b5a test(sync): S2 batch writer tests
c6b5a4f fix(sync): S1B batch inserts
b5a4f3e refactor(util): S1A chunk helper
a4f3e2d docs(plans): add batched-sync plan
9f8e7d6 wip
8e7d6c5 fix typo
7d6c5b4 wip
```

## 1–3. Base, safety, backup

```bash
git fetch origin
git symbolic-ref --short refs/remotes/origin/HEAD   # origin/main; no PR target yet, so base = main
FORK=$(git merge-base origin/main HEAD)             # 3c2b1a0, NOT origin/main's tip
git status --porcelain --untracked-files=no          # empty
git rev-parse --abbrev-ref @{u}                      # origin/feat/batched-sync: pushed, only my commits
git branch backup/tidy-20261202-1430
```

Note: `origin/main` is four commits ahead of `3c2b1a0`. Resetting to `origin/main` would stage reversals of those four commits.

## 4–5. Flatten, read, plan file

```bash
git reset --soft $FORK
git diff --cached --stat
#  .changeset/quick-cats-run.md |  5 +
#  plans/batched-sync.md        | 96 +
#  src/sync/config.ts           |  2 +-
#  src/sync/writer.test.ts      | 58 +
#  src/sync/writer.ts           | 41 +-
#  src/util/chunk.ts            | 14 +
#  src/util/index.ts            |  1 +
```

`plans/batched-sync.md` has a Stage Index block: it's a `plan-and-build` plan. Its stages were S1A (helper), S1B (batching), S2 (tests), S3 (retries). Tests in S2 cover both batching and retries, so stage order isn't commit order. One diff hunk (`config.ts`, `BATCH_SIZE`) isn't in the plan: flagged.

The existing changeset says "Refactored the writer and added a chunk helper, then batching" — a journey, not an outcome. It'll be rewritten.

## 6. Proposal (approved as-is, plan dropped)

```markdown
**Base:** origin/main (fork point 3c2b1a0). **Backup:** backup/tidy-20261202-1430. **Now:** 9 commits → **proposed:** 3

1. `refactor(util): add chunked() helper`
   - Files: src/util/chunk.ts (new), src/util/index.ts
   - Changeset: none
2. `fix(sync): batch inserts to stay under the rate limit`
   - Files: src/sync/config.ts
   - Split files: src/sync/writer.ts (batching only), src/sync/writer.test.ts (batching tests only)
   - Changeset: patch, "Sync now batches database writes, so large imports no longer fail with rate-limit errors."
3. `feat(sync): retry failed batches`
   - Files: rest of src/sync/writer.ts and src/sync/writer.test.ts
   - Changeset: minor, "Sync retries a failed batch up to five times before reporting an error."

Note: the BATCH_SIZE change in config.ts isn't in the plan; I've put it in commit 2.
Plan file `plans/batched-sync.md`: keep as a 4th `docs:` commit, or drop?
```

User: "drop the plan, otherwise go."

## 7. Rebuild

Commit 1: whole files.

```bash
git reset
git add src/util/chunk.ts src/util/index.ts
git commit -m "refactor(util): add chunked() helper"
git show --stat HEAD   # 2 files
```

Commit 2: `writer.ts` is split. Read `git show backup/tidy-20261202-1430:src/sync/writer.ts`, write a version with the batching loop but without the retry wrapper and `MAX_RETRIES`, same for the test file (batching `describe` block only). Delete the old changeset and write the new one.

```bash
rm .changeset/quick-cats-run.md     # never existed at the fork point, so nothing to unstage after `git reset`
# write .changeset/batched-writes.md (patch)
git reset
git add src/sync/config.ts src/sync/writer.ts src/sync/writer.test.ts .changeset/batched-writes.md
git commit -m "fix(sync): batch inserts to stay under the rate limit"
pnpm test src/sync   # passes at this commit
```

Commit 3: last unit for both split files, so restore exactly from the backup.

```bash
git checkout backup/tidy-20261202-1430 -- src/sync/writer.ts src/sync/writer.test.ts
# write .changeset/retry-batches.md (minor)
git add src/sync/writer.ts src/sync/writer.test.ts .changeset/retry-batches.md
git commit -m "feat(sync): retry failed batches"
```

Plan dropped: `rm plans/batched-sync.md` (it's only in the working tree, never staged).

## 8. Gate

```bash
git diff backup/tidy-20261202-1430..HEAD -- . ':(exclude).changeset/*.md' ':(exclude)plans/batched-sync.md'
# (no output)
```

## 9. Report

```markdown
**Done:** 9 commits → 3. Integrity gate: `git diff backup/tidy-20261202-1430..HEAD` is empty (excluding .changeset/*.md and the dropped plans/batched-sync.md).

c3d4e5f feat(sync): retry failed batches
b2c3d4e fix(sync): batch inserts to stay under the rate limit
a1b2c3d refactor(util): add chunked() helper

**Next:** the branch was already pushed, so it needs `git push --force-with-lease` (run it yourself). The plan file is still in the backup branch if you want it. Restore any time with `git reset --hard backup/tidy-20261202-1430`. Rebasing onto the latest main is a separate step, if you want it.
```
