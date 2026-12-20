---
status: accepted
date: 2026-12-20
decision-makers: Sorskoot
---

# An opposite fade cancels the running fade and reverses from the current alpha

## Context and Problem Statement

`FadeToBlack` (`src/components/fade-to-black.ts`) keeps a single promise resolver. When
`fadeToBlack()` and `fadeFromBlack()` overlap, `_startTransition` overwrites the resolver
and jumps the alpha to the new transition's start value. The first caller's promise never
settles, so code awaiting it hangs, and the screen visibly snaps to fully clear or fully
black. The project health review (section 2, "Overlapping fades lose a caller")
reproduced this. What should happen when a fade starts while another is running?

## Decision Drivers

* No promise may be left pending forever.
* No visible jump in alpha.
* A caller awaiting a fade must be able to tell "the fade finished" from "the fade was
  abandoned", because code after `await fadeToBlack()` often assumes the screen is black.
* Common game flows (a level transition interrupted by a pause or a quit) should respond
  immediately, without waiting for the first fade to finish.

## Considered Options

* Cancel the running fade and reverse from the current alpha
* Queue the new fade until the running one finishes
* Keep the current behavior and document it

## Decision Outcome

Chosen option: "Cancel the running fade and reverse from the current alpha", because it
responds immediately without a visible jump, and an explicit cancellation tells the first
caller that its fade did not complete.

The behavior is:

* **Opposite direction while running:** the running fade is cancelled and its promise is
  rejected with a dedicated, exported cancellation error, so callers can recognise it. The
  new fade starts from the current alpha and moves at the same speed, so reversing from
  halfway takes half of `fadeTransitionTime`.
* **Same direction while running:** no restart. The call returns the promise of the fade
  already in progress.
* **No fade running:** unchanged. `fadeToBlack()` starts from alpha 0 and
  `fadeFromBlack()` from alpha 1.
* **Component destroyed with a fade pending:** the pending promise is rejected with the
  same cancellation error.
* The starting alpha is applied to the material immediately rather than on the next update.

### Consequences

* Good, because every promise settles, and an awaited fade resolves only when it actually
  completed.
* Good, because interrupting a fade looks smooth.
* Bad, because callers that awaited a fade which is later reversed now receive a
  rejection. Code that never overlaps fades is unaffected; code that does must catch the
  cancellation error. This is a behavior change to note in the release notes.

### Confirmation

Unit tests with a stubbed material cover: two same-direction calls share one promise; a
reversal rejects the first promise with the cancellation error and continues from the
current alpha; destruction rejects the pending promise; the normal sequential pair
(`fadeToBlack` then `fadeFromBlack`) still resolves both.

## Pros and Cons of the Options

### Cancel and reverse from the current alpha

* Good, because the response is immediate and continuous.
* Good, because the abandoned caller is told explicitly.
* Bad, because it introduces a rejection path callers may need to handle.

### Queue the new fade

* Good, because every fade completes and no promise is rejected.
* Bad, because the screen keeps fading the "wrong" way before responding, which feels
  sluggish, and queues can build up under repeated calls.

### Keep the current behavior

* Good, because nothing changes.
* Bad, because promises stay pending forever and the alpha jumps.

## More Information

* Project health review, section 2 and the "Second patch" delivery step.
