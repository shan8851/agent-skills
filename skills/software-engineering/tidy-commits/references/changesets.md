# Changesets

Only applies if the repo uses [Changesets](https://github.com/changesets/changesets) (there's a `.changeset/config.json`). Otherwise skip this file.

## Per-commit decision

| Commit | Changeset |
|---|---|
| Changes what a package's users get: feature, fix, behaviour change, runtime dependency bump, breaking change | **Full**: a `.changeset/<name>.md` naming each affected package and its bump (`patch`, `minor`, `major`) |
| Tests, CI, docs, tooling, refactor with no visible effect, **and** no other commit on the branch has a full changeset, **and** the repo's CI requires one | **Empty**: `pnpm changeset --empty` (or the repo's equivalent), which writes a changeset with no packages |
| Same as above, but the branch already has a full changeset, or CI doesn't require one | **None** |

One full changeset per user-visible commit. Don't add empty changesets next to real ones: they're noise.

## Bump type

- `patch`: bug fix or internal change users might notice (performance, error messages).
- `minor`: new capability, backwards compatible.
- `major`: anything that breaks existing use. When unsure between minor and major, ask.
- In a monorepo, bump only the packages whose published code changed.

## Writing it

- First line is plain prose about the outcome, as it'll read in `CHANGELOG.md`: "Sync now batches database writes, so large imports no longer fail with rate-limit errors." No `fix:` prefix, no "refactored", no ticket numbers.
- Describe the final state of this commit, not how it got there.
- **It's public.** Changesets are published to the changelog and often to npm and release notes. No internal service names, private URLs, incident details, customer names or security specifics. If the only honest description would leak something, use an empty changeset and tell the user why.

## Existing changesets on the branch

The branch may already have changesets written during development. Read them, then delete and rewrite them to match the new commits. That's why the integrity gate excludes `.changeset/*.md`, and only that path: a change to `.changeset/config.json` is still caught.
