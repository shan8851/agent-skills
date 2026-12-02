# Edge cases

## Can't find the base
- No remote, no upstream, or a detached HEAD: ask which branch this will merge into. Don't guess `main` on a stacked branch.
- On the default branch with no diff: say there's nothing branch-scoped to clean and stop.

## Uncommitted work
- Include working-tree changes in scope (diff against the merge-base, not `HEAD`) and say you did. Don't stage or commit them.

## Docstrings and doc comments
- JSDoc, Python docstrings, Rust `///` and similar are comments. Parameter and return descriptions that the type signature already says are shadow documentation only if the repo doesn't require them (some lint rules do). Check before deleting.
- Public API docs often go into generated documentation. Rewrite rather than delete if they're the only description of the function.

## Generated, vendored or lock files
- Skip them even if they're in the diff (`dist/`, `*.generated.*`, `vendor/`, lockfiles, snapshots). Edits get overwritten and pollute the diff.

## Commented-out code
- Don't delete it. List it under "Left alone" so the author decides.

## Licence headers, directives and pragmas
- Never touch licence headers, `eslint-disable`, `@ts-expect-error`, `# type: ignore`, `#!` lines, `// @flow`, build tags or similar. They look like comments but are instructions to tools.
- A directive's explanation ("// @ts-expect-error: upstream types are wrong for v3") is a normal comment and in scope.

## TODOs
- A TODO the branch added that is still true and has an owner or condition stays. One that refers to finishing a migration this branch completes is history: remove it.
- Never resolve a TODO by writing code.

## Comment in a language you can't judge
- If a comment is in a language you don't read well, leave it and mention it. Don't machine-translate it into the file.

## Very large diffs
- Over a few hundred candidates, work file by file and report progress. Don't sample: the scope is the diff, all of it.

## The user asks for a sweep
- Explain the diff scope once. If they still want a whole-file pass, treat it as a separate, explicit request, ideally in its own commit or PR.
