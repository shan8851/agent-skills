# Batched sync writes

## Motivation

The nightly sync inserts one row per database call. Imports over about 2,000 rows hit the provider's rate limit and fail part-way, leaving a half-written table that the next run doesn't repair.

This change batches inserts, makes the batch size configurable, and retries a failed batch before giving up, so a large import either completes or fails cleanly with a clear error.

## Benefits

- Imports of any size complete: one request per 250 rows instead of one per row (a 2,000-row import goes from 2,000 calls to 8).
- A failed batch is retried up to 5 times instead of failing the whole run.
- When it does fail, `SyncBatchError` names the batch and row range, so a rerun can be targeted.

## Stage graph

```mermaid
flowchart TD
  S0[S0: Chunk helper] --> S1A[S1A: Batched writer]
  S0 --> S1B[S1B: Batch size config]
  S1A --> S2[S2: Tests]
  S1B --> S2
  S2 --> S3[S3: Retry failed batches]
```

## Stage Index

```json stage-index
{
  "stages": [
    { "id": "S0", "name": "Chunk helper", "dependsOn": [], "parallelism": "sequential", "files": ["src/util/chunk.ts", "src/util/index.ts"], "model": "haiku" },
    { "id": "S1A", "name": "Batched writer", "dependsOn": ["S0"], "parallelism": "parallel", "files": ["src/sync/writer.ts"], "model": "sonnet" },
    { "id": "S1B", "name": "Batch size config", "dependsOn": ["S0"], "parallelism": "parallel", "files": ["src/sync/config.ts", ".env.example", "src/sync/writer.ts"], "model": "haiku" },
    { "id": "S2", "name": "Tests", "dependsOn": ["S1A", "S1B"], "parallelism": "sequential", "files": ["src/sync/writer.test.ts", "src/util/chunk.test.ts"], "model": "sonnet" },
    { "id": "S3", "name": "Retry failed batches", "dependsOn": ["S2"], "parallelism": "sequential", "files": ["src/sync/writer.ts", "src/sync/writer.test.ts"], "model": "sonnet" }
  ]
}
```

## Stage S0: Chunk helper

Add a small pure helper that splits an array into fixed-size chunks.

- [ ] **Action**: Create `chunked(items, size)` returning arrays of at most `size` items; throw on size < 1.
  - **Files**: src/util/chunk.ts
  - **Verify**: `pnpm tsc --noEmit` → exits 0
- [ ] **Action**: Export it from the util barrel.
  - **Files**: src/util/index.ts
  - **Verify**: `pnpm tsc --noEmit` → exits 0

## Stage S1A: Batched writer

- [ ] **Action**: Replace the per-row insert loop in `writeRows` with `insertMany` over `chunked(rows, BATCH_SIZE)`.
  - **Files**: src/sync/writer.ts
  - **Verify**: `pnpm vitest run src/sync` → existing tests pass

## Stage S1B: Batch size config

- [ ] **Action**: Read `SYNC_BATCH_SIZE` (default 250, max 500) and export `BATCH_SIZE`.
  - **Files**: src/sync/config.ts, .env.example, src/sync/writer.ts
  - **Verify**: `pnpm tsc --noEmit` → exits 0

## Stage S2: Tests

- [ ] **Action**: Unit-test `chunked` (empty, exact multiple, remainder, size < 1).
  - **Files**: src/util/chunk.test.ts
  - **Verify**: `pnpm vitest run src/util/chunk.test.ts` → 4 tests pass
- [ ] **Action**: Test that 1,001 rows with batch size 250 make 5 `insertMany` calls.
  - **Files**: src/sync/writer.test.ts
  - **Verify**: `pnpm vitest run src/sync/writer.test.ts` → all pass

## Stage S3: Retry failed batches

- [ ] **Action**: Retry a failed batch up to 5 times with backoff, then throw `SyncBatchError` naming the batch index.
  - **Files**: src/sync/writer.ts
  - **Verify**: `pnpm vitest run src/sync` → all pass
- [ ] **Action**: Test retry-then-succeed and retry-exhausted paths.
  - **Files**: src/sync/writer.test.ts
  - **Verify**: `pnpm vitest run src/sync/writer.test.ts` → all pass, including 2 new tests
- [ ] **Action**: Read the error message a user sees when retries run out.
  - **Files**: src/sync/writer.ts
  - **Verify (manual)**: the message names the batch, the row range and the last provider error, and contains no credentials

## Execution notes

- **Prerequisites:** base `main`; execution branch `feat/batched-sync`; remote `origin`, so worktree agents detach onto `origin/feat/batched-sync`.
- **Commands:** install `pnpm install --frozen-lockfile`; full check `pnpm lint && pnpm tsc --noEmit && pnpm vitest run && pnpm build`.
- **Commit policy:** one green commit per stage with its boxes ticked, Conventional Commits, never `--no-verify`.
- **Accepted risks:** a run that dies mid-import still leaves earlier batches written; making the import transactional is out of scope.
- **Conventions:** errors extend `AppError` (src/errors.ts); named exports only.
- No observable signals found beyond `SyncBatchError`, which this change introduces.

## Review

Reviewed by a strongest-tier agent. 3 findings: 2 accepted, 1 rejected.

- **Accepted R1:** S2's writer test originally only checked the call count → now also asserts every row is written once.
- **Accepted R2:** `.env.example` was missing from S1B's files → added.
- **Rejected R3:** "make S1A and S1B sequential to be safe" → files are disjoint and `BATCH_SIZE` already exists, so neither creates what the other imports.
