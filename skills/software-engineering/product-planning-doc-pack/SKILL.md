---
name: product-planning-doc-pack
description: Turn a software product, feature, tool or app idea into two short planning docs before any code is written - a PRD (problem, users, scope and non-goals, surface, risks, thin end-to-end milestones) and an architecture doc (shape, data sources, key decisions). Use when the user says "write a PRD", "make a planning pack", "scope this properly", "plan this before we build it", "prepare docs before building", or has a promising but fuzzy idea for a new repo or substantial feature.
---

# Product Planning Doc Pack

Turn a promising but unclear software idea into two working documents that make it clear what to build first and why.

The job is **planning, not implementation and not launch prep**. A good pack lets someone (or a coding agent) start the first milestone tomorrow knowing who it's for, what's in and out of v1, how it fits together, where the data comes from, and what could kill it.

Avoid documentation theatre. If a section doesn't change what gets built, tighten it or delete it.

## When to use

- Starting a new product, tool, library, CLI, API or substantial feature.
- Creating a repo before scaffolding it.
- Turning a messy idea into a PRD plus build plan.
- "Write a PRD", "make a planning pack", "scope this properly", "prepare docs before building".
- There's real uncertainty about product, UX, API, data or architecture.

Do not use when:
- the change is small and obvious;
- the product is clear and the user wants a change planned and built in an existing codebase (use `plan-and-build`);
- the user only wants brainstorming, or wants the idea challenged (use the `challenge-me` skill if installed);
- the product is finished and the user wants demo or launch material;
- the user explicitly wants code now and accepts the ambiguity.

## Output location

```text
planning-docs/
  PRD.md            # problem, users, scope and non-goals, surface, risks, milestones
  ARCHITECTURE.md   # shape, data sources, key decisions
```

Commit `planning-docs/` by default so the plan reaches future contributors, other machines and cloud agents. If the repo has a reason to keep working plans out (for example a public repo with private plans), ask once whether to gitignore it instead. Standing instructions for agents belong in the repo's `CLAUDE.md` or `AGENTS.md`, not in the pack; suggest a line or two there if the pack creates a new rule.

## Process

1. **Ground the context.** In an existing repo, read the README, manifests, existing docs, relevant tests, routes, schemas, commands or UI, and any `AGENTS.md`/`CLAUDE.md`. For a new project, look at linked docs, similar tools or competitors. If something can be inspected, inspect it. If not, ask one or two high-value questions, not a questionnaire.

2. **Pressure-test the idea lightly.** Who is the user? What painful job are they doing? What's the smallest useful v1? What's explicitly out? What assumption could kill it? If the idea is still mushy, suggest the `challenge-me` skill (if installed) before writing polished docs.

3. **Pick the surface type.** UX (screens, flows, states), CLI (commands, flags, JSON output, exit codes), API or library (public interface, errors, compatibility), or only the surfaces that matter for v1 if it's hybrid. Don't force UX onto a CLI or skip it for a visual product.

4. **Write the two docs** using `references/file-requirements.md`. Decisions and assumptions, not essays: bullets, tables, examples and explicit non-goals.

5. **Plan vertical milestones.** Thin slices that prove value end to end (tracer bullets), not layers like "backend", "frontend", "tests". The first milestone proves the architecture and the core value.

6. **Hand off to building.** Each milestone is sized to be one `plan-and-build` run: when the user is ready, run `plan-and-build` on the first milestone, then tick it in `PRD.md` and move to the next.

7. **Run the final checklist** below, then reply in the output format.

## Quality rules

**Choose a sharp wedge.**

Weak: "A platform for everything." "A dashboard for all data." "A generic AI assistant for X."

Sharper:
- "A CLI that gives on-call engineers JSON access to incident timelines."
- "A booking app that lets members of a small gym reserve classes from their phone."
- "A local-first log viewer for scheduled jobs on one machine."

**Prefer vertical slices.** A good milestone proves one narrow user or developer flow, uses real data or clearly labelled fixtures, goes through the public interface, can be tested by behaviour, and can be demonstrated when done.

**Be honest about mocks.** Label behaviour as real, mocked, simulated, fixture-backed, dry-run or future integration.

**Treat code quality as scope.** Small composable modules, data readers and adapters kept separate from UI, typed contracts where the language supports them, behaviour-focused tests, and deep modules that hide complexity behind a simple interface. No speculative plugin systems unless they're the v1 wedge.

## Output format

After writing the pack, reply with:

```markdown
**Files:** planning-docs/PRD.md, planning-docs/ARCHITECTURE.md (created or updated)
**Thesis:** [one sentence: "X for Y who need Z"]
**Biggest open decision:** [the one that most changes the build, and who decides]
**First milestone:** [the first end-to-end slice], ready for `plan-and-build`, or the next planning question if it isn't ready
```

## Common failure modes

1. **Starting with the scaffold:** scaffolding before the product shape is clear creates a repo-shaped to-do list.
2. **Implementation detail as the pitch:** technology choices belong in `ARCHITECTURE.md`, not the thesis.
3. **Hand-wavy data sources:** name each source and its contract. "TODO: find data" is not a plan.
4. **Smuggling v2 into v1:** park broad integrations and plugin systems unless they're the wedge.
5. **Horizontal milestones:** "build the API" then "build the UI" proves nothing until both are done.
6. **Questionnaire first:** asking ten questions that reading the repo would have answered.
7. **Padding:** sections that wouldn't change a single build decision.

## Final checklist

- [ ] Both files are under `planning-docs/`, committed unless the user chose to gitignore them.
- [ ] The thesis is one sharp sentence; target users are specific.
- [ ] v1 scope and non-goals are explicit.
- [ ] The surface type was chosen and specified.
- [ ] Data sources, APIs, environment variables and boundaries are named, with assumptions marked.
- [ ] Key decisions record the alternative rejected and why.
- [ ] Risks include a kill or pivot condition.
- [ ] Milestones are vertical, in value order, each with a verification signal and sized for one `plan-and-build` run.
- [ ] Mocked, simulated or dry-run behaviour is labelled.

## References

- `references/file-requirements.md`: what each of the two files must contain, with templates.

With thanks to Matt Pocock's skills for ideas such as tracer bullets and deep modules.
