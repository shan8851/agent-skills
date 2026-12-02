# Plan format

The plan lives at `plans/<kebab-name>.md` in the target repo and is committed. `scripts/plan-lint.mjs` checks everything marked **(lint)**.

## Sections, in order

1. `# <Title>`
2. `## Motivation` **(lint)**: 2–4 short paragraphs written to paste straight into the PR description. What's wrong now (concrete failure modes, not "cleaner code"), why it matters, what the change achieves. Optionally a short **Benefits** list with numbers where research found them.
3. `## Stage graph` **(lint)**: a fenced diagram. Mermaid `flowchart TD` by default; a `text` block (ASCII) where Mermaid won't render. For Mermaid, the edges must match the Stage Index `dependsOn` exactly **(lint)**.
4. `## Stage Index` **(lint)**: the machine-readable block below.
5. One `## Stage <id>: <name>` per stage **(lint: 1:1 with the index)**, each with a one-line goal and its checklist.
6. `## Execution notes`: base branch, execution branch, isolation mode (worktrees or sequential), install command, the repo's full check command (lint, typecheck, test, build), anything research found that every agent needs to know.

Keep it as short as the change allows. A five-stage plan is usually 80–150 lines.

## Stage graph

Mermaid, node ids equal to stage ids. Parallel stages branch from a common parent and join at a common child:

````markdown
```mermaid
flowchart TD
  S0[S0: Types and helper] --> S1A[S1A: Batched writer]
  S0 --> S1B[S1B: Config and env]
  S1A --> S2[S2: Tests]
  S1B --> S2
  S2 --> S3[S3: Retry on failure]
```
````

ASCII fallback (same edges, not edge-checked by lint):

````markdown
```text
S0 Types and helper
 ├─► S1A Batched writer ─┐
 └─► S1B Config and env ─┴─► S2 Tests ─► S3 Retry on failure
```
````

## Stage Index

A fenced block with the info string `json stage-index`, directly after the graph:

````markdown
```json stage-index
{
  "stages": [
    { "id": "S0",  "name": "Types and helper", "dependsOn": [],            "parallelism": "sequential", "files": ["src/util/chunk.ts", "src/util/index.ts"], "model": "sonnet" },
    { "id": "S1A", "name": "Batched writer",   "dependsOn": ["S0"],        "parallelism": "parallel",   "files": ["src/sync/writer.ts"],                     "model": "sonnet" },
    { "id": "S1B", "name": "Config and env",   "dependsOn": ["S0"],        "parallelism": "parallel",   "files": ["src/sync/config.ts", ".env.example"],     "model": "haiku" }
  ]
}
```
````

| Field | Meaning | Lint |
|---|---|---|
| `id` | Short id (`S0`, `S1A`). Matches the `## Stage <id>:` heading. | unique, 1:1 with headings |
| `name` | Human name. | present |
| `dependsOn` | Ids of stages that must be committed first. | known ids, no cycles, matches Mermaid edges |
| `parallelism` | `"parallel"` may run alongside other ready stages; `"sequential"` runs alone. | one of the two |
| `files` | Every path the stage creates, modifies or deletes. | equals the union of its checklist items' Files; two `parallel` stages that could run at the same time (neither depends on the other, directly or indirectly) must share no file |
| `model` | Tier name for the stage's agent (`haiku`, `sonnet`, `opus`, or your platform's equivalent). | present; not a dated model ID |

The lint can't see imports. Rule 3 also says neither parallel stage may import a file the other creates. Check that yourself when assigning `parallel`, and prefer `sequential` when unsure.

## Checklist items

```markdown
- [ ] **Action**: Replace the per-row insert loop with chunked `insertMany` calls.
  - **Files**: src/sync/writer.ts
  - **Verify**: `pnpm vitest run src/sync/writer.test.ts` → all tests pass
```

- **Action**: one imperative sentence.
- **Files**: comma-separated paths from the repo root (backticks optional). Must be inside the stage's `files`.
- **Verify**, exactly one of two forms **(lint)**:
  - Command: `` **Verify**: `<command>` → <expected result> ``. Runnable from the repo root; quoted verbatim into agent briefs and re-run by the lead.
  - Manual: `**Verify (manual)**: <what to read or check, and what counts as a pass>`. Only when no command can express it.
- Checkbox: `- [ ]` until the stage is committed, then `- [x]` in that same commit. This is the resume state.

## Stage report (what agents return)

```json
{
  "stage": "S1A",
  "completed": ["Replace the per-row insert loop with chunked insertMany calls."],
  "filesChanged": ["src/sync/writer.ts"],
  "verifyResults": [{ "cmd": "pnpm vitest run src/sync/writer.test.ts", "pass": true, "output": "" }],
  "deviations": [],
  "blocked": null
}
```

`output` is the tail of the command output, on failure only. `deviations` lists anything done differently from the checklist and why. `blocked` is `null` or a sentence saying what stopped the agent: it reports blocked rather than editing outside its files or weakening a test.
