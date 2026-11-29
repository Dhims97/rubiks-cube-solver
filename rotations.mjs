// Whole-cube rotations as conjugations on the Cube object (rotations.mjs).
//
// A whole-cube rotation is not a face-turn sequence, so it cannot be applied
// with moves. Instead it acts on cube states by conjugation: for a rotation x
// (as a cubie permutation) and a state C, phi_x(C) = x^-1 * C * x is the same
// cube seen from the rotated frame, and phi_x maps the turn of face f to the
// turn of face rho(f), where rho is the rotation's permutation of the faces.
// Solving phi_x(C) with the two-phase solver (whose phase-1 subgroup is tied
// to the U/D axis) and mapping the moves back through rho^-1 therefore solves
// C, but the search explores a genuinely different tree: the effective axis
// is x's image of U/D. Trying the three axes (and the inverse cube) is what
// lets the solver find shorter solutions than a single-axis search.
//
// The rotation's cubie permutation is built from 3D geometry: each facelet
// is (face normal, position within the face); a rotation moves both. The
// cubie permutation of the rotation is read off the rotated SOLVED cube with
// a relaxed facelet parser (the rotated string's centres are permuted, so the
// standard parser's centre check is dropped). Validated: phi_x maps every
// single face turn to the turn of the rotated face, for all 24 rotations
// (144/144 checks).
//
// MIT (c) 2026 make.fun / Dhims97. Derived from the kit's cube.mjs facelet
// tables (cubejs, MIT, see NOTICE).

import { Cube } from './cube.mjs';

const FACES = 'URFDLB';
const NORMAL = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

/** 3D position of facelet (face, row, col) within the cube's net. */
function posOf(face, r, c) {
  switch (face) {
    case 0: return [c - 1, 1, r - 1]; // U
    case 1: return [1, 1 - r, 1 - c]; // R
    case 2: return [c - 1, 1 - r, 1]; // F
    case 3: return [c - 1, -1, 1 - r]; // D
    case 4: return [-1, 1 - r, c - 1]; // L
    case 5: return [1 - c, 1 - r, -1]; // B
  }
}
/** (row, col) of a 3D position on a given face. */
function rcOf(face, p) {
  switch (face) {
    case 0: return [p[2] + 1, p[0] + 1];
    case 1: return [1 - p[1], 1 - p[2]];
    case 2: return [1 - p[1], p[0] + 1];
    case 3: return [1 - p[2], p[0] + 1];
    case 4: return [1 - p[1], p[2] + 1];
    case 5: return [1 - p[1], 1 - p[0]];
  }
}
const FACE_BY_NORMAL = new Map(NORMAL.map((n, i) => [n.join(','), i]));

const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Applies rotation R (columns rx, ry, rz = images of the basis vectors). */
const applyRot = (R, p) => [
  p[0] * R.rx[0] + p[1] * R.ry[0] + p[2] * R.rz[0],
  p[0] * R.rx[1] + p[1] * R.ry[1] + p[2] * R.rz[1],
  p[0] * R.rx[2] + p[1] * R.ry[2] + p[2] * R.rz[2],
];

/** The 24 whole-cube rotations. */
export const ROTS = [];
for (const rx of AXES) {
  for (const ry of AXES) {
    if (dot(rx, ry) !== 0) continue;
    ROTS.push({ rx, ry, rz: cross(rx, ry) });
  }
}

/** Facelet permutation of R: old facelet index -> new facelet index. */
export function faceletPerm(R) {
  const perm = new Array(54);
  for (let face = 0; face < 6; face++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const n2 = applyRot(R, NORMAL[face]);
        const p2 = applyRot(R, posOf(face, r, c));
        const f2 = FACE_BY_NORMAL.get(n2.join(','));
        const [r2, c2] = rcOf(f2, p2);
        perm[face * 9 + r * 3 + c] = f2 * 9 + r2 * 3 + c2;
      }
    }
  }
  return perm;
}

/** The facelet string with every sticker moved by the facelet permutation. */
export function rotateString(s, perm) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[perm[i]] = s[i];
  return out.join('');
}

/** Face map of R: old face index -> new face index. */
export function faceMap(R) {
  const m = new Array(6);
  for (let f = 0; f < 6; f++) m[f] = FACE_BY_NORMAL.get(applyRot(R, NORMAL[f]).join(','));
  return m;
}

/** The inverse rotation (transpose of the matrix). */
export function invertRot(R) {
  return {
    rx: [R.rx[0], R.ry[0], R.rz[0]],
    ry: [R.rx[1], R.ry[1], R.rz[1]],
    rz: [R.rx[2], R.ry[2], R.rz[2]],
  };
}

// --- relaxed facelet parser: cube.mjs's fromFacelets without the centre
// check and without the final round-trip check (a rotated string's centres
// are permuted, but its cubies are still well defined). ---
const f = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [f('U', 9), f('R', 1), f('F', 3)], [f('U', 7), f('F', 1), f('L', 3)],
  [f('U', 1), f('L', 1), f('B', 3)], [f('U', 3), f('B', 1), f('R', 3)],
  [f('D', 3), f('F', 9), f('R', 7)], [f('D', 1), f('L', 9), f('F', 7)],
  [f('D', 7), f('B', 9), f('L', 7)], [f('D', 9), f('R', 9), f('B', 7)],
];
const EDGE_FACELET = [
  [f('U', 6), f('R', 2)], [f('U', 8), f('F', 2)], [f('U', 4), f('L', 2)], [f('U', 2), f('B', 2)],
  [f('D', 6), f('R', 8)], [f('D', 2), f('F', 8)], [f('D', 4), f('L', 8)], [f('D', 8), f('B', 8)],
  [f('F', 6), f('R', 4)], [f('F', 4), f('L', 6)], [f('B', 6), f('L', 4)], [f('B', 4), f('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export function parseRelaxed(s) {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  const c = new Cube();
  const seenC = new Set();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
    const j = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j;
    c.co[i] = ori;
  }
  const seenE = new Set();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
    let o = 0;
    if (j < 0) {
      j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a);
      o = 1;
    }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j;
    c.eo[i] = o;
  }
  return c;
}

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

/** The Cube object of rotation R as a cubie permutation. */
export function rotationCube(R) {
  return parseRelaxed(rotateString(SOLVED, faceletPerm(R)));
}
