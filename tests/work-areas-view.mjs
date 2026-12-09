// WORKING IN THE DESKTOP'S WORK AREAS on the iPad (v37 round R6, Work Areas
// T1), held to desktop 3.11's OWN code.
//
// Areas are drawn on the desktop. On the iPad he sees their outlines, double-
// taps one (or holds it for its menu) to go in, works in it -- the rest of
// the sheet greyed, every other piece of work hidden, what he makes filed in
// it -- and leaves. Each rule of that is a desktop member, lifted by text
// (tests/work-areas-view-python-truth.py, its closure checked before anything
// runs) and run on the same cases as the web's own code:
//
//   1. what is painted, tapped, deleted and joined (work_area_shows painted,
//      GLPageWidget.in_view), what markup shows (work_area_mark_shows,
//      mark_in_view) and what the Items list lists (in_listing) -- through
//      the web's REAL ToolController (inView / markInView / inListing), over
//      every kind of item and mark, tag spelling, takeoff and area he is in;
//   2. which outlines a sheet draws (outlines_here), the wash (_work_area_
//      painted), the area under a point (work_area_at: the SMALLEST), on
//      random records, sheets, takeoffs and paper;
//   3. "the smaller thing wins": _covers_area on random filled shapes, the
//      name tag's place (_area_tag_box), and the whole double-tap / hold
//      decision (pan_click_target) through the controller's panTarget -- with
//      the hit test both programs ask given as one list of what is under the
//      finger, so the DECISION is what is compared;
//   4. "Show the rest faded" (_faded_rest_items);
//   5. what an undo follows: the areas a step touched (_areas_touched), on
//      pictures the web's own Project makes (its undo levels), and whom it
//      follows with what words (_undo_followed_area);
//   6. an area's store and counted filter for its report (work_area_store,
//      _work_area_keep) and its items (_work_area_items);
//   7. the sentences of going in and out (enter_work_area, leave_work_area,
//      every reason), with the iPad's "double-tap" for the desktop's
//      "double-click" -- the only difference allowed;
//   8. new work filed in the area through the web's two writers (Project.
//      addItem / addAnnotation): only on the area's sheet or on no sheet,
//      only into an area of Main, never on a callout pin; undo levels carry
//      the area they were made in and 'undo-area' says what they touched;
//      none of it in the file, and a job opens outside every area;
//   9. main.js wires it (text checks of the DOM-bound functions).
//  11. main.js going in and out by behaviour (its own functions lifted),
//      and the area's menu: no "Work in" for the area he is in, Leave
//      Work Area at its end whenever he is in one; and the Item box going
//      in with a named count armed -- emptied, the ONE named difference
//      from desktop 3.11 (enter-clears-armed-count-name, the estimator's
//      decision of 2026-12-09), every other case the desktop's own;
//  12. the REAL Items panel: the area's square outside the area and none
//      inside, an empty area's words, the footer naming the area -- and
//      those two sentences against the desktop's source (ast).
//
// Without the desktop source (PTT_DESKTOP_SRC) the differential parts are
// skipped and said; the web-only checks still run.
// Run: node tests/work-areas-view.mjs
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project, STANDALONE_PAGE } from '../js/core/project.js';
import { ToolController } from '../js/tools/controller.js';
import * as WA from '../js/core/work-areas.js';
import { DESKTOP_SRC, haveDesktopSource } from './config.mjs';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const TRUTH = path.join(here, 'work-areas-view-python-truth.py');

let fails = 0;
let checks = 0;
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(key => [key, x[key]])) : x));
function eq(label, got, want) {
  checks += 1;
  const a = String(canon(got)), b = String(canon(want));
  if (a === b) return true;
  fails += 1;
  console.log(`FAIL ${label}\n  got  ${a.slice(0, 1500)}\n  want ${b.slice(0, 1500)}`);
  return false;
}
function ok(label, cond, detail) {
  checks += 1;
  if (cond) return true;
  fails += 1;
  console.log(`FAIL ${label}${detail ? `\n  ${String(detail).slice(0, 1500)}` : ''}`);
  return false;
}

// ── a seeded random, so a difference is found again by the same seed ──────
const rng = s0 => { let s = s0 >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); };
const r = rng(37061);
const pick = a => a[Math.floor(r() * a.length)];
const rint = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

// ── the controller the app runs, on a stand-in canvas ─────────────────────
function controllerFor(project, { page = 0, zoom = 1, origin = [0, 0], ui = 1 } = {}) {
  const canvas = { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {},
    style: {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const viewport = { zoom, width: 1024, height: 768,
    toScreen: (x, y) => [origin[0] + x * zoom, origin[1] + y * zoom],
    toPage: (sx, sy) => [(sx - origin[0]) / zoom, (sy - origin[1]) / zoom],
    eventToPage: ev => [(ev.clientX - origin[0]) / zoom, (ev.clientY - origin[1]) / zoom], panBy() {} };
  const c = new ToolController({ canvas, viewport, project, currentPage: () => page, host: {} });
  c.uiScale = ui;
  return c;
}
function projectWith({ records = [], measurements = {}, annotations = {}, pageCount = 4, lists = null } = {}) {
  const p = new Project();
  const metadata = { page_labels: ['A1', 'A2', 'A3', 'A4'].slice(0, pageCount), pixels_per_foot: 50, dpi: 150 };
  if (records.length) metadata.work_areas = structuredClone(records);
  if (lists) metadata.takeoff_lists = lists;
  p.loadFrom({ metadata, annotations: structuredClone(annotations), measurements: structuredClone(measurements),
    pageCount, revisionCounts: [] });
  return p;
}

// ── the pieces of work every rule is asked about ───────────────────────────
const TAGS = [undefined, '', 'wa-1', ' wa-1 ', 'wa-2', null, 7, 'WA-1'];
const ITEM_TYPES = ['area', 'count', 'distance', 'polyline', 'standalone', 'group', 'slope_area', 'tile',
  'textnote', 'page_ref', 'pitch', 'ref_distance', 'window', 'door', 'linear_count', 'grid'];
const MARKS = [{ subtype: 'highlight' }, { subtype: 'pen' }, { subtype: 'rect' }, { subtype: 'cad', etype: 'line' },
  { subtype: 'cad', etype: 'image', as_overlay: true }, { subtype: 'photo' }, { type: 'page_ref' }];
function xs() {
  const out = [];
  for (const t of ITEM_TYPES) {
    for (const tag of TAGS) {
      for (const tl of [undefined, 'tl-d']) {
        const m = { type: t, name: t, points: [[1, 1], [2, 2], [3, 1]], visible: true };
        if (tag !== undefined) m.work_area = tag;
        if (tl !== undefined) m.takeoff_list = tl;
        out.push(m);
      }
    }
  }
  for (const mk of MARKS) for (const tag of TAGS) out.push(tag === undefined ? { ...mk } : { ...mk, work_area: tag });
  return out;
}
const ACTIVES = ['', 'wa-1', ' wa-1', 'wa-2', 'wa-9'];
// a record for every area id TAGS name (a tag naming no area is no area's)
const TAG_RECS = ['wa-1', 'wa-2', '7', 'WA-1'].map(id => ({ area_id: id, label: `Area ${id}`, color: [1, 0, 0],
  list_id: '', page: 0, points: [[0, 0], [100, 0], [100, 100], [0, 100]] }));

const sq = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function randRecord(i) {
  const x = rint(0, 3000), y = rint(0, 2000), w = rint(20, 2500), h = rint(20, 2000);
  const pts = r() < 0.15 ? [[x, y], [x + w, y + h / 2], [x, y + h]] : sq(x, y, w, h);
  return { area_id: `wa-${i}`, label: pick(['Stairs', 'Deck', 'Kitchen', 'Garage roof', 'A very long area name here']),
    color: [r(), r(), r()], list_id: r() < 0.2 ? 'tl-d' : '', page: r() < 0.25 ? rint(0, 3) : 0,
    points: r() < 0.05 ? [[x, y], [x + 1, y]] : pts };
}

// ═══════════════════════════════════════════════════════════════════════════
const cases = [];
const web = {};
const say = (name, kind, extra, webAnswer) => { cases.push({ ...extra, name, kind }); web[name] = webAnswer; };

// 1. what shows, through the controller
{
  const X = xs();
  say('shows', 'shows', { xs: X, actives: ACTIVES },
    X.map(x => ACTIVES.flatMap(a => [WA.workAreaShows(x, a, true), WA.workAreaShows(x, a, false)])));
  say('mark_shows', 'mark_shows', { xs: X, actives: ACTIVES },
    X.map(x => ACTIVES.map(a => WA.workAreaMarkShows(x, a))));
  // The desktop holds no tag naming no area (its heal takes it off on open),
  // so the job has a record for every tag asked about; the iPad reads a tag
  // naming no area it shows as ordinary work (checked on its own below).
  const p = projectWith({ records: TAG_RECS, pageCount: 1 });
  const c = controllerFor(p);
  say('canvas tests (in_view, mark_in_view, in_listing)', 'canvas_tests', { xs: X, actives: ACTIVES, list: '' },
    ACTIVES.map(a => { c.activeWorkArea = a; return X.map(x => [c.inView(x), c.markInView(x), c.inListing(x)]); }));
}

// 2. outlines, the wash, the area under a point
for (let n = 0; n < 160; n++) {
  const recs = Array.from({ length: rint(1, 6) }, (_, i) => randRecord(i + 1));
  // nested ones, so "the smallest wins" is asked
  if (r() < 0.5) {
    const b = recs[0];
    if (b.points.length >= 3) {
      const [x0, y0] = b.points[0];
      recs.push({ ...b, area_id: 'wa-in', label: 'Inner', points: sq(x0 + 5, y0 + 5, 10) });
      recs.push({ ...b, area_id: 'wa-tie', label: 'Tie', points: sq(x0 + 5, y0 + 5, 10) });
    }
  }
  const page = r() < 0.8 ? 0 : 1;
  const active = r() < 0.6 ? '' : pick(['wa-1', 'wa-2', 'wa-in', 'wa-x']);
  const other = r() < 0.3, paper = r() < 0.7, list = r() < 0.85 ? '' : 'tl-d';
  const pts = Array.from({ length: 12 }, () => [rint(-50, 5600), rint(-50, 4100)]);
  for (const rec of recs) if (rec.points.length >= 3) pts.push([rec.points[0][0] + 7, rec.points[0][1] + 7]);
  const p = projectWith({ records: recs, pageCount: 4, lists: list ? [{ list_id: 'tl-d', label: 'Deck' }] : null });
  const c = controllerFor(p, { page });
  c.activeWorkArea = active;
  c.activeTakeoffList = list;
  c.workAreaPaperOk = () => !other || paper;
  // the records as both read them: the desktop's canvas holds work_areas()
  const recsRead = c.workAreaRecords();
  const outs = c.outlinesHere(recsRead);
  const painted = c.workAreaPainted(recsRead);
  say(`outlines ${n}`, 'outlines', { recs: recsRead, page, active, other, paper, list, pts },
    { here: outs.map(x => x.area_id), painted: painted && painted.area_id,
      at: pts.map(([x, y]) => WA.workAreaAt(outs, x, y)) });
}

// 3a. _covers_area
for (let n = 0; n < 60; n++) {
  const zoom = pick([0.25, 0.5, 1, 1.7, 3]), origin = [rint(-400, 400), rint(-300, 300)], ui = pick([1, 1.25, 2]);
  const ms = Array.from({ length: 6 }, () => {
    const x = rint(0, 2000), y = rint(0, 1500), w = rint(5, 1500);
    return { type: pick(['area', 'slope_area', 'grid', 'tile', 'distance', 'count', 'polyline']),
      points: r() < 0.1 ? [[x, y], [x + w, y]] : sq(x, y, w, rint(5, 1200)) };
  });
  const probes = [];
  for (let k = 0; k < 20; k++) {
    const i = rint(0, ms.length - 1);
    const m = ms[i];
    // on the line or near it, or inside
    let sx, sy;
    if (r() < 0.4 && m.points.length >= 2) {
      const [a, b] = [m.points[0], m.points[1]];
      const t = r();
      sx = origin[0] + (a[0] + (b[0] - a[0]) * t) * zoom + rint(-9, 9);
      sy = origin[1] + (a[1] + (b[1] - a[1]) * t) * zoom + rint(-9, 9);
    } else {
      sx = origin[0] + (m.points[0][0] + rint(0, 400)) * zoom;
      sy = origin[1] + (m.points[0][1] + rint(0, 400)) * zoom;
    }
    probes.push([`0:${i}`, pick([-1, -1, -1, 0, 2]), sx, sy, pick([0, 100, 5000, 250000, 4e6])]);
  }
  say(`covers ${n}`, 'covers', { measurements: { 0: ms }, zoom, origin, ui, probes },
    probes.map(([key, v, sx, sy, own]) => WA.coversArea(ms[Number(key.split(':')[1])], v, [sx, sy], own,
      { origin, zoom, reach: 7 * ui })));
}

// 3b. the tag's place
for (let n = 0; n < 60; n++) {
  const recs = Array.from({ length: 4 }, (_, i) => randRecord(i + 1)).filter(x => x.points.length >= 3);
  const zoom = pick([0.1, 0.3, 1, 2.5]), origin = [rint(-3000, 300), rint(-3000, 300)];
  const canvas = [pick([390, 1024, 1280]), pick([700, 768, 844])];
  const tagSizes = Object.fromEntries(recs.map(x => [x.label, [rint(20, 300), pick([30, 34])]]));
  say(`tag box ${n}`, 'tag_box', { recs, zoom, origin, canvas, tagSizes },
    recs.map(x => WA.areaTagBox(WA.areaScreenPoints(x, (px, py) => [origin[0] + px * zoom, origin[1] + py * zoom]),
      tagSizes[x.label], canvas)));
}

// 3c. the double-tap / hold: who it is for, through the controller
for (let n = 0; n < 200; n++) {
  const zoom = pick([0.2, 0.5, 1, 2]), origin = [rint(-200, 200), rint(-200, 200)], ui = pick([1, 1.5]);
  const canvas = [1024, 768];
  const recs = [];
  const base = [rint(0, 1500), rint(0, 1000)];
  const sz = rint(100, 1500);
  recs.push({ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 0, points: sq(base[0], base[1], sz) });
  if (r() < 0.6) {
    recs.push({ area_id: 'wa-2', label: 'Landing', color: [0, 1, 0], list_id: '', page: 0,
      points: sq(base[0] + sz / 4, base[1] + sz / 4, sz / 3) });
  }
  if (r() < 0.3) recs.push({ area_id: 'wa-3', label: 'Deck', color: [0, 0, 1], list_id: 'tl-d', page: 0, points: sq(0, 0, 4000) });
  const ms = Array.from({ length: 5 }, () => {
    const big = r() < 0.4;
    const x = big ? base[0] - 50 : base[0] + rint(0, sz), y = big ? base[1] - 50 : base[1] + rint(0, sz);
    const w = big ? sz + rint(100, 900) : rint(5, sz);
    return { type: pick(['area', 'area', 'tile', 'count', 'distance', 'slope_area']), points: sq(x, y, w), visible: true };
  });
  const hits = [];
  for (let i = 0; i < ms.length; i++) if (r() < 0.55) hits.push([`0:${i}`, pick([-1, -1, -1, 0, 1])]);
  // the finger: inside the area, on its line, on its tag, or elsewhere
  const k = r();
  let screen;
  const toS = (x, y) => [origin[0] + x * zoom, origin[1] + y * zoom];
  if (k < 0.45) screen = toS(base[0] + rint(1, sz - 1), base[1] + rint(1, sz - 1));
  else if (k < 0.6) screen = [toS(base[0], base[1] + sz / 2)[0] + rint(-6, 6), toS(base[0], base[1] + sz / 2)[1]];
  else if (k < 0.75) screen = toS(base[0] + 3, base[1]).map((v, i) => v + (i ? -12 : 10));
  else screen = [rint(0, 1023), rint(0, 767)];
  const active = r() < 0.15 ? 'wa-1' : '';
  const tagSizes = { Stairs: [70, 30], Landing: [80, 30], Deck: [60, 30] };
  const p = projectWith({ records: recs, pageCount: 2, measurements: { 0: ms },
    lists: [{ list_id: 'tl-d', label: 'Deck' }] });
  const c = controllerFor(p, { page: 0, zoom, origin, ui });
  c.activeWorkArea = active;
  // the tags where paint puts them: the renderer's own rule, per outline drawn
  const boxes = new Map();
  for (const x of c.outlinesHere()) {
    const b = WA.areaTagBox(WA.areaScreenPoints(x, toS), tagSizes[x.label], canvas);
    if (b) boxes.set(x.area_id, b);
  }
  c.areaTagBoxes = () => boxes;
  const items = p.measurements[0];
  const keyOf = m => `0:${items.indexOf(m)}`;
  c.hitTest = (pt, skip) => {
    for (const [key, v] of hits) {
      const m = items[Number(key.split(':')[1])];
      if (!(skip && skip.has(m))) return { item: m, vertexIndex: v };
    }
    return null;
  };
  const pt = [(screen[0] - origin[0]) / zoom, (screen[1] - origin[1]) / zoom];
  const t = c.panTarget(pt, screen[0], screen[1]);
  say(`pan target ${n}`, 'pan_target', { recs: c.workAreaRecords(), measurements: { 0: ms }, hits, zoom, origin,
    ui, canvas, tagSizes, active, page: 0, screen },
  { area: t.area, how: t.how, item: t.item ? keyOf(t.item) : null, vertex: t.vertex,
    passed: t.passed.map(([m, v]) => [keyOf(m), v]) });
}

// 4. the rest faded
for (let n = 0; n < 30; n++) {
  const ms = Array.from({ length: 10 }, () => {
    const m = { type: pick(['area', 'count', 'group', 'textnote', 'distance']), points: [[1, 1]],
      visible: r() < 0.8 };
    const tag = pick([undefined, 'wa-1', 'wa-2']);
    if (tag) m.work_area = tag;
    if (r() < 0.2) m.takeoff_list = 'tl-d';
    return m;
  });
  const active = pick(['', 'wa-1', 'wa-2']);
  const p = projectWith({ records: TAG_RECS, measurements: { 0: ms }, pageCount: 1, lists: [{ list_id: 'tl-d', label: 'Deck' }] });
  const c = controllerFor(p);
  c.activeWorkArea = active;
  const items = p.measurements[0];
  const got = WA.fadedRestItems(items, { shown: m => m.visible !== false && c.inActiveList(m),
    inView: m => c.inView(m) });
  say(`faded ${n}`, 'faded', { measurements: { 0: ms }, active, page: 0 }, got.map(m => `0:${items.indexOf(m)}`));
}

// 5a. the areas a step touched: on the web Project's own undo pictures
{
  const recs = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 0, points: sq(0, 0, 900) },
    { area_id: 'wa-2', label: 'Deck', color: [0, 1, 0], list_id: '', page: 1, points: sq(0, 0, 900) }];
  for (let n = 0; n < 40; n++) {
    const p = projectWith({ records: recs, pageCount: 2,
      measurements: { 0: [{ type: 'area', name: 'Floor', points: sq(10, 10, 50), value: 1, work_area: 'wa-1' },
        { type: 'count', name: 'Posts', points: [[5, 5]], value: 1 }],
      1: [{ type: 'distance', name: 'Joist', points: [[1, 1], [9, 9]], value: 1, work_area: 'wa-2' }] },
      annotations: { 0: [{ subtype: 'highlight', points: sq(1, 1, 5), work_area: 'wa-1' }, { subtype: 'pen', points: [[1, 1], [2, 2]] }] } });
    const area = pick(['', 'wa-1', 'wa-2']);
    p.workAreaNow = () => area;
    const steps = rint(1, 3);
    for (let s = 0; s < steps; s++) {
      const op = rint(0, 5);
      const page = area === 'wa-2' ? 1 : 0;
      if (op === 0) p.addItem(page, { type: 'count', name: 'New', points: [[3, 3]], value: 1 });
      else if (op === 1) p.addAnnotation(page, { subtype: 'pen', points: [[1, 1], [5, 5]] });
      else if (op === 2) p.removeItems([p.measurements[0][0]?._uid].filter(Boolean));
      else if (op === 3) p.addItem(STANDALONE_PAGE, { type: 'standalone', name: 'Nails', points: [], value: 2 });
      else if (op === 4) p.removeAnnotations([(p.annotations[0] || [])[0]?._uid].filter(Boolean));
      else p.updateItem(p.measurements[1][0]._uid, { name: 'Joist 2' });
    }
    const step = p._undo[p._undo.length - 1];
    const strip = store => JSON.parse(JSON.stringify(store));
    const now = [strip(p.measurements), strip(p.annotations)];
    const then = [strip(step.state.measurements), strip(step.state.annotations)];
    let told = null;
    p.addEventListener('undo-area', ev => { told = ev.detail; });
    const want = [...WA.areasTouched(now[0], now[1], then[0], then[1])].sort();
    p.undo();
    eq(`undo ${n}: 'undo-area' says the areas the pure rule finds, and where the step was made`,
      told && [[...(told.touched || [])].sort(), told.madeIn], [want, area]);
    say(`touched ${n}`, 'touched', { now, then, has: true, active: '' }, want);
  }
  say('touched: no areas, in none', 'touched', { now: [{}, {}], then: [{}, {}], has: false, active: '' }, null);
}

// 5b. whom an undo follows, and what it says
{
  const records = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 0, points: sq(0, 0, 9) },
    { area_id: 'wa-2', label: 'Deck', color: [0, 1, 0], list_id: '', page: 1, points: sq(0, 0, 9) }];
  const exists = id => records.some(x => x.area_id === id);
  let n = 0;
  for (const direction of ['undo', 'redo']) {
    for (const touched of [null, [], [''], ['wa-1'], ['wa-2'], ['wa-9'], ['', 'wa-1'], ['wa-1', 'wa-2']]) {
      for (const made of [null, '', 'wa-1', 'wa-2', 'wa-9']) {
        for (const active of ['', 'wa-1', 'wa-2']) {
          for (const line of ['', 'Undone.', 'Redone.', 'Undone', 'Undone: the count']) {
            n += 1;
            const want = WA.undoAreaWant(touched ? new Set(touched) : null, made, active, exists);
            const lab = id => (records.find(x => x.area_id === id) || {}).label || '';
            const text = want === null ? line : WA.undoAreaWords(direction, want,
              { label: lab(want), left: lab(active) || 'the work area', line });
            say(`undo follow ${n}`, 'undo_follow', { records, pages: 2, labels: ['A1', 'A2'], direction,
              touched, made, active, line, page: 0, measurements: {} },
            { moved: want !== null, text, active: want === null ? active : want, entered: want ? [want] : [] });
          }
        }
      }
    }
  }
}

// 6. an area's store, its counted filter, its items
for (let n = 0; n < 20; n++) {
  const store = {};
  for (const pg of [0, 1, STANDALONE_PAGE]) {
    store[pg] = Array.from({ length: rint(0, 6) }, () => {
      const m = { type: pick(['area', 'count', 'standalone', 'textnote', 'group', 'distance', 'page_ref', 'ref_distance', 'pitch']), name: 'x', points: [],
        counted: r() < 0.7 };
      const tag = pick([undefined, 'wa-1', ' wa-1', 'wa-2']);
      if (tag) m.work_area = tag;
      if (r() < 0.2) m.group_child = true;
      return m;
    });
  }
  const area = pick(['wa-1', 'wa-2', 'wa-0']);
  const st = WA.workAreaStore(store, area);
  const keep = Object.assign((pg, m) => !!m.counted, { book: 'B', run: 'R' });
  const kept = WA.workAreaKeep(keep, area);
  const its = WA.workAreaItems(store, area);
  const keys = Object.keys(store).map(Number).sort((a, b) => a - b);
  say(`store ${n}`, 'store', { records: [{ area_id: area, label: 'A', color: [1, 0, 0], list_id: '', page: 0,
    points: sq(0, 0, 9) }], measurements: store, area, pages: 2 },
  { store: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.map(m => store[k].indexOf(m))])),
    keep: keys.map(k => store[k].map(m => kept(k, m))), attrs: [kept.book, kept.run, 'waiting' in kept],
    items: keys.flatMap(k => store[k].map((m, i) => [k, i, m])).filter(([k, i, m]) => its.some(([, x]) => x === m))
      .map(([k, i]) => [k, i]) });
}

// 7. the sentences of going in and out
const tapWords = t => t.replace(/Double-click/g, 'Double-tap').replace(/double-click/g, 'double-tap');
{
  const records = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 1, points: sq(0, 0, 9) }];
  const labels = ['A1', 'A2', 'A2', ''];
  let n = 0;
  for (const why of [null, 'sheet', 'paper', 'page', 'takeoff', 'gone', 'deleted', 'undone']) {
    for (const items of [0, 1, 3]) {
      for (const page of [1, 2, 3, 0]) {
        for (const had of [false, true]) {
          for (const gone of [false, true]) {
            for (const line of ['', 'Deleted A2.']) {
              n += 1;
              const store = { 1: Array.from({ length: items }, () => ({ type: 'area', name: 'F', points: [], work_area: 'wa-1' })) };
              const rec = gone ? null : records[0];
              const name = why === 'deleted' ? 'Stairs' : null;
              const { sheet, here: hereW } = WA.leavePlaceWords(rec ? rec.page : null, page,
                p => labels[p] || 'this sheet');
              const text = WA.leaveWords(why, { name: name || (rec ? rec.label : '') || 'the work area',
                n: items, sheet, here: hereW, line: (why === 'page' || why === 'deleted') ? line : '',
                putDown: had, deletedSheet: 'A2' });
              say(`leave ${n}`, 'leave', { records: gone ? [] : records, pages: 4, labels, why, page, had,
                active: 'wa-1', line, measurements: store, leaveName: name, dropped: { 'wa-1': ['Stairs', 'A2'] } },
              { ok: true, text, active: '' });
            }
          }
        }
      }
    }
  }
  for (const items of [0, 1, 2]) {
    for (const had of [false, true]) {
      for (const page of [0, 1]) {
        n += 1;
        const store = { 1: Array.from({ length: items }, () => ({ type: 'count', name: 'P', points: [], work_area: 'wa-1' })),
          0: [{ type: 'count', name: 'Q', points: [], work_area: 'wa-1', group_child: true }] };
        say(`enter ${n}`, 'enter', { records, pages: 4, labels, area: 'wa-1', page, had, active: '', measurements: store },
          { ok: true, active: 'wa-1', page: 1,
            text: WA.enterWords({ label: 'Stairs', where: 'A2', n: WA.workAreaItems(store, 'wa-1').length, putDown: had }) });
      }
    }
  }
}

// 7b. (R6b) the Items list's AREA row, its chip colours, a filter that falls
// back, and the bar's colour: the desktop's own members on the same jobs,
// the web's through the REAL ItemsPanel on a stand-in select
const { ItemsPanel } = await import('../js/ui/items-panel.js');
/** A stand-in <select>: options, a value that must be one of them. */
function fakeSelect() {
  const s = { options: [], dataset: {}, style: {}, disabled: false, title: '', _v: '' };
  Object.defineProperty(s, 'textContent', { set() { s.options = []; s._v = ''; }, get() { return ''; } });
  s.appendChild = o => { s.options.push(o); if (s.options.length === 1) s._v = o.value; return o; };
  Object.defineProperty(s, 'value', { get() { return s._v; },
    set(v) { s._v = s.options.some(o => o.value === v) ? v : (s.options[0] ? s.options[0].value : ''); } });
  Object.defineProperty(s, 'selectedOptions', { get() { return s.options.filter(o => o.value === s._v).slice(0, 1); } });
  return s;
}
const hadDocument = 'document' in globalThis;
const oldDocument = globalThis.document;
globalThis.document = { createElement: () => ({ dataset: {}, style: {}, value: '', textContent: '', title: '' }) };
/** The web's AREA chooser after one sync, in the desktop combo's terms. */
function webAreaRow(rows, active) {
  const sel = fakeSelect();
  const more = { disabled: false };
  const panel = Object.assign(Object.create(ItemsPanel.prototype), {
    host: { workAreaRows: () => rows, workArea: () => active },
    areaPickEl: sel, areaMoreEl: more, areaSwatchEl: { style: {}, hidden: false }, areaBarEl: { hidden: true },
    _waInfo: new Map(), _waRepop: false,
  });
  panel._syncWorkAreaRow();
  const at = sel.options.findIndex(o => o.value === sel.value);
  return {
    rows: sel.options.map((o, i) => [i ? o.dataset.rgb.split(',').map(Number) : null, o.textContent, o.value]),
    tips: Object.fromEntries(sel.options.slice(1).map((o, i) => [String(i + 1), o.title])),
    at, enabled: !sel.disabled, more: !more.disabled, info: [...panel._waInfo.keys()].sort(),
    bar: !panel.areaBarEl.hidden,
  };
}
const LABELS = ['Stairs', 'stairs', 'Deck', 'deck', 'Éclair', 'Zinc', 'ärea', 'Garage roof', ' Kitchen ', '', 'A'.repeat(70)];
let nRows = 0;
for (let n = 0; n < 40; n++) {
  const pages = rint(1, 4);
  const labels = ['A1', 'A2', '', 'X3.0'].slice(0, pages);
  const records = Array.from({ length: rint(0, 6) }, (_, i) => ({
    area_id: pick([`wa-${i}`, `wa-${i}`, ` wa-${i} `]), label: pick(LABELS),
    color: pick([[r(), r(), r()], [1, 0.5, 0.25], [0.9, 0.5, 0.1], null, [2, 0, 0], [0.5, 0.5]]),
    list_id: r() < 0.25 ? 'tl-d' : '', page: rint(0, pages - 1), points: sq(rint(0, 99), rint(0, 99), rint(5, 300)) }));
  const ms = {};
  for (let pg = 0; pg < pages; pg++) {
    ms[pg] = Array.from({ length: rint(0, 5) }, () => {
      const m = { type: pick(['area', 'count', 'distance', 'textnote', 'standalone']), name: 'x', points: [] };
      const tag = pick([undefined, 'wa-0', 'wa-1', ' wa-2', 'wa-9']);
      if (tag) m.work_area = tag;
      if (r() < 0.15) m.group_child = true;
      return m;
    });
  }
  const list = pick(['', '', 'tl-d']);
  const md = { work_areas: structuredClone(records), takeoff_lists: [{ list_id: 'tl-d', label: 'Deck' }] };
  const recs = WA.webAreaRecords(md, pages);
  const words = p => labels[p] || 'this sheet';
  const rows = WA.workAreaPanelRows(recs, list, ms, words);
  say(`panel rows ${n}`, 'panel_rows', { records, pages, labels, measurements: ms, list }, rows);
  const active = pick(['', ...rows.map(x => x[0]), 'wa-9']);
  const got = webAreaRow(rows, active);
  eq(`area row ${n}: on screen only when the takeoff has an area or he is in one`, got.bar, rows.length > 0 || !!active);
  delete got.bar;
  say(`area row ${n}`, 'area_row', { records, pages, labels, measurements: ms, list, active }, got);
  nRows += rows.length;
}
ok('the AREA row cases have areas to list', nRows > 40, nRows);
// a floor or group filter through one rebuild: what falls back, and its words
for (let n = 0; n < 60; n++) {
  const vals = ['', 'Level 1', 'Level 2', 'L1 ', 'Framing', 'Décor'];
  const floors = vals.filter(() => r() < 0.5);
  const cats = vals.filter(() => r() < 0.5);
  const floor = pick([null, null, ...vals]);
  const group = pick([null, null, ...vals]);
  const earlier = r() < 0.2 ? [['group', 'Old']] : [];
  const who = pick(['Work area Stairs', 'Work area A&B']);
  const fl = fakeSelect(), gr = fakeSelect();
  const panel = Object.assign(Object.create(ItemsPanel.prototype), {
    floorFilterEl: fl, groupFilterEl: gr, floorFilter: floor, groupFilter: group, _repop: false,
    _filtersFell: structuredClone(earlier) });
  // the web's fill() reads the select's value back through '\x00ALL'
  panel._repopulateFilters(floors, cats);
  const fell = panel.takeFilterFallbacks();
  const again = panel.takeFilterFallbacks();
  say(`fallback ${n}`, 'fallback', { floors, cats, floor, group, earlier, who, pages: 1 },
    { floor: panel.floorFilter, group: panel.groupFilter, fell, again, words: WA.filterFallbackWords(fell, who),
      floors: fl.options.map(o => o.textContent), groups: gr.options.map(o => o.textContent) });
}
// the bar's name and colour, through main.js's OWN syncWorkAreaBar (lifted
// by text, its page elements stood in for) on the record the controller
// hands it -- against the desktop's _sync_work_area_banner, which hands
// _WorkAreaBanner.set_area its record's label and work_area_colour (v37
// review TQ-3: the web side was a copy of the bar's lines, not the bar).
// The colour is the list's chip's too (the same int(round(v * 255))).
{
  const MAIN = await readFile(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const at = MAIN.indexOf('\nfunction syncWorkAreaBar(');
  const CSS = await readFile(path.join(ROOT, 'css', 'app.css'), 'utf8');
  ok('the bar\'s name is bold (app.css), as the desktop\'s style sheet makes it',
    /\.wabar \.wa-name \{[^}]*font-weight: bold;/.test(CSS));
  if (ok('main.js has syncWorkAreaBar', at >= 0)) {
    const els = {};
    let recNow = null;
    const env = {
      $: id => els[id] || null,
      controller: { mode: 'pan', activeWorkAreaRecord: () => recNow },
      app: { settings: { get: () => false } },
      placeToolOptions() {},
      areaChipRgb: WA.areaChipRgb, workAreaColour: WA.workAreaColour,
    };
    // eslint-disable-next-line no-new-func
    const syncBar = new Function('env', `with (env) { ${MAIN.slice(at + 1, MAIN.indexOf('\n}\n', at) + 2)}
      return syncWorkAreaBar; }`)(env);
    const LONG = 'A very long work area name that runs on past thirty two characters, seventy of them.';
    const labels = ['Stairs', 'A very long work area name that runs past thirty two', LONG.slice(0, 70),
      'x'.repeat(32), 'x'.repeat(33), `${'y'.repeat(30)}   tail`, `${'😀'.repeat(31)}ab`, '  Padded  '];
    const colours = [[0.9, 0.5, 0.1], [0.002, 0.5, 0.998], [1, 1, 1], [0, 0, 0], [0.1, 0.3, 0.7],
      [1.5, -0.2, 0.5], null, ['0.5', '0.25', '1'], [0.5, 0.5], 'red', [0.1234567, 0.0005, 0.9995]];
    let n = 0;
    for (const color of colours) {
      for (const label of labels) {
        n += 1;
        const records = [{ area_id: 'wa-1', label, color, list_id: '', page: 0, points: sq(0, 0, 9) }];
        const p = projectWith({ records, pageCount: 1 });
        const c = controllerFor(p);
        c.activeWorkArea = 'wa-1';
        recNow = c.activeWorkAreaRecord();
        els.workAreaBar = { hidden: true };
        els.waName = { textContent: '', title: '', style: {} };
        els.waFaded = { setAttribute() {}, classList: { toggle() {} } };
        syncBar();
        const nm = els.waName;
        say(`banner ${n}`, 'banner_rec', { records, active: 'wa-1', pages: 1 },
          { text: nm.textContent, tip: nm.title, style: `color: ${nm.style.color}; font-weight: bold;`,
            shown: !els.workAreaBar.hidden });
      }
    }
    // ...and its own work_area_colour, as _sync_work_area_banner's (a
    // record handed over as the file has it: the bar does not lean on the
    // list's repair for its colour)
    for (const color of colours) {
      n += 1;
      recNow = { area_id: 'wa-1', label: 'Stairs', color, list_id: '', page: 0, points: sq(0, 0, 9) };
      els.waName = { textContent: '', title: '', style: {} };
      syncBar();
      say(`banner ${n} (as filed)`, 'banner_raw', { label: 'Stairs', rgb: color },
        { text: els.waName.textContent, tip: els.waName.title, style: `color: ${els.waName.style.color}; font-weight: bold;` });
    }
    // ...and with no area, the bar is taken down
    recNow = null;
    els.workAreaBar = { hidden: false };
    syncBar();
    ok('with no area he is in, syncWorkAreaBar takes the bar down', els.workAreaBar.hidden === true);
  }
}
if (hadDocument) globalThis.document = oldDocument; else delete globalThis.document;

// ═══════════════════════════════════════════════════════════════════════════
let diff = 'skipped: no PTT_DESKTOP_SRC';
if (await haveDesktopSource()) {
  const dir = await mkdtemp(path.join(tmpdir(), 'ptt-waview-'));
  const inFile = path.join(dir, 'cases.json');
  await writeFile(inFile, JSON.stringify(cases));
  let truth = null;
  try {
    const { stdout } = await run('python', ['-B', TRUTH, DESKTOP_SRC, inFile],
      { maxBuffer: 1 << 28, windowsHide: true, timeout: 600000, env: { ...process.env } });
    truth = JSON.parse(stdout);
  } catch (err) {
    ok('the desktop\'s own members could be lifted (a closure) and run', false,
      `${err.stdout || ''}${err.stderr || ''}${err.message}`);
  }
  await rm(dir, { recursive: true, force: true });
  if (truth && truth.closure_problems) {
    ok('the lifted set is a closure', false, truth.closure_problems.join('\n'));
  } else if (truth) {
    const tally = new Map();
    let differ = 0;
    for (const c of cases) {
      const t = truth[c.name];
      const fam = c.kind;
      tally.set(fam, (tally.get(fam) || 0) + 1);
      if (!t || !t.ok) {
        ok(`${c.name}: the desktop ran it`, false, t ? t.err : 'no answer');
        continue;
      }
      let want = t.v;
      if (c.kind === 'leave' || c.kind === 'enter') want = { ...want, text: tapWords(want.text) };
      if (c.kind === 'enter') delete want.page;
      let got = web[c.name];
      if (c.kind === 'enter') got = { ...got }, delete got.page;
      if (c.kind === 'tag_box') want = want.map(b => b || null);
      if (canon(got) !== canon(want)) {
        differ += 1;
        if (differ <= 8) eq(`${c.name} == the desktop's own`, got, want);
        else { checks += 1; fails += 1; }
      } else checks += 1;
    }
    console.log(`   compared ${cases.length} cases: ${[...tally].map(([k, v]) => `${k} ${v}`).join(', ')}`);
    // the enter case also lands on the area's sheet
    const ent = cases.filter(c => c.kind === 'enter').map(c => truth[c.name].v.page);
    eq('going in turns to the area\'s sheet (both programs: its record\'s page)', [...new Set(ent)], [1]);
    diff = 'live differential run';
  }
} else {
  console.log('-- the differential against the desktop SKIPPED (set PTT_DESKTOP_SRC) --');
}

// ── 8. new work filed in the area, through the web's two writers ─────────
{
  const recs = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 1, points: sq(0, 0, 900) },
    { area_id: 'wa-d', label: 'Deck stairs', color: [0, 1, 0], list_id: 'tl-d', page: 2, points: sq(0, 0, 900) },
    { area_id: 'wa-g', label: 'Gone takeoff', color: [0, 1, 0], list_id: 'tl-gone', page: 3, points: sq(0, 0, 900) }];
  const p = projectWith({ records: recs, pageCount: 4, lists: [{ list_id: 'tl-d', label: 'Deck' }] });
  const c = controllerFor(p, { page: 1 });
  eq('a job opens outside every area', c.activeWorkArea, '');
  const a0 = p.addItem(1, { type: 'count', name: 'Out', points: [[1, 1]], value: 1, work_area: 'wa-1' });
  eq('outside every area a new item carries no tag -- not even one its dict brought', 'work_area' in a0, false);
  c.activeWorkArea = 'wa-1';
  const a1 = p.addItem(1, { type: 'count', name: 'In', points: [[1, 1]], value: 1 });
  eq('in an area, a new item on its sheet is filed in it', a1.work_area, 'wa-1');
  const a2 = p.addItem(STANDALONE_PAGE, { type: 'standalone', name: 'Nails', points: [], value: 2 });
  eq('...an item on no sheet too (desktop add_standalone)', a2.work_area, 'wa-1');
  const a3 = p.addItem(0, { type: 'count', name: 'Elsewhere', points: [[1, 1]], value: 1 });
  eq('...never one on another sheet (heal rule 6)', 'work_area' in a3, false);
  const pin = p.addItem(1, { type: 'page_ref', points: [[1, 1]], detail: '3', ref_page: 0 });
  eq('...never a callout pin (heal rule 3)', 'work_area' in pin, false);
  const note = p.addAnnotation(1, { subtype: 'highlight', points: sq(1, 1, 4) });
  eq('a mark made in it is its own (desktop _add_annotation)', note.work_area, 'wa-1');
  const ov = p.addAnnotation(1, { subtype: 'cad', etype: 'image', as_overlay: true, pts: [] });
  eq('...never a picture kept for the overlay', 'work_area' in ov, false);
  const other = p.addItem(2, { type: 'count', name: 'X', points: [[1, 1]], value: 1, work_area: 'wa-1' });
  eq('a dict copied from an area\'s item does not carry the tag onto another sheet', 'work_area' in other, false);
  c.activeWorkArea = 'wa-d';
  const d1 = p.addItem(2, { type: 'count', name: 'D', points: [[1, 1]], value: 1 });
  eq('an area of another takeoff takes nothing from the iPad (it works in Main: heal rule 4)', 'work_area' in d1, false);
  c.activeWorkArea = 'wa-g';
  const g1 = p.addItem(3, { type: 'count', name: 'G', points: [[1, 1]], value: 1 });
  eq('an area of a takeoff the job has no record of is Main\'s (heal rule 1), and takes it', g1.work_area, 'wa-g');
  c.activeWorkArea = 'wa-zz';
  const z1 = p.addItem(1, { type: 'count', name: 'Z', points: [[1, 1]], value: 1 });
  eq('an area the job does not have takes nothing (heal rule 2)', 'work_area' in z1, false);
  // undo levels carry where they were made
  c.activeWorkArea = 'wa-1';
  p.addItem(1, { type: 'count', name: 'Last', points: [[2, 2]], value: 1 });
  eq('an undo level remembers the area it was made in', p.undoTop.area, 'wa-1');
  c.activeWorkArea = '';
  p.addItem(0, { type: 'count', name: 'Plain', points: [[2, 2]], value: 1 });
  eq('...and outside one, none', p.undoTop.area, '');
  let said = null;
  p.addEventListener('undo-area', ev => { said = ev.detail; });
  p.undo();
  p.undo();
  eq('undoing the step made in the area says it touched that area and was made there',
    [[...said.touched], said.madeIn], [['wa-1'], 'wa-1']);
  eq('...the reversing level (redo) was made there too', p._redo[p._redo.length - 1].area, 'wa-1');
  p.redo();
  eq('redo says the same', [[...said.touched], said.madeIn, said.direction], [['wa-1'], 'wa-1', 'redo']);
  // view state never in the file, never an undo level of its own
  const before = p._undo.length;
  const md0 = JSON.stringify(p.buildSaveMetadata());
  c.activeWorkArea = 'wa-1';
  eq('going in is no undo level', p._undo.length, before);
  eq('...and writes nothing the file holds', JSON.stringify(p.buildSaveMetadata()), md0);
  ok('...the file holds no word of the area he is in', !/active_work_area|work_area_active/.test(md0));
  // another job: outside every area
  p.loadFrom({ metadata: { page_labels: ['A1'], work_areas: recs.slice(0, 1) }, annotations: {}, measurements: {},
    pageCount: 1, revisionCounts: [] });
  eq('another job opens outside every area', c.activeWorkArea, '');
  // a job with no areas: no store scan for the undo follow
  const q = projectWith({ pageCount: 1 });
  q.addItem(0, { type: 'count', name: 'A', points: [[1, 1]], value: 1 });
  let qs = 'none';
  q.addEventListener('undo-area', ev => { qs = ev.detail.touched; });
  q.undo();
  eq('in a job with no work areas (and in none) an undo follows nothing (touched null)', qs, null);
}

// ── 8b. the controller paints, taps, erases and lists by the area rule ────
{
  const recs = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 0, points: sq(100, 100, 400) }];
  const p = projectWith({ records: recs, pageCount: 1,
    measurements: { 0: [{ type: 'count', name: 'In', points: [[200, 200]], value: 1, work_area: 'wa-1', visible: true },
      { type: 'count', name: 'Out', points: [[205, 205]], value: 1, visible: true }] },
    annotations: { 0: [{ subtype: 'highlight', points: sq(300, 300, 10), color: [1, 1, 0, 0.3], work_area: 'wa-1' },
      { subtype: 'highlight', points: sq(300, 300, 10), color: [1, 1, 0, 0.3] }] } });
  const c = controllerFor(p);
  const [inn, out] = p.measurements[0];
  eq('outside the area a tap finds the ordinary count, never the area\'s', c.hitTest([200, 200])?.item?.name, 'Out');
  c.activeWorkArea = 'wa-1';
  eq('in the area a tap finds the area\'s count, never the ordinary one', c.hitTest([205, 205])?.item?.name, 'In');
  eq('...the Items list lists the area\'s only', [inn, out].map(m => c.inListing(m)), [true, false]);
  c.activeWorkArea = '';
  eq('outside, the list lists both (an area\'s items are in the totals)', [inn, out].map(m => c.inListing(m)), [true, true]);
  // ...but a tap on a listed row selects only what is painted (desktop
  // select_measurement: in_view): outside the area its count is not, so a
  // Delete, Isolate or the item menu never reaches work hidden from him
  // (v37 review WA-3) -- and inside, the ordinary count is not
  c.select([inn._uid, out._uid]);
  eq('outside the area a list tap selects only what is painted: the area\'s count is not held',
    [...c.selected], [out._uid]);
  c.activeWorkArea = 'wa-1';
  c.select([inn._uid, out._uid]);
  eq('...inside it, only the area\'s', [...c.selected], [inn._uid]);
  c.activeWorkArea = '';
  c.select([]);
  // the eraser in the normal view leaves the area's mark
  c._eraseSnapshot = p.snapshot();
  c._eraseAt([305, 305]);
  eq('outside the area the eraser takes the job mark, not the area\'s', p.annotations[0].map(a => a.work_area || ''), ['wa-1']);
  // drop transient: a half-traced shape is put down and said
  c.current = [[1, 1], [2, 2]];
  c.selected.add(inn._uid);
  eq('going in or out puts down a half-traced shape and says so', c.dropTransientForWorkArea(), true);
  eq('...and the selection', [c.current.length, c.selected.size], [0, 0]);
  eq('...nothing half-traced: nothing said', c.dropTransientForWorkArea(), false);
}

// ── 8d. a shape mostly outside the outline: filed in the area, and said ──
// The grey is a focus, not a fence (desktop _add_measurement): a takeoff
// shape filed in the area he is in stays in it however much of it lies in
// the grey, and when more than half of its points do, the status line says
// so (_note_outside_area) -- through the controller's own _file, and
// main.js's own sayOutsideArea, lifted by text (v37 review WA-4).
{
  const recs = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 0, points: sq(100, 100, 400) }];
  const p = projectWith({ records: recs, pageCount: 2 });
  const c = controllerFor(p);
  const heard = [];
  c.addEventListener('outside-area', ev => heard.push(ev.detail.text));
  const shape = (pts, extra = {}) => ({ type: 'area', name: 'Floor', points: pts, value: 1, visible: true, notes: '', ...extra });
  const WORDS = ' · Most of this shape is outside work area Stairs (it is still in the area).';
  // the desktop's own sentence, read out of its source
  if (await haveDesktopSource()) {
    const D = await readFile(DESKTOP_SRC, 'utf8');
    const m = /def _note_outside_area[\s\S]*?suf = \(" · ([^"%]*)%s([^"]*)"\s*"([^"]*)" % \(r\.get\("label"\) or ""\)\)/.exec(D);
    eq('the words are the desktop\'s (_note_outside_area)', m ? ` · ${m[1]}Stairs${m[2]}${m[3]}` : null, WORDS);
  }
  c._file(0, shape(sq(50, 50, 200)));
  eq('outside every area: nothing said', heard, []);
  c.activeWorkArea = 'wa-1';
  const most = c._file(0, shape(sq(450, 450, 200)));       // 3 of its 4 corners in the grey
  eq('in the area, a shape with 3 of 4 points outside the outline is filed in it, and said',
    [most.work_area, heard], ['wa-1', [WORDS]]);
  heard.length = 0;
  c._file(0, shape([[450, 450], [650, 450], [450, 300], [300, 300]]));   // 2 of 4 outside: not "most"
  c._file(0, shape(sq(200, 200, 100)));
  eq('...half outside, or all inside: nothing said (more than half, as the desktop counts)', heard, []);
  c._file(1, shape(sq(900, 900, 50)));
  c._file(STANDALONE_PAGE, { type: 'standalone', name: 'Nails', points: [], value: 2 });
  c._file(0, { type: 'textnote', text: 'Note', points: [[900, 900]], visible: true });
  c._file(0, { type: 'distance', name: 'Ruler', points: [[900, 900], [950, 950]], value: 1, visible: true });
  eq('...a shape on another sheet (not filed in it), one on no sheet, a note and a ruler: nothing said', heard, []);
  c._file(0, shape([[900, 900], [950, 950], [900, 950]], { type: 'count' }), { noteOutside: false });
  eq('...a count the desktop files before its first point (by name, or by the form): nothing said', heard, []);
  c._file(0, shape([[900, 900]], { type: 'count' }));
  eq('...a count made from the armed answers (the desktop files it with its point): said', heard, [WORDS]);
  // main.js: added to what the status line says once the tool has said it
  const MAIN = await readFile(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const at = MAIN.indexOf('\nfunction sayOutsideArea(');
  ok('main.js listens for it', /controller\.addEventListener\('outside-area', ev => sayOutsideArea\(ev\.detail\.text\)\);/.test(MAIN));
  if (ok('main.js has sayOutsideArea', at >= 0)) {
    const statusEl = { textContent: '' };
    const toast = [];
    const env = { $: id => (id === 'statusText' ? statusEl : null),
      sayToFinger: t => { statusEl.textContent = t; toast.push(t); } };
    // eslint-disable-next-line no-new-func
    const say = new Function('env', `with (env) { ${MAIN.slice(at + 1, MAIN.indexOf('\n}\n', at) + 2)}
      return sayOutsideArea; }`)(env);
    const tick = () => new Promise(res => setTimeout(res, 5));
    statusEl.textContent = 'Area: 400 sq ft';
    say(WORDS);
    statusEl.textContent = 'Area: 412 sq ft';      // the tool says its own first, this turn
    await tick();
    eq('...on the end of what the tool said', statusEl.textContent, `Area: 412 sq ft${WORDS}`);
    say(WORDS);
    await tick();
    eq('...never twice', toast.length, 1);
    statusEl.textContent = '  ';
    say(WORDS);
    await tick();
    eq('...alone, without its " · ", on an empty line', statusEl.textContent,
      'Most of this shape is outside work area Stairs (it is still in the area).');
  }
}

// ── 10. a finger's taps, through the controller's OWN pointer handlers ────
// No browser can be relied on to send a finger's double-tap as a dblclick,
// so the controller tells it by the lifts (_onPointerUp). Driven here with
// touch pointer events, as an iPad sends them -- never through a dblclick:
// a double-tap goes in; slow taps, far taps, a moved finger do not; and a
// gesture that ever had two fingers down (a two-finger tap, a pinch with one
// finger kept still) is never a tap -- no going in, no Properties.
{
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  const tev = (type, id, x, y) => ({ type, pointerId: id, pointerType: 'touch', clientX: x, clientY: y, button: 0,
    preventDefault() {}, stopPropagation() {}, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false });
  function rigTouch({ areas = true, item = true } = {}) {
    const recs = areas ? [{ area_id: 'wa-1', label: 'Kitchen', color: [1, 0, 0], list_id: '', page: 0,
      points: sq(0, 0, 1000) }] : [];
    const p = projectWith({ records: recs, pageCount: 1,
      measurements: item ? { 0: [{ type: 'count', name: 'Outlets', points: [[1400, 1400]], value: 1, visible: true }] } : {} });
    const canvas = { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {},
      style: {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
    const viewport = { zoom: 0.5, width: 1024, height: 768,
      toScreen: (x, y) => [x * 0.5, y * 0.5], toPage: (sx, sy) => [sx / 0.5, sy / 0.5],
      eventToPage: ev => [ev.clientX / 0.5, ev.clientY / 0.5], serialize() { return {}; },
      zoomAt() {}, setZoom() {}, setZoomAt() {}, panBy() {} };
    const said = [];
    const c = new ToolController({ canvas, viewport, project: p, currentPage: () => 0,
      host: { enterWorkArea: a => said.push(['enter', a]), openProperties: m => said.push(['properties', m.name]),
        showWorkAreaMenu: (a, ev, passed) => said.push(['area menu', a, passed.map(m => m.name)]),
        showItemMenu: m => said.push(['item menu', m.name]) } });
    return { p, c, said };
  }
  const tap = async (c, id, x, y, hold = 30) => {
    c._onPointerDown(tev('pointerdown', id, x, y));
    await sleep(hold);
    c._onPointerUp(tev('pointerup', id, x, y));
  };
  const twoTap = async (c, a, b, x, y) => {
    c._onPointerDown(tev('pointerdown', a, x + 60, y));
    c._onPointerDown(tev('pointerdown', b, x, y));
    await sleep(40);
    c._onPointerUp(tev('pointerup', a, x + 60, y));
    c._onPointerUp(tev('pointerup', b, x, y));
  };
  {
    const { c, said } = rigTouch();
    eq('the canvas starts in Pan', c.mode, 'pan');
    await tap(c, 1, 200, 200); await sleep(120); await tap(c, 2, 203, 202);
    eq('a finger\'s double-tap inside an outline goes in -- told by the lifts, no dblclick sent', said, [['enter', 'wa-1']]);
    // the dblclick a browser may still send after it is the same gesture
    c._onDoubleClick({ clientX: 203, clientY: 202 });
    eq('...and a dblclick the browser sends after it does not go in a second time', said, [['enter', 'wa-1']]);
  }
  {
    const { c, said } = rigTouch();
    await tap(c, 1, 200, 200); await sleep(450); await tap(c, 2, 200, 200);
    eq('two taps more than 400 ms apart are two taps, not a double-tap', said, []);
  }
  {
    const { c, said } = rigTouch();
    await tap(c, 1, 200, 200); await sleep(100); await tap(c, 2, 260, 200);
    eq('two taps 60 px apart are two taps, not a double-tap', said, []);
  }
  {
    const { c, said } = rigTouch();
    c._onPointerDown(tev('pointerdown', 1, 200, 200));
    c._onPointerMove(tev('pointermove', 1, 240, 200));
    c._onPointerUp(tev('pointerup', 1, 240, 200));
    await sleep(80); await tap(c, 2, 240, 200);
    eq('a finger that moved (a pan) and a tap are not a double-tap', said, []);
  }
  {
    const { c, said } = rigTouch();
    await twoTap(c, 1, 2, 200, 200); await sleep(150); await twoTap(c, 3, 4, 203, 201);
    eq('two two-finger taps 150 ms apart in an area job: nobody goes in', said, []);
  }
  {
    const { c, said } = rigTouch({ areas: false });
    await twoTap(c, 1, 2, 700, 700); await sleep(150); await twoTap(c, 3, 4, 700, 700);
    eq('two two-finger taps on a count in a job with no areas: no Properties', said, []);
  }
  {
    const { c, said } = rigTouch();
    for (let k = 0; k < 2; k++) {
      c._onPointerDown(tev('pointerdown', 10 + k * 2, 400, 400));
      c._onPointerDown(tev('pointerdown', 11 + k * 2, 200, 200));
      for (let i = 1; i <= 5; i++) { c._onPointerMove(tev('pointermove', 10 + k * 2, 400 + i * 20, 400 + i * 20)); await sleep(10); }
      c._onPointerUp(tev('pointerup', 10 + k * 2, 500, 500));
      c._onPointerUp(tev('pointerup', 11 + k * 2, 201, 201));
      await sleep(60);
    }
    eq('two quick pinches with one finger kept still: nobody goes in', said, []);
  }
  {
    const { c, said } = rigTouch();
    await twoTap(c, 1, 2, 200, 200); await sleep(60); await tap(c, 3, 200, 200);
    eq('a two-finger tap then one finger\'s tap: not a double-tap', said, []);
    await sleep(100); await tap(c, 4, 201, 200);
    eq('...but the next tap after a clean one is (a two-finger gesture leaves nothing behind)', said, [['enter', 'wa-1']]);
  }
  // ── 10b. a hold (long press) on an outline: the AREA's menu ──────────────
  {
    const { c, said } = rigTouch();
    c._onPointerDown(tev('pointerdown', 1, 200, 200));
    await sleep(650);
    c._onPointerUp(tev('pointerup', 1, 200, 200));
    eq('a finger held inside an outline opens the area\'s menu, not an item\'s', said, [['area menu', 'wa-1', []]]);
  }
  {
    const { c, said } = rigTouch();
    c._onPointerDown(tev('pointerdown', 1, 700, 700));
    await sleep(650);
    c._onPointerUp(tev('pointerup', 1, 700, 700));
    eq('a finger held on a count outside every outline opens the item\'s menu', said, [['item menu', 'Outlets']]);
  }
  // ── 10c. the REAL hit test's skip list: a floor round the house is passed
  // over and the item under it asked next (desktop pan_click_target) ──────
  {
    const recs = [{ area_id: 'wa-1', label: 'Kitchen', color: [1, 0, 0], list_id: '', page: 0, points: sq(100, 100, 400) }];
    const floor = { type: 'area', name: 'Floor', points: sq(0, 0, 2000), value: 1, visible: true };
    const small = { type: 'area', name: 'Closet', points: sq(250, 250, 40), value: 1, visible: true };
    const p = projectWith({ records: recs, pageCount: 1, measurements: { 0: [small, floor] } });
    const c = controllerFor(p);
    const [cl, fl] = p.measurements[0];
    eq('the real hit test with nothing skipped finds the topmost shape (the floor, drawn last)',
      c.hitTest([270, 270])?.item?.name, 'Floor');
    eq('...and with the floor skipped, the shape under it', c.hitTest([270, 270], new Set([fl]))?.item?.name, 'Closet');
    eq('...and with both skipped, nothing', c.hitTest([270, 270], new Set([fl, cl])), null);
    const t = c.panTarget([270, 270], 270, 270);
    eq('a double-tap on the closet inside the area: the closet (smaller than the area) wins over the floor',
      [t.area, t.item?.name], ['', 'Closet']);
    const t2 = c.panTarget([400, 400], 400, 400);
    eq('...on the area where only the floor lies under it: the area, the floor passed over',
      [t2.area, t2.passed.map(([m]) => m.name)], ['wa-1', ['Floor']]);
  }
}

// ── 8c. a tag naming no area the iPad shows is ordinary work ─────────────
// (the desktop's heal takes such a tag off on open; the iPad shows the work
// as ordinary rather than hide it where no tap can reach it)
{
  const recs = [{ area_id: 'wa-1', label: 'Stairs', color: [1, 0, 0], list_id: '', page: 0, points: sq(100, 100, 400) }];
  const p = projectWith({ records: recs, pageCount: 1,
    measurements: { 0: [{ type: 'count', name: 'Lost', points: [[700, 700]], value: 1, work_area: 'wa-gone', visible: true },
      { type: 'count', name: 'InStairs', points: [[200, 200]], value: 1, work_area: 'wa-1', visible: true }] },
    annotations: { 0: [{ subtype: 'highlight', points: sq(700, 700, 10), work_area: 'wa-gone' }] } });
  const c = controllerFor(p);
  const [lost, st] = p.measurements[0];
  const mark = p.annotations[0][0];
  eq('outside every area: work tagged with an area the job does not have is painted, as ordinary work',
    [c.inView(lost), c.markInView(mark), c.inView(st)], [true, true, false]);
  eq('...a tap finds it', c.hitTest([700, 700])?.item?.name, 'Lost');
  c.activeWorkArea = 'wa-1';
  eq('...and in an area it is hidden with the other ordinary work (the mark, in no area, stays)',
    [c.inView(lost), c.markInView(mark), c.inView(st), c.inListing(lost)], [false, true, true, false]);
}

// ── 11. main.js going in and out, BY BEHAVIOUR ────────────────────────────
// main.js's own enterWorkArea, leaveWorkArea, workAreaSheetCheck,
// followUndoArea, deleteCurrentPage and addBlankSheet, lifted by text and
// run on a real Project and ToolController, with stand-ins only for the
// window around them (the turn, the status line, the drawing's paper):
// going in drops the armed count and turns the way every turn does (the
// newest drawing; its own only on other paper), an area of another takeoff
// is never entered, Leave puts back the view he had, an undo does not
// follow into an area while a grid is being traced, a step erased in an
// area remembers it, and a sheet op says why he left AFTER its own sentence.
{
  const MAIN = await readFile(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const lift = n => {
    const at = [`\nasync function ${n}(`, `\nfunction ${n}(`].map(h => MAIN.indexOf(h)).find(i => i >= 0);
    return at === undefined ? '' : MAIN.slice(at + 1, MAIN.indexOf('\n}\n', at) + 2);
  };
  const FNS = ['enterWorkArea', 'enterWorkAreaAsked', 'leaveWorkArea', 'workAreaSheetCheck', 'followUndoArea',
    'deleteCurrentPage', 'addBlankSheet', 'pickWorkArea', 'enterAreaOf', 'showWorkAreaMenu'];
  ok('the main.js functions are found to lift', FNS.every(n => lift(n)), FNS.filter(n => !lift(n)).join(', '));
  const SIZE = [2592, 1728];
  function rigMain({ page = 0, records, measurements = {}, lists = null, labels = ['A1', 'A2', 'A3'] } = {}) {
    const p = new Project();
    const md = { page_labels: labels, pixels_per_foot: 50, dpi: 150, work_areas: structuredClone(records) };
    if (lists) md.takeoff_lists = lists;
    p.loadFrom({ metadata: md, annotations: {}, measurements: structuredClone(measurements),
      pageCount: labels.length, revisionCounts: [] });
    const statusEl = { textContent: '' };
    const said = [];
    const calls = [];
    const app = { project: p, currentPage: page, settings: { get: () => false },
      pages: { pageCount: labels.length, sources: labels.map(() => ({})),
        removePage(i) { this.pageCount -= 1; this.sources.splice(i, 1); },
        addPage(src, at) { this.pageCount += 1; this.sources.splice(at, 0, src); },
        nativeSize: async () => ({ width: SIZE[0], height: SIZE[1] }) } };
    const canvas = { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {},
      style: {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
    let view = { zoom: 1, at: 'start' };
    const viewport = { zoom: 1, toScreen: (x, y) => [x, y], eventToPage: e => [e.clientX, e.clientY],
      serialize: () => ({ ...view }), restore: v => { calls.push(['restore', v]); view = { ...v }; }, fit: () => false };
    const controller = new ToolController({ canvas, viewport, project: p, currentPage: () => app.currentPage, host: {} });
    const env = {
      app, controller, viewport, versionView: { revId: '' }, waView: null, waDropped: null, waPageOp: false,
      waEntering: false, waLayoutHold: false, paperOk: true,
      $: id => (id === 'statusText' ? statusEl : null),
      setStatus: t => { statusEl.textContent = t; said.push(['status', t]); },
      sayToFinger: t => { statusEl.textContent = t; said.push(['toast', t]); },
      sayPrice: t => said.push(['price', t]),
      D: { confirmDialog: async () => true, alertDialog: async () => {},
        showDialog: async () => ({ size: ['ARCH D', 24, 36], landscape: true, label: 'SK', name: '' }) },
      document: { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {} }) }) },
      canvasToPng: async () => new Uint8Array(8), hideEmptyState() {}, SHEET_SIZES: [],
      pageFinalLabel: i => p.pageLabel(i), sheetWords: i => p.pageLabel(i) || 'this sheet',
      isTakeoffItem: m => m.type === 'area', takeoffQuantityWords: () => '', takeoffMoveWords: () => '',
      hiddenTakeoffsWords: () => '', takeoffNaming: () => null, leftByChoice: () => false,
      countingModel: () => ({ countedQuantities: () => ({}) }),
      calloutPreview: { clearCache() {} }, thumbs: { refresh() {} }, pageImage: null,
      refreshWorkAreaViews() {}, frameWorkArea() {}, syncWorkAreaBar() {},
      // (R6b) the list's filters that fell back in the refresh going in made
      itemsPanel: { fell: [], refreshes: 0, takeFilterFallbacks() { const o = this.fell; this.fell = []; return o; },
        refresh() { this.refreshes += 1; } },
      waEnterFell: '',
      workAreaPaperOk: () => env.paperOk,
      // the turn, as main.js's goToPage does it: the sheet changes, then the
      // area check (the version shown is the turn's own business)
      goToPage: async (i, o = {}) => { calls.push(['goToPage', i, o]); app.currentPage = i; env.workAreaSheetCheck(); },
      showSheetVersion: async (...a) => { calls.push(['showSheetVersion', ...a]); env.paperOk = true; },
      ...WA,
    };
    const body = FNS.map(n => lift(n)).join('\n');
    // eslint-disable-next-line no-new-func
    const fns = new Function('env', `with (env) { ${body}
      return { ${FNS.join(', ')} }; }`)(env);
    Object.assign(env, fns);
    p.addEventListener('pages-changed', () => env.workAreaSheetCheck());     // syncVersionUi's first step
    p.addEventListener('undo-area', ev => { void env.followUndoArea(ev.detail || {}); });
    return { p, env, controller, app, said, calls, statusEl, fns, viewport };
  }
  const rec = (id, label, page, extra = {}) => ({ area_id: id, label, page, color: [1, 0, 0], list_id: '',
    points: sq(100, 100, 800), ...extra });
  const floor = (name, wa) => ({ type: 'area', name, points: sq(200, 200, 100), value: 1, visible: true,
    ...(wa ? { work_area: wa } : {}) });
  // going in: the turn every turn makes, the count put down
  {
    const r = rigMain({ page: 0, records: [rec('wa-k', 'Kitchen', 2)], measurements: { 2: [floor('Floor', 'wa-k')] } });
    r.controller.armCount(null, { name: 'Outlets', unit: 'EA' });
    const went = await r.fns.enterWorkArea('wa-k');
    eq('going into an area on another sheet: in it, on its sheet', [went, r.controller.activeWorkArea, r.app.currentPage],
      [true, 'wa-k', 2]);
    eq('...the turn asks for no particular drawing (the newest, as every turn shows it)',
      r.calls.filter(c => c[0] === 'goToPage').map(c => [c[1], c[2].version === undefined, c[2].view]), [[2, true, 'turn']]);
    eq('...the drawing up fits the outline: its own drawing is not forced', r.calls.filter(c => c[0] === 'showSheetVersion'), []);
    eq('...and the armed count is put down (an area\'s counts are its own)',
      [r.controller.countSpec, r.controller.countNamed], [null, '']);
    eq('...said in the desktop\'s words', r.said.at(-1), ['toast',
      'Working in work area Kitchen (A3) — 1 item. The rest of the sheet is greyed and other work is hidden.']);
  }
  {
    const r = rigMain({ page: 0, records: [rec('wa-k', 'Kitchen', 2)] });
    r.env.goToPage = async (i, o = {}) => { r.calls.push(['goToPage', i, o]); r.app.currentPage = i; r.env.paperOk = false; };
    await r.fns.enterWorkArea('wa-k');
    eq('when the drawing the turn shows is on other paper: then its own drawing (desktop go_to_page_own_version)',
      r.calls.map(c => c[0] === 'showSheetVersion' ? [c[0], c[1], c[2]] : [c[0], c[1]]),
      [['goToPage', 2], ['showSheetVersion', 2, '']]);
  }
  {
    const r = rigMain({ records: [rec('wa-d', 'Deck stairs', 0, { list_id: 'tl-d' })],
      lists: [{ list_id: 'tl-d', label: 'Deck' }] });
    eq('an area of another takeoff (the iPad shows Main) is never entered', [await r.fns.enterWorkArea('wa-d'),
      r.controller.activeWorkArea], [false, '']);
  }
  // (v37, the estimator's decision (b) of 2026-12-09) THE ITEM BOX GOING IN.
  // Going into an area while a named count is armed -- the Item box showing
  // the name the tool itself put there -- empties the box, so the next tap
  // asks for the item's form. Desktop 3.11 MEANS to (enter_work_area:
  // box.clear_name() when the box shows _count_named) but runs
  // drop_transient_for_work_area first, whose forget_armed_count empties
  // _count_named, so its clear never runs: the box keeps "Outlets" and his
  // first click inside makes a count with no form and no price ($0). The
  // iPad departs from 3.11 here on purpose (the desktop gets the same fix in
  // 3.12). It is the ONE named, counted difference below: every other case
  // -- another name typed since, nothing armed, another tool, already in
  // the area, leaving -- is the desktop's own answer, run on its own
  // enter_work_area / leave_work_area / forget_armed_count / _pending_name
  // (work-areas-view-python-truth.py, kind "box").
  {
    const DEPARTURE = 'enter-clears-armed-count-name';
    const R = rec('wa-k', 'Kitchen', 1);
    const R2 = rec('wa-j', 'Hall', 1, { points: sq(1000, 1000, 300) });
    const counted = () => ({ type: 'count', name: 'Outlets', label: 'Outlets', floor_level: 'Level 1',
      category: 'Electrical', unit_cost: 12.5, points: [[150, 1500]], visible: true });
    const SPEC = { name: 'Outlets', floor_level: 'Level 1', category: 'Electrical', unit_cost: 12.5,
      cost_type: 'material', notes: '' };
    const boxCases = [
      { name: 'Count armed from the form, the box showing its name', page: 0, arm: 'spec', departs: true },
      { name: 'carrying on with a count on the sheet, the box showing its name', page: 1, arm: 'target', departs: true },
      { name: 'from one area into another, a count armed', page: 1, active: 'wa-j', arm: 'spec', departs: true },
      { name: 'a count armed, another name typed in the box since', page: 0, arm: 'spec', typed: 'Switches' },
      { name: 'nothing armed, a name typed in the box', page: 0, arm: '', typed: 'Outlets' },
      { name: 'the Area tool up, a name typed in the box', page: 0, mode: 'area', arm: '', typed: 'Floor' },
      // (v37 review TQ-F3) Count put away for the Area tool: cancel() keeps
      // the armed count, so its name is still the box's and countNamed's --
      // only the tool tells this from the departing case, and the desktop
      // (its enter_work_area asks gl._mode == 'count' too) keeps the box
      { name: 'the Area tool up after counting: a count still armed, its name in the box', page: 0, mode: 'area',
        arm: 'spec' },
      { name: 'already in the area, on its sheet (framed only)', page: 1, active: 'wa-k', arm: 'spec' },
      { name: 'leaving the area, a count armed', page: 1, active: 'wa-k', arm: 'spec', op: 'leave' },
    ];
    const boxRig = bc => {
      const r = rigMain({ page: bc.page, records: [R, R2], measurements: { 1: [counted()] } });
      r.controller.activeWorkArea = bc.active || '';
      r.controller.mode = bc.mode || 'count';
      if (bc.arm === 'spec') r.controller.armCount(null, SPEC);
      if (bc.arm === 'target') r.controller.armCount(r.p.measurements[1][0], null);
      if (bc.typed !== undefined) r.controller.options.pendingName = bc.typed;
      return r;
    };
    const boxWeb = {};
    const boxDesk = [];
    for (const bc of boxCases) {
      const r = boxRig(bc);
      const box = String(r.controller.options.pendingName || '').trim();
      const named = String(r.controller.countNamed || '').trim();
      const went = bc.op === 'leave' ? r.fns.leaveWorkArea() : await r.fns.enterWorkArea('wa-k');
      const c = r.controller;
      boxWeb[bc.name] = { ok: went, active: c.activeWorkArea, box: String(c.options.pendingName || '').trim(),
        armed: !!(c.countSpec || c.countTarget), named: String(c.countNamed || '') };
      boxDesk.push({ name: bc.name, kind: 'box', op: bc.op || 'enter', records: [R, R2], pages: 3,
        labels: ['A1', 'A2', 'A3'], area: 'wa-k', page: bc.page, active: bc.active || '',
        mode: bc.mode || 'count', armed: !!bc.arm, named, box });
    }
    // the iPad's own answers, with or without the desktop
    const first = boxWeb[boxCases[0].name];
    eq('going in with a named count armed: in the area, nothing armed, and the Item box EMPTY',
      [first.active, first.armed, first.box], ['wa-k', false, '']);
    for (const bc of boxCases.filter(b => !b.departs)) {
      const want = bc.typed !== undefined ? bc.typed : 'Outlets';
      eq(`...${bc.name}: the box keeps "${want}"`, boxWeb[bc.name].box, want);
    }
    // the first tap inside asks for the item's form, and makes nothing he
    // did not answer (before: a $0 "Outlets" with no form, floor or group)
    {
      const r = boxRig(boxCases[0]);
      let told = 0;
      r.controller.addEventListener('tool-name', () => { told += 1; });
      await r.fns.enterWorkArea('wa-k');
      eq('...the bar is told the box changed (tool-name), so the box on screen is empty too', told, 1);
      let asked = 0;
      r.controller.host.askCountItem = async () => { asked += 1; return null; };
      await r.controller._addCountPoint([300, 300]);
      const made = Object.values(r.p.measurements).flat().filter(m => m.type === 'count' && m.work_area === 'wa-k');
      eq('...his first tap inside asks for the item\'s form, and, cancelled, makes no count', [asked, made.length], [1, 0]);
    }
    // every way in empties it: the AREA row, an item's double-tap from
    // outside, an undo that takes him back in, a double-tap / the menu
    for (const [how, go] of [
      ['the AREA row', r => r.fns.pickWorkArea('wa-k')],
      ['a double-tap on one of its items from outside', r => r.fns.enterAreaOf({ ...counted(), work_area: 'wa-k' })],
      ['an undo that takes him back in', r => r.fns.followUndoArea({ direction: 'undo', touched: new Set(['wa-k']), madeIn: 'wa-k' })],
      ['a double-tap on its outline, or its menu (enterWorkAreaAsked)', r => r.fns.enterWorkAreaAsked('wa-k')],
    ]) {
      const r = boxRig(boxCases[0]);
      await go(r);
      eq(`...going in by ${how} empties it too`, [r.controller.activeWorkArea, r.controller.options.pendingName], ['wa-k', '']);
    }
    ok('...and main.js puts him in an area in ONE place, enterWorkArea (so no route skips it)',
      (MAIN.match(/controller\.activeWorkArea = (?!'')/g) || []).length === 1
        && /controller\.activeWorkArea = rec\.area_id/.test(lift('enterWorkArea')));
    // against the desktop: every case its own answer but the named one
    if (await haveDesktopSource()) {
      const dir = await mkdtemp(path.join(tmpdir(), 'ptt-wabox-'));
      let truth = null;
      try {
        await writeFile(path.join(dir, 'box.json'), JSON.stringify(boxDesk));
        const { stdout } = await run('python', ['-B', TRUTH, DESKTOP_SRC, path.join(dir, 'box.json')],
          { maxBuffer: 1 << 26, windowsHide: true, timeout: 300000, env: { ...process.env } });
        truth = JSON.parse(stdout);
      } catch (err) {
        ok('the desktop\'s enter_work_area ran on the Item box cases', false, `${err.stdout || ''}${err.stderr || ''}${err.message}`);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
      if (truth) {
        const departed = [];
        for (const bc of boxCases) {
          const t = truth[bc.name];
          if (!t || !t.ok) { ok(`${bc.name}: the desktop ran it`, false, t ? t.err : 'no answer'); continue; }
          const w = boxWeb[bc.name];
          if (canon(w) === canon(t.v)) {
            ok(`${bc.name} == the desktop's own`, !bc.departs, bc.departs
              ? `no difference here: either the iPad keeps the count's name again, or the desktop now empties `
                + `the box too (3.12) and ${DEPARTURE} should be taken out -- box ${JSON.stringify(w.box)}` : '');
            continue;
          }
          // the departure, exactly: the desktop keeps the count's name in
          // the box, the iPad empties it; everything else the same
          const same = canon({ ...w, box: null }) === canon({ ...t.v, box: null });
          if (bc.departs && same && t.v.box === 'Outlets' && w.box === '') {
            departed.push(bc.name);
            checks += 1;
          } else {
            eq(`${bc.name} == the desktop's own`, w, t.v);
          }
        }
        eq(`the Item box going in differs from desktop 3.11 in the one named way (${DEPARTURE}) and no other`,
          departed, boxCases.filter(b => b.departs).map(b => b.name));
        console.log(`   the Item box going in or out: ${boxCases.length} cases against the desktop's own, `
          + `1 named difference from desktop 3.11 (${DEPARTURE}: ${departed.length} cases)`);
      }
    } else {
      console.log('-- the Item box going in against the desktop SKIPPED (set PTT_DESKTOP_SRC) --');
    }
  }
  // (v37 review TQ-2) leaving, through main.js's own functions, for the
  // reasons section 7 words from the outside: the drawing put up on other
  // paper takes him out ('paper'), a half-drawn shape is put down and SAID,
  // and Leave puts back the view he had only on the sheet he had it on
  // (desktop leave_work_area: pg == gl.current_page())
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)], measurements: { 1: [floor('Floor', 'wa-k')] } });
    await r.fns.enterWorkArea('wa-k');
    r.env.paperOk = false;                 // another drawing of A2 up, on other paper
    r.fns.workAreaSheetCheck();
    const { sheet, here } = WA.leavePlaceWords(1, 1, i => r.p.pageLabel(i) || 'this sheet');
    eq('a drawing on other paper takes him out of the area (reason \'paper\'), said in the desktop\'s words',
      [r.controller.activeWorkArea, r.said.at(-1)],
      ['', ['toast', WA.leaveWords('paper', { name: 'Kitchen', n: 1, sheet, here })]]);
    ok('...the words say why', /on different paper/.test(r.said.at(-1)[1]), r.said.at(-1)[1]);
  }
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)] });
    await r.fns.enterWorkArea('wa-k');
    r.controller.mode = 'area';
    r.controller.current = [[150, 150], [300, 150]];     // half traced
    r.fns.leaveWorkArea();
    eq('Leave with a shape half drawn: it is put down, and he is told so first',
      [r.controller.current.length, r.said.at(-1)],
      [0, ['toast', WA.leaveWords(null, { name: 'Kitchen', n: 0, putDown: true,
        ...WA.leavePlaceWords(1, 1, i => r.p.pageLabel(i) || 'this sheet') })]]);
    ok('...in the desktop\'s words', /^The shape you were drawing was put down\. /.test(r.said.at(-1)[1]), r.said.at(-1)[1]);
  }
  {
    const r = rigMain({ page: 0, records: [rec('wa-k', 'Kitchen', 2)] });
    await r.fns.enterWorkArea('wa-k');           // from A1, onto A3
    r.viewport.restore({ zoom: 3, at: 'framed' });
    r.calls.length = 0;
    r.fns.leaveWorkArea();
    eq('Leave on another sheet than the one he went in from: no view of A1\'s put onto A3', [r.calls, r.app.currentPage],
      [[], 2]);
  }
  // Leave puts back the view he had
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)] });
    await r.fns.enterWorkArea('wa-k');
    r.viewport.restore({ zoom: 3, at: 'framed' });
    r.calls.length = 0;
    r.fns.leaveWorkArea();
    eq('Leave (his choice) puts back the view he had before he went in', r.calls, [['restore', { zoom: 1, at: 'start' }]]);
    eq('...and says the desktop\'s words', r.said.at(-1), ['toast',
      'Left work area Kitchen — what you make in it shows only inside it. Double-tap inside it to go back.']);
  }
  // an undo does not follow while a grid is being traced; it does otherwise
  {
    const r = rigMain({ page: 0, records: [rec('wa-k', 'Kitchen', 1)], measurements: { 1: [floor('Floor', 'wa-k')] } });
    await r.fns.enterWorkArea('wa-k');
    r.p.updateItem(r.p.measurements[1][0]._uid, { name: 'Floor 2' });
    r.fns.leaveWorkArea();
    r.app.currentPage = 0;
    r.controller.mode = 'grid';
    r.controller.current = [[1, 1], [5, 5]];
    await r.fns.followUndoArea({ direction: 'undo', touched: new Set(['wa-k']), madeIn: 'wa-k' });
    eq('an undo made in an area does not take him there while a grid boundary is being traced',
      [r.controller.activeWorkArea, r.app.currentPage], ['', 0]);
    r.controller.current = [];
    await r.fns.followUndoArea({ direction: 'undo', touched: new Set(['wa-k']), madeIn: 'wa-k' });
    eq('...with nothing traced it follows into the area, and says so', [r.controller.activeWorkArea, r.app.currentPage],
      ['wa-k', 1]);
  }
  // a step that erased in an area (pushUndo: the eraser, a reshape) remembers it
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)] });
    await r.fns.enterWorkArea('wa-k');
    r.p.pushUndo('Erase', r.p.snapshot());
    eq('a pushUndo level (the eraser, a reshape) made in an area remembers the area', r.p._undo.at(-1).area, 'wa-k');
  }
  // Delete Sheet in an area: the area goes with it, said AFTER "Deleted A2."
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)], measurements: { 1: [floor('Floor', 'wa-k')] } });
    await r.fns.enterWorkArea('wa-k');
    const enterSaid = r.statusEl.textContent;
    r.said.length = 0;
    await r.fns.deleteCurrentPage();
    const toasts = r.said.filter(x => x[0] === 'toast').map(x => x[1]);
    eq('Delete Sheet in an area: out of it, one sentence after the delete\'s own',
      toasts, ['Deleted A2. Sheet A2 was deleted, and work area Kitchen with it.']);
    ok('...never the old status line (the sentence of going in) as its start', !toasts.some(t => t.includes(enterSaid)),
      JSON.stringify(toasts));
    eq('...and the status line ends holding it', r.statusEl.textContent,
      'Deleted A2. Sheet A2 was deleted, and work area Kitchen with it.');
    eq('...out of the area', r.controller.activeWorkArea, '');
  }
  // Add Blank Sheet in an area: a sheet op too
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)] });
    await r.fns.enterWorkArea('wa-k');
    r.said.length = 0;
    await r.fns.addBlankSheet();
    eq('Add Blank Sheet in an area: out of it, said after the sheet op\'s own sentence',
      r.said.filter(x => x[0] === 'toast').map(x => x[1]),
      ['Added a blank ARCH D sheet. You are on sheet SK now, so you left work area Kitchen — double-tap inside it on A2 to go back.']);
  }
  // (R6b) a floor or group filter the area has nothing under falls back to
  // All in the refresh going in: said after the desktop's sentence, in its
  // words; what an earlier rebuild dropped is not said; the undo follow
  // adds it to its own sentence (desktop enter_work_area /
  // _undo_followed_area: _wa_enter_fell_words)
  {
    const r = rigMain({ page: 0, records: [rec('wa-k', 'Kitchen', 0)], measurements: { 0: [floor('Floor', 'wa-k')] } });
    r.env.itemsPanel.fell = [['group', 'Stale']];
    r.env.refreshWorkAreaViews = () => { r.env.itemsPanel.fell.push(['floor', 'Level 2'], ['group', '']); };
    await r.fns.enterWorkArea('wa-k');
    eq('going in with filters the area has nothing under: both said, in the desktop\'s words, after its sentence',
      r.said.at(-1)[1], 'Working in work area Kitchen (A1) — 1 item. The rest of the sheet is greyed and other work is '
      + 'hidden. Work area Kitchen has nothing on the floor “Level 2”, so the list shows All Floors; Work area Kitchen '
      + 'has nothing in the group “Uncategorized”, so the list shows All Groups.');
    r.fns.leaveWorkArea();
    r.env.refreshWorkAreaViews = () => { r.env.itemsPanel.fell.push(['floor', 'L3']); };
    r.statusEl.textContent = 'Undone.';
    await r.fns.followUndoArea({ direction: 'undo', touched: new Set(['wa-k']), madeIn: 'wa-k' });
    eq('...and an undo that takes him in adds it to its own sentence', r.said.at(-1)[1],
      'Undone in work area Kitchen. You are in it now. Work area Kitchen has nothing on the floor “L3”, so the list '
      + 'shows All Floors.');
  }
  // (R6b) the AREA row's pick: in, out, and the row put back when refused;
  // a double-tap on an area's row goes in first (desktop _enter_area_of)
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 0), rec('wa-d', 'Deck', 2, { list_id: 'tl-d' })],
      lists: [{ list_id: 'tl-d', label: 'Deck' }], measurements: { 0: [floor('Floor', 'wa-k')] } });
    await r.fns.pickWorkArea('wa-k');
    eq('the AREA row picks Kitchen: in it, on its sheet, the row not rebuilt by the pick',
      [r.controller.activeWorkArea, r.app.currentPage, r.env.itemsPanel.refreshes], ['wa-k', 0, 0]);
    await r.fns.pickWorkArea('');
    eq('...Whole takeoff: out, in the words of his own Leave', [r.controller.activeWorkArea, r.said.at(-1)[1]],
      ['', 'Left work area Kitchen — its 1 item shows only inside it. Double-tap inside it to go back.']);
    await r.fns.pickWorkArea('wa-d');
    eq('...an area of a takeoff the iPad does not show: refused, the row put back to the truth',
      [r.controller.activeWorkArea, r.env.itemsPanel.refreshes], ['', 1]);
    eq('a double-tap on an item of Kitchen from outside goes in', [await r.fns.enterAreaOf(floor('F', 'wa-k')),
      r.controller.activeWorkArea], [true, 'wa-k']);
    eq('...in Kitchen already, or an item in no area, or of an area the job does not have: stays',
      [await r.fns.enterAreaOf(floor('F', 'wa-k')), await r.fns.enterAreaOf(floor('F')),
        await r.fns.enterAreaOf(floor('F', 'wa-zz')), r.controller.activeWorkArea], [false, false, false, 'wa-k']);
  }
  // (R6b review) the area's menu -- a hold on its outline, the AREA row's
  // ⋯ -- main.js's own showWorkAreaMenu, read for its entries (desktop
  // _show_work_area_menu, its T1 half): "Work in" only for an area he is
  // not in; "Leave Work Area" at the end whenever he is in one, and it
  // leaves; the ⋯ with Whole takeoff picked has the rest faded alone.
  {
    const r = rigMain({ page: 0, records: [rec('wa-k', 'Kitchen', 0), rec('wa-s', 'Stairs', 0)],
      measurements: { 0: [floor('Floor', 'wa-k')] } });
    let shown = null;
    Object.assign(r.env, {
      showMenu: entries => { shown = entries; return entries; },
      setWorkAreaRest() {}, openWorkAreaReport: async () => {}, openProperties() {}, showItemMenu() {},
    });
    const words = () => (shown || []).map(e => (e === '-' ? '-' : e.label));
    r.fns.showWorkAreaMenu('wa-k', {});
    eq('outside every area, Kitchen\'s menu: go in, its report, the rest faded -- no Leave',
      words(), ['Work in “Kitchen”', 'This Area’s Report…', 'Show the Rest Faded']);
    r.fns.showWorkAreaMenu('', {});
    eq('...the AREA row\'s ⋯ with Whole takeoff picked: the rest faded alone', words(), ['Show the Rest Faded']);
    await r.fns.enterWorkArea('wa-k');
    r.fns.showWorkAreaMenu('wa-k', {});
    eq('in Kitchen, Kitchen\'s menu: no "Work in" the area he is in; "Leave Work Area" at the end, as the desktop\'s',
      words(), ['This Area’s Report…', 'Show the Rest Faded', '-', 'Leave Work Area']);
    r.fns.showWorkAreaMenu('wa-s', {});
    eq('...Stairs\' menu, held while in Kitchen: go into Stairs, and Leave', words(),
      ['Work in “Stairs”', 'This Area’s Report…', 'Show the Rest Faded', '-', 'Leave Work Area']);
    r.fns.showWorkAreaMenu('wa-k', {}, [floor('Under', '')]);
    eq('...with an item the hold passed over: Leave before the item\'s entries', words().slice(0, 4),
      ['This Area’s Report…', 'Show the Rest Faded', '-', 'Leave Work Area']);
    r.fns.showWorkAreaMenu('wa-k', {});
    const lv = (shown || []).find(e => e !== '-' && e.label === 'Leave Work Area');
    if (lv) lv.run();
    eq('...and its Leave leaves, in the words of the bar\'s Leave', [r.controller.activeWorkArea, r.said.at(-1)[1]],
      ['', 'Left work area Kitchen — its 1 item shows only inside it. Double-tap inside it to go back.']);
  }
  // a page turn by his choice: 'sheet' words, at once
  {
    const r = rigMain({ page: 1, records: [rec('wa-k', 'Kitchen', 1)] });
    await r.fns.enterWorkArea('wa-k');
    await r.env.goToPage(0, { view: 'turn' });
    eq('turning to another sheet: out of the area, in the turn\'s words', [r.controller.activeWorkArea, r.said.at(-1)[1]],
      ['', 'You went to sheet A1, so you left work area Kitchen. Double-tap inside it on A2 to go back.']);
  }
}

// ── 9. main.js wires it ───────────────────────────────────────────────────
{
  const src = await readFile(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const body = name => {
    const i = src.search(new RegExp(`\\n(async )?function ${name}\\(`));
    if (i < 0) return '';
    const j = src.indexOf('\n}\n', i);
    return src.slice(i, j + 2);
  };
  ok('the renderer paints by the area rule (isVisible asks controller.inView)',
    /isVisible: m => \(m\.scratch \? m\.visible !== false : app\.project\.isVisible\(m\) && controller\.inView\(m\)\)/.test(src));
  ok('...markup by mark_in_view', /\.filter\(a => controller\.markInView\(a\)\)/.test(src));
  ok('...and is handed the outlines, the wash and the rest faded', /workAreas: waRecs\.length \? workAreasFrame\(waRecs, real\) : null/.test(src));
  ok('the Items list lists by in_listing', /inActiveList: m => controller\.inListing\(m\)/.test(src));
  ok('the sheet cards count by in_view', /inView: m => controller\.inView\(m\)/.test(src));
  ok('a page turn checks the area (goToPage -> workAreaSheetCheck)', /workAreaSheetCheck\(\);/.test(body('goToPage')));
  ok('...and so does a flip of drawing (syncVersionUi)', /workAreaSheetCheck\(\);/.test(body('syncVersionUi')));
  ok('an undo or redo follows its step (Project \'undo-area\')', /addEventListener\('undo-area'/.test(src));
  ok('another job takes the bar down', /addEventListener\('reset', \(\) => \{ waView = null; waDropped = null; syncWorkAreaBar\(\); \}\)/.test(src));
  ok('(R6b) the bar\'s Report is a NEW runAction case: the area\'s own report',
    /case 'work-area-report': await openWorkAreaReport\(controller\.activeWorkArea\); break;/.test(src)
    && /openReportCenter\(app\.project, pageFinalLabel, \{ area: rec \}\)/.test(body('openWorkAreaReport')));
  ok('(R6b) the toolbar\'s Report, in an area, is the area\'s (setReportScope: the area he is in, the job\'s names)',
    /setReportScope\(\(\) => \(\{\s*active: controller\.activeWorkAreaRecord\(\),\s*names: workAreaNames\(\),/.test(src));
  ok('(R6b) the Items list gets the AREA row\'s rows, its pick, its menu and the double-tap\'s going in',
    /workAreaRows: \(\) => workAreaPanelRows\(controller\.workAreaRecords\(\), controller\.activeTakeoffList,/.test(src)
    && /pickWorkArea: aid =>/.test(src) && /workAreaMenu: \(aid, ev\) => showWorkAreaMenu\(aid, ev\)/.test(src)
    && /enterAreaOf: m => enterAreaOf\(m\)/.test(src));
  ok('the bar\'s Leave and Faded are NEW runAction cases', /case 'work-area-leave': leaveWorkArea\(\); break;/.test(src)
    && /case 'work-area-faded': setWorkAreaRest\(!app\.settings\.get\('work_area_show_rest'\)\); break;/.test(src));
  const ent = body('enterWorkArea');
  ok('going in: no undo level, no unsaved mark (no transact, no markDirty)', ent && !/transact|markDirty|_dirty/.test(ent));
  ok('...turns to the area\'s sheet as any turn does, and frames the outline', /goToPage\(rec\.page, \{ view: 'turn' \}\)/.test(ent) && /frameWorkArea\(rec\)/.test(ent));
  ok('...says the desktop\'s words', /enterWords\(/.test(ent));
  const lv = body('leaveWorkArea');
  ok('leaving: no undo level, no unsaved mark', lv && !/transact|markDirty|_dirty/.test(lv) && /leaveWords\(/.test(lv));
  const rest = body('setWorkAreaRest');
  ok('"Show the rest faded" is a setting of this device (app.settings), never the job', /app\.settings\.set\('work_area_show_rest'/.test(rest)
    && !/metadata|transact|markDirty/.test(rest));
  const html = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  ok('index.html has the bar: its name, "only this area\'s work is shown", Faded and Leave',
    /id="workAreaBar"/.test(html) && /— only this area's work is shown/.test(html)
    && /data-act="work-area-faded"/.test(html) && /data-act="work-area-leave"/.test(html));
  const ctl = await readFile(path.join(ROOT, 'js', 'tools', 'controller.js'), 'utf8');
  ok('every canvas reader asks inView: _onScreen is the takeoff AND area test',
    /_onScreen\(m\) \{\s*return onThisVersion\([^)]*\)\s*&& this\.inView\(m\);/.test(ctl));
}

// ── 12. the Items list in and out of an area, by its REAL panel (R6b review)
// items-panel.js's ItemsPanel on heading-menu's stand-in document (lifted
// by text): outside every area an item of Kitchen carries the area's
// square, its hover words the desktop's (_item_row's chip, D:57155, with
// "Double-tap" for "Double-click"); inside the area no square (the desktop
// hides it there: `if _wa and not self._active_work_area()`); an empty
// area lists the desktop's words (D:56337); and the footer inside names
// the area. The desktop's two sentences are read out of its source by
// Python's ast (the string the `%` formats), never typed here.
{
  const HM = await readFile(path.join(here, 'heading-menu.mjs'), 'utf8');
  const a = HM.indexOf('\nclass StubEl {');
  const b = HM.indexOf('\n}\n', HM.indexOf('\nfunction stubDocument() {'));
  ok('heading-menu.mjs\'s stand-in document is found to lift', a >= 0 && b > a);
  // eslint-disable-next-line no-new-func
  const { stubDocument } = new Function(`${HM.slice(a + 1, b + 2)}\nreturn { stubDocument };`)();
  const hadDoc = globalThis.document;
  const doc = stubDocument();
  globalThis.document = doc;
  try {
    const { ItemsPanel } = await import('../js/ui/items-panel.js');
    const item = (name, wa) => ({ type: 'area', name, label: name, floor_level: 'Level 1', category: 'Framing',
      cost_type: 'material', value: 100, ppf: 10, visible: true, unit_cost: 1.2,
      points: [[0, 0], [100, 0], [100, 100], [0, 100]], associated_items: [], sort_order: 100,
      ...(wa ? { work_area: wa } : {}) });
    const p = new Project();
    p.loadFrom({ metadata: { project_name: 'Job', page_labels: ['X1.0'], dpi: 150, work_areas: [
      { area_id: 'wa-k', label: 'Kitchen', page: 0, list_id: '', color: [0.2, 0.6, 0.9], points: [[0, 0], [400, 0], [400, 400], [0, 400]] },
      { area_id: 'wa-e', label: 'Empty', page: 0, list_id: '', color: [0.9, 0.3, 0.1], points: [[0, 0], [300, 0], [300, 300], [0, 300]] }] },
    measurements: { 0: [item('K floor', 'wa-k'), item('Out floor', null)] }, annotations: {}, pageCount: 1 });
    let active = '';
    const saidByTap = [];
    const host = {
      pageLabel: i => `X${i + 1}.0`, readOnly: () => false, canClassifyFromHeadings: () => false, touchLayout: () => false,
      listShown: () => true, hint: () => {}, say: t => saidByTap.push(t),
      workArea: () => active,
      get inActiveList() { return m => WA.inListing(m, active, x => !x.takeoff_list); },
      workAreaRows: () => WA.workAreaPanelRows(WA.areaRecords(p.metadata), '', p.measurements, () => 'X1.0'),
    };
    const listEl = doc.add('div', 'itemList');
    const footEl = doc.add('div', 'itemsFoot');
    const panel = new ItemsPanel({ root: doc.body, listEl, floorFilterEl: doc.add('select', 'f'), groupFilterEl: doc.add('select', 'g'),
      costToggleEl: null, footEl, project: p, host, areaBarEl: doc.add('div', 'ab'), areaPickEl: doc.add('select', 'ap'),
      areaMoreEl: doc.add('button', 'am'), areaSwatchEl: doc.add('span', 'as') });
    const rows = () => listEl.descendants().filter(e => e.classList.contains('row'));
    const chips = () => listEl.descendants().filter(e => e.classList.contains('wa-chip'));
    const rowOf = name => rows().find(r => r.textContent.includes(name));
    panel.refresh();
    const kRow = rowOf('K floor');
    const kChip = kRow ? kRow.descendants().find(e => e.classList.contains('wa-chip')) : null;
    eq('outside every area: Kitchen\'s item carries the area\'s square with the desktop\'s words (Double-tap), the other none',
      [!!kChip && kChip.title, (rowOf('Out floor') || { descendants: () => [] }).descendants()
        .some(e => e.classList.contains('wa-chip'))],
      ['In work area Kitchen (X1.0) — drawn only inside it.\nDouble-tap to work in it.', false]);
    active = 'wa-k';
    panel.refresh();
    eq('in Kitchen: its item listed, with no square (the desktop hides it inside the area)',
      [rows().length, chips().length], [1, 0]);
    ok('...and the footer names Kitchen', footEl.textContent.startsWith('Work area Kitchen: 1 items'), footEl.textContent);
    // A finger cannot hover: a tap on the footer says its hover words, as a
    // tap on the list's title or an area's square says theirs (v37 review
    // TOUCH-2) -- inside the area, and with MAT on
    const tapFoot = () => {
      const n = saidByTap.length;
      for (const l of footEl.listeners('click')) l.fn({ type: 'click', target: footEl, stopPropagation() {} });
      return saidByTap.slice(n);
    };
    eq('...a tap on the footer says what its hover text says, on one line',
      tapFoot(), [footEl.title.split('\n').join(' ')]);
    ok('...which names Kitchen alone', /^Totals of Work area Kitchen alone/.test(footEl.title), footEl.title);
    panel.costFilter = 'material';
    panel.refresh();
    const said = tapFoot();
    ok('...with MAT on, the tap says the MAT note too', said.length === 1 && said[0].includes('With MAT on, this is the money')
      && !said[0].includes('\n'), JSON.stringify(said));
    panel.costFilter = 'all';
    active = '';
    panel.refresh();
    eq('outside every area, nothing filtered, no hover words: a tap says nothing', [footEl.title, tapFoot()], ['', []]);
    active = 'wa-k';
    panel.refresh();
    active = 'wa-e';
    panel.refresh();
    const empty = listEl.descendants().find(e => e.classList.contains('empty-list'));
    eq('in an area with nothing in it: no row, and the list says the desktop\'s words, not "No items yet"',
      [rows().length, empty ? empty.textContent : null], [0, WA.emptyAreaWords('Empty')]);
  } finally {
    globalThis.document = hadDoc;
  }
  // the two sentences against the desktop's own source text
  if (await haveDesktopSource()) {
    const py = [
      'import ast, json, sys',
      'src = open(sys.argv[1], encoding="utf-8").read()',
      'out = {}',
      'for n in ast.walk(ast.parse(src)):',
      '    if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Mod) and isinstance(n.left, ast.Constant) and isinstance(n.left.value, str):',
      '        s = n.left.value',
      '        if s.startswith("Nothing in work area %s yet."): out.setdefault("empty", []).append(s)',
      '        if s.startswith("In work area %s (%s)"): out.setdefault("chip", []).append(s)',
      'print(json.dumps(out))',
    ].join('\n');
    const dir = await mkdtemp(path.join(tmpdir(), 'wa-words-'));
    try {
      await writeFile(path.join(dir, 'words.py'), py);
      const { stdout } = await run('python', ['-B', path.join(dir, 'words.py'), DESKTOP_SRC], { windowsHide: true });
      const got = JSON.parse(stdout);
      const pyPct = (fmt, ...args) => { let i = 0; return fmt.replace(/%s/g, () => String(args[i++])); };
      eq('the desktop has one empty-area sentence and one area-square sentence', [(got.empty || []).length, (got.chip || []).length], [1, 1]);
      for (const nm of ['Kitchen', 'Stairs & Landing', 'É 1']) {
        eq(`the empty area's words == the desktop's (_items list, D:56337), "${nm}"`, WA.emptyAreaWords(nm),
          pyPct((got.empty || [''])[0], nm));
        eq(`the area square's words == the desktop's with Double-tap for Double-click (D:57155), "${nm}"`,
          WA.areaChipTip(nm, 'A2.1'), pyPct((got.chip || [''])[0], nm, 'A2.1').replace('Double-click', 'Double-tap'));
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  } else {
    console.log('-- the empty-area and area-square words against the desktop SKIPPED (set PTT_DESKTOP_SRC) --');
  }
}


if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- the iPad shows, enters, files in and leaves the desktop's work areas `
  + `by the desktop's own rules (${diff}; one named difference from 3.11: the Item box going in)`);
