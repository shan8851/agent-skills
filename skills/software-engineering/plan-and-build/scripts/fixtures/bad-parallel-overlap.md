# Batched sync writes

## Motivation

The nightly sync inserts one row per database call. Imports over about 2,000 rows hit the provider's rate limit and fail part-way, leaving a half-written table that the next run doesn't repair.

This change batches inserts, makes the batch size configurable, and retries a failed batch before giving up, so a large import either completes or fails cleanly with a clear error.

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

- Base: `main`. Execution branch: `feat/batched-sync`. Isolation: worktrees (remote available).
- Install: `pnpm install --frozen-lockfile`. Full check: `pnpm lint && pnpm tsc --noEmit && pnpm vitest run && pnpm build`.
- Errors extend `AppError` (src/errors.ts). Named exports only.
