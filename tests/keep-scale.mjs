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

console.log('-- 6. saved and reopened: a shape no geometry can invert keeps its own scale words --');
{
  // A crossed outline ('bowtie') measures 0, so its points and value cannot
  // give its scale back. Saved with its '1/4"' and no stamp (a web-drawn
  // item's ppf is not written; v33's Re-value dropped the desktop's), then
  // reopened on a sheet set to 1/8": the desktop's _framing_ppf reads the
  // shape's words before the sheet, so it stays at 37.5.
  const bow = [[0, 0], [375, 375], [375, 0], [0, 375]];
  const p = new Project();
  p.loadFrom({ metadata: { dpi: 150, pixels_per_foot: 37.5, page_scales: { 0: 37.5 } },
    measurements: {}, annotations: {}, pageCount: 1 });
  const m = p.addItem(0, { type: 'area', name: 'Bowtie', points: bow, ppf: 37.5, scale: '1/4"' });
  recompute(m);
  eq('drawn: a crossed outline measures 0', m.value, 0);
  p.setPageScale(0, 18.75);
  const meta = JSON.parse(JSON.stringify(p.buildSaveMetadata()));
  const rec = meta.measurements['0'].find(r => r.name === 'Bowtie');
  eq('saved with its words and no stamp', [rec.value, rec.scale, rec.ppf ?? null], [0, '1/4"', null]);
  const q = new Project();
  q.loadFrom({ metadata: meta, measurements: meta.measurements, annotations: meta.annotations, pageCount: 1 });
  const back = q.measurements[0].find(r => r.name === 'Bowtie');
  eq('reopened on a 1/8" sheet: at its own 1/4" (37.5), not the sheet\'s 18.75', [q.pagePpf(0), back.ppf], [18.75, 37.5]);
  ok('...and not listed as an assumed scale', !q.itemsWithAssumedScale().some(([, it]) => it === back));
  back.points = [[0, 0], [375, 0], [375, 375], [0, 375]];
  recompute(back);
  eq('untangled into a square: 100 sq ft at 37.5 (the desktop\'s answer), not 400', back.value, 100);

  // words the app does not write, and no words at all: the sheet, as before
  const r = new Project();
  r.loadFrom({ metadata: { dpi: 150, pixels_per_foot: 18.75, page_scales: { 0: 18.75 } },
    measurements: { 0: [
      { type: 'area', name: 'Odd', points: bow, value: 0, scale: 'not a scale', visible: true },
      { type: 'area', name: 'Bare', points: bow, value: 0, visible: true },
      { type: 'area', name: 'Px', points: bow, value: 0, scale: '28.0 px/ft', visible: true },
    ] }, annotations: {}, pageCount: 1 });
  eq('unknown words and no words take the sheet; px/ft words are read',
    r.measurements[0].map(x => [x.name, x.ppf, x.ppf_recovered]),
    [['Odd', 18.75, false], ['Bare', 18.75, false], ['Px', 28, true]]);
}

console.log('-- 7. scale words that say zero are no answer: the sheet, as the desktop --');
{
  // '0.0 px/ft' is words the desktop itself writes for a zero figure
  // (scale_label_for). They invert to 0, and _framing_ppf's `if v:` treats
  // that as no answer and takes the sheet. Taken as an answer here, a 0 ppf
  // was stamped as recovered (off the scale-not-known list) and itemPpf then
  // drew and re-measured the shape at DEFAULT_PPF 37.5, not the sheet's scale.
  const bow = [[0, 0], [375, 375], [375, 0], [0, 375]];
  const r = new Project();
  r.loadFrom({ metadata: { dpi: 150, pixels_per_foot: 18.75, page_scales: { 0: 18.75 } },
    measurements: { 0: [
      { type: 'area', name: 'Zero', points: bow, value: 0, scale: '0.0 px/ft', visible: true },
      { type: 'area', name: 'ZeroInt', points: bow, value: 0, scale: '0 px/ft', visible: true },
      { type: 'area', name: 'Dot', points: bow, value: 0, scale: '. px/ft', visible: true },
      { type: 'area', name: 'Huge', points: bow, value: 0, scale: `${'9'.repeat(400)} px/ft`, visible: true },
    ] }, annotations: {}, pageCount: 1 });
  eq('zero, unreadable and endless px/ft words take the sheet and are not marked recovered',
    r.measurements[0].map(x => [x.name, x.ppf, x.ppf_recovered]),
    [['Zero', 18.75, false], ['ZeroInt', 18.75, false], ['Dot', 18.75, false], ['Huge', 18.75, false]]);
  ok('...so all four are listed as an assumed scale',
    r.itemsWithAssumedScale().length === 4, JSON.stringify(r.itemsWithAssumedScale().map(([, it]) => it.name)));
  const z = r.measurements[0][0];
  z.points = [[0, 0], [375, 0], [375, 375], [0, 375]];
  recompute(z);
  eq('untangled into a square: 400 sq ft at the sheet\'s 18.75, not 100 at 37.5', z.value, 400);
}

console.log('-- 8. an endless ppf stamp is no stamp: the words, then the sheet, and not written back --');
{
  // 1e999 in the JSON text parses to Infinity, and "Infinity" as a string
  // reads as Infinity too. Number(Infinity) > 0 let it through as the file's
  // stamp: off the assumed list, re-measured at DEFAULT_PPF 37.5, and saved
  // back as null or "Infinity".
  const bow = [[0, 0], [375, 375], [375, 0], [0, 375]];
  const raw = `{"metadata":{"dpi":150,"pixels_per_foot":18.75,"page_scales":{"0":18.75}},"measurements":{"0":[
    {"type":"area","name":"Big","points":${JSON.stringify(bow)},"value":0,"ppf":1e999,"scale":"1/8\\"","visible":true},
    {"type":"area","name":"Str","points":${JSON.stringify(bow)},"value":0,"ppf":"Infinity","scale":"1/8\\"","visible":true},
    {"type":"area","name":"NoWords","points":${JSON.stringify(bow)},"value":0,"ppf":-1e999,"visible":true}]},
    "annotations":{},"pageCount":1}`;
  const d = JSON.parse(raw);
  const r = new Project();
  r.loadFrom(d);
  eq('the words 1/8" give 18.75 for both endless stamps; no words take the sheet, not recovered',
    r.measurements[0].map(x => [x.name, x.ppf, x.ppf_recovered]),
    [['Big', 18.75, true], ['Str', 18.75, true], ['NoWords', 18.75, false]]);
  eq('...and only the one with nothing to read is on the assumed list',
    r.itemsWithAssumedScale().map(([, it]) => it.name), ['NoWords']);
  for (const it of r.measurements[0]) { it.points = [[0, 0], [375, 0], [375, 375], [0, 375]]; recompute(it); }
  eq('untangled: 400 sq ft at 18.75 each, not 100 at 37.5',
    r.measurements[0].map(x => x.value), [400, 400, 400]);
  const saved = JSON.parse(JSON.stringify(r.buildSaveMetadata()));
  eq('...and no endless stamp is written back (no ppf key at all)',
    saved.measurements[0].map(x => 'ppf' in x), [false, false, false]);
  const a = r.addItem(0, { type: 'area', name: 'New', points: [[0, 0], [375, 0], [375, 375], [0, 375]],
    value: 0, ppf: Infinity });
  eq('addItem with an endless ppf takes the sheet\'s', a.ppf, 18.75);
}

console.log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- a new sheet scale changes no item; Undo and Redo tell the scale box; `
    + 'an old shape is re-measured at its own scale');
process.exit(fails ? 1 : 0);
