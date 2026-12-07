// A PRICE THE iPAD PUTS ON A BOARD FOLLOWS THE BOARD WHEN THE DESKTOP
// RE-FRAMES IT (desktop 3.11).
//
// Desktop 3.11: re-framing an item to a new board length (8' joists bought
// as 16', a wall made 9' high) carries a price typed on a board to the new
// board per foot, to the cent, and the line's floor, cost type and
// sub-category with it; a name, a note or a typed quantity does not, and its
// words say so. The iPad makes no framed lines and re-frames nothing -- it
// only edits a line in the Materials manager -- so what must hold is: a line
// the iPad edited and saved is EXACTLY the line the desktop's own Materials
// manager makes from the same edit, and the desktop's re-frame of it says
// and does what it says and does for its own.
//
// Truth: tests/board-price-follows-python-truth.py imports framing.py (its
// engine, refresh_materials and words) and lifts the desktop's Materials
// manager (_edit_item, accept) and price box (_by_box, _unit_cost_out) by
// text, with a real QDoubleSpinBox. This side runs the web's own editing
// functions (assemblies.js priceShown / priceOut / mergeEdit /
// materialsResult), the real Project.setMaterials (one 'Materials' level)
// and the web's file writer and reader (py-json) on the engine's own lines.
//
// Cases: a price alone; a price with a floor, Labor and a sub-category; a
// price with a new name, a typed quantity and a note; a floor and Labor on
// an unpriced board; OK on an untouched form; a wall's precut stud
// ($4.10 -> $4.63); a price of one cent; a price typed on a half cent (Qt's
// box refuses the third decimal as it is typed: $0.12). Plus a scan: no web module writes framing_key or
// framing_gen (the engine's marks are the desktop's alone).
//
// Needs the desktop source (PTT_DESKTOP_SRC): it SKIPS without it.
// Run: node tests/board-price-follows.mjs
import { execFile } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';
import { priceShown, priceOut, mergeEdit, materialsResult } from '../js/ui/assemblies.js';
import { isLaborCost } from '../js/core/framing-lines.js';
import { parsePyJson, stringifyPyJson } from '../js/core/py-json.js';
import { Project } from '../js/core/project.js';

const here = path.dirname(fileURLToPath(import.meta.url));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

let fails = 0;
let checks = 0;
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 900)}` : ''}`);
  return false;
}
const J = v => JSON.stringify(v);

function python(args, input) {
  return new Promise((res, rej) => {
    const p = execFile('python', ['-B', path.join(here, 'board-price-follows-python-truth.py'), DESKTOP_SRC, ...args],
      { maxBuffer: 1 << 27 }, (err, out, errText) => {
        if (!String(out || '').trim()) rej(new Error(errText || String(err)));
        else res(JSON.parse(out));
      });
    p.stdin.end(input === undefined ? '' : JSON.stringify(input));
  });
}

const LINES = await python(['--lines']);
if (LINES.error) {
  console.log(`    FAIL the desktop's engine could not be run:\n    ${LINES.error}`);
  process.exit(1);
}

// ── the web's own edit, as its Materials manager makes it ─────────────────
/** What editLine's OK hands over for a form opened on `ex` with `over` typed
 *  in it (assemblies.js editLine accept(): each box as it opened, trimmed;
 *  the price box through priceOut). Checked against editLine's text below. */
function formPatch(ex, over = {}) {
  const f = {
    name: String(ex.name || '').trim(), purpose: String(ex.purpose || '').trim(),
    qty: Number(String(ex.qty ?? ex.qty_per ?? 1)) || 0,
    qty_mode: ex.qty_mode ?? 'total', unit: String(ex.unit || 'each').trim() || 'each',
    typed: String(priceShown(ex)), cost_type: isLaborCost(ex.cost_type || 'material') ? 'labor' : 'material',
    floor_level: String(ex.floor_level || '').trim(), category: String(ex.category || '').trim(),
    sub_category: String(ex.sub_category || '').trim(), notes: ex.notes || '',
    ...over,
  };
  const { typed, ...rest } = f;
  return { ...rest, unit_cost: priceOut(ex, typed, f.unit) };
}
const PICKS = {
  joist: l => l.purpose === 'Floor joists',
  stud: l => /DF Stud$/.test(l.name || ''),
};
/** The Materials manager over a framed item: Edit on every picked line, OK
 *  (Project.setMaterials, one level), then the file written and read back. */
function webEdit(lines, pick, over) {
  const p = new Project();
  p.loadFrom({ metadata: { page_labels: ['X1.0'] }, annotations: {}, pageCount: 1,
    measurements: { 0: [{ _uid: 'm1', type: 'area', value: 336, ppf: 10, visible: true,
      points: [[0, 0], [240, 0], [240, 140], [0, 140]], associated_items: lines.map(l => ({ ...l })) }] } });
  const item = p.findItem('m1').item;
  const ls = item.associated_items.map(l => ({ ...l })).map(l => (PICKS[pick](l) ? mergeEdit(l, formPatch(l, over)) : l));
  p.setMaterials('m1', materialsResult(item, ls, []), { label: 'Materials' });
  const levels = p._undo.map(u => u.label);
  // what the desktop reads: the item's own fields as the file carries them
  const saved = parsePyJson(stringifyPyJson(p.findItem('m1').item));
  const out = { type: saved.type, value: saved.value, associated_items: saved.associated_items };
  for (const k of ['framing_suppressed', 'framing_line_adds']) if (k in saved) out[k] = saved[k];
  return { out, levels };
}

const CASES = [
  { name: 'a price alone', from: 'L8', to: 'L16', pick: 'joist', over: { typed: '7.60' } },
  { name: 'a price, a floor, Labor and a sub-category', from: 'L8', to: 'L16', pick: 'joist',
    over: { typed: '7.60', floor_level: '2nd Floor', cost_type: 'labor', sub_category: 'Joists' } },
  { name: 'a price, a new name, a typed quantity and a note', from: 'L8', to: 'L16', pick: 'joist',
    over: { typed: '7.60', name: 'DF268-SKU yard', qty: 43, notes: 'my note' } },
  { name: 'a floor and Labor on an unpriced board', from: 'L8', to: 'L16', pick: 'joist',
    over: { floor_level: '2nd Floor', cost_type: 'labor' } },
  { name: 'OK on an untouched form', from: 'L8', to: 'L16', pick: 'joist', over: {} },
  { name: 'a wall\'s precut stud at $4.10, the wall made 9\' high', from: 'W8', to: 'W9', pick: 'stud',
    over: { typed: '4.10' } },
  { name: 'a price of one cent', from: 'L8', to: 'L16', pick: 'joist', over: { typed: '0.01' } },
  { name: 'a price on a half cent ($0.125 typed: the desktop\'s box refuses the third decimal and holds $0.12)', from: 'L8', to: 'L16', pick: 'joist',
    over: { typed: '0.125' } },
];
const webOf = {};
for (const c of CASES) {
  const { out, levels } = webEdit(LINES[c.from], c.pick, c.over);
  webOf[c.name] = out;
  ok(`${c.name}: the iPad's edit is one 'Materials' undo level`, J(levels) === J(['Materials']), J(levels));
}
const T = await python(['--judge'], { lines: LINES, cases: CASES.map(c => ({ ...c, web: webOf[c.name] })) });
if (T.error) {
  console.log(`    FAIL the desktop's Materials manager could not be lifted and run:\n    ${T.error}`);
  process.exit(1);
}

console.log(`-- 1. the iPad's edit == the desktop's own Materials manager's (price box: ${
  T.rows[0] && T.rows[0].spin === 'qt' ? 'a real QDoubleSpinBox' : "Qt's rule by Decimal"}) --`);
const byName = Object.fromEntries(T.rows.map(r => [r.case, r]));
for (const c of CASES) {
  const r = byName[c.name];
  ok(`${c.name}: the saved item, line for line and field for field, is the desktop's`, r.editSame, J(r.editDiff));
}

console.log('-- 2. the desktop re-frames it: the same lines, the same words as its own --');
for (const c of CASES) {
  const r = byName[c.name];
  ok(`${c.name}: after the re-frame, the whole item is the desktop's own`, r.reframeSame, J(r.reframeDiff));
  ok(`${c.name}: ...and the words said are the desktop's own`, J(r.webWords) === J(r.deskWords),
    `web ${J(r.webWords)}\n         desktop ${J(r.deskWords)}`);
}

console.log('-- 3. what 3.11 does, seen on the iPad\'s lines (the desktop\'s numbers) --');
const after = n => byName[n].webAfter;
const words = n => byName[n].webWords;
// [name, qty, unit_cost, floor_level, cost_type, sub_category, qty_override]
ok('a price alone: $7.60 an 8\' board is $15.20 a 16\' board, 20 boards',
  J(after('a price alone')) === J([["2x6 x 16' DF", 20, 15.2, '', 'material', '', null]]), J(after('a price alone')));
ok('...said: per board before and after, the money the same',
  words('a price alone').length === 1 && /your \$7\.60 a board .* is now \$15\.20 a board .*\$304\.00 for 40 boards before, \$304\.00 for 20 boards now$/
    .test(words('a price alone')[0]), J(words('a price alone')));
ok('a price, a floor, Labor and a sub-category: all four follow the board',
  J(after('a price, a floor, Labor and a sub-category'))
  === J([["2x6 x 16' DF", 20, 15.2, '2nd Floor', 'labor', 'Joists', null]]),
  J(after('a price, a floor, Labor and a sub-category')));
ok('...said: "and it stays on 2nd Floor, the Joists sub-category, Labor"',
  /and it stays on 2nd Floor, the Joists sub-category, Labor$/.test(words('a price, a floor, Labor and a sub-category')[0] || ''),
  J(words('a price, a floor, Labor and a sub-category')));
ok('a price, a new name, a typed quantity and a note: the price follows, the name, note and quantity do not',
  J(after('a price, a new name, a typed quantity and a note'))
  === J([["2x6 x 16' DF", 20, 15.2, '', 'material', '', null]]),
  J(after('a price, a new name, a typed quantity and a note')));
ok('...said: they are not on the new board',
  /the name you gave the old board \(DF268-SKU yard\), your note and the quantity you typed \(43 boards\) are not on the new board/
    .test(words('a price, a new name, a typed quantity and a note')[0] || ''),
  J(words('a price, a new name, a typed quantity and a note')));
ok('a floor and Labor on an unpriced board: kept, and said',
  J(after('a floor and Labor on an unpriced board')) === J([["2x6 x 16' DF", 20, 0, '2nd Floor', 'labor', '', null]])
  && J(words('a floor and Labor on an unpriced board'))
  === J(["2x6 x 16' DF keeps your 2nd Floor and Labor settings from 2x6 x 8' DF"]),
  J([after('a floor and Labor on an unpriced board'), words('a floor and Labor on an unpriced board')]));
ok('OK on an untouched form: nothing follows, nothing is said',
  J(words('OK on an untouched form')) === '[]'
  && J(after('OK on an untouched form')) === J([["2x6 x 16' DF", 20, 0, '', 'material', '', null]]),
  J([after('OK on an untouched form'), words('OK on an untouched form')]));
ok('a precut stud: $4.10 on 92-5/8" is $4.63 on 104-5/8"',
  J(after('a wall\'s precut stud at $4.10, the wall made 9\' high').map(r => [r[0], r[2]]))
  === J([['2x6 x 104-5/8" DF Stud', 4.63]]), J(after('a wall\'s precut stud at $4.10, the wall made 9\' high')));
ok('a price of one cent: two cents on the 16\' board',
  J(after('a price of one cent').map(r => r[2])) === J([0.02]), J(after('a price of one cent')));
ok('a price typed on a half cent: the box held $0.12, the 16\' board $0.24',
  J(byName['a price on a half cent ($0.125 typed: the desktop\'s box refuses the third decimal and holds $0.12)'].before.map(r => r[2])) === J([0.12])
  && J(after('a price on a half cent ($0.125 typed: the desktop\'s box refuses the third decimal and holds $0.12)').map(r => r[2])) === J([0.24]),
  J(byName['a price on a half cent ($0.125 typed: the desktop\'s box refuses the third decimal and holds $0.12)']));

console.log('-- 4. by text: the form hands over what formPatch models; no web module writes the engine\'s marks --');
{
  const A = (await readFile(new URL('../js/ui/assemblies.js', import.meta.url), 'utf-8')).replace(/\r\n/g, '\n');
  const acc = A.slice(A.indexOf('    const accept = () => {\n      const n = name.value.trim();'));
  const closeBlock = acc.slice(acc.indexOf('close({'), acc.indexOf('});') + 3);
  ok('editLine\'s OK hands over name, purpose, qty, qty_mode, unit, unit_cost (priceOut), cost_type, floor_level, '
    + 'category, sub_category, notes -- and nothing else',
  J([...closeBlock.matchAll(/^\s+(\w+):/gm)].map(m => m[1]))
    === J(['name', 'purpose', 'qty', 'qty_mode', 'unit', 'unit_cost', 'cost_type', 'floor_level', 'category',
      'sub_category', 'notes'])
    && /unit_cost: unitCostOut\(\),/.test(closeBlock)
    && /const unitCostOut = \(\) => priceOut\(ex, unitCost\.value, unit\.value_\(\)\);/.test(A), closeBlock);
  const files = [];
  const walk = async d => {
    for (const e of await readdir(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) await walk(f);
      else if (e.name.endsWith('.js')) files.push(f);
    }
  };
  await walk(path.join(here, '..', 'js'));
  const writes = [];
  for (const f of files) {
    const t = await readFile(f, 'utf-8');
    t.split('\n').forEach((ln, i) => {
      if (/\bframing_(key|gen)\b\s*(=(?!=)|:(?!:))|\[\s*['"]framing_(key|gen)['"]\s*\]\s*=(?!=)|delete\s+[\w.]+\.framing_(key|gen)\b/.test(ln)
        && !/^\s*(\/\/|\*)/.test(ln)) writes.push(`${path.relative(path.join(here, '..'), f)}:${i + 1}: ${ln.trim()}`);
    });
  }
  ok(`no web module writes framing_key or framing_gen (${files.length} modules read)`, files.length > 30 && !writes.length,
    writes.join('\n         '));
}

console.log(fails
  ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- a board the iPad priced is the desktop's own line, and the desktop's re-frame carries its price, floor and Labor as for its own (live differential run)`);
process.exit(fails ? 1 : 0);
