# Architectural decision records

This folder is the decision log for this library. Each significant choice about public
behavior, compatibility, structure or process gets one architectural decision record
(ADR), following [adr.github.io](https://adr.github.io/) and the
[MADR](https://adr.github.io/madr/) format. [ADR-0001](0001-record-architectural-decisions.md)
explains why.

## Adding a decision

1. Copy [`adr-template.md`](adr-template.md) to `NNNN-short-title-with-dashes.md`, using the
   next free number.
2. Fill in the sections. Keep it short: context, the options considered, the choice and its
   consequences. Delete optional sections you do not need.
3. Set `status` to `proposed` while it is under discussion and `accepted` once decided.
4. Add a row to the log below, in the same change as the code it governs where possible.

Accepted records are not rewritten. To change a decision, write a new ADR, and set the old
one's status to `superseded by [ADR-NNNN](NNNN-title.md)`.

## Log

| ADR | Decision | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-record-architectural-decisions.md) | Record architectural decisions as MADR files | accepted | 2026-12-20 |
| [0002](0002-overlapping-fades-reverse-from-current-alpha.md) | An opposite fade cancels the running fade and reverses from the current alpha | accepted | 2026-12-20 |
| [0003](0003-stopping-a-coroutine-runs-its-finally-blocks.md) | `stopCoroutine` calls the generator's `return()` so `finally` blocks run | accepted | 2026-12-20 |
| [0004](0004-keyboard-actions-report-one-state-per-update.md) | Keyboard actions report one state per update, cleared to None after Released | accepted | 2026-12-20 |
