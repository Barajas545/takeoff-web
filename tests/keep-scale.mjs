// A NEW SHEET SCALE CHANGES NO ITEM -- his rule of 2026-11-30, for both
// programs: "Every item keeps its scale, even if the sheet scale is changed."
//
//   1. Project.setPageScale sets the sheet's scale (and the document's, for
//      what is drawn next) and touches no item: value, ppf, scale, label,
//      perimeter, own_value -- on that sheet, every other one, every takeoff.
//      One undo step, through markDirty.
//   2. Undo and Redo of a scale change say 'scale-changed', so the scale box
//      and its readout follow; an Undo that moved no scale does not.
//   3. Re-measured later (a vertex drag: recompute), an old shape is measured
//      at ITS OWN ppf, as the desktop's _recalc_value at _framing_ppf; a new
//      one at the sheet's new scale.
//   4. The file's own ppf stamps are still written back on save (they are
//      still the items'), and a web-drawn item's stamp still is not.
//   5. Nothing that sets a scale re-values: no restampPage, no question in
//      main.js, calibration goes through setPageScale.
//
// Run: node tests/keep-scale.mjs
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project } from '../js/core/project.js';
import { recompute } from '../js/core/measure.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
let fails = 0;
let checks = 0;
function ok(label, cond, detail) {
  checks += 1;
  if (cond) return;
  fails += 1;
  console.log(`FAIL ${label}${detail === undefined ? '' : `\n  ${detail}`}`);
}
const eq = (label, got, want) => ok(label, JSON.stringify(got) === JSON.stringify(want),
  `got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`);

const job = () => {
  const p = new Project();
  p.loadFrom({
    metadata: { dpi: 150, pixels_per_foot: 37.5, page_scales: { 0: 37.5, 1: 37.5 } },
    measurements: {
      0: [
        { type: 'area', name: 'Floor', points: [[0, 0], [375, 0], [375, 375], [0, 375]], value: 100, perimeter: 40,
          ppf: 37.5, scale: '1/4"', visible: true },
        { type: 'polyline', name: 'Wall', points: [[0, 0], [375, 0], [375, 375]], value: 20, ppf: 37.5,
          scale: '1/4"', visible: true },
        { type: 'slope_area', name: 'Roof', points: [[0, 0], [375, 0], [375, 375], [0, 375]], pitch: 12,
          value: 141.42135623730948, flat_area: 100, ppf: 37.5, scale: '1/4"', visible: true },
        // drawn at another scale before (a detail at 1"); no stamp from the file
        { type: 'distance', name: 'Detail', points: [[0, 0], [300, 0]], value: 2, visible: true },
        { type: 'count', name: 'Posts', points: [[10, 10], [20, 20]], value: 2, visible: true },
        // another takeoff's
        { type: 'area', name: 'Deck', points: [[0, 0], [375, 0], [375, 375], [0, 375]], value: 100, ppf: 37.5,
          scale: '1/4"', visible: true, takeoff_list: 'tl-deck' },
      ],
      1: [
        { type: 'distance', name: 'Run', points: [[0, 0], [375, 0]], value: 10, ppf: 37.5, scale: '1/4"', visible: true },
      ],
    },
    annotations: {}, pageCount: 2,
  });
  return p;
};
const look = p => JSON.stringify(Object.entries(p.measurements).map(([k, l]) => [k, l.map(m =>
  [m.name, m.value, m.perimeter ?? null, m.flat_area ?? null, m.ppf ?? null, m.scale ?? null, m.scale_label ?? null])]));

console.log('-- 1. a new sheet scale touches no item, in one undo step --');
{
  const p = job();
  const before = look(p);
  const cc = p.changeCount;
  const heard = [];
  for (const t of ['scale-changed', 'items-changed', 'history-changed']) p.addEventListener(t, () => heard.push(t));
  p.setPageScale(0, 18.75);
  eq('the sheet is at the new scale', p.pagePpf(0), 18.75);
  eq('...and so is what the next shape is drawn at (the document scale the desktop reads)', p.documentPpf, 18.75);
  eq('...the other sheet keeps its own', p.pagePpf(1), 37.5);
  eq('every item, on every sheet and in every takeoff, keeps value, perimeter, flat area, ppf, scale and label',
    look(p), before);
  eq('one undo step, through markDirty', [p.changeCount - cc, p._undo.length, p.undoLabel, p.dirty],
    [1, 1, 'Set sheet scale', true]);
  ok('the scale box is told', heard.includes('scale-changed'), JSON.stringify(heard));
}

console.log('-- 2. Undo and Redo tell the scale box --');
{
  const p = job();
  let heard = [];
  p.addEventListener('scale-changed', ev => heard.push(ev.detail));
  p.setPageScale(0, 18.75);
  heard = [];
  p.undo();
  eq('Undo: the sheet\'s own scale again', [p.pagePpf(0), p.documentPpf], [37.5, 37.5]);
  ok('...and the scale box and its readout are told it came back', heard.some(d => d.undo), JSON.stringify(heard));
  heard = [];
  p.redo();
  eq('Redo: the new scale again', p.pagePpf(0), 18.75);
  ok('...and the scale box is told', heard.some(d => d.redo), JSON.stringify(heard));
  p.transact('Rename', () => { p.measurements[0][0].name = 'Floor 2'; });
  heard = [];
  p.undo();
  ok('an Undo that moved no scale does not say one moved', !heard.length, JSON.stringify(heard));
}

console.log('-- 3. re-measured later: an old shape at its own scale, a new one at the new --');
{
  const p = job();
  p.setPageScale(0, 18.75);
  const [floor, wall, roof, detail] = p.measurements[0];
  // a vertex nudged and put back: nothing moves (the idle grab)
  for (const m of [floor, wall, roof, detail]) recompute(m);
  eq('an idle grab after the change moves nothing', [floor.value, floor.perimeter, wall.value, roof.value, detail.value],
    [100, 40, 20, 141.42135623730948, 2]);
  eq('...the detail line drawn at 1" keeps the scale it was recovered at', detail.ppf, 150);
  floor.points[1] = [750, 0];
  floor.points[2] = [750, 375];
  recompute(floor);
  eq('a corner dragged: the floor measured at its own 37.5 px/ft (200 sq ft), not the sheet\'s 18.75 (800)',
    [floor.value, floor.ppf, floor.scale], [200, 37.5, '1/4"']);
  const line = p.addItem(0, { type: 'distance', name: 'New', points: [[0, 0], [375, 0]], value: 0 });
  recompute(line);
  eq('a line drawn after it: at the sheet\'s new scale', [line.ppf, line.value], [18.75, 20]);
}

console.log('-- 4. the file\'s own stamps still go back out --');
{
  const p = job();
  const saved = () => p.buildSaveMetadata().measurements['0'].map(m => [m.name, m.ppf ?? null]);
  const before = saved();
  p.setPageScale(0, 18.75);
  p.addItem(0, { type: 'distance', name: 'New', points: [[0, 0], [375, 0]], value: 20 });
  eq('after a new sheet scale: every stamp the file had is written as it came; a web-drawn one is not',
    saved(), [...before, ['New', null]]);
  eq('...the file had them', before.map(r => r[1]), [37.5, 37.5, 37.5, null, null, 37.5]);
}

console.log('-- 5. nothing that sets a scale re-values --');
{
  const project = await readFile(path.join(ROOT, 'js/core/project.js'), 'utf8');
  const main = await readFile(path.join(ROOT, 'js/main.js'), 'utf8');
  const ctl = await readFile(path.join(ROOT, 'js/tools/controller.js'), 'utf8');
  ok('project.js has no restampPage', !/restampPage/.test(project));
  ok('main.js asks no "Re-value everything" question', !/Re-value everything|restamp/.test(main));
  ok('calibration sets the scale through setPageScale', /this\.project\.setPageScale\(page, ppf\)/.test(ctl));
  const writes = [...project.matchAll(/\b(?:it|m|item)\.(?:ppf|scale_label)\s*=[^=]/g)].length;
  eq('project.js writes an item\'s ppf or scale label in one place only: the load backfill (no ppf in the file)',
    writes, 2);
}

console.log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- a new sheet scale changes no item; Undo and Redo tell the scale box; `
    + 'an old shape is re-measured at its own scale');
process.exit(fails ? 1 : 0);
