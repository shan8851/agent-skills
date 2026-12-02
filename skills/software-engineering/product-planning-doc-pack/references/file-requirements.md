# Planning pack: file requirements

What each of the two files should contain. Drop any section that wouldn't change what gets built.

## `planning-docs/PRD.md`

Audience: anyone deciding what to build, and whoever builds it.

```markdown
# <Product name>

**Thesis:** This is X for Y who need Z.

## Problem
What the user is trying to do, what goes wrong today, and how we'll know it's fixed (success criteria).

## Users
Specific actors and the job each is doing. No "everyone".

## Scope
- **v1:** the capabilities in, as user-visible outcomes.
- **Non-goals:** what's explicitly out, and why.
- **Assumptions and open questions:** each with who decides or how to check.

## Surface
Only the sections that apply:
- **UI:** screens or pages, primary flows, states (empty, loading, error, offline, permission-denied), accessibility, design direction and anti-patterns.
- **CLI:** commands, flags, input/output formats, JSON mode, exit codes, example invocations, error messages.
- **API / library:** public interface, example calls, errors and edge cases, compatibility promises.

## Risks
| Risk | Type (product / technical / security-privacy / delivery) | Mitigation |
Plus at least one **kill or pivot condition**: what we'd learn that means stop or change direction.

## Milestones
Status: <Not started | In progress | Blocked | Complete> · Last updated: YYYY-MM-DD · Next action: <one step>

- [ ] **M1 — Tracer slice:** <thinnest end-to-end path through the real surface>. Verify: <command or acceptance signal>.
- [ ] **M2 — <capability>:** <outcome>. Verify: <…>.
- **Parked:** <deferred extras>.
```

Milestone rules:
- Vertical, in value order. The first proves the architecture and the core value.
- Each works end to end and carries its own setup, tests and docs. No "setup", "backend", "tests" or "docs" milestones.
- Each is small enough to be one `plan-and-build` run. If it isn't, split it.
- Tick a milestone and update the status line when it ships; add a one-line note if an assumption changed.

## `planning-docs/ARCHITECTURE.md`

Audience: implementers and reviewers.

```markdown
# Architecture

## Shape
Runtime model (local, hosted, CLI-driven, offline-first…), major modules and what each owns, and the data flow as a small Mermaid or text diagram. Call out deep-module candidates: parsers, normalisers, adapters, API clients, state machines that should hide complexity behind a simple interface.

## Data sources
| Source | What we read/write | Contract or shape | Source of truth? | Config / env vars | Notes (caching, privacy, rate limits) |
Unknowns are written as assumptions with how to verify them, never "TODO: find data".

## Key decisions
- **<Decision>:** chose A over B because <reason>. Revisit if <condition>.
Include persistence, integration boundaries, security and privacy assumptions, failure and recovery behaviour, and the testing approach, but only where a real choice was made.
```
