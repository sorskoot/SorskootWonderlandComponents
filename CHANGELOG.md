# Changelog

Notable changes to `@sorskoot/wonderland-components`. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Intended behaviors are recorded as
[decision records](docs/decisions/README.md).

## [Unreleased]

### Fixed

- `RNG.getItems` no longer loops forever when the array contains duplicate values, and
  `RNG.getNormal` no longer loops forever on an unseeded instance.
- `TimerController` runs a self-rescheduling callback at most once per update and never
  replays a callback that threw. `CoroutineManager` advances coroutines added during an
  update from the next update.
- The `./atomECS` export resolves on case-sensitive file systems.
- Importing the package no longer requires the `WL_EDITOR` define or browser globals.
- The installed `cbor-encode` command can resolve `cbor2`.
- `FadeToBlack`: overlapping fades no longer leave a promise pending forever or make the
  alpha jump, and the starting alpha is applied immediately (ADR-0002).
- Simple animations apply the final pose before calling the completion callback, and a
  completion callback can restart the animation. Time left over after the start delay, a
  loop or a ping-pong turn now counts toward the next segment instead of being dropped.
  A zero-length frame no longer completes an animation.
- `TweenRotationAnimation` composes its offsets with the object's starting rotation instead
  of replacing it.
- `waitForPromise` throws when the promise rejects with a falsy reason such as `false` or
  `0`, instead of completing.
- `KeyboardController`: Released no longer sticks; actions with several keys stay held while
  any key is down; taps between updates are reported; focus loss releases keys (ADR-0004).
- `ShootBase` keeps shooting after leaving and re-entering XR, and removes its listeners
  when the session ends or the component is destroyed.
- `hapticFeedback` no longer throws for a controller without haptic actuators, and
  `vibrateDevice` no longer throws where `navigator.userActivation` is missing.

### Changed

These change behavior that existing code may depend on:

- **Seeded replays:** `RNG.getItems` draws differently, so seeded sequences that use it
  differ from 1.6.2. `getUniform()` sequences for a given seed are unchanged.
- **RNG state:** a new `RNG` starts from a random seed instead of an all-zero state.
  `RNG.setState` throws for malformed or all-zero states.
- **Timer callbacks:** a callback scheduled during a `TimerController` update first runs on
  the next update. When callbacks throw, the error is rethrown after the update's other
  callbacks ran; several errors are reported together as an `AggregateError`.
- **Fade cancellation:** reversing a running fade rejects its promise with the new exported
  `FadeCancelledError`, and destroying `FadeToBlack` rejects a pending fade the same way.
  A second call in the same direction returns the running fade's promise (ADR-0002).
- **Coroutine stop:** `stopCoroutine` calls the generator's `return()`, so `finally` blocks
  run and errors they throw propagate from `stopCoroutine` (ADR-0003).
- **Animation duration:** `startLerp` throws when `duration` is not greater than 0.
- **Keyboard states:** after Released, an action reads None on the next update.
  `InputManager.recordKey` accepts `None` to clear a key (ADR-0004).
- **`ShootBase.initialized`** is now a deprecated, read-only getter that reports whether a
  session listener is attached. Assigning it throws a `TypeError`.
- `cbor2` moved from devDependencies to dependencies.

### Added

- `FadeCancelledError`.
- `npm test`, `npm run check:package` and a CI workflow.
- Architectural decision records in `docs/decisions`.
