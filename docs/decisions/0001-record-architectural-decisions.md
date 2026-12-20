---
status: accepted
date: 2026-12-20
decision-makers: Sorskoot
---

# Record architectural decisions as MADR files in `docs/decisions`

## Context and Problem Statement

The project health review (December 2026) lists several fixes where the right behavior is a
choice rather than a bug fix: how overlapping fades behave, what stopping a coroutine does,
whether seeded replay sequences may change, and so on. These choices change what consumers
of the package observe. Until now they lived only in commit messages and conversations,
so nobody could later see why a behavior is the way it is, or tell a deliberate behavior
from an accident.

## Decision Drivers

* Consumers need to know which behaviors are intended and stable.
* Future contributors, human or AI, need the reasoning next to the code, not in a chat log.
* The process must be light enough for a one-maintainer library.

## Considered Options

* Architectural decision records in the repository, using MADR
* Notes in commit messages and pull request descriptions only
* A wiki or external document

## Decision Outcome

Chosen option: "Architectural decision records in the repository, using MADR", because the
records are versioned with the code they describe, reviewed in the same pull request, and
readable without any tooling.

We follow the terminology of [adr.github.io](https://adr.github.io/): an *architectural
decision* (AD) is a justified design choice that addresses a significant requirement; an
*architectural decision record* (ADR) documents one such decision; the set of ADRs is the
*decision log*.

* Records live in `docs/decisions/` as `NNNN-short-title.md`, numbered in order.
* They use the [MADR](https://adr.github.io/madr/) template in
  [`adr-template.md`](adr-template.md).
* [`README.md`](README.md) holds the decision log.
* An accepted record is not rewritten. A changed decision gets a new ADR that supersedes
  the old one.

### Consequences

* Good, because intended behavior and its reasoning are discoverable next to the code.
* Good, because a behavior change in a pull request comes with its ADR for review.
* Bad, because it is one more file to write for each significant decision.

### Confirmation

Pull requests that change public behavior link to the ADR that justifies it, or add one.
`CLAUDE.md` tells AI assistants to check and extend the log.

## More Information

* [adr.github.io](https://adr.github.io/): definitions, templates and tooling.
* [MADR](https://adr.github.io/madr/): the template format used here.
