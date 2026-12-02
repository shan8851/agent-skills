---
name: tidy-commits
description: Rebuild a messy branch into a few atomic, reviewable commits, one per logical change, without changing a single line of the final code. Finds the real merge base, takes a backup branch, soft-resets to the fork point, groups hunks by meaning, gets the user to approve the grouping, rebuilds the commits (writing intermediate file states where one file spans two commits), and proves the result is identical with an empty diff against the backup. Handles changesets if the repo uses them. Never force-pushes. Use when the user says "tidy the commits", "clean up the branch history", "squash this into sensible commits", "prepare this branch for review", or after a staged build left checkpoint commits.
---

# Tidy commits

Turn a branch's history into the commits a reviewer would want: one per feature, fix, refactor or chore, each making sense on its own, in dependency order. The guarantee is that **the final tree is byte-for-byte what it was**. Only the commit structure changes.

It never replays or rebases old commits (that's where conflicts come from). It flattens the branch to one diff and rebuilds from that.

## When to use

- Before opening or updating a PR, when the history is "wip", "fix", "fix again", or an agent's per-stage checkpoints.
- "Tidy the commits", "clean up the branch history", "squash this into sensible commits", "prepare this branch for review".
- After `plan-and-build`, whose stage commits follow execution order, not changelog order.

Do not use when:
- the branch is already merged, or shared and others are building on it (rewriting it breaks their work). Ask first;
- the user wants to rebase onto a newer base. That's a separate step, done after this one;
- there's one commit that's already coherent.

## Rules that matter most

1. **Reset to the fork point, never to `origin/<base>`.** If the base has moved on, resetting to its tip stages reversals of everyone else's work, and the backup diff can't catch it because the backup is missing that work too.
2. **Clean worktree, then backup, before anything destructive.** Uncommitted tracked changes would be swept into the rebuild but missing from the backup.
3. **The user approves the grouping** before any commit is made.
4. **No `git add -p`.** For a file split across commits, write each intermediate state explicitly from the backup's version. For the last commit that touches the file, restore it from the backup exactly.
5. **The integrity gate is absolute.** `git diff <backup>..HEAD` must be empty (allowing only the exclusions listed in step 8) before anything else happens: no summary, no push suggestion, no comment cleanup.
6. **Never force-push.** Tell the user the branch needs a force-push if it was already pushed; they run it.
7. **Keep the backup branch.** Never delete it in this session.

## Process

1. **Find the base.** `git fetch origin`. The base is the branch this will merge into: the PR target or upstream if there is one, otherwise the default (`git symbolic-ref --short refs/remotes/origin/HEAD`). Stacked or release branches have a different base. If unsure, ask now, before anything destructive. Then record the fork point: `FORK=$(git merge-base origin/<base> HEAD)`.
2. **Check it's safe.** `git status --porcelain --untracked-files=no` must print nothing; if it does, stop and ask the user to commit or stash. Check whether the branch is pushed (`git rev-parse --abbrev-ref @{u}`) and whether anyone else has commits on it; if so, warn that this rewrites shared history.
3. **Back up.** `git branch backup/tidy-<YYYYMMDD-HHMM>` at the current tip. Note the name.
4. **Flatten and read.** `git reset --soft $FORK`, then `git diff --cached --stat` and `git diff --cached`. Read every hunk. Also skim `git log $FORK..backup/... --format=%s%n%b` for intent the code doesn't show.
5. **Check for a plan file.** If the branch added a `plans/*.md` from `plan-and-build` (it has a Stage Index block), use its Motivation and stage file lists as hints for grouping, but group by meaning, not by stage. The diff is the truth: flag anything the plan and diff disagree on. Ask the user: **keep** the plan as a final `docs:` commit, or **drop** it from the branch (it stays in the backup)?
6. **Propose the grouping** in the output format below and wait for approval. Group by meaning, not by file: two hunks in one file can belong to different commits. Order so nothing depends on a later commit (types before their users; a refactor before the feature that needs it). Aim for each commit to build and pass tests on its own; say where that isn't achievable.
7. **Rebuild**, one unit at a time, in order:
   - `git reset` (unstage all), then `git add` the files this unit fully owns.
   - Split files: read the final version with `git show <backup>:<path>`, write a version containing only the hunks of this and earlier units, `git add` it. For the last unit that touches the file, `git checkout <backup> -- <path>` instead of hand-writing it.
   - Changesets, if `.changeset/config.json` exists: decide per commit (see `references/changesets.md`): **full** (user-visible change: write a changeset describing the final outcome), **empty** (`--empty`, only if no other commit on the branch has a real changeset and the repo requires one), or **none**. Changeset text is published: nothing internal in it.
   - Commit with a Conventional Commits message, matching the repo's style if it has one.
   - `git show --stat HEAD`: only the expected files. If wrong, `git reset --soft HEAD~1`, fix, retry.
8. **Integrity gate.** Run `git diff <backup>..HEAD`. It must print nothing. The only permitted exclusions are files this skill deliberately changed, added as pathspecs: `':(exclude).changeset/*.md'` if changesets were rewritten, `':(exclude)plans/<name>.md'` if the plan was dropped. Don't eyeball a non-empty diff and decide it's fine. If it isn't empty, find the unit that lost or duplicated a hunk, fix it (`git reset --soft` back to that commit if needed, or start again from the backup), and re-run until empty.
9. **Report** the new history (`git log --oneline $FORK..HEAD`) and the gate result. If the branch was pushed, say it needs `git push --force-with-lease` and that the user should run it. Mention the backup branch and how to restore it.

## Output format

Grouping proposal (step 6):

```markdown
**Base:** origin/main (fork point a1b2c3d). **Backup:** backup/tidy-20261202-1430. **Now:** 9 commits → **proposed:** 3

1. `refactor(sync): extract chunked() helper`
   - Files: src/util/chunk.ts (new), src/util/index.ts
   - Changeset: none
2. `fix(sync): batch inserts to stay under the rate limit`
   - Files: src/sync/writer.ts, src/sync/config.ts
   - Split file: src/sync/writer.ts (batching hunks here; retry hunk in 3)
   - Changeset: patch, "Sync now batches database writes, so large imports no longer fail with rate-limit errors."
3. `feat(sync): retry failed batches`
   - Files: src/sync/writer.ts (rest), src/sync/writer.test.ts
   - Changeset: minor

Plan file `plans/batched-sync.md`: keep as a 4th `docs:` commit, or drop?
Approve, or tell me what to change.
```

Final report (step 9):

```markdown
**Done:** 9 commits → 3. Integrity gate: `git diff backup/tidy-20261202-1430..HEAD` is empty (excluding .changeset/*.md).
[git log --oneline]
**Next:** branch was pushed, so it needs `git push --force-with-lease` (run it yourself). Restore any time with `git reset --hard backup/tidy-20261202-1430`.
```

## Adapting to your setup

- **Claude Code:** use Read and Write for intermediate file states, not shell heredocs, so edits are exact. Run on the strongest model available: the intermediate-state writing is where weaker models drop a hunk. If the repo blocks commits on hooks, let them run; never `--no-verify`.
- **Codex:** same flow; apply intermediate states as full-file writes, then re-read with `git diff --cached` before each commit.
- **OpenClaw and similar, or no shell:** produce the grouping and the exact command sequence for the user to run, including the gate. Don't claim it was done.
- **No changesets:** skip the changeset step entirely. Other release tools (release-please, semantic-release) read commit messages instead, so get the Conventional Commit type right.

## Common failure modes

- **Resetting to `origin/main`** instead of the fork point, silently reverting other people's work.
- **Starting with a dirty tree**, so the user's in-progress edits vanish into the rebuild.
- **Reconstructing a file from memory** instead of from `git show <backup>:<path>`.
- **Treating the gate as advisory:** "only a whitespace difference" is still a failed gate.
- **Grouping by file or by original commit** instead of by meaning.
- **Changesets that describe the journey** ("refactored X, then fixed Y") instead of the outcome a user sees.
- **Force-pushing**, or telling the user it's safe to without saying it rewrites shared history.

## Next step

If comments haven't been cleaned yet, run `clean-comments` before this skill, not after, so its edits land in the right commits. After tidying, the branch is ready for a PR; opening it is the user's call.

## References

- `references/worked-example.md`: a nine-commit agent-built branch rebuilt into three, including a split file and a dropped plan.
- `references/edge-cases.md`: pushed branches, merge commits in the branch, binary files, renames, failed hooks, a non-empty gate.
- `references/changesets.md`: the full / empty / none decision and what a good changeset says.
