---
status: accepted
date: 2026-12-20
decision-makers: Sorskoot
---

# Keyboard actions report one state per update, cleared to None after Released

## Context and Problem Statement

`KeyboardController` feeds `InputManager` with a state per action (`KeyType`). The project
health review reproduced that a press, hold, release and two idle updates read
`Triggered, Pressed, Released, Released, Released`: the controller forgot the key after
reporting Released, and `InputManager.recordKey` ignored `None`, so Released stuck
forever. Releasing one of two keys mapped to the same action (`KeyW` and `ArrowUp`) also
released the action, a tap between two updates could be missed, and keys held when the
window lost focus stayed held. Which states should readers see, and for how long?

## Decision Drivers

* Every reader of `InputManager` must see the same, frame-based edges.
* An edge (Triggered, Released) must be visible for exactly one update, so code polling
  once per frame neither misses nor repeats it.
* Keep the existing `KeyEventType` values and the Triggered-then-Pressed sequence.

## Considered Options

* One state per action per update, with a None state after Released
* Event callbacks instead of polled states
* Keep the current states and document them

## Decision Outcome

Chosen option: "One state per action per update, with a None state after Released",
because it fixes the stuck state while keeping the polled API and its values.

* `Triggered` on the first update after the action was pressed, `Pressed` on every
  following update while held, `Released` on the first update after it was let go, then
  `None`.
* An action is held while any of its physical keys is held.
* A press and release that both happen between two updates reads Triggered, then
  Released. Keyboard auto-repeat does not retrigger.
* Losing window focus releases every key. Deactivating `KeyboardController` sets its
  actions to `None` immediately.
* `InputManager.recordKey(key, KeyEventType.None)` now clears a key instead of being
  ignored.

### Consequences

* Good, because edges last exactly one update and Released no longer sticks.
* Good, because multi-key actions and focus loss behave as players expect.
* Bad, because code that relied on Released persisting (for example, polling it less
  often than once per update) now misses it. Note in the release notes.
* Neutral: a release and re-press of the same action within one update still reads as
  Pressed; the controller does not split it into Released and Triggered.

### Confirmation

`test/keyboard-controller.test.mjs` covers the full sequence, a tap between updates,
two keys for one action, auto-repeat, focus loss and deactivation.

## More Information

* Touch input is unchanged and tracks a single pointer; `pointerIndex` is ignored. Per-pointer
  touch records would need a separate decision.
* Project health review, section 2, "Keyboard edges persist".
