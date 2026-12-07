// A NAME RETYPED ON THE iPAD TAKES THE ITEM OFF ITS CATALOG ROW, AS THE
// DESKTOP'S DOES.
//
// The desktop (since 3.08): OK on an item's Properties with a name typed
// freehand pops catalog_code and catalog_unit (rate_unit stays); a name left
// as it was keeps them (_edit_selected_properties for an area, polyline,
// count, array, grid, tile; _edit_standalone_item for an item not on a
// sheet). A slope roof, a window or door pin and a material line keep theirs.
// The iPad kept the stamp on every rename: the desktop's Access export and
// job list showed the old code, and an old item picked "per SHT" stayed
// "not priced" on the iPad after a rename that priced it on the desktop.
//
// Truth: tests/rename-stamps-python-truth.py lifts the desktop's own
// statements by text (prev_name, sel, and the if-sel/elif block, an AST
// closure). This side runs main.js's OWN openProperties and itemOfShape,
// lifted by text, over a real Project (js/core/project.js), the forms stubbed
// to hand back what an untouched form would with the typed name in it
// (each form trims its name, as get_result strips it), and the real
// dropCatalogStampOnRename. Then: one 'Edit item' undo level, and Undo puts
// the stamp and the name back.
//
// Needs the desktop source (PTT_DESKTOP_SRC): it SKIPS without it.
// Run: node tests/rename-stamps.mjs
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';
import { Project } from '../js/core/project.js';
import { recompute } from '../js/core/measure.js';
import { dropCatalogStampOnRename } from '../js/core/classify.js';

const here = path.dirname(fileURLToPath(import.meta.url));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

let fails = 0;
let checks = 0;
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 700)}` : ''}`);
  return false;
}
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(kk => [kk, x[kk]])) : x));

function python(input) {
  return new Promise((res, rej) => {
    const p = execFile('python', ['-B', path.join(here, 'rename-stamps-python-truth.py'), DESKTOP_SRC],
      { maxBuffer: 1 << 26 }, (err, out, errText) => {
        if (!String(out || '').trim()) rej(new Error(errText || String(err)));
        else res(JSON.parse(out));
      });
    p.stdin.end(JSON.stringify(input));
  });
}

// ── the names typed ───────────────────────────────────────────────────────
// [old name, text typed in the Name box]. The text is what is IN the box on
// OK: the old name itself when he did not touch it.
const STAMP = { catalog_code: 'DF268', catalog_unit: 'EA', rate_unit: 'EA' };
const NAMES = [
  ['2x6 x 8\' DF', '2x6 x 8\' DF'],             // untouched
  ['2x6 x 8\' DF', '  2x6 x 8\' DF  '],         // spaces typed round it
  ['2x6 x 8\' DF  ', '2x6 x 8\' DF  '],         // stored with trailing spaces, untouched
  ['  Joists', 'Joists'],                       // stored with leading spaces, retyped bare
  ['2x6 x 8\' DF', '2x6 x 16\' DF'],             // renamed
  ['2x6 x 8\' DF', '2X6 X 8\' DF'],             // capitals are a new name (the desktop compares exactly)
  ['Joists', ''],                               // emptied
  ['', 'Joists'],                               // named for the first time
  ['Joists', 'Joists '],                   // an em space typed after it: Python strips it too
  ['Joists\x1c', 'Joists\x1c'],                 // an odd end character, untouched (JS trim keeps \x1c)
  ['Joists', 'Joists\x1c'],                     // ...typed after a clean name: Python strips it, JS trim does not
  ['Joists', 'Joists\u0085'],                   // ...and NEL, the same
  ['Joists﻿', 'Joists﻿'],             // ...and one JS trim takes (U+FEFF), untouched
];
const TYPES = [
  // [type, the form it opens (main.js openProperties), the desktop method that decides]
  ['area', 'askItem', '_edit_selected_properties'],
  ['polyline', 'askItem', '_edit_selected_properties'],
  ['count', 'askItem', '_edit_selected_properties'],
  ['tile', 'askTile', '_edit_selected_properties'],
  ['standalone', 'askStandalone', '_edit_standalone_item'],
];

const cases = [];
for (const [oldName, typed] of NAMES) {
  for (const [type, form, method] of TYPES) {
    cases.push({ m: { name: oldName, ...STAMP }, typed, type, form, method });
  }
  // a stored name of None: (m.get("name") or "")
  cases.push({ m: { ...STAMP }, typed, type: 'area', form: 'askItem', method: '_edit_selected_properties' });
}
// an item with no stamp at all: nothing to take off, nothing written
cases.push({ m: { name: 'Plain' }, typed: 'Plainer', type: 'area', form: 'askItem', method: '_edit_selected_properties' });
cases.push({ m: { name: 'Plain', catalog_code: '' }, typed: 'Plainer', type: 'standalone', form: 'askStandalone',
  method: '_edit_standalone_item' });

const T = await python({ cases: cases.map(c => ({ m: c.m, typed: c.typed })) });
if (T.error) {
  console.log(`    FAIL the desktop's rename statements could not be lifted and run:\n    ${T.error}`);
  console.log('\n1 check FAILED');
  process.exit(1);
}
console.log('-- 0. the desktop\'s own statements, lifted by text (an AST closure) --');
for (const [fn, reads] of Object.entries(T.reads)) {
  ok(`${fn}: the lifted lines read only m, name, dlg and what they bind`,
    canon(reads) === canon(['dlg', 'm', 'name', 'prev_name', 'sel']), canon(reads));
  ok(`${fn}: ...and are the freehand-rename rule (elif name.strip() != prev_name: pop both)`,
    /elif name\.strip\(\) != prev_name:/.test(T.blocks[fn])
    && /m\.pop\("catalog_code", None\)/.test(T.blocks[fn]) && /m\.pop\("catalog_unit", None\)/.test(T.blocks[fn])
    && !/rate_unit", None/.test(T.blocks[fn]), T.blocks[fn]);
}

// ── main.js's own openProperties and itemOfShape, lifted by text ──────────
const MAIN = (await readFile(new URL('../js/main.js', import.meta.url), 'utf-8')).replace(/\r\n/g, '\n');
const mainText = n => {
  const at = [`\nasync function ${n}(`, `\nfunction ${n}(`].map(h => MAIN.indexOf(h)).find(i => i >= 0);
  return at === undefined ? null : MAIN.slice(at + 1, MAIN.indexOf('\n}\n', at) + 2);
};
const FNS = ['openProperties', 'itemOfShape'];
const texts = FNS.map(mainText);
ok(`main.js has ${FNS.join(', ')}`, texts.every(Boolean));
ok('main.js imports dropCatalogStampOnRename from core/classify.js',
  /\nimport \{ dropCatalogStampOnRename \} from '\.\/core\/classify\.js';\n/.test(MAIN));

/** A job of one sheet holding `items`, through the real Project. */
function jobWith(items) {
  const p = new Project();
  p.loadFrom({ metadata: { page_labels: ['X1.0'] }, annotations: {},
    measurements: { 0: items }, pageCount: 1 });
  return p;
}
/** What each form hands back on OK with `typed` in its Name box and
 *  everything else as it opened (dialogs.js: the name trimmed). */
function formAnswer(form, m, typed) {
  const base = { name: typed.trim(), floor_level: m.floor_level || '', category: m.category || '',
    cost_type: m.cost_type || 'material', unit_cost: m.unit_cost ?? 0, color: m.color || [0.2, 0.6, 1, 0.35] };
  if (form === 'askItem') return { ...base, purpose: '', sub_category: '', notes: m.notes || '' };
  if (form === 'askTile') {
    return { ...base, tileWIn: 12, tileHIn: 12, groutIn: 0.125, pattern: 'grid', wastePct: 10, tilesPerBox: 0 };
  }
  if (form === 'askStandalone') {
    return { ...base, type: 'standalone', label: typed.trim(), qty: 2, value: 2, unit: 'each', sub_category: '',
      notes: '', points: [] };
  }
  if (form === 'askSlopeRoof') return { ...base, pitch: 6, sub_category: '', notes: '' };
  throw new Error(form);
}
async function runOpen(p, item, answer) {
  const said = [];
  const asked = [];
  // the Items list and the canvas redraw on the project's 'items-changed':
  // every OK must send it once (the item-not-on-a-sheet branch sends its own
  // since it stopped going through updateItem)
  const changed = [];
  const heard = e => changed.push(e.detail);
  p.addEventListener('items-changed', heard);
  const env = {
    app: { project: p, currentPage: 0 },
    controller: { readOnly: false, readOnlyReason: '', inActiveList: () => true },
    D: {
      askItem: async o => { asked.push('askItem'); return answer(o.existing); },
      askTile: async o => { asked.push('askTile'); return answer(o.existing); },
      askStandalone: async ex => { asked.push('askStandalone'); return answer(ex); },
      askSlopeRoof: async o => { asked.push('askSlopeRoof'); return answer(o.existing); },
      askOpening: async () => { asked.push('askOpening'); return null; },
    },
    recompute, dropCatalogStampOnRename,
    setStatus: t => said.push(t), sayToFinger: t => said.push(t),
    otherTakeoffItemWords: () => '', deleteName: m => m.name, refScaleWords: () => '',
  };
  const body = FNS.map((n, i) => `const ${n} = (${texts[i]});`).join('\n');
  // eslint-disable-next-line no-new-func
  const f = new Function('env', `with (env) { ${body}\nreturn openProperties; }`)(env);
  try {
    await f(item);
  } finally {
    p.removeEventListener('items-changed', heard);
  }
  return { said, asked, changed };
}

console.log('-- 1. OK with a name typed: the iPad keeps or drops the stamp as the desktop --');
const STAMP_KEYS = ['catalog_code', 'catalog_unit', 'rate_unit'];
const stampOf = m => Object.fromEntries(STAMP_KEYS.filter(k => k in m).map(k => [k, m[k]]));
let dropped = 0;
let kept = 0;
for (let i = 0; i < cases.length; i += 1) {
  const c = cases[i];
  const want = T.out[i][c.method];
  const shapeFor = { area: { points: [[0, 0], [100, 0], [100, 100]] }, polyline: { points: [[0, 0], [100, 0]] },
    count: { points: [[5, 5], [9, 9]] }, tile: { points: [[0, 0], [100, 0], [100, 100]] },
    standalone: { points: [] } };
  const item = { _uid: 'm1', type: c.type, ppf: 10, visible: true, value: 1, ...shapeFor[c.type], ...c.m };
  const p = jobWith([item]);
  const live = () => p.findItem('m1').item;
  const before = canon(live());
  const { asked, changed } = await runOpen(p, live(), ex => formAnswer(c.form, ex, c.typed));
  const label = `${c.type} ${JSON.stringify(c.m.name ?? null)} -> typed ${JSON.stringify(c.typed)}`;
  ok(`${label}: main.js opens ${c.form}`, canon(asked) === canon([c.form]), canon(asked));
  ok(`${label}: the Items list is told once ('items-changed')`, changed.length === 1, canon(changed));
  ok(`${label}: the stamp after OK == the desktop's ${c.method}`,
    canon(stampOf(live())) === canon(want), `web ${canon(stampOf(live()))}\n         desktop ${canon(want)}`);
  if ('catalog_code' in want) kept += 1; else if ('catalog_code' in c.m) dropped += 1;
  ok(`${label}: one undo level, 'Edit item'`, p._undo.length === 1 && p.undoLabel === 'Edit item',
    canon(p._undo.map(u => u.label)));
  p.undo();
  ok(`${label}: Undo puts the item back as it was, stamp and name`, canon(live()) === before,
    `${canon(live())}\n         vs ${before}`);
}
ok(`the cases both drop (${dropped}) and keep (${kept}) a stamp`, dropped >= 10 && kept >= 10);

console.log('-- 2. what the desktop keeps: a slope roof and a run of a multi-sheet item --');
{
  // a slope roof: the desktop's slope form keeps the stamp (43958-43987)
  const roof = { _uid: 'm1', type: 'slope_area', ppf: 10, visible: true, flat_area: 100, value: 110, pitch: 4,
    points: [[0, 0], [100, 0], [100, 100]], name: 'Roof A', ...STAMP };
  const p = jobWith([roof]);
  await runOpen(p, p.findItem('m1').item, ex => formAnswer('askSlopeRoof', ex, 'Roof B'));
  const r = p.findItem('m1').item;
  ok('a slope roof renamed keeps its stamp (the desktop\'s slope form does not take it off)',
    r.name === 'Roof B' && canon(stampOf(r)) === canon(STAMP), canon(r));
}
{
  // a run's form is its main shape's (itemOfShape): the main shape's stamp
  // goes, the run's own record is not written by the stamp rule
  const main = { _uid: 'm1', type: 'polyline', ppf: 10, visible: true, value: 1, points: [[0, 0], [9, 0]],
    name: 'Wall', group_id: 'g1', ...STAMP };
  const run = { _uid: 'm2', type: 'polyline', ppf: 10, visible: true, value: 1, points: [[0, 0], [9, 0]],
    name: 'Wall', group_id: 'g1', group_child: true, catalog_code: 'RUN', catalog_unit: 'LF' };
  const p = new Project();
  p.loadFrom({ metadata: { page_labels: ['X1.0', 'X2.0'] }, annotations: {},
    measurements: { 0: [main], 1: [run] }, pageCount: 2 });
  await runOpen(p, p.findItem('m2').item, ex => formAnswer('askItem', ex, 'Wall B'));
  const mm = p.findItem('m1').item;
  const rr = p.findItem('m2').item;
  ok('a run opened: its MAIN shape is renamed and its stamp goes (rate_unit stays)',
    mm.name === 'Wall B' && canon(stampOf(mm)) === canon({ rate_unit: 'EA' }), canon(mm));
  ok('...and the run\'s own record is not touched by the stamp rule', rr.catalog_code === 'RUN'
    && rr.catalog_unit === 'LF' && rr.name === 'Wall', canon(rr));
}

console.log('-- 3. the wiring, by text --');
{
  const op = texts[0] || '';
  const uses = op.match(/dropCatalogStampOnRename\(/g) || [];
  ok('openProperties takes the stamp off in three places: the item not on a sheet, the tile, every askItem item',
    uses.length === 3, String(uses.length));
  ok('...each inside a transact (one undo level with the edit), before the new name is written',
    /transact\('Edit item', \(\) => \{\n\s+dropCatalogStampOnRename\(found\.item, patch\.name\);\n\s+Object\.assign\(found\.item, patch\);/.test(op)
    && /dropCatalogStampOnRename\(item, patch\.name\);\n\s+Object\.assign\(item, \{\n\s+tile_w_in/.test(op)
    && /dropCatalogStampOnRename\(item, rest\.name\);\n\s+Object\.assign\(item, rest\);/.test(op), op.slice(0, 200));
  const slope = op.slice(op.indexOf("item.type === 'slope_area'"), op.indexOf("item.type === 'tile'"));
  ok('...and not in the slope roof\'s or a pin\'s branch', slope.length > 0 && !/dropCatalogStampOnRename/.test(slope)
    && !/dropCatalogStampOnRename/.test(op.slice(op.indexOf("item.type === 'window'"), op.indexOf("item.type === 'slope_area'"))));
}

console.log(fails
  ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- a name retyped on the iPad takes the item off its catalog row exactly where the desktop's own statements do; one Undo puts it back (live differential run)`);
process.exit(fails ? 1 : 0);
