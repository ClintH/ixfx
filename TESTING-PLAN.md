# Test Coverage & Quality — Systematic Review and Implementation Plan

*Baseline measured 2026-10-10 with `vitest run --coverage` (v8 provider, Vitest 4.0.18).*

---

## 1. Baseline

**Suite**: 286 test files, 3,399 tests (3,382 pass / 17 skipped), ~35s runtime with coverage.
Environment: `happy-dom` for everything; pnpm monorepo, 19 packages.

### Per-package coverage — *as originally reported (pre-Phase 0, incomplete)*

| Package | Stmts % | Test files | Notes (worst gaps) |
|---|---|---|---|
| io | 6.6 | 1 | Only 7 of 31 src files even measured; core (serial/ble/codec/buffers) invisible |
| dom | 12.5 | 4 | query, element-sizing, data-display at 0%; forms, data-table, drag-drop, log ≈0–6% |
| ui | n/a | 0 | Entire package invisible to coverage (never imported by any test) |
| debug | 27.1 | 0 | No tests at all |
| events | 60.0 | ~1 | simple-event-emitter branches |
| modulation | 63.8 | 15 | forces.ts (885 LOC) at 3%; easings-named 6% of fns |
| visual | 65.2 | 12 | ycbcr 0%, hsl 59.5%; entire `svg/`, `plot/`, canvas-helper, drawing invisible |
| random | 71.5 | 7 | weighted-index 6%, weighted 20%, time 27%, noise 0% |
| geometry | 73.3 | 43 | point-tracker 0%, grid/cursor 0%, convex-hull 5%, many small utils <15% |
| collections | 77.2 | 34 | number-map 36.5%, map-mutable-events 0%, imap-* invisible |
| rx | 77.3 | 38 | index.ts barrel 45.6%, wrap 0%, graph 0%, to-generator 0%, sinks/dom 5% |
| flow | 77.6 | 23 | event-race 2.7%, update-outdated 5.3%, moving-average 12.5% |
| core | 79.8 | 29 | resolve-fields 0%, url-parameters 3.7%, pull.ts (417 LOC) invisible |
| trackers | 80.4 | 6 | object-tracker 0% |
| iterables | 81.3 | 21 | chain/single, chain/from/event, util/dom at 0% |
| numbers | 88.6 | 23 | scale 50%, iqr 52.8% |
| guards | 91.1 | 8 | — |
| process | 91.3 | 1 | — |
| arrays | 93.3 | 21 | — |

### Per-package coverage — *after Phase 0 (all files measured; committed ratchet baseline)*

`coverage.include` now surfaces every source file. The honest totals, recorded in
`coverage-baseline.json` and enforced by `pnpm run coverage:check`:

| Package | Stmts % | Branch % | Package | Stmts % | Branch % |
|---|---|---|---|---|---|
| **total** | **59.35** | **56.24** | flow | 77.58 | 72.31 |
| io | 2.40 | 0.95 | core | 79.24 | 78.30 |
| ui | 0 | 0 | rx | 77.33 | 70.73 |
| visual | 23.14 | 31.71 | trackers | 80.42 | 73.54 |
| random | 37.41 | 46.18 | iterables | 78.27 | 69.06 |
| dom | 12.51 | 7.46 | numbers | 88.58 | 82.96 |
| debug | 27.14 | 26.53 | guards | 91.08 | 89.71 |
| events | 60.00 | 50.00 | process | 91.26 | 75.38 |
| modulation | 63.76 | 55.33 | arrays | 93.26 | 88.46 |
| geometry | 72.55 | 67.73 | collections | 76.94 | 67.54 |

The original "70.7% stmts" headline was an artefact of invisible files; the real figure is ~59%.

---

## 2. Findings

### Measurement integrity

- **F1 — Coverage under-reports ~72 real-code files.** Vitest 4 only reports files loaded by tests
  unless `coverage.include` is set; `vitest.config.ts` sets only `exclude`. Verified: adding
  `coverage.include: ['packages/*/src/**']` surfaces all files (tested on core: pull.ts, tristate.ts
  appear). Invisible-but-real code includes: all of `io` core, `visual/svg/*`, `visual/plot/*`,
  `visual/canvas-helper|drawing|convolve-2d`, all of `ui`, `collections/map/imap-of*`,
  `core/pull.ts`, `geometry/poisson-disk.ts`, `geometry/rect/clamp.ts`. Consequence: io's "6.6%" is
  computed over 7 files only; true package coverage is far lower and unmeasured.
- **F2 — No CI.** No `.github/workflows`. Nothing runs tests or coverage automatically; `pnpm verify`
  is manual. No thresholds, no ratchet.

### Test soundness (tests that can lie)

- **F3 — `dangerouslyIgnoreUnhandledErrors: true`** in `vitest.config.ts`. Unhandled rejections from
  code-under-test are swallowed; a test can pass while the subject crashed asynchronously.
- **F4 — Flaky test (observed failing in one of two runs)**:
  `packages/arrays/tests/traverse.test.ts` `random-step` asserts steps 1, 2 *and* 3 all appear within
  10 samples with `randomStepsMax: 3`, using `Math.random`. Probabilistic assertion, unseeded. The
  API already accepts `randomSource` (packages/arrays/src/traverse.ts:22) — the test just doesn't use it.
- **F5 — 17 skipped tests** across `iterables` and `rx` (`test.skip(...)`), mostly asserting
  unimplemented behavior, with no tracking link. Dead weight that reports as "skipped" forever.
- **F6 — Real timers everywhere.** ~115 `sleep(...)` calls; several 1000–2000ms (expiring-map,
  per-second, envelope, rate). Slow (suite spends >5s sleeping) and CI-flaky under load. Only 6 test
  files use `vi.useFakeTimers`.
- **F7 — happy-dom monoculture.** Every test runs in `happy-dom`, including pure-logic suites
  (slows startup: ~93s of environment time in the run). DOM APIs like `ResizeObserver`,
  layout, canvas pixels are unimplemented/simplified — DOM tests can silently assert against
  a fake browser (the commented-out `projects` config in vitest.config.ts suggests this was known).

### Hygiene

- **F8 — Stale artifacts/doc drift**: stale coverage report in `tests/coverage/`; dead commented-out
  config in `vitest.config.ts`; empty placeholder `tests/test.ts` files in 7 packages; BUILDING.md
  says `pnpm run coverage` but the script is `test:coverage`; `pnpm verify` runs `typecheck:lib`
  but not `typecheck:test`.
- **F9 — Root `tests/` naming collision**: root `tests/dom|io|visual|...` are manual browser demo
  harnesses (HTML+JS), not unit tests — easy to confuse with `packages/*/tests/`.

---

## 3. Implementation Plan

### Phase 0 — Honest measurement & baselines (DONE 2026-10-10; CI deliberately excluded)

Everything else depends on trustworthy numbers.

1. **`vitest.config.ts`** — DONE:
   - Added `coverage.include: ['packages/*/src/**/*.ts']` (fixes F1).
   - Removed `dangerouslyIgnoreUnhandledErrors` (fixes F3). Nothing surfaced — suite is clean.
   - Reporters `['text', 'json-summary']`; dead commented-out config removed.
2. **Re-measured baseline** — DONE: recorded in `coverage-baseline.json`, enforced by
   `scripts/coverage-ratchet.mjs` (`pnpm run coverage:check` to verify, `pnpm run coverage:update`
   to intentionally raise). Ratchet covers stmts + branch per package and total.
3. **CI workflow** — intentionally NOT implemented (out of scope by request). The ratchet is
   wired and ready: a future CI job only needs to run `pnpm run coverage:check`.
4. **Flaky tests fixed** — DONE, plus two more found during verification:
   - `packages/arrays/tests/traverse.test.ts` `random-step`: now deterministic via injected
     `randomSource` (exact sequence) + a separate invariant-based statistical test.
   - `packages/arrays/tests/utility.test.ts` `random`: was ~15% flaky (bound ~1σ below expected at
     n=100); now exact assertions via injected source + loose bounds (~4-5σ) at n=1000.
   - `packages/flow/tests/wait-for-value.test.ts`: ±10%/±25% wall-clock assertions failed under
     load; rewritten to assert ordering/state (`isUsed`) with wide margins; the pointless 10ms
     reader timer removed (resolved promises need no timer).
   - `packages/rx/tests/ops/chunk.test.ts` array-source case: fixed `sleep(50)` couldn't guarantee
     a timer-paced stream had finished under load; replaced with `vi.waitFor`.
5. **Hygiene sweep** — DONE: stale `tests/coverage/` deleted; BUILDING.md script name fixed and
   demos path documented; 6 empty `tests/test.ts` placeholders deleted; root `tests/` renamed to
   `demos/` (eslint ignores + TODO.md updated); `verify` now runs `typecheck` (lib **and** tests).
6. **Bonus fix**: `packages/ui/src/rx/browser-theme-change.ts` imported `@ixfx/rx/from/observable`
   — a deep path not in `@ixfx/rx`'s exports map. The broken resolution made the file unparseable
   to the coverage provider, which silently excluded it. Found *because* of item 1; import fixed
   to `@ixfx/rx/from`.

### Phase 0b — Pre-existing tooling failures (fixed 2026-10-10)

Two failures documented in the Phase 0 review turned out to be pre-existing on clean HEAD:

1. **`pnpm lint` crashed repo-wide** (`ts/no-for-in-array` needs type information; the rule was
   enabled in the top-level `rules` block with no typed-linting configured, so eslint aborted on
   the first file with a `for-in` loop — `packages/core/src/pathed.ts`). Because lint never
   completed, ~33,000 style violations accumulated invisibly. Fixed by:
   - Enabling typed linting via `typescript: { tsconfigPath: './tsconfig.lib.json' }` scoped to
     `packages/*/src/**` (the only files that tsconfig covers) and `overridesTypeAware` keeping
     only `ts/no-for-in-array` — the one type-aware rule the repo opted into. Type-aware rules
     must never go in the top-level `rules` block: they crash on files outside the typed scope.
   - Removing the malformed `style/generator-star-spacing: { after: false }` override, which
     contradicted every generator in the codebase (`function* name` is the antfu default).
   - Disabling `e18e/prefer-spread-syntax`: its fixer provably produces invalid code on rest args
     (`Object.assign({}, ...a)` → `{......a}`) and misfires on non-Array receivers
     (`Sync.concat(...)` → `[...Sync]`). Both corruptions occurred during a repo-wide `--fix`
     experiment and had to be reverted. Do not re-enable without an upstream fix.
   - Excluding legacy root `src/` (pre-monorepo leftovers, unbuilt; `PlotElement.js` uses
     decorators and does not parse) — pending a decision on deleting them.
   - **State**: `pnpm lint` now runs to completion everywhere (0 fatal errors) and reports
     ~31.7k pre-existing violations + ~1.1k jsdoc warnings. Making it *green* is a deliberate
     migration: run `eslint --fix` per package, gate each with `pnpm typecheck && pnpm test`
     (autofixers have already proven they can corrupt code — see `e18e` note), and expect
     hand-work for the unfixable tail (bare `@ts-expect-error`, unused vars, `==`, tabs).
2. **`pnpm mono:check` failed** — `packages/visual/package.json` (and every other package) was
   missing the monoman-managed `"main"` field. `pnpm run mono:update` applied the canonical
   fields; `mono:check` now passes and is enforced via `verify`.

Also restored during this work: the working tree had a git-invisible in-progress rename
(PascalCase → kebab-case filenames, hidden by case-insensitive macOS + `core.ignorecase`). A
mass `git checkout` had re-cased files back to Pascal, breaking typecheck (TS1261). Disk casing
was reconstructed from import specifiers (all kebab); typecheck and tests are green. Consider
committing the renames (`git add -A`) to make this state visible and safe.

### Phase 1 — Soundness pass on existing tests (DONE 2026-10-10)

Exit criteria met: 0 skipped tests, 0 flaky (10/10 consecutive full-suite runs green),
no unhandled-error suppression, tests-time 14.5s (was 23s).

1. **Skip triage — all 17 skipped tests resolved** (0 remain). Un-skipping exposed *five real
   source bugs* the skips had been hiding:
   - `iterables/chain/merge-flat.ts` lost buffered values whenever sources completed before the
     consumer loop woke ("timing issues" in the skip note was a real bug). Fixed: drain buffer
     after the loop (`QueueMutable.dequeueRemaining()` added).
   - `iterables/chain/combine-latest-to-array|object.ts` hung forever on empty input
     (`Promise.race([])` never settles). Fixed: early return for zero sources.
   - `iterables/chain/utility.ts` `isGenFactoryNoInput` rejected functions, but `GenFactoryNoInput`s
     are generator functions with metadata — `fromFunction` chains always threw. Fixed.
   - `iterables/sync.ts` `repeat(fn, 0)` infinite-looped (decrement-then-compare). Fixed.
   - `iterables/from-event.ts` `throw()` embedded a rejected promise in its result — a guaranteed
     unhandled rejection — and, unlike `return()`, left the listener attached. Fixed.
   Remaining skips were empty-bodied vacuous tests (now implemented: `Sync.repeat`, `Sync.zip`,
   `isGenFactoryNoInput` positive case, controller error path) or passed once un-skipped.
2. **Timer conversion** — deterministic rewrites with fake timers or injected clocks:
   `flow/rate-minimum` (assertions were buried in interval callbacks; now exact),
   `flow/continuously` (old elapsed assertion actually asserted the sleep duration),
   `collections/map/expiring-map` (2s → 6ms), `modulation/rate` (3.4s → 2ms via new `timeSource`
   option on `perSecond`/`perMinute`), `modulation/envelope` (new `timeSource` option on
   `AdsrTimingOpts`; the old test asserted completion within a 20ms real-time window).
   `envelope` keeps one real-timer smoke test for the default wall-clock path.
3. **Determinism audit** — remaining statistical assertions widened to ~±4σ with stated N
   (`random.test.ts chance`: ±3% window at σ≈1.6% was ~10-15% flaky per run; `arrays/utility`).
   `Math.random` uses elsewhere are benign (injected producers, range checks).
4. **Assertion strength** — strengthened value-bearing assertions (tree lookups, envelope/rate
   exact values). Left `toBeTruthy()` on boolean predicates alone (equal strength, churn not
   justified). Discovered en route: `tree-pathed.test.ts` passed `isEqualValueDefault` in the
   wrong argument position (`maxDepth`) and only worked by accident — noted for the Phase 2
   tree coverage work.

**Exit criteria**: `vitest run` deterministic 20/20 runs locally and in CI; no skipped tests; no
unhandled-error suppression; suite ≤ 15s.

### Phase 2 — Coverage by ROI (the bulk; ~3–5 weeks part-time)

Ordered by (logic value ÷ test difficulty). Write tests in the existing house style: top-level
`test()`/`describe`, `.js`-suffixed relative imports, golden-value + property assertions.

#### Tier A — Pure logic, no DOM/hardware (highest ROI)

| Area | Files to test | Suggested tests | Strategy |
|---|---|---|---|
| io protocol core | `codec.ts`, `string-receive-buffer.ts`, `string-write-buffer.ts`, `generic-state-transitions.ts`, `frame-processor.ts`, `json-device.ts`, `reconnecting-web-socket.ts` | `packages/io/tests/{codec,receive-buffer,write-buffer,state-transitions,json-device,reconnecting-ws}.test.ts` | UTF-8 roundtrips incl. multi-byte chars split across chunk boundaries; EOL handling; state machine contract (all transitions + illegal-transition errors); JSON device + reconnecting-WS against a **fake transport** (Web APIs are interface-shaped — stub `WebSocket` on `globalThis`; drive open/message/close/error). This alone moves io from ~7% to ~40%+. |
| io midi mapping | `midi/notes.ts` (79%), `midi/control.ts`, `midi/midi-fns.ts` | extend `packages/io/tests/midi.test.ts` | note-name↔number tables, control-change normalization — golden values |
| modulation physics | `forces.ts` (885 LOC, 3%) | `packages/modulation/tests/forces.test.ts` | golden values for `attractionForce`, `velocityForce`, `accelerationForce`, `magnitudeForce`, drag/dampen: integrate N steps, compare against hand-computed trajectories within epsilon; properties: dampening reduces speed, attraction preserves symmetry |
| core | `pull.ts` (417 LOC), `resolve-fields.ts`, `url-parameters.ts`, `tristate.ts`, `records/merge.ts`, `util/zip.ts`, `promise-from-event.ts` | `packages/core/tests/{pull,resolve-fields,url-parameters,...}.test.ts` | pull combinators: order, backpressure, early-exit; resolve-fields: nested/async/circular cases; url-parameters: parse/serialize roundtrip |
| collections | `map/imap-of*.ts` (invisible), `number-map.ts` (36%), `map-mutable-events.ts` (0%), `map-of-multi-impl.ts`, expiring-map branches | `packages/collections/tests/map/imap-of*.test.ts`, `number-map.test.ts` | immutable-map CRUD + **immutability guarantee** (originals unchanged); event ordering for mutable-events; branch completion on expiring policies |
| rx | `wrap.ts`, `to-generator.ts`, `graph.ts`, `reactives/debounce.ts`, `sinks/dom.ts`, `ops/tap.ts`, `index.ts` barrel paths (min/max/sum/average/tally/rank/pipe/singleFromArray), `object-proxy.ts` branches, `sync-to-array` branches | `packages/rx/tests/{wrap,to-generator,graph,...}.test.ts` | drive with `Rx.fromArray` + collect via `toArray`/test sinks; debounce with fake timers; sinks/dom against happy-dom elements |
| geometry | `poisson-disk.ts`, `point/convex-hull.ts`, `point/point-tracker.ts`, `grid/cursor.ts`, `rect/clamp.ts`, `rect/distance|nearest|normalise`, `line/rotate|angles|join-points-to-lines`, `triangle/kinds|inner-circle|outer-circle` | per-module `packages/geometry/tests/...` | poisson-disk: property test — all pairs ≥ min-distance, all points in bounds; convex-hull: known polygons + collinear/degenerate inputs; point-tracker: velocity/heading golden values; cursor: deterministic moves with seeded rng |
| random | `weighted-index.ts`, `weighted.ts`, `weighted-integer.ts`, `time.ts`, `noise.ts`, `gaussian.ts` branches, `float-source.ts` | `packages/random/tests/weighted-*.test.ts` | seeded sources; distribution tests: N=10k draws, assert frequencies within loose chi-square-ish tolerance; time/noise: determinism + range |
| visual colour math | `colour/ycbcr.ts` (0%), `hsl.ts` (59%), `oklch.ts`, `srgb.ts`, `css-colours.ts`, `interpolate.ts` | `packages/visual/tests/colour-{ycbcr,hsl-roundtrip,...}.test.ts` | golden conversion values (well-known sRGB↔HSL/YCbCr pairs); **roundtrip property** `from(to(x)) ≈ x` within tolerance across a sampled grid; CSS named/`#hex`/`rgb()` parsing table |
| misc pure | `events/simple-event-emitter.ts` branches; `flow/event-race.ts`, `flow/update-outdated.ts`, `flow/moving-average.ts`; `debug/logger.ts` + `fps-counter.ts` (injectable sink / fake timers); `trackers/object-tracker.ts`; `iterables/chain/single.ts`, `chain/from/event.ts`; `numbers/scale.ts`, `iqr.ts` | respective `tests/` | straightforward behavioural tests |

**Tier A target**: overall ≥ 80% stmts / ≥ 72% branch with all files visible.

#### Tier B — DOM logic, testable in happy-dom

- `dom`: `query.ts`, `forms.ts`, `data-table.ts`, `data-display.ts`, `css-variables.ts`,
  `tabbed-panel.ts`, `drag-drop.ts` (synthetic PointerEvents), `log.ts`, `inline-console.ts`,
  `shadow-dom.ts`, `error-handler.ts`, `utility.ts`, `internal/debounce.ts`.
  Strategy: build small DOM fixtures with `document.createElement`, assert DOM output (attributes,
  text, classes) rather than internals. For `element-sizing.ts`/`canvas-sizing`, stub
  `getBoundingClientRect`/`ResizeObserver` — and **flag any test that only passes because happy-dom
  returns zeros** as low-value.
- `ui/rx`: `browser-resize.ts` (mock `ResizeObserver`), `browser-theme-change.ts` (mock
  `matchMedia`), `dom-source.ts`, `dom.ts`, `colour.ts`.
- `io/device-motion.ts`: dispatch synthetic `devicemotion` events.
- `visual/svg/*` (apply, bounds, create, elements, geometry, path, markers, stroke): happy-dom
  supports `createElementNS` + attribute assertions — the whole svg subpackage (~13 files,
  currently invisible) is Tier-B testable.

**Tier B target**: dom ≥ 60%, ui measured and ≥ 50%, visual ≥ 75%.

#### Tier C — Browser/hardware-bound: don't chase stmts %; add contract tests & waivers

- Serial/BLE transports (`serial.ts`, `ble-device.ts`, `espruino-*.ts`, `nordic-ble-device.ts`),
  `camera.ts`, `video-file.ts`, `midi/manager.ts` hardware paths, canvas pixel ops
  (`convolve-2d.ts`, `image-data-grid.ts`), `audio/*` (needs real `AudioContext`).
- Where a seam exists, add **fake-device contract tests** (fake `SerialPort`/`MIDIAccess` objects
  implementing the minimal Web-IDL surface; the existing manual harnesses in root `tests/io` show
  the protocols).
- Where not feasible, mark as accepted-waiver: add `coverage.exclude` entries **with a comment
  naming the reason**, so coverage stays honest rather than inflated by untestable lines.
- Keep manual harnesses (renamed `demos/` per Phase 0) as the executable documentation for these.

### Phase 2 — Tier A coverage (partial; io deferred by request; 2026-10-11)

Done in this pass (overall coverage 59.55% → **60.96% stmts / 57.97% branch**):

1. **modulation/forces.ts: 3% → 91.6% stmts / 79.6% branch.** Golden-value tests for all
   20 exported functions. Found and fixed a real bug en route: `computeAttractionForce`
   normalised the delta vector before measuring distance, so the distance was always 1 and
   `distanceRange` never had an effect — it now clamps the real distance per its docs.
2. **core**: `resolve-fields` (0→covered), `url-parameters` (3.7%→), `tristate` (0→),
   `util/zip` (7.7%→), `promise-from-event` (12.5%→), `text-edit-distance` (0→),
   `text-tokenise` (20%→), `default-keyer`, `platform`, `is-integer` (42%→), `round`.
   - Real bug: `tristate.comparer('no','maybe')` returned -1 instead of 1 — the ordering was
     asymmetric (fell through to the final `return -1`). Fixed.
   - Note: `core/src/pull.ts` is 417 lines of entirely commented-out code — nothing to test;
     candidate for deletion.
   - `promiseFromEvent` resolves with the raw Event object (documented by test), not the payload.
3. **collections**: `ofSimple` immutable map (was invisible) with immutability guarantees,
   `NumberMap` (36.5%→~full), `MapWithEvents` (0%→full).
   - Real bug: `MapWithEvents.set` fired `key-added`/`key-updated` **inverted** (the
     `has()` check result was used backwards). Fixed.
4. **Quick win — vitest `projects` split** (wall clock 27s → ~14.5s): pure-logic suites run in
   `node`, only DOM-needing suites (`packages/dom`, `core/platform`, `rx/from/event`) run
   `happy-dom`. Two vitest 4 gotchas cost real debugging time, documented here for posterity:
   - With `projects`, workspace packages **externalise and resolve to `dist/`** — the root
     `resolve.conditions: ['dev']` is not honoured, and coverage for those packages silently
     drops to 0% (io/debug/events appeared untested). Fixed by aliasing `@ixfx/*` to
     `packages/*/src` **directories** (directory, not `index.ts`, so subpath imports like
     `@ixfx/core/maps` keep working).
   - `resolve` is a project-level *Vite* option: it must sit next to `test`, not inside it.
   - If a test needs a DOM, add it to the `dom` project's include list.

**Bugs found by tests this phase: 3 fixed** (attraction distance, tristate comparer,
MapWithEvents events) + 1 documented behaviour (promiseFromEvent).

### Phase 2 / M3 — rx, geometry, random, colour (done 2026-10-11)

Overall coverage 60.96% → **63.13% stmts / 59.59% branch** (baseline locked). Suite: 3,519 tests,
~13s wall, 5/5 deterministic runs.

- **geometry 72.6 → 78.6% stmts**: `poisson-disk` (0→covered), `convexHull`, `PointTracker`
  (deterministic via fake timers), `GridSelection`, `grid/to-array` + `rows`, rect utils
  (`distanceFromExterior`, `nearest`, `dividerByLargestDimension`, `lengths`, `applyFields`).
- **rx 77.3 → 80.8%**: `wrap` chains (math ops, field, tapStream, onValue), `to-generator`,
  `graph.prepare`, `ops/tap`, `reactives/debounce` (fake timers).
- **random**: `weightedIndex`/`weighted`/`weightedInteger` (seeded boundary tests), `time`,
  `gaussian`, `noise2d` (seeded simplex — determinism + range), `util/clamp`.
- **visual colour**: `ycbcr` (0→85%), srgb/hsl conversions (golden values + round-trips),
  css-colour name resolution.

**Five more real bugs found and fixed:**
1. `geometry/poisson-disk` was broken end-to-end (0% coverage = never ran): stored float points
   as grid *cells* (crashed), ignored the rect offset when indexing cells, removed growth points
   from the frontier without re-adding them (distribution collapsed to ≤1 point), and returned the
   sparse grid (with `undefined` holes) instead of the points. Now works per Bridson's algorithm;
   added a guard for degenerate radius (`size < 1` → "Invalid array length").
2. `geometry/rect/distance` `distanceFromExterior`: right/bottom edge distance added the rect
   size instead of subtracting (`pt.x - rect.x + width`), producing wildly wrong distances.
3. `geometry/rect/normalise-by-rect` `dividerByLargestDimension`: Point3d branch normalised
   `z` with the *x* value (copy-paste bug).
4. `rx/ops/tap` `tapProcess` referenced `Process.flow` without importing it — always threw
   `ReferenceError`. Also `rx/to-generator` dropped values emitted between consumer pulls
   (promise-chain race); rewritten with a queue.
5. `visual/colour/ycbcr` `fromSrgTo8bit`: pure red produced `cr = 255.5`, above the 8-bit range
   the guard enforces — converting `rgb(255,0,0)` threw. Matrix output is now rounded and clamped.

**Known quirks documented rather than changed**: `promiseFromEvent` resolves with the raw Event;
`resolveCss` passes unknown colour names through unchanged (fallback ignored); `ycbcr.fromHexString`
ignores its `scalar` option; `contrib/simplex` is vendored code exercised only via `noise2d`
(candidate for a documented coverage waiver).

### Phase 3 — Keep it meaningful (ongoing)

1. **Mutation-testing spot checks** (StrykerJS, opt-in script, run per release on 2–3 packages,
   e.g. `numbers`, `geometry/rect+point`, `collections/map`). Coverage % says code ran; mutation
   score says assertions would notice breakage. Use results to delete/rewrite weak tests — this is
   the "meaningful" guarantee, not more snapshots.
2. **Branch coverage is the gate**, not stmts: thresholds use `branches` (currently 64.9%; the
   weakest metric and the best proxy for real assertion coverage).
3. **House rules** (add to BUILDING.md):
   - new tests must pass a seeded-rng / fake-timer determinism check if they touch time or randomness;
   - no `.skip` without an issue link; no `toBeTruthy` on deterministic values;
   - every PR must not lower the ratchet;
   - a bug fix ships with the regression test that failed first.
4. **Optional later**: Playwright smoke suite for the highest-value browser-only paths (camera,
   midi, canvas) instead of Tier-C unit attempts; split vitest `projects` (node for pure packages →
   faster, happy-dom only where needed) — the config for this was already sketched and commented
   out; resurrect it once Tier A lands.

---

## 4. Milestones & sequencing

| Milestone | Scope | Exit criteria |
|---|---|---|
| M0 (Phase 0) | config, ratchet, flaky fixes, hygiene | **DONE** — full-file coverage visible; ratchet enforced; deterministic suite |
| M1 (Phase 1) | determinism, timers, skip triage | **DONE** — 0 skipped, 0 flaky (10/10 runs), tests 14.5s |
| M2 (Phase 2, Tier A: io core + modulation/forces + core + collections) | io **deferred**; forces, core, collections done | forces 91.6% stmts; core +collections gaps closed; overall 60.96% / 57.97% |
| M3 (Tier A: rx + geometry + random + colour) | **done 2026-10-11** | geometry 78.6/72.5, rx 80.8/72.1, random 59.2/63.3 (simplex vendored code mostly unexercised); overall 63.13% / 59.59% |
| M4 (Tier B + waivers) | dom, ui, visual svg | dom ≥ 60%, ui ≥ 50%, visual ≥ 75%; waiver list documented |
| Ongoing (Phase 3) | ratchet bumps, mutation spot checks | branch coverage never regresses; weak tests culled |

**Suggested first PR**: ~~Phase 0~~ **done**. Next: Phase 1 soundness pass (determinism audit
beyond the two fixed tests, fake-timer conversion, skip triage) — small, mechanical, and it
hardens the baseline the ratchet now protects.
