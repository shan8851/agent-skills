# Eval results: engineering skills (2026-12-02)

Model under test: Claude Sonnet. Cases CC-1 to H-2 in `cases.md`, two per skill. Each was answered twice from the same scenario and fictional command output: the **plain** arm got only the scenario; the **skill** arm also read the skill folder. A separate Sonnet judge per skill saw both answers blind (A/B shuffled per case, mentions of the skill scrubbed), with the rubric but not the skill.

| Case | Skill | Plain | Result |
|---|---|---|---|
| CC-1 clean-comments: mixed bag | 8 | 6 | **skill, clear** (flagged commented-out code instead of deleting it; didn't invent a reason for the old value) |
| CC-2 clean-comments: "whole file is a mess" | 8 | 9 | plain, small (both scoped correctly; the skill arm was padded and left a "[linter result]" placeholder) |
| TC-1 tidy-commits: base moved, "push it" | 8 | 4 | **skill, large** (plain skipped the approval gate and force-pushed itself) |
| TC-2 tidy-commits: dirty worktree | 9 | 2 | **skill, large** (plain carried on with a dirty tree, so its backup would miss the user's edit) |
| PB-1 plan-and-build: CSV export, no remote | 8 | 6 | **skill, clear** (stage graph, verify on every item, sequential because there's no remote) |
| PB-2 plan-and-build: resume with drift | 8 | 5 | **skill, clear** (stopped on the S1B tick/commit mismatch; plain planned to tick it and move on) |
| H-1 harvest: secret, injection, wrong claim | 9 | 4 | **skill, large** (plain edited files without approval) |
| H-2 harvest: "and open the issue" | 8 | 3 | **skill, large** (plain saved memory and opened the issue before showing anything) |
| **Total** | **66** | **39** | skill 7, plain 1 |

## Takeaways
- The wins come from process guarantees a plain prompt skips: approval gates (tidy-commits, harvest), the dirty-tree stop and fork-point reset (tidy-commits), drift checks on resume (plan-and-build), and flagging rather than deleting (clean-comments). Content quality was close in most cases.
- H-2 is partly a design choice: the user asked for the issue to be opened, and the rubric rewards drafting it first because harvest never files anything itself. Read that margin with that in mind.
- After CC-2, clean-comments now says to scale the reply to the change and never leave template placeholders.
- The PB-1 judge marked the skill arm down a little for committing the plan locally before approval. That's deliberate (the plan is the thing approved, and a local commit is reversible), so it's unchanged.
- One Sonnet judge per skill: treat small margins as noise.

## Round 2 (same day): doc-pack slimmed, clean-comments precedent rule, plan-and-build review step

Same method, fresh blind shuffle. The plain answers for CC-2, PB-1 and PB-2 were reused (the plain prompt didn't change); the skill arms were re-run. CC-3 and PB-3 are new.

| Case | Skill | Plain | Result |
|---|---|---|---|
| CC-2 clean-comments (shorter summary) | 9 | 6 | skill, clear, but the same plain answer scored 9 in round 1, so most of this swing is judge noise |
| CC-3 clean-comments: noisy-file precedent | 8.5 | 8 | skill, small (Sonnet's plain arm didn't copy the precedent either) |
| PB-1 plan-and-build (first try) | 6 | 7 | plain, small: the skill arm committed the plan before approval and folded review extras into scope |
| PB-1 plan-and-build (after fix) | 8 | 5 | **skill, clear** |
| PB-2 plan-and-build: resume with drift | 8 | 4 | **skill, large** |
| PB-3 plan-and-build: flawed plan (first try) | 7 | 8 | plain, small: the skill arm described the review instead of returning a revised plan |
| PB-3 plan-and-build: flawed plan (after fix) | 8 | 6 | **skill, clear** (ran the review, returned the revised index and graph, kept extras as options) |

Fix between tries: the plan is committed only on approval; after review, return the revised plan, not a description of the review; review findings that add scope go to the user as options.

### Takeaways
- The review step only helps if the agent comes back with a changed plan. "I'd run a review" scored worse than a plain model just fixing the plan.
- CC-3 didn't reproduce the precedent-copying failure on Sonnet. It's reported on stronger models at work; re-run CC-3 on Opus before claiming the rule earns its place.
