// NAIL BOXES ROUND TRIP, through both real programs (desktop 3.10).
//
//   1. The DESKTOP (pdf_fast_viewer.py, offscreen) makes floors whose nail
//      lines it pools by the NAIL: the 16d renamed to the yard's SKU on one
//      floor at the same box price as the other (one set of boxes), the 8d
//      renamed and priced two ways (apart), a counted line made Labor on one
//      floor (apart), a labor line and a material line of his own, and a
//      box line that remembers the count he typed before he unticked Count
//      (box_qty_from_count). Saved: its nail stamp and fingerprint with it.
//   2. THIS APP opens it and reads the counted lines and their boxes as the
//      desktop's _job_lines and _job_box_money do, field by field.
//   3. Saved untouched, twice: the same bytes; the desktop reopens it
//      unchanged, says nothing (no nail note, no heal), and holds every item
//      key for key, the remembered count and both metadata keys included.
//   4. THIS APP edits lines that are not nails (a labor price, a material
//      price) and saves twice: the same bytes; the desktop reopens it in
//      silence, as its own Materials manager leaves the same edits.
//   5. THIS APP types a box quantity over the remembered line: the record
//      goes, as the desktop's own Materials manager drops it; both saves
//      open on the desktop with the same words and the same items.
//
// Needs the desktop source and its Python (PyQt5, PIL); SKIPS otherwise.
// Nothing it writes is kept: a temp folder, removed at the end.
//
// Run: node tests/nail-pool-round-trip.mjs
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openProject, writeProject } from '../js/core/takeoff-file.js';
import { Project } from '../js/core/project.js';
import { PageStore } from '../js/core/page-store.js';
import { jobLines, poolPlanOf } from '../js/ui/reports.js';
import * as FLL from '../js/core/framing-lines.js';
import { mergeEdit, materialsResult } from '../js/ui/assemblies.js';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const driver = path.join(here, 'desktop-round-trip.py');

let fails = 0;
let checks = 0;
function eq(label, got, want) {
  checks += 1;
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) return true;
  fails += 1;
  console.log(`FAIL ${label}\n  got  ${a.slice(0, 1500)}\n  want ${b.slice(0, 1500)}`);
  return false;
}
const ok = (label, cond, detail = '') => {
  checks += 1;
  if (cond) return true;
  fails += 1;
  console.log(`FAIL ${label}${detail ? `\n  ${String(detail).slice(0, 1500)}` : ''}`);
  return false;
};

if (!(await haveDesktopSource())) skip('the desktop source (PTT_DESKTOP_SRC)');

async function desktop(...args) {
  let stdout = '';
  try {
    ({ stdout } = await run('python', ['-B', driver, ...args], {
      maxBuffer: 1 << 26, windowsHide: true, timeout: 300000,
      env: { ...process.env, PTT_DESKTOP_SRC: DESKTOP_SRC, QT_QPA_PLATFORM: 'offscreen' },
    }));
  } catch (err) {
    const msg = `${err.stdout || ''}${err.stderr || ''}`;
    if (/No module named '(PyQt5|PIL|fitz|OpenGL)/.test(msg)) {
      skip(`the desktop app's Python packages (${msg.match(/No module named '([^']+)'/)[1]})`);
    }
    throw new Error(`desktop ${args[0]} failed:\n${msg.slice(-3000)}`);
  }
  const line = stdout.split('\n').reverse().find(l => l.startsWith('JSON: '));
  if (!line) throw new Error(`desktop ${args[0]} printed no result:\n${stdout.slice(-3000)}`);
  return JSON.parse(line.slice(6));
}

const loadT = f => {
  const p = new Project();
  p.loadFrom({ metadata: f.metadata, annotations: f.annotations, measurements: f.measurements,
    pageCount: f.pageCount, revisionCounts: f.revisions.map(s => s.length) });
  const s = new PageStore();
  s.setFromProject(f);
  return [p, s];
};
const saveOf = async (p, s) => new Uint8Array(await (await writeProject({ metadata: p.buildSaveMetadata(),
  pageSources: s.saveSources(), revisionSources: s.saveRevisionSources() })).arrayBuffer());
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// an open that puts nothing right and says nothing: no unsaved mark, no heal,
// no price sentence (the nail note is one), no question
const quiet = c => c.unsaved === false && (c.heard || []).every(([, t]) => t === '') && !(c.asked || []).length;
const NAIL_NOTE = /Opened with this version's nail rules/;
// the one key this app adds: `visible: true` where a desktop item has none
// (spec G10, read the same by both programs)
const seen = rows => rows.map(([l, m]) => [l, Object.fromEntries(Object.entries(m)
  .filter(([k, v]) => !(k === 'visible' && v === true)))]);
const formOf = (ex, changes) => ({   // what assemblies.js editLine closes with
  name: String(ex.name || '').trim(), purpose: String(ex.purpose || '').trim(),
  qty: Number(ex.qty ?? ex.qty_per ?? 1) || 0,
  qty_mode: ex.qty_mode ?? (('qty_per' in ex && !('qty_mode' in ex)) ? 'per_unit' : 'total'),
  unit: String(ex.unit || 'each').trim() || 'each', unit_cost: Number(ex.unit_cost ?? 0) || 0,
  cost_type: ex.cost_type || 'material', floor_level: String(ex.floor_level || '').trim(),
  category: String(ex.category || '').trim(), sub_category: String(ex.sub_category || '').trim(),
  notes: ex.notes || '', ...changes });
/** The pool as check-310 prints it, from this app's own readers. */
const poolOf = project => FLL.jobBoxMoney(jobLines(project), poolPlanOf(project)).map(r => ({
  name: r.name, names: [...r.names], ctype: r.ctype, boxes: r.boxes,
  money: Math.round(r.money * 1e6) / 1e6, why: r.why, lines: r.lines }));

const dir = await mkdtemp(path.join(tmpdir(), 'ptt-nailtrip-'));
try {
  console.log('-- 1. the desktop 3.10 makes the job --');
  const made = path.join(dir, 'nails.takeoff');
  await desktop('make-310', made);
  const c0 = await desktop('check-310', made);
  ok('it opens on the desktop in silence (its own save holds the fingerprint of what pooling changed)',
    quiet(c0), JSON.stringify([c0.unsaved, c0.heard, c0.asked]));
  ok('...and the pooling changes something on this job, so a note WOULD be said without the fingerprint',
    NAIL_NOTE.test(c0.poolWords) && c0.stamp === 'nail' && c0.seen && c0.seen === c0.poolPrint,
    JSON.stringify([c0.poolWords, c0.stamp, c0.seen, c0.poolPrint]));
  const yard = c0.pool.find(r => r.names.length === 2);
  ok('the job: one nail under two names at one price shares one box; priced two ways and labor stay apart',
    yard && yard.boxes === 1 && c0.pool.some(r => r.name === '8D YARD') && c0.pool.some(r => r.ctype === 'labor')
    && c0.pool.filter(r => r.names.length === 1).length === 4, JSON.stringify(c0.pool));
  ok('...a labor line and a material line of his own ride along',
    JSON.stringify(c0.rows).includes('"Framing labor"') && JSON.stringify(c0.rows).includes('"Glue"'));
  ok('...and Floor C\'s box line remembers the 6,000 he typed (box_qty_from_count)',
    JSON.stringify(c0.fromCount['Floor C']) === JSON.stringify([['16d gun nail 3-1/2x.131 2500ct',
      { count: 6000, boxes: 3 }]]), JSON.stringify(c0.fromCount));

  console.log('-- 2. this app reads its nails as the desktop does --');
  const bytes0 = await readFile(made);
  const [pa, sa] = loadT(await openProject(new Blob([bytes0])));
  eq('the counted lines == _job_lines: name, box size, count, box price, money, nail, cost type',
    jobLines(pa), c0.entries);
  eq('their boxes == _job_box_money with the job\'s plan: names, boxes, money, why', poolOf(pa), c0.pool);
  ok('the file\'s nail stamp and fingerprint are read as they are',
    pa.metadata.nail_boxes_pooled_by === 'nail' && pa.metadata.nail_boxes_pool_seen === c0.seen,
    JSON.stringify([pa.metadata.nail_boxes_pooled_by, pa.metadata.nail_boxes_pool_seen]));

  console.log('-- 3. saved untouched: the desktop reopens it unchanged and silent --');
  const b1 = await saveOf(pa, sa);
  ok('this app saves it twice: the same bytes', same(b1, await saveOf(pa, sa)));
  const p1 = path.join(dir, 'nails-web.takeoff');
  await writeFile(p1, b1);
  const c1 = await desktop('check-310', p1);
  ok('the desktop reopens this app\'s save in silence: no nail note, no heal', quiet(c1),
    JSON.stringify([c1.unsaved, c1.heard, c1.asked]));
  eq('...every item key for key, the remembered count among them', seen(c1.rows), seen(c0.rows));
  eq('...the nail stamp and fingerprint kept', [c1.stamp, c1.seen], [c0.stamp, c0.seen]);
  eq('...the remembered count still read as his', c1.fromCount, c0.fromCount);
  eq('...the same boxes and the same estimate', [c1.pool, c1.estimate], [c0.pool, c0.estimate]);

  // the edits of steps 4 and 5, here and by the desktop's own doors
  const main = (p, name) => [...p.allItems()].map(([, m]) => m).find(m => m.name === name && !m.group_child);
  const manage = (p, item, plan, edits) => {
    const lines = (item.associated_items || []).map(l => ({ ...l }));
    const suppressed = Array.isArray(item.framing_suppressed) ? [...item.framing_suppressed] : [];
    const desk = [];
    for (const [pick, change] of plan) {
      const i = lines.findIndex(pick);
      if (!ok('a line to edit is there', i >= 0, String(pick))) continue;
      const form = formOf(lines[i], change);
      desk.push({ do: 'edit', key: FLL.lineKey(lines[i]), mark: null, form });
      lines[i] = mergeEdit(lines[i], form);
    }
    p.setMaterials(item._uid, materialsResult(item, lines, suppressed));
    edits.push({ op: 'materials', item: item.name, lines: desk });
  };
  // the desktop's edit-floor finds a line by its engine key; a line of his
  // own has none, so the key must still name one line only
  const oneKey = (item, l) => (item.associated_items || []).filter(x => FLL.lineKey(x) === FLL.lineKey(l)).length === 1;

  console.log('-- 4. this app edits lines that are not nails --');
  {
    const [pe, se] = loadT(await openProject(new Blob([bytes0])));
    const edits = [];
    const fa = main(pe, 'Floor A');
    const fb = main(pe, 'Floor B');
    ok('the labor and material lines can be found by their key on the desktop',
      oneKey(fa, fa.associated_items.find(l => l.name === 'Framing labor'))
      && oneKey(fb, fb.associated_items.find(l => l.name === 'Glue')));
    manage(pe, fa, [[l => l.name === 'Framing labor', { unit_cost: 1.75 }]], edits);
    manage(pe, fb, [[l => l.name === 'Glue', { unit_cost: 7.25 }]], edits);
    const b2 = await saveOf(pe, se);
    ok('this app saves the edited job twice: the same bytes', same(b2, await saveOf(pe, se)));
    ok('...its nail stamp, fingerprint and remembered count untouched',
      pe.metadata.nail_boxes_pooled_by === 'nail' && pe.metadata.nail_boxes_pool_seen === c0.seen
      && main(pe, 'Floor C').associated_items.some(l => FLL.QTY_FROM_COUNT_KEY in l));
    const p2 = path.join(dir, 'nails-web-edited.takeoff');
    await writeFile(p2, b2);
    const editsPath = path.join(dir, 'edits-4.json');
    await writeFile(editsPath, JSON.stringify(edits));
    const p3 = path.join(dir, 'nails-desk-edited.takeoff');
    await desktop('edit-floor', made, editsPath, p3);
    const c2 = await desktop('check-310', p2);
    const c3 = await desktop('check-310', p3);
    ok('the desktop reopens this app\'s edited save in silence: no nail note, no heal', quiet(c2),
      JSON.stringify([c2.unsaved, c2.heard, c2.asked]));
    ok('...as it reopens its own edits', quiet(c3), JSON.stringify([c3.unsaved, c3.heard, c3.asked]));
    eq('...every item as the desktop\'s own Materials manager leaves it', seen(c2.rows), seen(c3.rows));
    eq('...the stamp, fingerprint, remembered count, boxes and estimate the same',
      [c2.stamp, c2.seen, c2.fromCount, c2.pool, c2.estimate], [c3.stamp, c3.seen, c3.fromCount, c3.pool, c3.estimate]);
    ok('...and the prices took', JSON.stringify(c2.rows).includes('"unit_cost": 1.75')
      || JSON.stringify(c2.rows).includes('"unit_cost":1.75'), '');
  }

  console.log('-- 5. a box quantity typed over the remembered line --');
  {
    const [pe, se] = loadT(await openProject(new Blob([bytes0])));
    const edits = [];
    const fc = main(pe, 'Floor C');
    const rem = fc.associated_items.find(l => FLL.QTY_FROM_COUNT_KEY in l);
    ok('the remembered line can be found by its key on the desktop', rem && oneKey(fc, rem));
    manage(pe, fc, [[l => FLL.QTY_FROM_COUNT_KEY in l, { qty: 4 }]], edits);
    const after = main(pe, 'Floor C').associated_items.find(l => FLL.lineKey(l) === FLL.lineKey(rem));
    ok('this app drops the remembered count: the 4 boxes are his own',
      after && !(FLL.QTY_FROM_COUNT_KEY in after) && after.qty_override === 4, JSON.stringify(after));
    const b4 = await saveOf(pe, se);
    ok('this app saves it twice: the same bytes', same(b4, await saveOf(pe, se)));
    const p4 = path.join(dir, 'nails-web-typed.takeoff');
    await writeFile(p4, b4);
    const editsPath = path.join(dir, 'edits-5.json');
    await writeFile(editsPath, JSON.stringify(edits));
    const p5 = path.join(dir, 'nails-desk-typed.takeoff');
    await desktop('edit-floor', made, editsPath, p5);
    const c4 = await desktop('check-310', p4);
    const c5 = await desktop('check-310', p5);
    eq('the desktop reads no remembered count on Floor C, as after its own edit', c4.fromCount, c5.fromCount);
    ok('...none at all', Object.values(c4.fromCount).every(v => !v.length), JSON.stringify(c4.fromCount));
    eq('...every item as the desktop\'s own Materials manager leaves it', seen(c4.rows), seen(c5.rows));
    eq('...and it opens both with the same words', [c4.unsaved, c4.heard, c4.asked], [c5.unsaved, c5.heard, c5.asked]);
    eq('...the same boxes and estimate', [c4.pool, c4.estimate], [c5.pool, c5.estimate]);
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}

console.log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- a desktop 3.10 job of one nail under several names opens, edits and saves here, and the desktop reopens it as its own, in silence`);
process.exit(fails ? 1 : 0);
