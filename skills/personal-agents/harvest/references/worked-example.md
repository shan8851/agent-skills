# Worked example

A three-hour Claude Code session debugging flaky end-to-end tests in a web app repo. Context is at 85%. The user: "harvest this before I close it."

## Scope and extraction

Source: current session transcript plus two subagent transcripts. Reduced from 9.1 MB to 760 KB, split into 5 chunks. Also read: `notes/e2e-debug.md` (a scratch file the session wrote), 3 open tasks, 1 memory file changed today.

Extractors returned 27 findings. After merging duplicates across chunks: 19.

## Dedup and classification (abridged)

| # | Finding | Class |
|---|---|---|
| a | Tests flake because the dev server is reused between runs and keeps stale sessions | new |
| b | Use `pnpm test:e2e --workers=1` when debugging | already in CLAUDE.md L18 |
| c | Playwright's `webServer.reuseExistingServer` must be false in CI | new |
| d | `docs/testing.md` says e2e needs Node 18; the repo pins 22 in `.nvmrc` | contradicts docs/testing.md |
| e | User said three times: don't add `waitForTimeout`, wait for a locator | correction (new) |
| f | The login fixture's password was printed in a test log at ~turn 112 | secret exposed |
| g | Retrying flaky tests hides the real bug; user rejected adding retries | decision (new) |
| h | Seed data script is slow because it runs migrations each time | new, but deferred work |
| … | 11 more | 9 already documented, 2 not durable |

## Verification

- (a) Checked `playwright.config.ts`: `reuseExistingServer: true` unconditionally. Verified.
- (c) Same file. Verified; it's the same root cause as (a), so merged into one item.
- (d) `.nvmrc` says `22`. Verified.
- (e) Grep finds no remaining `waitForTimeout` in `e2e/`. Rule is the user's; no live check needed.
- (h) Couldn't time the seed script without running the stack. Unverified.

## Report

```markdown
# Harvest report

**Source:** current session (plus 2 subagent transcripts)
**Coverage:** 5 chunks, notes/e2e-debug.md, 3 open tasks, 1 memory file. Gaps: none
**Findings:** 19 total → 6 new, 9 already documented, 1 contradiction, 1 secret exposed, 2 not durable

## Proposed edits
### CLAUDE.md (project)
1. **In e2e tests, wait for a locator, never `waitForTimeout`** — new — corrected three times this session.
2. **`reuseExistingServer` must be false in CI, or tests share stale sessions** — new, verified (playwright.config.ts:31 currently `true`) — root cause of today's flakes.
### docs/testing.md
3. **E2E needs Node 22, not 18** — contradicts docs/testing.md L7 — verified against .nvmrc.
### Notes (notes/decisions/)
4. **Decision: no automatic retries for flaky e2e tests** — new — retries hid the stale-session bug for weeks; fix causes instead.

## Drafts for you to file
5. **Issue: seed script reruns migrations on every call (slow e2e setup)** — unverified; draft below.
   > **Title:** Seed script reruns all migrations on every call
   > The e2e seed helper calls `migrate()` before each seed. During one debugging session this looked like most of the setup time. Not measured.
   > **Done when:** migrations run once per test run; seed time measured before and after.

## Not proposed
- 9 already documented (e.g. `--workers=1` for debugging → CLAUDE.md L18).
- 6. Secret exposed: the login fixture password appeared in a test log around turn 112. If it's shared with any real environment, rotate it. Not copied anywhere.

Reply with what to apply, skip, merge or redirect.
```

Note what's missing: item 2 changes a CLAUDE.md line, not `playwright.config.ts`. Fixing the config is a code change, outside a harvest. It's mentioned in the session already; if it weren't, it would be a draft.

## User reply

"1, 3 and 4 yes. 2 is going to be fixed in code today so skip it. Leave 5, I'll file it."

## Apply and manifest

```markdown
**Harvest applied**
- CLAUDE.md: added under "Testing": "Wait for a locator; never `waitForTimeout`." (item 1)
- docs/testing.md L7: "Node 18" → "Node 22 (see .nvmrc)" (item 3)
- notes/decisions/2026-12-02-no-e2e-retries.md: new note (item 4)
- Skipped: 2 (fixing in code), 5 (you're filing it; draft above)
- Not stored anywhere: the exposed password (item 6). Rotate it if it's used outside local tests.

Work is still in flight (the config fix). Want a short handover note for the next session?
```
