# Edge cases

## The branch is shared
- Someone else has commits on it, or another branch is based on it: rewriting breaks their work. Stop and ask. Offer to produce the grouping as a suggestion for the PR description instead.

## Can't tell the base
- No upstream, no PR, several candidate bases (stacked branches): ask. The whole skill depends on the fork point.

## Merge commits inside the branch
- If the user merged `main` into the branch, `git merge-base` returns the latest merged point, and the flat diff contains only the branch's own work. Good. But the backup contains the merge, so the gate still compares like with like. Mention that the rebuilt branch has no merge commit.

## Dirty worktree
- Tracked changes: stop. Untracked files are fine; nothing stages them unless they're in the diff.

## Binary files, renames, deletions, mode changes
- Binary files can't be split: assign each to one unit and `git checkout <backup> -- <path>` it.
- Renames: stage both the deletion and the addition in the same unit (`git add -A <old> <new>`).
- Mode changes (executable bit) live in the index; restoring from the backup carries them.

## A commit hook fails
- Read the error. Usually the unit isn't self-contained (a type it needs is in a later unit). Move the smallest piece forward, or merge the two units, and tell the user. Never `--no-verify`.

## The gate isn't empty
1. Don't panic: the backup is intact.
2. Read the diff. A missing hunk means a split file lost it; a duplicated hunk means two units both wrote it.
3. Fix the owning unit (soft-reset back to it and redo from there), or `git reset --hard <backup>` and repeat from step 4.
4. Re-run until empty. Never report success on a non-empty gate.

## Huge diffs
- Work through the stat first, group whole files where possible, and split only where meaning really differs. More than about eight commits is usually over-splitting.

## The user wants one commit
- That's a squash: `git reset --soft $FORK && git commit`. The gate still applies.

## The user also wants it rebased
- Finish and pass the gate first. Then rebase onto the latest base as a separate step, and re-run the tests: conflicts there are real and need the user's attention.

## A plan file that isn't from plan-and-build
- Any other doc under `plans/` is just a file in the diff. Group it like anything else.
