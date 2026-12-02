# Worked example

A branch `fix/rate-limit-sync` changes how a sync job writes rows. The base is `main`. Two files changed.

## The diff (abridged)

```diff
--- a/src/sync/writer.ts
+++ b/src/sync/writer.ts
@@ -12,9 +12,14 @@ import { client } from "../db";
 // Writes one row per call.
-export async function writeRows(rows: Row[]) {
-  for (const row of rows) await client.insert(row);
+export async function writeRows(rows: Row[]) {
+  // Previously we wrote one row at a time, which hit the rate limit (see #482).
+  // Now we batch them instead.
+  // chunk the rows
+  for (const chunk of chunked(rows, BATCH_SIZE)) {
+    await client.insertMany(chunk);
+  }
 }
@@ -40,6 +45,11 @@
+// We looked at three options here: a queue, a cron job, or just retrying
+// inline. After some discussion we went with inline retries because a queue
+// was a lot of infrastructure for one job and the cron approach meant data
+// could be up to an hour stale, which product didn't want.
+const MAX_RETRIES = 5; // was 3 but that wasn't enough
```

```diff
--- a/src/sync/config.ts
+++ b/src/sync/config.ts
@@ -3,2 +3,2 @@
 // Keep batches under the provider's 500-row request cap.
-export const BATCH_SIZE = 100;
+export const BATCH_SIZE = 250;
```

## Candidates

| Location | Category | Verdict |
|---|---|---|
| writer.ts L12 "Writes one row per call." | leading comment above hunk 1 | **no longer true**: rewrite |
| writer.ts L15–16 "Previously… (see #482). Now we batch…" | added | **history + stale ref**: rewrite to the reason |
| writer.ts L17 "chunk the rows" | added | **shadow doc**: delete |
| writer.ts L45–48 alternatives paragraph | added | **verbose** but real motivation: rewrite shorter |
| writer.ts L49 "was 3 but that wasn't enough" | added | **anchored to old value**: rewrite |
| config.ts L3 "Keep batches under… 500-row cap." | leading comment above hunk | still true at 250: **leave** |

Note what wasn't a candidate: a comment at writer.ts L30 ("TODO: handle deletes") is a context line, not adjacent to a hunk. It stays, even though it looks stale.

## Edits

```ts
// Writes rows in batches of BATCH_SIZE.
export async function writeRows(rows: Row[]) {
  // Batched: per-row inserts hit the provider's rate limit.
  for (const chunk of chunked(rows, BATCH_SIZE)) {
    await client.insertMany(chunk);
  }
}
```

```ts
// Inline retries over a queue (too much infra for one job) or cron (data up to an hour stale).
const MAX_RETRIES = 5;
```

The trailing comment on `MAX_RETRIES` gave no current reason, only the old value. Nothing in the code or commit messages says why 5, so don't invent one: remove it and flag the gap under **Left alone**. If the branch had said why (say, a commit message noting the provider throttles for about two minutes), the rewrite would be `// covers the provider's ~2 minute throttling window`.

## Check

`git diff -- src/sync/writer.ts` shows only `//` lines changed. The repo has ESLint; `pnpm eslint src/sync/writer.ts` passes.

## Summary

```markdown
**Comments cleaned:** 2 removed, 3 rewritten, across 1 file. Only comment lines changed; ESLint passes.

**src/sync/writer.ts**
- L12 rewritten: "Writes one row per call." → "Writes rows in batches of BATCH_SIZE." (no longer true)
- L15–16 rewritten: "Previously we wrote one row at a time… (see #482). Now we batch them instead." → "Batched: per-row inserts hit the provider's rate limit." (history narrative, stale reference)
- L17 removed: "chunk the rows" (shadow documentation)
- L45–48 rewritten: 4-line options paragraph → one line (verbose; alternatives kept)
- L49 removed: "was 3 but that wasn't enough" (anchored to the old value; no current reason given)

**Left alone (worth a look):** MAX_RETRIES has no stated reason. config.ts L3 is still accurate at 250.
```
