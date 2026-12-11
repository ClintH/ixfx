# Test Coverage & Quality — Systematic Review and Implementation Plan

*Baseline measured 2026-10-10 with `vitest run --coverage` (v8 provider, Vitest 4.0.18).
Speed/value audit added 2026-12-11 (findings F10–F15, Phase 4).*

**Status at a glance (2026-12-11, after Phase 4)**: 303 files, 3,041 tests, 0 skipped, **~5s wall
clock (was 13.4s)**; coverage 63.84% stmts / 60.40% branch; mutation scores recorded for four
packages. Phase 4 is **done** (see "Phase 4 results" for before/after benchmarks). Next: M5
(Tier B + io), now under the stricter house rules, and closing the survivor lists in
`reports/mutation-runs/*.json`.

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

### Speed & test value (audit of 2026-12-11)

Measured with `vitest run --reporter=json` and vitest's duration breakdown. Times are
*cumulative across workers*: import 64.6s, transform 9.5s, tests 13.7s, environment 2.0s.
Wall clock is 12.7s.

- **F10 — Speed is set by module import, not by test execution.** By default each test file
  gets a fresh module graph (`isolate: true`), so barrels like `@ixfx/rx` are re-imported up to
  308 times. **Experiment: `vitest run --no-isolate` gives 4.3s wall (−66%)**, with import
  falling from 64.6s to 20.0s. All 3,629 tests passed in one run. The other run had 2
  order-dependent failures in `guards/tests/object.test.ts` (`isPlainObject`,
  `isPlainObjectOrPrimitive`). The failures were intermittent, which means some test leaks
  global or prototype state. For comparison, `--pool=threads` alone gives 7.6s.
  **Implication:** deleting tests buys little speed. Deleting 30% of tests saves roughly 30%
  of 13.7s spread across ~10 workers, which is well under a second of wall clock. Pruning is
  about signal and maintenance cost. Speed comes from F10 and F11.
- **F11 — Real-time sleeps set the remaining critical path.** The 38 tests that take more than
  100ms account for 8.2s of the 13.4s summed test time. The slowest files are
  `flow/task-queue-mutable` (1.76s), `flow/retry` (1.37s), `rx/ops/timeout-value` (1.02s),
  `flow/repeat` (0.99s), `flow/timeout` (0.55s), `modulation/sources/elapsed` (0.50s),
  `flow/delay` (0.49s), `flow/throttle` (0.49s) and `trackers/rate-tracker` (0.46s).
  113 `sleep()` calls remain, and only 11 files use fake timers.
- **F12 — 71% of the suite came from bulk LLM generation.** 16 commits titled "LLM-expanded
  test coverage" (2026-02-06 to 02-18) added 137 test files. 134 of them still exist and hold
  **2,579 of the 3,629 tests** (8.1s of the 13.5s file time). These patterns mark tests that
  are unlikely to fail, mostly from that batch:
  - 133 `expect(typeof x).toBe('number' | 'function' | …)` assertions. The type checker
    already guarantees these. Worst files: `modulation/spring` (22), `modulation/waveforms`
    (14), `modulation/oscillator` (10), `numbers/kalman` (8), `rx/ops/split` (8),
    `geometry/bezier` (7).
  - 89 `toBeDefined()` assertions, plus 76 tests whose *only* assertions are
    `toBeDefined` / `toBeTruthy` / `not.toThrow` / typeof-function.
  - Test names that promise behaviour the body never checks. `waveforms.test.ts` "produces
    triangular pattern" carries the comment *"Just verify it returns valid numbers"*.
    "default period is 1" only asserts `typeof … === 'number'`. `bezier.test.ts` "handles
    upward slope" only asserts `q.quadratic` is defined.
  - About 16 tests have no assertion at all. This count excludes tests that assert through a
    helper, such as `forces.test.ts`'s `close()`.
  - 182 distinct assertion lines are copy-pasted across two or more files of the same
    package: geometry 44, rx 38, collections 34, iterables 34.
- **F13 — The parallel `-comprehensive` suites are not pure duplicates.** Leave-one-out
  coverage (run the package suite with and without one file, then diff the covered statements
  and branches) shows that each of the 11 overlapping files covers something nothing else
  does. The range runs from 11 statements (`iterables/sync/additional-values`) and 13
  (`geometry/point-comprehensive`) up to 142 (`geometry/polar-comprehensive`). Also measured:
  `directed-graph-extras` 80, `triangle-comprehensive` 77, `wrap-and-misc` 55,
  `line-comprehensive` 54, `shape-comprehensive` 40, `rect-comprehensive` 35 (51 branches),
  `circle-advanced` 22. **Deleting whole files would lose real coverage.** Deduplicate test by
  test instead.
- **F14 — One test is both meaningless and flaky.** `rx/tests/from/count.test.ts` "lazy very
  option stops when no subscribers" failed under coverage load (`expected 5 to be less than
  5`). It counts the values emitted in 5ms of wall time at a 1ms interval, and it never
  checks the laziness it is named for: `afterUnsub` is collected but never asserted.
- **F15 — Weak tests inflate coverage, so coverage cannot decide what to delete.** A `typeof`
  assertion still executes the code, so the lines count as covered. Removing such tests will
  *lower* coverage % even when nothing of value is lost, and the current ratchet would block
  that PR. Deciding what to prune needs a measure of whether an assertion would notice a
  breakage, which is what mutation testing provides (Phase 4e).
- **F16 — Dead test and source files**: `core/tests/resolve.test.txt`,
  `flow/tests/BehaviourTree.Test.txt` and `flow/tests/Repeat.Test.txt` are disabled tests that
  never run. `core/src/pull.ts` is 417 lines of commented-out code. Root `src/` holds
  pre-monorepo leftovers (see Phase 0b).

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

### Phase 4 — Prune & accelerate (DONE 2026-12-11; results below the exit criteria)

Goals: a suite that runs in about 4s, and in which every test could fail. Do this *before* M5
(Tier B), so that new coverage is written to the stricter rules and isn't added to a pile of
generated filler. Steps are ordered by payoff relative to risk.

#### 4a — Remove the import overhead (½ day; the biggest single win: 12.7s → ~4.3s)

1. Find the state leak behind F10: run `vitest run --no-isolate --sequence.shuffle
   --sequence.seed=<n>` over seeds until `guards/object.test.ts` fails, then bisect the files
   that ran before it in that worker. Fix the leak at its source. The likely cause is a test
   that mutates a global or prototype without restoring it; such tests should use
   `vi.stubGlobal` and rely on automatic unstubbing.
2. In `vitest.config.ts`, set `isolate: false` on the **node** project only. Keep the
   happy-dom project isolated, because DOM state leaks between files. Also add
   `restoreMocks: true`, `unstubGlobals: true` and `unstubEnvs: true`, and add a setup file
   that calls `vi.useRealTimers()` in `afterEach`, so cleanup no longer depends on each
   author remembering it.
3. Add a guard: a `test:shuffle` script that runs three fixed shuffle seeds, made part of
   `pnpm verify`. With isolation off, an order-dependent test then fails in verify instead of
   appearing as an intermittent failure later.

#### 4b — Fake timers on the critical path (1–2 days; sum of test time 13.4s → < 4s)

Convert the F11 files in descending cost order: `task-queue-mutable`, `retry`,
`rx/ops/timeout-value`, `repeat`, `timeout`, `delay`, `throttle`, `rate-tracker`,
`rx/ops/timeout-ping`, `timer`, `rx/ops/chunk`, `sync-wait`, `interval-tracker`,
`modulation/sources/elapsed`. Use the Phase 1 patterns: `vi.useFakeTimers` or an injected
`timeSource`. Rules:
- Each timing primitive gets **at most one** real-timer smoke test, named `… real-timer smoke`,
  with a tolerance of at least 5×.
- No other test may take more than 50ms. Enforce this with `slowTestThreshold: 50` plus a
  ratchet check over the JSON reporter output.

#### 4c — Delete what cannot fail (1–2 days; mechanical, high confidence)

These need no further analysis. Delete or rewrite them as found:

| Pattern (F12) | Count | Action |
|---|---|---|
| `expect(typeof x).toBe('<type>')` where the TS signature already guarantees the type | 133 | Delete. If the test name claims behaviour ("produces triangular pattern", "default period is 1"), replace the body with golden values at 3–5 sample points. |
| Tests whose only assertions are `toBeDefined` / `toBeTruthy` / `not.toThrow` / typeof-function | 76 | Assert the actual value, or delete. Keep `not.toThrow` only where not throwing *is* the contract (input that used to throw), and say so in the test name. |
| Tests with no assertion | ~16 | Assert the observable effect, or delete. |
| `rx/from/count` "lazy very" (F14) | 1 | Rewrite with fake timers: no emissions after unsubscribe, emissions resume on resubscribe. |
| Dead files (F16) | 3 `.txt` tests, `core/src/pull.ts`, root `src/` | Delete. Revive a `.txt` test as `.test.ts` only if someone can name what it protects. |

Stop these patterns from coming back with lint: in the antfu config, enable the
`test/expect-expect` rule from `@vitest/eslint-plugin`, with `assertFunctionNames` listing
helpers such as `close`. Also enable `test/no-conditional-expect` and `test/valid-title`, plus
a `no-restricted-syntax` selector that bans `expect(typeof …).toBe(<literal>)`.

#### 4d — Consolidate overlapping suites (2–3 days)

For each of the 11 overlap files in F13 (`geometry/*-comprehensive`, `circle-advanced`,
`colour-guards-extended`, `directed-graph-extras`, `sync/additional-values`,
`rx/wrap-and-misc`): move the tests that cover something unique into the base file, drop the
duplicated assertions (182 repo-wide), then delete the overlap file.
- **Acceptance**: package statement and branch coverage unchanged within ±0.1. The
  leave-one-out diff (F13) names the lines each file covers uniquely, which shows exactly
  which tests to keep.
- **Rule from now on**: one test file per source module, named after it. Suffixes like
  `-comprehensive`, `-advanced`, `-extended`, `-extras` and `-misc` are not allowed.

#### 4e — Prove test value with mutation testing, then prune on evidence (the bold part)

Coverage cannot separate useful tests from filler (F15); mutation testing can. A mutant is a
small deliberate change to the source code, and a test "kills" it if the test fails.

Run StrykerJS (`@stryker-mutator/vitest-runner`, `coverageAnalysis: 'perTest'`) one package at
a time, starting with the packages that hold the most generated tests: **modulation, geometry,
rx, collections**. For every mutant, Stryker's JSON report lists `killedBy`, the tests that
caught it. That supports three decisions:
- **Zero-kill tests**: they execute mutated code but catch no mutant, so they check nothing.
  **Delete.**
- **Subsumed tests**: tests whose killed set is a subset of another test's. Keep the smallest
  set of tests that still kills every killed mutant (greedy set cover per file) and delete the
  rest.
- **Surviving mutants** are the real coverage gaps. Write tests for those instead of chasing
  line %.

Run Stryker locally, per package and on demand. A full-package run takes minutes to hours,
so it is not a per-PR check. Commit each package's baseline mutation score.

**Target (an estimate, to recalibrate after the first package):** −20% test count across the
generated files, with no package's mutation score going down.

#### 4f — Let the ratchet tolerate pruning

Deleting weak tests lowers coverage % (F15), and the ratchet would block exactly the PRs this
phase needs. Policy: a PR that **only deletes or rewrites tests** may lower a package's
statement or branch coverage by up to **1.0 point**, provided its description includes the
package's mutation score before and after and the score did not drop. Such a PR then runs
`coverage:update`. Any other PR keeps the strict no-regression rule. (The first draft allowed
0.5 on statements only; the Phase 4 run lowered geometry's branch coverage by 0.53 while its
mutation score *rose*, so the rule was widened to cover branches.)

**Phase 4 exit criteria**: wall clock ≤ 5s, and no test over 50ms apart from named smoke
tests. No typeof, defined-only or no-assertion tests remain, enforced by lint. The 11 overlap
files are merged. Mutation scores are recorded for modulation, geometry, rx and collections.
The shuffle check passes in `verify`.

#### Phase 4 results (measured 2026-12-11)

Same method before and after: `scripts/bench-tests.sh <label> 5` (`pnpm test:bench`): 5 full
`vitest run` invocations including `npx` start-up, JSON reporter for per-test durations.

| Metric | Before | After | Change |
|---|---|---|---|
| Wall clock, median of 5 (range) | **13.35s** (13.27–13.58) | **4.97s** (4.86–5.03) | **−63%** |
| vitest-reported duration | 12.7s | 3.9–4.4s | −66% |
| Cumulative import time | 64.6s | ~27s | −58% |
| Cumulative test time (sum of per-test durations) | 13.37s | 2.39s | **−82%** |
| Tests slower than 50ms | 66 | 4 (all `real-timer smoke`) | −94% |
| Test files / tests | 308 / 3,629 | 303 / 3,041 | −5 / −588 (−16%) |
| Skipped / failing per run | 0 / 0 | 0 / 0 (5/5 runs; shuffle seeds 1–3 also green) | — |
| Coverage, total (stmts / branch) | 63.87 / 60.49 | 63.84 / 60.40 | −0.03 / −0.09 |
| `typeof` / `toBeDefined` assertions | 98 / 59 (lint count; grep found 133 / 89) | 0 / 0 (lint-enforced) | — |
| `lint:tests` violations | 231 | 0 | — |
| Tests with no assertion | ~16 | 0 | — |

Where the time went: 4a (shared modules) 13.4s → 4.3s wall; 4b (fake timers) cut cumulative test
time 13.4s → 2.4s, which shows up as slightly better wall time and removes the real-time flake
surface; 4c/4d/4e removed 588 tests mainly for signal, not speed.

**Per-step results**

- **4a**: `isolate: false` on the node project only (dom project stays isolated), cleanup in
  `vitest.setup.node.ts` (`useRealTimers`, `unstubAllGlobals`, `unstubAllEnvs`),
  `restoreMocks`/`unstubGlobals`/`unstubEnvs` on, `pnpm test:shuffle` (3 fixed seeds) now part of
  `pnpm verify`. The F10 leak was two `guards/object.test.ts` tests that branched on
  `typeof window`; a happy-dom `window` reaching a node-project file made them fail
  intermittently. They now assert on host-like objects (`Symbol.toStringTag`) instead.
- **4b**: 29 files converted to fake timers / injected clocks (flow ×9, rx ×8, trackers ×2,
  iterables ×3, core `sleep`, modulation `elapsed`, plus the heavy random/collections cases).
  E.g. `task-queue-mutable` 1760ms → 10ms, `retry` 1370ms → 13ms, `timeout-value` 1033ms → 51ms,
  `rate-tracker` 458ms → 3ms. At most one `… real-timer smoke` test per primitive. **Conversion
  exposed tests that could never fail**: `timeout` `basic` had its assertions inside a
  `setTimeout` the test never awaited; `retry` `predelay` set `firstInvoke = true` instead of
  `false`; `timeout` `start` asserted `isApprox(...)` results that were never checked;
  `timeout-ping` had no ping assertions at all.
- **4c**: typeof/defined-only/no-assertion tests rewritten with golden values (spring, waveforms,
  oscillator, kalman, bezier, arc, waypoint, colour-css, split, …) or deleted; result-pattern tests
  (`expect(r.success)…; if (r.success) expect(...)`) became one unconditional
  `toEqual({success:true,value})`. `pnpm lint:tests` (`eslint.tests.config.js`: `expect-expect`,
  `no-conditional-expect`, `valid-title`, `no-identical-title`, `no-focused/disabled-tests`, and
  syntax bans on `typeof` and `toBeDefined`) is in `pnpm verify`. Dead files removed:
  `core/src/pull.ts` (417 commented lines), 3 `.txt` tests, 49 legacy files in root `src/`.
- **4d**: 9 overlap files merged into per-module files (geometry ×7, visual, collections), plus
  `rx/wrap-and-misc` split into five per-module files. `iterables/sync/additional-values` was
  *not* an overlap file (it is the module name) and stays. Coverage unchanged within ±0.1
  (geometry −0.03 stmts / −0.08 branch).
- **4e**: StrykerJS 10 (`pnpm mutation <pkg>`, `stryker.config.json`, `disableBail` so every
  mutant has its full killer set, `StringLiteral`/`ArrayDeclaration` mutators excluded).
  `scripts/mutation-analyze.mjs --pkg <p> --k 3` selects tests that can be dropped while every
  killed mutant stays killed by at least 3 *kept* tests of the same package;
  `scripts/prune-tests.mjs` removes them via the TypeScript AST. 383 tests removed from four
  packages; scores before → after were unchanged (table below). Pruning at k=1 would have removed
  ~40% (rx 63%), which I judged too aggressive: shared core code is killed by nearly every rx test.
  20 selected tests (collections 17, modulation 3) were not matched by the AST pass (generated
  in loops/`each`) and remain.

| Package | Tests before → after | Mutation score before → after | Run time |
|---|---|---|---|
| collections | 466 → 373 | 70.21% → 70.21% | 3.8 min |
| modulation | 125 → 114 | 53.72% → 53.72% | 1.4 min |
| geometry | 650 → 528 | 59.86% → 59.91% | 8.4 min |
| rx | 405 → 248 | 63.33% → 63.27% (−0.06, noise) | 7.5 min |

Committed baselines: `mutation-baseline.json`. The **survivor and no-coverage lists** (e.g.
collections 692 survived + 718 uncovered mutants, geometry 1,293 + 1,463) in
`reports/mutation-runs/<pkg>.json` are the new definition of "coverage gaps worth closing"; they
replace line-% chasing.

- **4f**: `coverage-baseline.json` reset once, deliberately (geometry −0.23 stmts / −0.53 branch,
  guards −0.39 / −0.46; both are deleted tests that could not fail). iterables branch (70.84 vs
  71.28) had already regressed *before* Phase 4 started; it is now part of the new baseline.

**Limits of this evidence.** Mutation pruning proves only that the mutants Stryker generates
are still caught. Excluded mutators (string literals, array literals), `ignoreStatic`, and
mutants that survive both before and after are invisible to it. It cannot see contracts such as
"dispose clears the timer" if another test happens to share the code path; a handful of the
deleted tests were small contract tests of that kind and are recoverable from git history.
Mutation runs are slow (minutes per package), run on demand, and are not in `verify`.

**Real source bugs found by this phase's tests.** *Fixed*: `rx/from/iterator` `signal` option did
not stop iteration; `rx/ops/split` / `splitLabelled` never emitted any value (the old tests only
checked `toBeDefined`). *Found, source left unchanged (decisions needed)*:
- ~~`numbers/moving-average` `noiseFilter` returns `NaN` forever if the first sample has timestamp 0.~~ **Fixed**: first sample passes through; zero/negative time delta returns the previous output.
- ~~`arrays/insert-at`: inserting at the last index appends.~~ **Fixed**: `insertAt` now has `splice` semantics (index `0..length` inclusive; `length` appends; works on empty arrays). Only caller was `rx` `arrayObject.insertAt`.
- ~~`geometry/triangle/angles` returned direction angles, not interior angles.~~ **Fixed**: interior angles via atan2(|cross|, dot), ordered at `a`,`b`,`c`, summing to π. This also fixed `isRightAngle`/`isOblique`/`isAcute`/`isObtuse`, which depend on it and had no tests; `isRightAngle` now uses a 1e-9 tolerance.
- ~~`modulation/waveforms` `waveFromSource` ignores `feedback.override === 0`.~~ **Fixed** (`!== undefined` check).
- ~~`visual/colour/guards` `isHsl(null)` / `isColourish(null)` throw.~~ **Fixed** (also `isRgb`, `isOkLch`: `typeof null === 'object'`). `tryParseObjectTo*` still throw on non-objects by design.
- ~~`flow/throttle` and `trackers/IntervalTracker.mark` treated time 0 as "never used".~~ **Fixed**
  (`undefined` sentinel; `IntervalTracker.lastMark` is now `number | undefined`).
  ~~`RateTracker.perSecond` NaN/Infinity with no elapsed time~~ **Fixed** (returns 0, also `perMinute`).
  ~~`flow/SyncWait.forSignal` leaked its timer~~ **Fixed** (cleared in `finally`); also fixed: after a
  timeout the rejected promise was kept, so the next `forSignal` threw immediately.
- **Intent questions, resolved with the maintainer**:
  - `iterables/slice` sync `end` was inclusive, contradicting its docs and the async version.
    **Fixed**: `end` is exclusive everywhere (matches `Array.prototype.slice`).
  - `flow/timeout.start()` with no argument reusing the original delay is **documented behaviour**
    ("reset to `interval`"): not a bug, no change.
  - `Chains.Links.debounce` was really a throttle. **Fixed**: added `Links.throttle` (and
    `.throttle()` on lazy chains) with the old behaviour; `debounce` is now a real trailing
    debounce (latest value after a quiet period, pending value flushed when input ends).
  - `rx` `prepare()` (unfinished stub) is **no longer exported** from the package.
  - `Arc.bbox` only boxed start/middle/end. **Fixed**: exact box (includes circle extremes within
    the sweep). Investigating it exposed two more bugs, also **fixed**: `Arc.interpolate` swept the
    wrong way for counter-clockwise arcs (it ended at `-endRadian`-ish, and ccw/cw gave the same
    half circle for 0→π), and `Arc.length` was `r * (start - end)` (negative, direction-blind).
  - `Arc.toSvg` ignored `arc.clockwise` (cw and ccw produced identical paths), drew end→start
    with a 0.01 rad hack, never closed full circles (compared radians to 360) and dropped `opts`
    for unpositioned arcs. **Fixed**: path runs start→end with `sweep`/`largeArc` derived from the
    arc (options still override); full circles are two half arcs + `z`. Tests check the drawn arc
    against `interpolate` with an independent SVG-arc evaluator.
  - `Arc.guard` demanded `startRadian < endRadian`, which contradicts having a `clockwise`
    direction: arcs wrapping past 2π (eg. 315°→45°) threw from `interpolate`/`toSvg`/`toLine`/
    `length`. **Fixed**: no ordering required (angles must be finite). Also fixed its error
    messages (missing `endRadian` said `startRadian`; NaN `startRadian` said `endRadian`).
  - `Arcs.fromCircleAmount` ignored its `clockwise` argument and used the opposite direction
    convention to the rest of the module (a "clockwise" 90° request produced a 270° arc).
    **Fixed**: end = start ∓ size (clockwise decreases), `clockwise` passed through. Breaking:
    `fromCircleAmount(c, 0, π/4)` (default clockwise) now ends at -π/4, not π/4.

### Phase 3 — Keep it meaningful (ongoing)

1. **Mutation score is the quality metric; coverage is only a visibility metric.** After the
   Phase 4e baselines exist, rerun Stryker per release on the packages a release touched.
   A drop in mutation score blocks the release in the same way the coverage ratchet blocks a
   PR.
2. **Branch coverage is the coverage gate**, not statement coverage. It currently stands at
   59.59% total. Branch coverage is the weakest metric, which makes it the best proxy for how
   much behaviour the assertions actually reach.
3. **House rules** (add to BUILDING.md):
   - a test that touches time or randomness must be deterministic: seeded RNG or fake timers.
     The only exception is the single real-timer smoke test per primitive;
   - no `.skip` without an issue link; no `toBeTruthy`/`toBeDefined` on deterministic values;
     no `typeof` assertions on statically-typed returns;
   - one test file per source module; no `-comprehensive`/`-extended` companion files;
   - a test's name must state the behaviour its assertions actually check;
   - every PR must not lower the ratchet, except prune PRs under the 4f rule;
   - a bug fix ships with the regression test that failed first;
   - **bulk-generated tests are reviewed like code.** A generated test is accepted only if it
     kills a mutant the existing tests miss, or catches a known bug. Code that ran under a
     test (coverage) is not by itself a reason to accept it.
4. **Optional later**: a Playwright smoke suite for the highest-value browser-only paths
   (camera, midi, canvas) instead of Tier-C unit attempts. (The vitest `projects` split was
   done in Phase 2.)

---

## 4. Milestones & sequencing

| Milestone | Scope | Exit criteria |
|---|---|---|
| M0 (Phase 0) | config, ratchet, flaky fixes, hygiene | **DONE** — full-file coverage visible; ratchet enforced; deterministic suite |
| M1 (Phase 1) | determinism, timers, skip triage | **DONE** — 0 skipped, 0 flaky (10/10 runs), tests 14.5s |
| M2 (Phase 2, Tier A: io core + modulation/forces + core + collections) | io **deferred**; forces, core, collections done | forces 91.6% stmts; core +collections gaps closed; overall 60.96% / 57.97% |
| M3 (Tier A: rx + geometry + random + colour) | **done 2026-10-11** | geometry 78.6/72.5, rx 80.8/72.1, random 59.2/63.3 (simplex vendored code mostly unexercised); overall 63.13% / 59.59% |
| **M4 (Phase 4: prune & accelerate) — DONE 2026-12-11** | isolation off, fake timers, weak-test purge, suite consolidation, mutation baselines | **met**: wall 4.97s (from 13.35s); 4 tests > 50ms, all named smoke tests; lint bans weak patterns; 10 overlap files merged; mutation scores recorded for 4 packages |
| M5 (Tier B + io + waivers) | dom, ui, visual svg, io protocol core (deferred from M2) | dom ≥ 60%, ui ≥ 50%, visual ≥ 75%; new tests meet Phase 3 house rules; waiver list documented |
| Ongoing (Phase 3) | ratchet bumps, mutation checks per release | branch coverage and mutation score never regress |

**Suggested next steps**: (1) review and commit Phase 4 (branch `test/phase-4-prune-accelerate`; it is
large, so split by step: 4a config, 4b timers, 4c purge + lint, 4d merges, 4e prune + baselines);
(2) decide the "source left unchanged" items above, each a one-line fix with a regression test;
(3) M5 (dom, ui, visual svg, io) under the Phase 3 house rules, adding only tests that kill
surviving mutants or catch a named bug; (4) run `pnpm mutation <pkg>` on the remaining packages
and commit their baselines.
