---
status: accepted
date: 2026-12-20
decision-makers: Sorskoot
---

# `stopCoroutine` calls the generator's `return()` so its `finally` blocks run

## Context and Problem Statement

`CoroutineManager.stopCoroutine` (`src/coroutines/CoroutineManager.ts`) only deletes the
coroutine from its map. The generator is abandoned mid-`yield`, so its `finally` blocks
never run. A coroutine that acquires something (an input lock, a pooled object, a playing
sound, a listener) and releases it in `finally` leaks it when stopped. The project health
review (section 2, "Promise rejection can become success") asked to define this. What
should stopping a coroutine do to its generator?

## Decision Drivers

* Cleanup written as `try`/`finally` should run whether a coroutine finishes, throws or
  is stopped, matching how JavaScript generators and `for...of` loops behave.
* Stopping must be predictable: after `stopCoroutine` returns, the coroutine never
  advances again.
* Nested instructions (`yield* waitForSeconds(…)`, `yield* waitForPromise(…)`) should be
  cleaned up too.

## Considered Options

* Call the generator's `return()` when stopping
* Keep removing the coroutine without touching the generator
* Add a separate `onStop` callback to `Coroutine`

## Decision Outcome

Chosen option: "Call the generator's `return()` when stopping", because it is the standard
JavaScript mechanism for this and makes ordinary `try`/`finally` cleanup work without new
API. `return()` also propagates through `yield*` into delegated generators.

The behavior is:

* `stopCoroutine(id)` removes the coroutine, then calls `return()` on its generator once.
  Stopping an unknown or finished id does nothing.
* Cleanup must be synchronous. If a `finally` block yields, the generator is not resumed;
  the rest of that block does not run. This is documented on `stopCoroutine`.
* If a `finally` block throws, the error propagates out of `stopCoroutine`. The coroutine
  is already removed.
* A coroutine that stops itself (or is stopped by code it calls) while it is running is
  removed immediately, and `return()` is called as soon as its current step finishes,
  because a running generator cannot be returned.

### Consequences

* Good, because resources released in `finally` are released on stop.
* Good, because it matches standard generator semantics, so there is nothing new to learn.
* Bad, because stopping can now run user code and can throw, where it previously could not.
  This is a behavior change to note in the release notes.

### Confirmation

Unit tests cover: `finally` runs on stop; `finally` in a `yield*`-delegated generator runs;
a stopped coroutine never advances again; a coroutine that stops itself runs its `finally`
once its step finishes; an error thrown in `finally` propagates from `stopCoroutine` and the
coroutine is still removed.

## Pros and Cons of the Options

### Call `return()`

* Good, because it uses the language's own cleanup mechanism, including through `yield*`.
* Bad, because user code runs inside `stopCoroutine` and may throw.

### Keep removing only

* Good, because stopping can never throw.
* Bad, because `finally` cleanup silently never runs, leaking resources.

### `onStop` callback

* Good, because cleanup is explicit.
* Bad, because it duplicates what `finally` already expresses, and does not reach delegated
  generators.

## More Information

* Project health review, section 2 and the "Second patch" delivery step.
