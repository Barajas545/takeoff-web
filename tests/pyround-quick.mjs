// pyround-quick.mjs -- pyRound's quick path (v37, round R3) gives Python's
// round() exactly, and is quick.
//
// pyRound(x, nd) is the double nearest the half-even decimal of x's exact
// value -- every printed number goes through it. v36 found that decimal by
// writing x's every digit (toFixed(100)) and rounding the text: 60% of the
// Items footer's time. v37 multiplies by 10^nd and rounds the product
// unless it lies within a hair of a half, where only the digits can tell
// (js/core/pyformat.js quickRound: integer nd 0..15, |x * 10^nd| < 2^50).
//
//   1. about a million numbers against the v36 pyRound (carried as text,
//      tests/data/v36-speed-functions.txt): money and quantities, every
//      magnitude, exact ties and the doubles either side of them, the 2^50
//      edge, zeros of both signs, tiny and subnormal numbers, nd 0..15 and
//      the nd the quick path must leave alone (-1, 16, 2.5, '2', none) --
//      the same double, -0 kept, NaN for NaN;
//   2. 40,000 of them against Python's own round() (python on the PATH);
//   3. 400,000 money roundings at least 3 times quicker than v36's.
//
// Exit 0 when every check passes; 1 otherwise.
import { spawnSync } from 'node:child_process';
import { pyRound } from '../js/core/pyformat.js';
import { buildV36 } from './speed-v36.mjs';

let checks = 0;
let fails = 0;
const shown = new Map();
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  const n = (shown.get(label) || 0) + 1;
  shown.set(label, n);
  if (n <= 3) console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 500)}` : ''}`);
  return false;
}
const log = s => console.log(s);
const V36 = await buildV36();
const old = V36.P.pyRound;

let seed = 20261207;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const rint = n => Math.floor(rnd() * n);
const dv = new DataView(new ArrayBuffer(8));
/** The next double up (+1) or down (-1) from a finite x. */
function step(x, dir) {
  if (x === 0) return dir > 0 ? Number.MIN_VALUE : -Number.MIN_VALUE;
  dv.setFloat64(0, x);
  let b = dv.getBigUint64(0);
  b += ((x > 0) === (dir > 0)) ? 1n : -1n;
  dv.setBigUint64(0, b);
  return dv.getFloat64(0);
}
const show = v => (Object.is(v, -0) ? '-0' : String(v));

// ── 1. against the v36 pyRound ───────────────────────────────────────────
log('-- 1. about a million numbers: the new pyRound == v36\'s, double for double --');
const cases = [];
const add = (x, nd) => cases.push([x, nd]);
// money and quantities: cents, mils, a price times a count, a share of a box
for (let i = 0; i < 150000; i++) {
  const cents = rint(10000000) / 100;
  add(cents, 2);
  add(cents * (1 + rint(500)) / (1 + rint(3000)), rint(3) === 0 ? 0 : 2);
  add((rint(2000000) - 1000000) / 1000, 1 + rint(2));
}
// every magnitude, every nd 0..15
for (let i = 0; i < 300000; i++) {
  const k = rint(26) - 10;
  add((rnd() * 2 - 1) * 10 ** k, rint(16));
}
// exact ties m.5 / 10^nd (the double nearest them) and the doubles either side
for (let i = 0; i < 70000; i++) {
  const nd = rint(10);
  const m = rint(2 ** 30) - 2 ** 29;
  const t = (m + 0.5) / 10 ** nd;
  add(t, nd);
  add(step(t, 1), nd);
  add(step(t, -1), nd);
}
// ties that ARE exact doubles (k/2^j), and the money ties a takeoff makes
for (let i = 0; i < 30000; i++) {
  const j = 1 + rint(12);
  add((rint(2 ** 20) - 2 ** 19) / 2 ** j, rint(j + 1));
}
for (const x of [0.125, 0.375, 2.675, 1.005, 0.285, 1.115, 12.25, 2.5, 3.5, -2.5, -0.5, 0.5, 1.5, 6.125,
  0.045, 1.0049999999999999, 4.35, 8.325, 1234.5675, 0.1 + 0.2, 1e-7, 5e-324, -5e-324, 2.2250738585072014e-308]) {
  for (let nd = 0; nd <= 15; nd++) add(x, nd);
}
// the 2^50 edge of the quick path, and past it
for (const base of [2 ** 49, 2 ** 50, 2 ** 51, 2 ** 53, 1e15, 1e16, 9.999999999999998e14]) {
  for (let nd = 0; nd <= 3; nd++) {
    const x = base / 10 ** nd;
    for (const v of [x, step(x, 1), step(x, -1), -x, x + 0.5, x - 0.5]) add(v, nd);
  }
}
// zeros, near-zeros, non-finite
for (const x of [0, -0, -0.4, -0.5, -0.50000001, 0.4999999, -1e-20, 1e-20, NaN, Infinity, -Infinity]) {
  for (const nd of [0, 1, 2, 6, 15]) add(x, nd);
}
// the nd the quick path must leave to the digits, and the default
const ODD_ND = [-1, -2, 16, 17, 20, 2.5, '2', '0', undefined, null];
for (let i = 0; i < 20000; i++) add((rnd() * 2 - 1) * 10 ** (rint(12) - 4), ODD_ND[rint(ODD_ND.length)]);
let same = 0;
for (const [x, nd] of cases) {
  const a = nd === undefined ? old(x) : old(x, nd);
  const b = nd === undefined ? pyRound(x) : pyRound(x, nd);
  if (Object.is(a, b)) same += 1;
  else ok('pyRound(x, nd) == v36\'s', false, `x=${show(x)} nd=${JSON.stringify(nd)}: v36 ${show(a)}, new ${show(b)}`);
}
ok(`all ${cases.length} the same double`, same === cases.length, `${cases.length - same} differ`);
log(`   ${cases.length} numbers, ${same} the same double`);

// ── 2. against Python's round() ──────────────────────────────────────────
log('\n-- 2. 40,000 numbers against Python\'s own round() --');
const sample = [];
for (let i = 0; i < 40000; i++) {
  const [x, nd] = cases[rint(cases.length)];
  if (!Number.isFinite(x) || !(Number.isInteger(nd) && nd >= 0 && nd <= 15)) { i -= 1; continue; }
  sample.push([x, nd]);
}
const PY = 'import sys, json\nfor line in sys.stdin:\n    s, nd = json.loads(line)\n'
  + '    print(repr(round(float(s), nd)))\n';
const py = spawnSync('python', ['-B', '-c', PY], {
  input: sample.map(([x, nd]) => JSON.stringify([Object.is(x, -0) ? '-0.0' : String(x), nd])).join('\n') + '\n',
  encoding: 'utf8', maxBuffer: 1 << 26, windowsHide: true,
});
if (py.status !== 0 || !py.stdout) {
  ok('Python ran', false, py.stderr || String(py.error));
} else {
  const got = py.stdout.trim().split(/\r?\n/);
  ok('Python answered every number', got.length === sample.length, `${got.length} of ${sample.length}`);
  let agree = 0;
  sample.forEach(([x, nd], i) => {
    const want = Number(got[i]);
    const b = pyRound(x, nd);
    if (Object.is(want, b)) agree += 1;
    else ok('pyRound(x, nd) == Python\'s round(x, nd)', false, `x=${show(x)} nd=${nd}: Python ${got[i]}, web ${show(b)}`);
  });
  ok(`all ${sample.length} as Python rounds them`, agree === sample.length, `${sample.length - agree} differ`);
  log(`   ${sample.length} numbers, ${agree} as Python's round() gives them`);
}

// ── 3. the time ──────────────────────────────────────────────────────────
log('\n-- 3. 400,000 money roundings --');
const money = [];
for (let i = 0; i < 400000; i++) money.push(rint(10000000) / 100 * (1 + rint(40)) / (1 + rint(7)));
const time = f => {
  const t0 = performance.now();
  let s = 0;
  for (const x of money) s += f(x, 2);
  return [performance.now() - t0, s];
};
time(pyRound); time(old);                      // (warm both)
const [tNew, sNew] = time(pyRound);
const [tOld, sOld] = time(old);
log(`   new ${tNew.toFixed(0)} ms, v36 ${tOld.toFixed(0)} ms`);
ok('the same sum both ways', sNew === sOld, `${sNew} vs ${sOld}`);
// (relative, so a busy machine slows both alike: at least 3 times quicker)
ok(`400,000 money roundings at least 3x quicker than v36's ${tOld.toFixed(0)} ms`, tNew * 3 < tOld,
  `${tNew.toFixed(0)} ms`);

await V36.done();
if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- pyRound's quick path is Python's round() to the double over `
  + `${cases.length} numbers, and ${Math.round(tOld / Math.max(tNew, 1))}x quicker`);
