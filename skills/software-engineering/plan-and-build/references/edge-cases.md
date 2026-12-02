# Edge cases

## No remote, or can't push
- Worktree agents won't see your branch (rule 6). Run every stage sequentially in your own checkout, same briefs minus the setup step, same verify gates and per-stage commits. Say so in the plan's Execution notes and in the approval message.

## Worktree isolation unavailable
- Same as no remote: sequential in one checkout. Never let two editing agents share a checkout, even with disjoint files: installs, build caches and the git index are shared state.

## The worktree tip is wrong
- The agent reports blocked. Usually the branch wasn't pushed after the last wave. Push, re-dispatch. Never let an agent recreate missing files from memory.

## No tests exist
- That's a research finding. Either add a test stage early (so later stages have something to verify against) or use typecheck/build plus manual verifies, and say clearly in the plan that behaviour isn't machine-verified.

## No verify command can express the check
- Use `Verify (manual)` with a concrete pass condition. The lead does manual verifies, not the agent that wrote the code.

## Lockfile or dependency changes
- Give exactly one stage ownership of `package.json` and the lockfile, and make it sequential. Parallel installs in different worktrees produce conflicting lockfiles.

## Shared barrel or index files
- Two stages both adding exports to `index.ts` share a file, so they can't be parallel. Either move the barrel edits to one stage or make them sequential.

## Monorepos
- Scope research to the affected packages. Verify commands should be package-scoped (`pnpm --filter <pkg> test`) for speed, with one full-repo check in the final stage.

## A stage can't be made green on its own
- A pre-commit hook or typecheck fails because the fix lives in a later stage. Pull the smallest needed slice forward into this stage and amend the plan. Never `--no-verify`, never commit red.

## An agent edits outside its files
- Read the extra change. Reject it (drop it and re-verify) or accept it (add the file to the stage in the plan and note the deviation). If accepting it creates overlap with a stage running in parallel, re-run that stage's verify after merging both.

## The plan and the code drift during execution
- An agent's deviation changes what a later stage needs: update the later stage in the plan before dispatching it, in the same commit as the current stage.

## Resuming in a new session
- Read the plan, run `plan-lint.mjs plans/<name>.md --check-resume .`, check the ticked stages' files exist, then continue from the first unticked wave. If ticks and commits disagree, ask before continuing.

## The user only wants the plan
- Stop after step 4. The plan stands alone; another session (or person) can execute it later.

## Input from a product-planning-doc-pack
- Take one milestone from `planning-docs/PRD.md` as the scope, with `ARCHITECTURE.md` as context. Its outcome and verification seed the stages; research still happens, because the doc pack was written before the code existed.

## Scope turns out much bigger
- Stop after research. Present the new picture and suggest splitting into several plans, each shippable alone.
