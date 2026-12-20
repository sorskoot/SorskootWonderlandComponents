# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`@sorskoot/wonderland-components`: a TypeScript library of reusable components, utilities and shaders for [Wonderland Engine](https://wonderlandengine.com/) (WebXR). It is published to npm and consumed by game projects; it is not an app itself and has no runtime or demo scene here.

## Commands

```powershell
npm run build          # tsc (src -> dist) + tsc -p tsconfig-tools.json (tools -> dist/tools)
npm run build:watch    # tsc --watch for src only
npm test               # build, then node:test over test/**/*.test.mjs
npm run check:package  # build, pack, install the tarball into a temp consumer and check it
npm run format         # prettier over the whole repo
```

Run a single test file (after `npm run build`):

```powershell
node --test test/rng.test.mjs
```

- Tests are plain `.mjs` files that import the **compiled** `dist/` output, so build before running them directly. Engine components are tested without an engine, by calling prototype methods on `Object.create(Component.prototype)` with the needed fields set (see `test/timer-controller.test.mjs`).
- Code that can hang (infinite loops) is tested through `runWithDeadline` in `test/helpers.mjs`, which runs it in a worker thread and terminates it after a deadline. A plain `node:test` timeout cannot interrupt a synchronous loop.
- `scripts/check-package.mjs` verifies what users install: every `exports` target exists in the packed archive with exact casing, the main and `./atomECS` entries import without React, a TypeScript consumer type-checks, the installed `cbor-encode` bin works and the `./react` entry loads. It needs network access to install peer dependencies.
- CI (`.github/workflows/ci.yml`) runs `npm ci`, `npm test` and `npm run check:package` on Node 22 for pull requests and pushes to master.
- There is no `lint` script. `.eslintrc.json` exists, but ESLint and its plugins are not in `devDependencies`.
- Prettier settings: 4-space indent, single quotes, `printWidth` 92, `bracketSpacing: false` (`{Foo}`, not `{ Foo }`), ES5 trailing commas.
- ESLint rules worth following anyway: `curly` is required, no commented-out code, no inferrable type annotations, PascalCase enums.

## Decisions

Architectural decisions are recorded as MADR files in [`docs/decisions/`](docs/decisions/README.md) (see ADR-0001). Before changing public behavior, check the decision log: an accepted ADR describes the intended behavior and must be followed. When a change involves a new choice about public behavior, compatibility or process, add an ADR from `docs/decisions/adr-template.md` and a row to the log in the same change. Never rewrite an accepted ADR; supersede it with a new one.

## Release flow

- `dist/` is **committed**. Rebuild and commit `dist/` together with `src/` changes so the two stay in sync.
- Version bumps are separate commits made with `npm version` (commit message is just the version, e.g. `1.6.2`).
- Pushing a `v*.*.*` tag triggers `.github/workflows/auto-release.yml`, which creates a GitHub release and runs `npm publish` to npm and GitHub Packages. `prepack` runs the build.

## Architecture

- **ESM with NodeNext resolution.** Relative imports in `src/` must use the `.js` extension (`import {X} from './foo.js'`), even though the source files are `.ts`.
- **Package entry points** (see `exports` in `package.json`):
  - `.` → `src/index.ts`: barrel re-exporting every component, util and coroutine. **A new public file must be added to `src/index.ts`**, or it will not be exported.
  - `./atomECS` → `src/AtomECS/index.ts`: a minimal ECS (`AtomEntity`, `AtomComponent`, `AtomSystem`), kept out of the main barrel. The public subpath is lowercase `atomECS`, but the folder is `AtomECS`; keep export targets matching the folder's exact casing.
  - `./react` → `src/ui/index.ts`: React hooks for `@wonderlandengine/react-ui`. React and react-ui are optional peer dependencies, so nothing in the main barrel may import React.
- **Wonderland components** (`src/components/`) extend `Component` from `@wonderlandengine/api`, declare `static TypeName = 'kebab-case-name'`, and use `@property.*` decorators from `@wonderlandengine/api/decorators.js`. `experimentalDecorators` is on in `tsconfig.json`. Abstract bases (`abstract/prefab-base.ts`, `simple-animations/simple-animation-base.ts`) are meant to be subclassed in consuming projects.
- **ServiceLocator** (`src/utils/ServiceLocator.ts`) is the singleton/DI mechanism. `@ServiceLocator.register` wraps a plain class so its constructor registers the instance. `@ServiceLocator.registerComponent` patches a component's `init()` to register instead, and detects components by a static `TypeName`. `@ServiceLocator.inject(Token)` defines a lazy property getter. The wrapped class keeps a reference to the original constructor (an `ORIGINAL_CLASS` symbol) so lookups by either the original or the decorated class resolve to the same entry.
- **Coroutines** (`src/coroutines/`) imitate Unity: generator functions that yield `YieldInstructions` (e.g. `WaitForSeconds`). A `CoroutineManager` has to be ticked manually from a component's `update(dt)`.
- **Globals**: `src/types/globals.d.ts` declares the `TARGET` and `WL_EDITOR` build-time constants injected by the Wonderland bundler. They are types only: at runtime they may not exist, so read them as `typeof WL_EDITOR !== 'undefined' && WL_EDITOR`. Likewise guard `window`/`navigator`/`document` in any code that runs at import time or in constructors, so the main entry still imports in plain Node (`test/import.test.mjs` checks this).
- **`tools/cbor-encode.ts`** is a Node CLI, compiled separately by `tsconfig-tools.json`, that converts a folder of JSON files to CBOR `.bin` files. `bin/cbor-encode` is a hand-written JS shim that imports `dist/tools/cbor-encode.js` and calls its exported `main(argv)`. That compiled file must exist, so build before running it. `cbor2`, which the tool imports, is a runtime dependency for this reason.
- **`shaders/`** ships raw shader files in the npm package. Copying them into a consuming project is still manual (see `TODO`).
