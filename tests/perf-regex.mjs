// perf-regex.mjs -- the text checks that read a stored value take one pass
// over it (v37, round R3), and answer exactly as before.
//
// A regex like /[ws]+$/ or /^(\d+\.?\d*)$/ is tried again from every place
// in a long run that does not end where it must: 100,000 spaces inside a
// name, or 100,000 digits with a letter after them, cost seconds -- and a
// .takeoff is his to type anything into. v37 walks Python's strip() in from
// both ends (framing-lines.js and classify.js pyStrip), reads a number's
// digits as \d+(\.\d*)? (framing-lines.js pyFloat, overlay-look.js
// ptsPair, main.js customScaleAnswer, pyformat.js qtBoxRead) and counts the
// dots off a sentence's end (report-html.js rstripDots).
//
//   1. each one, at 100,000 characters, in under 50 ms;
//   2. each one answers as the v36 regex did, over 200,000 short strings of
//      digits, dots, signs, e, letters and every space Python strips (and
//      U+FEFF, which it does not) -- pyFloat through countedBoxPrice against
//      the v36 code itself (tests/speed-v36.mjs), the others against the v36
//      regex, carried here;
//   3. no such number regex is left anywhere in js/; the peer session's
//      save-route.js still has four /[.\s]+$/ (said, not failed: its file).
//
// Exit 0 when every check passes; 1 otherwise.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isLaborCost, countedBoxPrice, countedBoxOf } from '../js/core/framing-lines.js';
import { classStrip } from '../js/core/classify.js';
import { ptsPair } from '../js/core/overlay-look.js';
import { qtBoxRead } from '../js/core/pyformat.js';
import { CALIBRATE_MIN_PPF, CALIBRATE_MAX_PPF } from '../js/core/units.js';
import { buildV36, fnSpan } from './speed-v36.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
let checks = 0;
let fails = 0;
const shown = new Map();
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  const n = (shown.get(label) || 0) + 1;
  shown.set(label, n);
  if (n <= 3) console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 400)}` : ''}`);
  return false;
}
const log = s => console.log(s);
const J = v => JSON.stringify(v);
const src = async f => (await readFile(path.join(ROOT, f), 'utf-8')).replace(/\r\n/g, '\n');
const FLS = await src('js/core/framing-lines.js');
const CLS = await src('js/core/classify.js');
const PFS = await src('js/core/pyformat.js');
const RHS = await src('js/ui/report-html.js');
const MAIN = await src('js/main.js');

/** Top-level functions of `text`, by name, made with `scope` given. */
function lift(text, names, scope = {}, where = '') {
  const parts = [];
  for (const n of names) {
    const s = fnSpan(text, n);
    if (!s) { ok(`${where} has function ${n}`, false); return null; }
    parts.push(text.slice(s[0], s[1]).replace(/^export /, ''));
  }
  // eslint-disable-next-line no-new-func
  return new Function(...Object.keys(scope), `${parts.join('\n')}\nreturn { ${names.join(', ')} };`)(
    ...Object.values(scope));
}
/** The value of a one-line `const NAME = '...';` of `text`. */
function constOf(text, name) {
  const line = text.split('\n').find(l => l.startsWith(`const ${name} = `));
  // eslint-disable-next-line no-new-func
  return new Function(`return ${line.slice(line.indexOf('=') + 1).trim().replace(/;$/, '')};`)();
}

const FL_STRIP = lift(FLS, ['isPyWs', 'pyStrip'], {}, 'framing-lines.js');
const DOTS = lift(RHS, ['rstripDots'], {}, 'report-html.js');
const SCALE = lift(MAIN, ['customScaleAnswer'], { CALIBRATE_MIN_PPF, CALIBRATE_MAX_PPF }, 'main.js');

// ── 1. one pass ──────────────────────────────────────────────────────────
log('-- 1. 100,000 characters, each in under 50 ms --');
const N = 100000;
const sp = ' '.repeat(N);
const ones = '1'.repeat(N);
const timed = [
  ['isLaborCost of a word, 100,000 spaces and a word', () => isLaborCost(`x${sp}y`), false],
  ['isLaborCost of 100,000 Python-only spaces (U+3000) round "labor"',
    () => isLaborCost(`${'　'.repeat(N)}labor${'　'.repeat(N)}`), true],
  ['countedBoxPrice of a unit_cost of 100,000 digits and a letter',
    () => countedBoxPrice({ name: 'n', unit: 'EA', box_of: 2500, qty: 1, unit_cost: `${ones}x` }), 0],
  ['countedBoxPrice of a unit_cost of 100,000 digits after a dot and a letter',
    () => countedBoxPrice({ name: 'n', unit: 'EA', box_of: 2500, qty: 1, unit_cost: `1.${ones}x` }), 0],
  ['classStrip of a word, 100,000 spaces and a word', () => classStrip(`x${sp}y`).length, N + 2],
  ['ptsPair of a point of 100,000 digits and a letter', () => ptsPair([[`${ones}x`, 0], [0, 0]]), null],
  ['ptsPair of a point of a digit, 100,000 spaces and a letter', () => ptsPair([[`1${sp}x`, 0], [0, 0]]), null],
  ['qtBoxRead of 100,000 digits and a letter', () => qtBoxRead(`${ones}x`, 0, 999999).state, 'invalid'],
  ['a sentence\'s end dots after a run of 100,000 dots inside it',
    () => (DOTS ? DOTS.rstripDots(`${'.'.repeat(N)}x..`).length : -1), N + 1],
  ['the Custom scale answer of 100,000 digits and a letter',
    () => (SCALE ? SCALE.customScaleAnswer(`${ones}x`, '16.00') : -1), null],
];
if (FL_STRIP) {
  timed.push(['framing-lines pyStrip of a word, 100,000 spaces and a word',
    () => FL_STRIP.pyStrip(`x${sp}y`).length, N + 2]);
}
for (const [label, f, want] of timed) {
  f();
  const t0 = performance.now();
  const got = f();
  const ms = performance.now() - t0;
  ok(`${label}: ${J(want)}, in under 50 ms`, ms < 50 && J(got) === J(want), `${J(got)} in ${ms.toFixed(1)} ms`);
  log(`   ${ms.toFixed(1).padStart(7)} ms  ${label}`);
}

// ── 2. the same answers as v36 ───────────────────────────────────────────
log('\n-- 2. 200,000 short strings: the same answers as the v36 regexes --');
const V36 = await buildV36();
const ALPHA = ['0', '1', '9', '.', '.', '+', '-', 'e', 'E', '_', 'x', 'i', 'n', 'f', 'a',
  ' ', ' ', '\t', '\n', '\x0b', '\x0c', '\r', '\x1c', '\x1f', '\x85', '\xa0', ' ', ' ', ' ',
  ' ', ' ', ' ', ' ', '　', '﻿', '​', '᠎'];
let seed = 31337;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const corpus = ['', ' ', '1', '1.', '.1', '.', '+.5e-3', '1e5', '1E+05', ' 12. ', '-0', '+', '-.', '1.2.3', '..',
  'e5', '1_000', 'inf', '-Infinity', 'nan', '1e', '1e+', '0x10', '　1　', '﻿1', ' labor ', 'LABOR\x85'];
for (let i = 0; i < 200000; i++) {
  let s = '';
  const n = Math.floor(rnd() * 12);
  for (let k = 0; k < n; k++) s += ALPHA[Math.floor(rnd() * ALPHA.length)];
  corpus.push(s);
}
// the v36 regexes, carried
const OLD_FL_EDGE = new RegExp(`^[${constOf(FLS, 'PY_WS')}]+|[${constOf(FLS, 'PY_WS')}]+$`, 'gu');
const OLD_CL_EDGE = new RegExp(`^[${constOf(CLS, 'PY_WS_CHARS')}]+|[${constOf(CLS, 'PY_WS_CHARS')}]+$`, 'g');
const OLD_PTS = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/;
const OLD_QT = /^[+-]?(\d+\.?\d*|\.\d+)$/;
const OLD_SCALE = /^\s*\+?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i;
const oldPts = v => (OLD_PTS.test(v) ? Number(v) : NaN);
// the v36 qtBoxRead and customScaleAnswer: today's text with the v36 regex put back
function withOld(text, fn, newRe, oldRe, scope, where) {
  const s = fnSpan(text, fn);
  if (!s) return null;
  const body = text.slice(s[0], s[1]);
  if (!body.includes(newRe)) { ok(`${where} ${fn} reads ${newRe}`, false); return null; }
  return lift(body.replace(newRe, () => oldRe), [fn], scope, where)[fn];
}
const oldQtRead = withOld(PFS, 'qtBoxRead', '/^[+-]?(\\d+(\\.\\d*)?|\\.\\d+)$/', OLD_QT.toString(), {}, 'pyformat.js');
const oldScale = withOld(MAIN, 'customScaleAnswer', '/^\\s*\\+?(\\d+(\\.\\d*)?|\\.\\d+)(e[+-]?\\d+)?\\s*$/i',
  OLD_SCALE.toString(), { CALIBRATE_MIN_PPF, CALIBRATE_MAX_PPF }, 'main.js');
const diff = new Map();
const same = (label, a, b, s) => {
  if (J(a) === J(b) && (typeof a !== 'number' || Object.is(a, b))) return;
  diff.set(label, (diff.get(label) || 0) + 1);
  ok(label, false, `${J(s)}: v36 ${J(a)}, new ${J(b)}`);
};
for (const s of corpus) {
  if (FL_STRIP) same('framing-lines pyStrip == v36\'s', s.replace(OLD_FL_EDGE, ''), FL_STRIP.pyStrip(s), s);
  same('classify classStrip == v36\'s', s.replace(OLD_CL_EDGE, ''), classStrip(s), s);
  same('isLaborCost == v36\'s', V36.FL.isLaborCost(s), isLaborCost(s), s);
  const line = { name: 'n', unit: 'EA', box_of: 2500, qty: 3, unit_cost: s };
  same('countedBoxPrice (pyFloat) == v36\'s', V36.FL.countedBoxPrice(line), countedBoxPrice(line), s);
  same('countedBoxOf of a unit of it (pyStrip) == v36\'s', V36.FL.countedBoxOf({ unit: s, box_of: 5 }),
    countedBoxOf({ unit: s, box_of: 5 }), s);
  const op = oldPts(s);
  same('ptsPair == the v36 regex', Number.isFinite(op) ? [[op, 0], [0, 0]] : null, ptsPair([[s, 0], [0, 0]]), s);
  if (oldQtRead) same('qtBoxRead == v36\'s regex', oldQtRead(s, -999999, 999999), qtBoxRead(s, -999999, 999999), s);
  if (oldScale && SCALE) same('customScaleAnswer == v36\'s regex', oldScale(s, '16.00'), SCALE.customScaleAnswer(s, '16.00'), s);
  if (DOTS) {
    const d = `${s}${'.'.repeat(s.length % 3)}`;
    same('rstripDots == /\\.+$/', d.replace(/\.+$/, ''), DOTS.rstripDots(d), d);
  }
}
ok(`all ${corpus.length} strings answered the same by every check`, diff.size === 0, J([...diff]));
log(`   ${corpus.length} strings x 9 checks, ${[...diff.values()].reduce((a, b) => a + b, 0)} differing`);
await V36.done();

// ── 3. the source ────────────────────────────────────────────────────────
log('\n-- 3. no number regex of that shape left in js/ --');
async function* jsFiles(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* jsFiles(p);
    else if (e.name.endsWith('.js')) yield p;
  }
}
const left = [];
const peer = [];
for await (const f of jsFiles(path.join(ROOT, 'js'))) {
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  (await src(rel)).split('\n').forEach((line, k) => {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    if (line.includes('\\d+\\.?\\d*')) left.push(`${rel}:${k + 1}`);
    if (/\[(?:\.\\s|\\s\.)\]\+\$/.test(line)) (rel === 'js/core/save-route.js' ? peer : left).push(`${rel}:${k + 1}`);
  });
}
ok('no \\d+\\.?\\d* and no [.\\s]+$ left in js/ (outside the peer\'s save-route.js)', left.length === 0, J(left));
ok('report-html.js says the sentence\'s end by rstripDots, not /\\.+$/',
  RHS.includes('if (ap) said += `. ${rstripDots(ap)}`;') && !RHS.includes('.replace(/\\.+$/'));
log(`   FLAGGED for the peer session (its file, not changed here): save-route.js ${peer.length} x /[.\\s]+$/ at `
  + `${peer.map(p => p.split(':')[1]).join(', ')}`);

if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- a stored value's text is read in one pass, as v36 read it`);

