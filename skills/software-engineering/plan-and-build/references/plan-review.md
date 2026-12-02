# Adversarial plan review

A plan's author is the worst-placed party to find its holes. Before the user sees the plan, a separate agent on the strongest tier you have reviews it against the research. Framing matters: "find everything wrong" produces forty nitpicks and buries the two findings that matter. "Be pragmatic" produces fewer, better findings.

## Reviewer brief

```markdown
You're reviewing an implementation plan before anyone builds it. Be pragmatic: the goal is a plan that ships safely, not a perfect one.

Read:
- the plan: plans/<name>.md
- the research findings: <paste them, or the path to them>
- the repo itself, read-only, as needed to check claims (don't edit anything)

Accepted risks are listed in the plan; don't re-raise them unless one is worse than the plan says.
"This could be simpler" is a valid finding, including "drop stages X and Y" or "this doesn't need parallel agents at all".

Look for, in order of importance:
1. Wrong parallelism: two parallel stages that share a file (barrels, index files, lockfiles, config, shared test fixtures), or where one imports something the other creates.
2. Missing work: a stage the change needs that isn't there (migration, config, docs, a caller that also needs updating, observable signals that will change).
3. Unverifiable checks: a Verify that wouldn't fail if the work were wrong, or a manual check that could be a command.
4. Ordering: a stage that can't be green on its own, so its commit would be red.
5. Hidden risks the research shows but the plan ignores.
6. A simpler plan that gets the same result.

Return at most 10 findings, most important first, each as:
{ "id": "R1", "severity": "blocker | should-fix | consider", "stage": "S1B or plan", "finding": "...", "evidence": "file:line or research point", "suggestion": "..." }
If the plan is fine, say so and return an empty list. Don't pad.
```

## Second opinion (optional)

If another model family is available (for example Codex CLI from a Claude session, or a Claude model from Codex), give it the same brief and files. Different models miss different things. Merge both lists, dropping duplicates.

## Folding findings in

- **Accept** what you agree with: change the plan (stages, Stage Index, graph, checks), not just the Review section.
- **Reject** with a one-line reason. "Disagree" isn't a reason; "S1B only appends to index.ts after S1A is merged, so they're sequential already" is.
- Blockers can't be quietly rejected. If you disagree with one, put it in front of the user when you ask for approval.
- Re-run plan-lint after editing.

Record it in the plan, after Execution notes:

```markdown
## Review

Reviewed by a strongest-tier agent (and Codex as a second opinion). 5 findings: 3 accepted, 2 rejected.

- **Accepted R1** (blocker): S1A and S1B both edit `src/reports/index.ts` → S1B is now sequential after S1A.
- **Accepted R2**: S2's verify only ran typecheck → now runs `pnpm test src/reports` with an expected count.
- **Accepted R4**: the export endpoint's response shape is consumed by the mobile app → added S4 observable-behaviour check.
- **Rejected R3**: "use a streaming CSV library" → tables are capped at 5,000 rows (research: `MAX_ROWS` in `config.ts`), so in-memory is fine.
- **Rejected R5**: "split S0 into two stages" → both halves are a few lines; one green commit is simpler.
```

Keep it short. The point is that a reader can see what was challenged and why the plan looks the way it does.
