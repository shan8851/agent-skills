# Sinks: where each finding goes

Pick the narrowest home that will actually be read by whoever needs it next.

| Finding | Goes to | Why there |
|---|---|---|
| How the user likes the agent to work (style, tools, habits) | Agent memory (personal) | Changes the agent's behaviour next time, for this user only |
| A rule every session in this repo must follow (commands, conventions, traps) | `CLAUDE.md` / `AGENTS.md` (project) | Loaded every session, seen by teammates' agents too |
| Something a human contributor also needs (how a system behaves, setup steps, limits) | Repo docs (README, `docs/`) | People don't read agent instruction files |
| A decision with its reasons, a reflection, research conclusions | Notes folder / vault | Durable record; too long for memory or instructions |
| A bug, a follow-up, a proposal for someone else's repo | **Draft** issue or PR text in the report | The user files it; this skill doesn't |
| A doc or rule that's now wrong | An **edit** to that doc or rule | The contradiction itself is the finding |
| An exploitable weakness | Pointer only; the user decides where | Never in a shared file, issue draft or note |
| An exposed secret | "Rotate it" in the report, nothing else | Never copied anywhere |

## Writing each kind

- **Memory:** one short line or file per fact, dated if your memory format uses dates. Update the existing entry on the same topic instead of adding a second. Follow `memory-curation` if installed.
- **Instruction files:** imperative, one line where possible, in the section it belongs to. These files cost context every session: if it isn't needed every session, it belongs in docs instead. Some projects share these files with a team; don't put personal preferences in a shared one.
- **Docs:** match the doc's existing style; state the fact and its source ("per the provider's limits page").
- **Notes:** follow the folder's own conventions (front matter, naming, linking). Write the substance, not the back-and-forth.
- **Issue or PR drafts:** title, two or three lines of context, the evidence, and what "done" looks like. Mark anything unverified. Keep private or internal detail out if the target is public.

## Verification sources

Check against the most authoritative live source you can reach: the code at `HEAD`, the config file, the command's actual output, the official docs page. The transcript only tells you where to look.
