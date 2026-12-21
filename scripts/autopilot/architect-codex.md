Autopilot addition for this spec: a different model (Codex) builds it, one milestone per fresh session, and it cannot ask you anything while building. So the spec must leave it nothing to decide. Besides the usual sections, end the spec's `index.md` with a `## Codex brief` that holds:

- The milestones, in build order, matching the sub boxes you put under `Build it` in the scope (2 to 5, each one small enough for a single session).
- Per milestone: the files to create or change (paths), the existing helpers, hooks and components to reuse (`file:line` where you can), the `AC-N` it satisfies, and the stories it needs.
- A Value sourcing table that names where every displayed or computed value comes from. A value without a named source is a decision, and decisions belong here in the spec, not to the builder.
- Gotchas: anything easy to get wrong (render budget, keyboard rules, focus, a rule from a nested `AGENTS.md`).

Write the brief for a strong engineer who has read `AGENTS.md` but has never seen this feature. Keep it compact: every line is read again at the start of every milestone session.
