// The catalog matcher.
//
// Part 1 runs the desktop app's own six-item fixture from tests/test_catalog.py
// and asserts what it asserts. Running those assertions against the FULL
// 2,151-item catalog would be meaningless — of course "simpson" returns forty
// Simpson products there.
//
// Part 2 is the real check: a differential over the full catalog against what
// the Python matcher actually returns, captured by catalog-python-truth.py.
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex, search, fuseDims, parseCsv, kindValue, kindWord } from '../js/ui/catalog.js';
import { pickKind } from '../js/ui/assemblies.js';
import { DESKTOP_SRC, haveDesktopSource } from './config.mjs';

let fails = 0;
const check = (desc, got, want) => {
  const ok = typeof want === 'function' ? want(got) : JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { fails++; console.log(`FAIL ${desc}\n  got  ${JSON.stringify(got)}\n  want ${want}`); }
};

// ── Part 1: the desktop fixture, verbatim ─────────────────────────────────
const FIX = [
  { name: "2x4 x 8' DF", code: 'DF248', unit: 'EA', price: 5.25, trade: 'Framing',
    group: 'Dimensional Lumber', dims: [2, 4, 8], tags: ['d', 'df', 'lumber'], kind: 'material' },
  { name: "2x4 x 12' DF", code: 'DF2412', unit: 'EA', price: 8.45, trade: 'Framing',
    group: 'Dimensional Lumber', dims: [2, 4, 12], tags: ['d', 'df', 'lumber'], kind: 'material' },
  { name: "2x6 x 8' PT", code: 'PT268', unit: 'EA', price: 11.0, trade: 'Framing',
    group: 'Pressure Treated', dims: [2, 6, 8], tags: ['pt'], kind: 'material' },
  { name: 'HDU2 Hold-down', code: 'HDU2', unit: 'EA', price: 32.0, trade: 'Hardware',
    group: 'Hold-downs', tags: ['simpson'], kind: 'material' },
  { name: '1/2" CDX Plywood 4x8', code: 'CDX12', unit: 'SHEET', price: 52.0,
    trade: 'Sheathing', group: 'Plywood', dims: [4, 8], tags: ['1/2', 'cdx', 'ply'], kind: 'material' },
  { name: 'Framing Labor', code: 'LAB-FRAME-SF', unit: 'SF', price: 14.0,
    trade: 'Labor', group: 'Labor', kind: 'labor' },
];
const IDX = buildIndex(FIX);
const S = q => search(IDX, q).map(i => i.code);

console.log('-- the desktop fixture (tests/test_catalog.py) --');
check('S("248d")[0]', S('248d')[0], 'DF248');
check('S("d248")[0]', S('d248')[0], 'DF248');
check('S("248df")[0]', S('248df')[0], 'DF248');
check('S("DF248")[0] exact code wins', S('DF248')[0], 'DF248');
check('S("2x4x8")[0]', S('2x4x8')[0], 'DF248');
check('S("2412")[0]', S('2412')[0], 'DF2412');
check('S("248d lumber") narrows', S('248d lumber'), ['DF248']);
check('S("248d hardware") empties', S('248d hardware'), []);
check('S("pt268")[0]', S('pt268')[0], 'PT268');
check('S("268pt")[0]', S('268pt')[0], 'PT268');
check('S("hdu2")', S('hdu2'), ['HDU2']);
check('S("simpson")', S('simpson'), ['HDU2']);
check('S("1/2 cdx")', S('1/2 cdx'), ['CDX12']);
check('"DF248" in S("24")', S('24'), g => g.includes('DF248'));
check('"DF2412" in S("24")', S('24'), g => g.includes('DF2412'));
check('S("labor")[0]', S('labor')[0], 'LAB-FRAME-SF');
check('S("")', S(''), []);
check('S("   ")', S('   '), []);
check('S("zzzz")', S('zzzz'), []);
check('S("2x4") all DF24*', S('2x4'), g => g.length > 0 && g.every(c => c.startsWith('DF24')));
check('order never matters',
  JSON.stringify([...S('df 8')].sort()), JSON.stringify([...S('8 df')].sort()));
check('S("df248")[0] exact code above everything', S('df248')[0], 'DF248');

// RUNS and DIMSEP carry the /g flag. `.match()` and `.replace()` both reset
// lastIndex, but a stateful regex is a classic JS trap — prove it rather than
// trusting it.
{
  const a = S('2x4x8');
  S('1/2 cdx'); S('248d'); S('hdu2'); S('2412');
  check('no regex state leaks across searches', JSON.stringify(S('2x4x8')), JSON.stringify(a));
}

// ── Part 1b: the x between dimensions, without a look-behind ─────────────
// Safari before 16.4 refuses a whole module with a look-behind, so fuseDims
// matches the digit and puts it back. It must drop exactly what the old
// /(?<=\d)\s*[x×]\s*(?=\d)/g dropped — built here from a string, so this
// file is the only place the look-behind still exists, and only in Node.
{
  const OLD = new RegExp('(?<=\\d)\\s*[x×]\\s*(?=\\d)', 'g');
  const was = t => String(t).replace(OLD, '');
  const fixed = ['2x4x8', '2x4', '2 x 4 x 8', '2×4×8', '2 ×4', '248', 'x4', '2x', 'x', '', '2xx4', '2x x4', '1/2x4', '4x8 cdx',
    '12x3', '2x4x', 'xx2x4xx', '2X4', 'df2x4x12', '2x4 x 8\'', '3\tx\t5', '2  x  x 4', '9x9x9x9x9'];
  for (const t of fixed) check(`fuseDims(${JSON.stringify(t)}) drops what the look-behind did`, fuseDims(t), was(t));
  // and every short string of the characters that matter
  const alphabet = ['1', '2', 'x', '×', ' ', 'a', '/', 'X'];
  let n = 0, same = 0;
  const all = (prefix, depth) => {
    if (depth === 0) { n += 1; if (fuseDims(prefix) === was(prefix)) same += 1; else check(`fuseDims(${JSON.stringify(prefix)})`, fuseDims(prefix), was(prefix)); return; }
    for (const c of alphabet) all(prefix + c, depth - 1);
  };
  for (let d = 0; d <= 6; d++) all('', d);
  console.log(`  fuseDims == the old look-behind on ${same}/${n} strings`);
}

// ── Part 2: differential against the Python, full catalog ─────────────────
let truth = null;
try {
  truth = JSON.parse(await readFile(new URL('./catalog-python-truth.json', import.meta.url), 'utf-8'));
} catch {
  console.log('\n(no Python truth file — run `python tests/catalog-python-truth.py` to generate one)');
}

if (truth) {
  console.log(`\n-- differential vs the desktop matcher, ${truth.itemCount} items --`);
  const data = JSON.parse(await readFile(new URL('../data/materials_catalog.json', import.meta.url), 'utf-8'));
  const full = buildIndex(Array.isArray(data) ? data : data.items);
  const queries = Object.keys(truth.results);
  let same = 0;
  for (const q of queries) {
    const want = truth.results[q];
    const got = search(full, q).map(i => i.code);
    if (JSON.stringify(got) === JSON.stringify(want)) { same += 1; continue; }
    fails++;
    console.log(`FAIL query ${JSON.stringify(q)}  (js ${got.length} results, python ${want.length})`);
    console.log(`  js     ${JSON.stringify(got.slice(0, 6))}`);
    console.log(`  python ${JSON.stringify(want.slice(0, 6))}`);
  }
  console.log(`  ${same}/${queries.length} queries identical to the desktop matcher`);

  // The desktop budget: 400 searches over the full index in under 2 s.
  const t0 = Date.now();
  for (let i = 0; i < 400; i++) search(full, queries[i % queries.length]);
  const ms = Date.now() - t0;
  if (ms > 2000) { fails++; console.log(`FAIL speed: 400 searches took ${ms}ms, budget 2000ms`); }
  console.log(`  400 searches over ${full.length} items: ${ms}ms (budget 2000ms)`);
}

// ── Part 3: Labor by the one rule (framing.is_labor_cost) ───────────────
// A catalog row's kind is read by the desktop's one rule everywhere it is
// read (_is_labor: 'labor' in any capitals, spaces aside, is labor; 'Labor &
// Material' is not). The web read it three other ways: its CSV import
// /labor/i (so 'Labor & Material' became labor), its catalog editor's
// select (a 'LABOR' row matched no option and Save wrote it material), and
// a catalog pick in the line form (=== 'labor' only). Now every reader asks
// isLaborCost; a JSON import keeps the row's own word, read the same way.
{
  console.log('\n-- Part 3: Labor by the one rule, against framing.is_labor_cost lifted by text --');
  const VALS = ['labor', 'Labor', 'LABOR', ' labor ', '\tlabor\n', 'labor\u00a0', '\u2003Labor', 'Labor & Material',
    'Labor and Material', 'Subcontract labor', 'Laborer', 'labour', 'material', 'Material', '', null, 'x', 'Sub',
    'LABOR ', ' Material '];
  let rule = null;
  if (await haveDesktopSource()) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    rule = await new Promise((res, rej) => {
      const p = execFile('python', ['-B', path.join(here, 'catalog-labor-python-truth.py'), DESKTOP_SRC],
        (err, out, e) => (String(out || '').trim() ? res(JSON.parse(out)) : rej(new Error(e || String(err)))));
      p.stdin.end(JSON.stringify(VALS));
    });
    if (rule && (rule.error || rule.skip)) {
      if (rule.error) { fails++; console.log(`FAIL framing.is_labor_cost could not be lifted: ${rule.error}`); }
      else console.log(`  (SKIP Part 3: ${rule.skip})`);
      rule = null;
    }
  } else console.log('  (SKIP Part 3: no desktop source -- set PTT_DESKTOP_SRC)');
  if (rule) {
    check('the truth says labor for some and material for others', [rule.some(Boolean), rule.some(v => !v)], [true, true]);
    VALS.forEach((v, i) => {
      const want = rule[i] ? 'labor' : 'material';
      check(`kindValue(${JSON.stringify(v)}) -- what the editor opens on and the CSV import stores`, kindValue(v), want);
      check(`kindWord(${JSON.stringify(v)}) -- the catalog list's Kind column (desktop C_KIND)`, kindWord(v),
        rule[i] ? 'Labor' : 'Material');
      // the line form's catalog pick (desktop _mcat_fill: _is_labor(it.get("kind")))
      const radios = [{ value: 'material', checked: false }, { value: 'labor', checked: false }];
      pickKind({ querySelectorAll: () => radios }, v);
      check(`a catalog pick of a row of kind ${JSON.stringify(v)} ticks ${want}`,
        radios.filter(r => r.checked).map(r => r.value), [want]);
    });
    // the CSV import, through its own reader: one row per value (a value
    // with a line break cannot be a CSV cell; quoted when it holds a space)
    const csvVals = VALS.map((v, i) => [v, i]).filter(([v]) => v !== null && !/[\r\n]/.test(v));
    const csv = ['name,code,kind', ...csvVals.map(([v], k) => `Row ${k},C${k},"${v}"`)].join('\n');
    const rows = parseCsv(csv);
    check('the CSV import reads every row', rows.length, csvVals.length);
    csvVals.forEach(([v, i], k) => check(`the CSV import of kind ${JSON.stringify(v)} stores`,
      (rows[k] || {}).kind, rule[i] ? 'labor' : 'material'));
    check('a CSV with no kind column stores material', parseCsv('name,code\nPlain,P1').map(r => r.kind), ['material']);
  }
  // by text: no reader of a catalog row's kind compares it exactly any more
  const A = await readFile(new URL('../js/ui/assemblies.js', import.meta.url), 'utf-8');
  const C = await readFile(new URL('../js/ui/catalog.js', import.meta.url), 'utf-8');
  check('assemblies.js: no catalog pick reads it.kind === \'labor\'', /it\.kind === 'labor'/.test(A), false);
  check('catalog.js: no /labor/i, and the editor opens on kindValue(ex.kind)',
    [/\/labor\/i/.test(C), /D\.select\(\[\['material', 'Material'\], \['labor', 'Labor'\]\], kindValue\(ex\.kind\)\)/.test(C)],
    [false, true]);
}

console.log(fails ? `\n${fails} CATALOG CHECK(S) FAILED` : '\nAll catalog behaviours match the desktop app');
process.exit(fails ? 1 : 0);
