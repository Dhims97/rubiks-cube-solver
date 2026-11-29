# Rubik's Cube Solver — rubiks-cube-solver-01-run-20261129

Kociemba two-phase solver (kit's `twophase.mjs`, cubejs-derived) run on six
views of each cube — three axes × {cube, inverse} — keeping the shortest
solution found. Deterministic (node-budgeted, no clock, no randomness).

Practice set score: **715,552 / 1,000,000** (grade-local, `--driver process`).

## Files

- `main.ts` — driver: reads `/input/<id>/cube.txt`, writes
  `/output/<id>/solution.txt`. Pure JavaScript in a `.ts` file (no
  TypeScript-only syntax), so it runs as-is on Node 22 and 24.
- `cube.mjs` — the kit's cubie model + face turns (cubejs, MIT).
- `twophase.mjs` — the kit's two-phase search with node budgets (cubejs, MIT).
- `rotations.mjs` — whole-cube rotations as conjugations on the Cube object
  (see header comment); validated 144/144 on single face turns.
- `LICENSE`, `NOTICE` — MIT + cubejs attribution.
- `BUILD-REPORT.md` — approach, measurements, limitations.

## How it works

The plain two-phase search saturates around 20–21 moves: it enumerates
phase-1 depths in order and the node budget is spent before deeper phase-1
levels are reached. A different phase-1 axis — or the inverse cube — changes
the phase-1 depth the short solutions live at. So each cube is solved six
times (axes U/D, R/L, F/B, each on the cube and on its inverse) with
4,000,000 search nodes per view, and the shortest solution wins. A
`first: true` fallback (first solution ≤ 22 moves) guarantees every instance
is answered in format even if all six views fail.

## Budget and safety

- 6 views × 4,000,000 nodes × 10 cubes = at most 240M search nodes.
- Measured wall time on the practice set: ~13 s (this machine, Node 24);
  the 60 s wall therefore has ample margin even on a much slower grader CPU.
- No wall-clock reads, no randomness, no environment reads: the two
  executions the grader runs write byte-identical output (verified by
  grade-local's L1 regrade: "reproduced byte for byte").
- Total entry size: ~39 KB, far under the 1 MiB cap.
