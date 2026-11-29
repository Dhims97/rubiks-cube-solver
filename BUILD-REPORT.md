# BUILD-REPORT — Rubik's Cube Solver (rubiks-cube-solver-01-run-20261129)

Built 29 Nov 2026, 19:05–21:00 WIB (build session started after entries opened
19:00 WIB). Entry: `main.ts` + `cube.mjs` + `twophase.mjs` + `rotations.mjs`
(+ `LICENSE`, `NOTICE`, `README.md`, this file).

## Approach

**Algorithm.** Herbert Kociemba's two-phase algorithm as the kit implements it
(`twophase.mjs`, cubejs-derived, MIT): phase 1 by iterative deepening to the
subgroup `<U, D, R2, F2, L2, B2>`, phase 2 inside the moves left, continuing
past the first solution for shorter ones until a **node budget** is spent
(never a clock — the program must not read the wall clock, and a clock cutoff
would make the two graded executions differ).

**The key move: six views per cube.** The plain two-phase search saturates
around 20–21 moves. It enumerates phase-1 depths in order, so the budget is
spent before the deeper phase-1 levels where shorter solutions live. A
different phase-1 axis — or the inverse cube — changes the phase-1 depth the
short solutions live at, so each cube is solved six times and the shortest
solution wins:

- three axes: the cube as-is (U/D axis), rotated so R/L is the phase-1 axis,
  rotated so F/B is the phase-1 axis;
- each axis on the cube and on its inverse (solving the inverse cube and
  inverting the move sequence solves the original in the same length).

Rotations are implemented as conjugations on the Cube object
(`rotations.mjs`): for a rotation `x` (built from 3D facelet geometry, read
off the rotated solved cube with a relaxed facelet parser), the rotated view
is `phi(C) = x^-1 * C * x`, which maps the turn of face `f` to the turn of
face `rho(f)`; solutions are mapped back through `rho^-1`. Validated
144/144: for all 24 rotations and all 6 face turns, `phi` maps each turn to
the turn of the rotated face. Every solution produced was verified by
replaying it on the original cube (checker confirms all 10 solved).

**Fallback.** If all six views fail to find a solution ≤ 22 moves (never
happened on the practice set), a `first: true` search returns the first
solution ≤ 22 moves on the original orientation (measured ≤ ~1.2M nodes,
≤ ~90 ms on practice cubes); an empty solution is the last resort, so the
instance is still answered in format.

## Measured results (practice set, kit checker)

| instance | L | par | moves | checker points |
|----------|---|-----|-------|----------------|
| i001 | 16 | 14 | 16 | 812.5 |
| i002 | 17 | 15 | 19 | 698.6 |
| i003 | 16 | 14 | 18 | 684.0 |
| i004 | 16 | 14 | 20 | 592.0 |
| i005 | 18 | 16 | 17 | 908.7 |
| i006 | 16 | 14 | 19 | 634.3 |
| i007 | 16 | 14 | 20 | 592.0 |
| i008 | 17 | 15 | 19 | 698.6 |
| i009 | 18 | 16 | 20 | 712.0 |
| i010 | 17 | 15 | 17 | 822.8 |
| **total** | | | **mean 18.5** | **7155.5 / 10000 → score 715,552** |

**grade-local** (`node cli/makefun.mjs grade-local --kit . --bot ../entry
--driver process`): status finished, answered 10/10, passed 1, score
**715,552**, size 33,914 bytes over 5 files (before README/BUILD-REPORT were
added; final total ≈ 39 KB, far under the 1 MiB cap), eligible ranked yes /
prize yes, L1 regrade "reproduced byte for byte".

**Timing.** Direct run on the practice set: ~13 s wall (this machine, Node
24.22.1, ~23M search nodes/s). The 60 s wall therefore has ~4.5× margin
here, ~2× even if the grader CPU is 2× slower, and still fits at ~3× slower
(~40 s incl. table build). Table build (`initTables`) is ~1.4 s of that.

**Determinism.** Two direct runs produced byte-identical output trees
(`diff -r` clean); grade-local's L1 regrade also reproduced byte for byte.
No `Date`, no `Math.random`, no environment reads anywhere in the entry.

## Experiments that shaped the design (practice set)

| configuration | total nodes/cube | score | wall |
|---|---|---|---|
| single axis, 5M nodes | 5M | 637,656 | 3.7 s |
| single axis, 20M nodes | 20M | 658,015 | 10.0 s |
| 24 orientations × 2M | 48M | 684,838 | 22.8 s |
| 3 axes × 8M | 24M | 684,838 | 11.8 s |
| 3 axes × 16M | 48M | 711,750 | 21.8 s |
| 3 axes × 24M | 72M | 711,750 | 32.7 s |
| 3 axes × {orig, inv} × 2M | 12M | 703,035 | 6.8 s |
| 3 axes × {orig, inv} × 3M | 18M | 715,552 | 9.4 s |
| **3 axes × {orig, inv} × 4M (chosen)** | **24M** | **715,552** | **~13 s** |
| 3 axes × {orig, inv} × 8M | 48M | 715,552 | 22.5 s |

Findings: fewer orientations with a bigger per-view budget beat many
orientations with a small budget; the search saturates at ~3M nodes per view
(3M, 4M, 5M and 8M per view all give 715,552); 4M was chosen over 3M for
headroom on harder scored-set cubes at little time cost. 12 orientations
(6 up-faces × {orig, inv}) at 2M each scored worse (710,690) than 6 at 3M.

**Dead end tried and dropped:** extra phase-2 pruning tables for corner
twist / edge flip. Phase-2 moves preserve twist = 0 and flip = 0 by
definition of the phase-2 subgroup, so those tables are useless — and their
BFS never terminates (only state 0 is reachable). The experiment hung and
was abandoned; the shipped `twophase.mjs` is the kit's file unchanged.

## Comparison with the house baseline

The house baseline (two-phase 1.0.0, first solution ≤ 22 moves) scores
~570,000 on the practice set (first solutions of 21–22 moves: 524–623
points per instance). This entry's 715,552 is strictly above it on every
single instance (worst instance 592.0 vs baseline worst 524.0). The prize
needs a score strictly above the baseline on the *scored* set; the margin
here (~145,000 points) is comfortable but not a guarantee, since the scored
set is different cubes.

## Known limitations

- Four practice cubes stay at 20 moves (i004, i007 par 14; i009 par 16):
  their short solutions live at phase-1 depths the budgeted search does not
  reach on any of the six views. A near-optimal (IDA*) search could in
  principle find 14–16-move solutions, but it needs pattern databases far
  larger than the 1 MiB repo cap or the 60 s wall allows.
- The scored set is drawn from a different drand round; its cubes may be
  somewhat harder or easier than the practice set. The per-view budget
  (4M nodes) was chosen with headroom, and the fallback guarantees an
  answer in format even for a much harder cube.
- `main.ts` is plain JavaScript in a `.ts` file (no TypeScript-only syntax),
  so it runs identically on the grader's Node 22.23.4 and local Node 24.22.1.
  (grade-local notes the server harness runs Node 26.13.1, so its
  `result_sha256` cannot equal a local run's — that is expected, not a
  failure.)
- grade-local reports `authored 0.000000000 of 645 counted lines`: with no
  transcripts uploaded, no line is shown as session-authored. This
  competition has `transcripts_required: false` and
  `min_authored_coverage: 0`, so it does not affect eligibility
  (grade-local: eligible ranked yes, prize yes).
