// WORK AREAS KEPT SAFE on the iPad (v37 round R1, desktop 3.11).
//
// The desktop draws work areas: a record in metadata.work_areas naming its
// sheet by index, number (sheet_label) and pixel size (sheet_size), and a
// `work_area` tag on the work made in it. On every open the desktop proves
// each record is still on its sheet (_work_area_sheet_proof) and heals the
// tags (_heal_work_areas). The iPad does not enter areas yet; it must KEEP
// them: whatever it does to a job, the desktop's proof and heal, run on the
// file it saves, say NOTHING and take no tag off.
//
// Made-up job (no client): four sheets A1-A4 (A1-A3 5400x3600, A4
// 2592x1728, real PNGs made by PIL), three areas -- Stairs on A3 with two
// items (one of two shapes), an item on no sheet and a highlight; Garage
// roof on A2 with no work; Deck on A4 with an item and a note. Each web
// operation runs on the REAL Project, through the page store, from the file
// bytes writeProject makes; the state it saves goes to
// tests/work-areas-python-truth.py, which runs the desktop's own members
// lifted by text (closure-checked there).
//
//   1. after every web op (delete the area's own sheet, an empty area's
//      sheet, a sheet before them, two area sheets; add a blank sheet, with
//      and without a number; renumber a sheet with and without area work;
//      Review Sheet Numbers' Apply; delete/edit/undo/redo; undo and redo of
//      each renumber) the desktop's proof + heal say nothing, change no tag
//      and no record value;
//   2. the web's records after each delete/insert equal the desktop's own
//      page funnel's (_remap_revision_matches), key for key;
//   3. a job 3.10 moved (records not proven): the fit guard never drops a
//      live area -- where the desktop's funnel, run on the same unproven
//      records, would have -- and the desktop's proof then finds each one;
//   4. a renumber restamps only the records in step with the old number;
//   5. the deleted sheet's true size: the page store's nativeSize equals the
//      desktop's _sheet_px_size of the same PNG, before and after a save;
//   6. Delete Sheet's words (_work_area_page_words), the records as the
//      desktop reads them (work_areas: repairs, unique names), promoteChild
//      handing the work area on set-or-pop (_promote_child);
//   7. metadata the web does not read -- cost_types_read_seen and the nail
//      boxes' nail_boxes_pooled_by / nail_boxes_pool_seen -- pass through
//      open, edit, save, undo and page ops byte for byte;
//   8. main.js wires it: the delete question, the true size, Review Apply and
//      the open sentence (text checks: the DOM-bound functions).
//
// Without the desktop source (PTT_DESKTOP_SRC) parts 1-3, 5 (desktop side)
// and 6 are skipped and said; the web-only checks still run.
//
// Run: node tests/work-areas-keep.mjs
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project, STANDALONE_PAGE, promoteMastersLeaving } from '../js/core/project.js';
import { PageStore } from '../js/core/page-store.js';
import { openProject, writeProject } from '../js/core/takeoff-file.js';
import * as WA from '../js/core/work-areas.js';
import { DESKTOP_SRC, haveDesktopSource } from './config.mjs';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const TRUTH = path.join(here, 'work-areas-python-truth.py');

let fails = 0;
let checks = 0;
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(key => [key, x[key]])) : x));
function eq(label, got, want) {
  checks += 1;
  const a = canon(got), b = canon(want);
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

const live = await haveDesktopSource();
const dir = await mkdtemp(path.join(tmpdir(), 'ptt-wakeep-'));

async function python(...args) {
  const { stdout } = await run('python', ['-B', TRUTH, DESKTOP_SRC, ...args],
    { maxBuffer: 1 << 26, windowsHide: true, timeout: 300000, env: { ...process.env } })
    .catch(err => {
      throw new Error(`work-areas-python-truth ${args[0]} failed:\n${err.stdout || ''}${err.stderr || ''}`);
    });
  return JSON.parse(stdout);
}

// ── the sheets: real PNGs (PIL), so both programs read one file's size ────
let png = {};
let desktopSizes = null;
if (live) {
  const made = await python('pngs', dir);
  const files = made.files.map(f => path.resolve(f));
  desktopSizes = made.desktop;
  png = { small: await readFile(files[0]), big: await readFile(files[1]), tall: await readFile(files[2]) };
} else {
  // no PIL to make them: a PNG head is all nativeSize reads
  const head = (w, h) => {
    const b = new Uint8Array(64);
    b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    const dv = new DataView(b.buffer);
    dv.setUint32(8, 13); b.set([0x49, 0x48, 0x44, 0x52], 12);
    dv.setUint32(16, w); dv.setUint32(20, h);
    return b;
  };
  png = { small: head(2592, 1728), big: head(5400, 3600), tall: head(1728, 2592) };
}
const SHEETS = () => [png.big, png.big, png.big, png.small];        // A1..A4
const SIZE = { big: [5400, 3600], small: [2592, 1728], tall: [1728, 2592] };

console.log('-- 5. the deleted sheet\'s true size: the page store against the desktop --');
{
  const s = new PageStore();
  for (const b of [png.small, png.big, png.tall]) s.addPage({ kind: 'png', data: b });
  const web = [];
  for (let i = 0; i < 3; i++) web.push(await WA.sheetPxSize(s, i));
  eq('sheetPxSize reads each PNG\'s own size', web, [SIZE.small, SIZE.big, SIZE.tall]);
  if (live) eq('...the size the desktop reads of the same files (_sheet_px_size on PIL\'s image)', web, desktopSizes);
  const bytes = new Uint8Array(await (await writeProject({ metadata: { project_name: 'size' },
    pageSources: s.saveSources() })).arrayBuffer());
  const f = await openProject(new Blob([bytes]));
  const s2 = new PageStore();
  s2.setFromProject(f);
  const web2 = [];
  for (let i = 0; i < 3; i++) web2.push(await WA.sheetPxSize(s2, i));
  eq('...and the same after a save and an open (the sheet read out of the file)', web2, web);
  eq('a sheet the store does not have: null, never a guess', await WA.sheetPxSize(s2, 9), null);
}

// ── the job ────────────────────────────────────────────────────────────────
const SEEN = {
  cost_types_read_seen: 'ct:9f2c41a07be3',
  nail_boxes_pooled_by: 'nail',
  nail_boxes_pool_seen: 'np:0c55e1d2aa90',
};
const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const it = o => ({ visible: true, floor_level: '', category: 'Framing', sub_category: '',
  cost_type: 'material', unit_cost: 1, notes: '', scale: '1/4" = 1\'', ...o });
function jobParts({ stale = false } = {}) {
  const metadata = {
    project_name: 'Made-up work-area job', dpi: 150, pixels_per_foot: 37.5,
    page_labels: ['A1', 'A2', 'A3', 'A4'], page_labels_custom: {}, page_names: {},
    revisions: [], ...SEEN,
    work_areas: [
      { area_id: 'wa-aaaa0001', label: 'Stairs', color: [0.9, 0.2, 0.2], list_id: '',
        page: 2, sheet_label: 'A3', sheet_size: SIZE.big, points: sq(100, 100, 1000) },
      { area_id: 'wa-aaaa0002', label: 'Garage roof', color: [0.2, 0.6, 0.9], list_id: '',
        page: 1, sheet_label: 'A2', sheet_size: SIZE.big, points: sq(200, 200, 800) },
      { area_id: 'wa-aaaa0003', label: 'Deck', color: [0.2, 0.8, 0.2], list_id: '',
        page: 3, sheet_label: 'A4', sheet_size: SIZE.small, points: sq(50, 50, 900) },
    ],
  };
  const measurements = {
    0: [it({ type: 'distance', name: 'Plate A1', label: 'Plate A1', points: [[0, 0], [375, 0]], value: 10 })],
    1: [it({ type: 'count', name: 'Posts', label: 'Posts', points: [[300, 300]], value: 1 })],
    2: [it({ type: 'distance', name: 'Stringer', label: 'Stringer', points: [[150, 150], [525, 150]], value: 10, work_area: 'wa-aaaa0001' }),
      it({ type: 'area', name: 'Landing', label: 'Landing', points: sq(200, 200, 375), value: 100, group_id: 'g-1', work_area: 'wa-aaaa0001' }),
      it({ type: 'area', name: 'Landing', label: 'Landing', points: sq(700, 200, 375), value: 100, group_id: 'g-1', group_child: true, work_area: 'wa-aaaa0001' })],
    3: [it({ type: 'distance', name: 'Joist', label: 'Joist', points: [[60, 60], [435, 60]], value: 10, work_area: 'wa-aaaa0003' })],
    [STANDALONE_PAGE]: [it({ type: 'standalone', name: 'Stair nails', label: 'Stair nails', points: [], value: 2, work_area: 'wa-aaaa0001' })],
  };
  const annotations = {
    2: [{ subtype: 'highlight', points: sq(120, 120, 50), color: [1, 1, 0, 0.3], work_area: 'wa-aaaa0001' }],
    3: [{ subtype: 'note', text: 'verify', points: [[70, 70]], work_area: 'wa-aaaa0003' },
      { subtype: 'note', text: 'job note', points: [[900, 900]] }],
  };
  let sheets = SHEETS();
  if (stale) {
    // 3.10 inserted a sheet SK after A1 and carried every page's work with
    // it -- but it does not know the records: their page indices are where
    // they were, now naming the sheet BEFORE each area's own.
    metadata.page_labels = ['A1', 'SK', 'A2', 'A3', 'A4'];
    const m2 = {};
    for (const [k, v] of Object.entries(measurements)) {
      const n = Number(k);
      m2[n >= 1 ? n + 1 : n] = v;
    }
    const a2 = {};
    for (const [k, v] of Object.entries(annotations)) a2[Number(k) + (Number(k) >= 1 ? 1 : 0)] = v;
    sheets = [png.big, png.big, png.big, png.big, png.small];
    return { metadata, measurements: m2, annotations: a2, sheets };
  }
  return { metadata, measurements, annotations, sheets };
}

async function fileOf(parts) {
  const s = new PageStore();
  for (const b of parts.sheets) s.addPage({ kind: 'png', data: b });
  const p = new Project();
  p.loadFrom({ metadata: parts.metadata, annotations: parts.annotations,
    measurements: parts.measurements, pageCount: parts.sheets.length });
  return saveOf(p, s);
}
const saveOf = async (p, s) => new Uint8Array(await (await writeProject({ metadata: p.buildSaveMetadata(),
  pageSources: s.saveSources(), revisionSources: s.saveRevisionSources() })).arrayBuffer());
async function openBytes(bytes) {
  const f = await openProject(new Blob([bytes]));
  const p = new Project();
  p.loadFrom({ metadata: f.metadata, annotations: f.annotations, measurements: f.measurements,
    pageCount: f.pageCount, revisionCounts: f.revisions.map(x => x.length) });
  const s = new PageStore();
  s.setFromProject(f);
  return { p, s, f };
}

const BYTES = await fileOf(jobParts());
const STALE_BYTES = await fileOf(jobParts({ stale: true }));

// main.js deleteCurrentPage's route: the true size read BEFORE the delete,
// then the store and the project told.
async function deleteSheet(j, idx, { knowSize = true } = {}) {
  const size = knowSize ? await WA.sheetPxSize(j.s, idx) : null;
  j.s.removePage(idx);
  j.p.notePageRemoved(idx, { size });
}
// main.js addBlankSheet's route
function addBlank(j, at, label = '') {
  j.s.addPage({ kind: 'png', data: png.tall }, at);
  j.p.notePagesInserted(at, 1);
  if (label) j.p.setPageLabel(at, label);
}

/** What the desktop is handed: the file this state saves, opened again. */
async function stateOf(name, j) {
  const bytes = await saveOf(j.p, j.s);
  const f = await openProject(new Blob([bytes]));
  const s = new PageStore();
  s.setFromProject(f);
  const sizes = [];
  for (let i = 0; i < f.pageCount; i++) sizes.push(await WA.sheetPxSize(s, i));
  return { kind: 'state', name, sizes, metadata: f.metadata, measurements: f.measurements,
    annotations: f.annotations, bytes };
}
const recs = p => JSON.parse(JSON.stringify(p.metadata.work_areas ?? '<absent>'));

const cases = [];
const webSide = {};
const funnel = [];          // [name, records before, op, web records after]

// S0 open + save
{
  const j = await openBytes(BYTES);
  cases.push(await stateOf('S0 open and save', j));
}
// S1 delete A3, Stairs' own sheet (its work is on it)
{
  const j = await openBytes(BYTES);
  const before = recs(j.p);
  await deleteSheet(j, 2);
  funnel.push(['S1', before, { delete: 2 }, recs(j.p)]);
  webSide.S1 = j.p;
  cases.push(await stateOf('S1 delete the sheet of an area with work', j));
}
// S1u the same with the size unknown: its work still proves it
{
  const j = await openBytes(BYTES);
  await deleteSheet(j, 2, { knowSize: false });
  cases.push(await stateOf('S1u delete it, the sheet size unknown', j));
}
// S2 delete A1, before every area
{
  const j = await openBytes(BYTES);
  const before = recs(j.p);
  await deleteSheet(j, 0);
  funnel.push(['S2', before, { delete: 0 }, recs(j.p)]);
  cases.push(await stateOf('S2 delete a sheet before them', j));
}
// S3 a blank sheet added after A1; S3b the same, numbered
{
  const j = await openBytes(BYTES);
  const before = recs(j.p);
  addBlank(j, 1);
  funnel.push(['S3', before, { insert_after: 0 }, recs(j.p)]);
  cases.push(await stateOf('S3 add a blank sheet', j));
  const k = await openBytes(BYTES);
  addBlank(k, 1, 'SK-1');
  cases.push(await stateOf('S3b add a blank sheet with a number', k));
  const e = await openBytes(BYTES);
  const b2 = recs(e.p);
  addBlank(e, 4);
  funnel.push(['S3e', b2, { insert_after: 3 }, recs(e.p)]);
  cases.push(await stateOf('S3e add a blank sheet at the end', e));
}
// S4 renumber A2 (an area with no work), S4b A3 (an area with work); undo, redo
{
  const j = await openBytes(BYTES);
  j.p.setPageLabel(1, 'A2.0');
  eq('S4: the renumbered sheet\'s area takes its new number',
    j.p.metadata.work_areas.map(r => r.sheet_label), ['A3', 'A2.0', 'A4']);
  eq('...its size is never touched', j.p.metadata.work_areas.map(r => r.sheet_size), [SIZE.big, SIZE.big, SIZE.small]);
  cases.push(await stateOf('S4 renumber an empty area\'s sheet', j));
  j.p.undo();
  eq('S4 undo: one Undo takes the number AND the area\'s back',
    [j.p.pageLabel(1), j.p.metadata.work_areas.map(r => r.sheet_label)], ['A2', ['A3', 'A2', 'A4']]);
  cases.push(await stateOf('S4 undone', j));
  j.p.redo();
  eq('S4 redo: both again', [j.p.pageLabel(1), j.p.metadata.work_areas[1].sheet_label], ['A2.0', 'A2.0']);
  cases.push(await stateOf('S4 redone', j));
  const k = await openBytes(BYTES);
  k.p.setPageLabel(2, 'A3.0');
  cases.push(await stateOf('S4b renumber an area\'s sheet with work', k));
  k.p.setPageLabel(2, '');
  eq('S4b: typed back blank, the detected number again, and the area with it',
    [k.p.pageLabel(2), k.p.metadata.work_areas[0].sheet_label], ['A3', 'A3']);
  cases.push(await stateOf('S4b number cleared', k));
}
// S4r Review Sheet Numbers' Apply (main.js hands every row to applySheetNumbers)
{
  const j = await openBytes(BYTES);
  const rows = [0, 1, 2, 3].map(i => [j.p.pageLabel(i), j.p.pageName(i)]);
  rows[1] = ['A2.1', 'Garage'];
  rows[3] = ['A4.1', ''];
  const depth = j.p._undo.length;
  j.p.applySheetNumbers(rows);
  eq('S4r Apply: one undo step', j.p._undo.length - depth, 1);
  eq('S4r: both renumbered sheets\' areas take the new numbers',
    j.p.metadata.work_areas.map(r => r.sheet_label), ['A3', 'A2.1', 'A4.1']);
  eq('...the overrides as the dialog always stored them', [j.p.metadata.page_labels_custom, j.p.metadata.page_names],
    [{ 1: 'A2.1', 3: 'A4.1' }, { 1: 'Garage' }]);
  cases.push(await stateOf('S4r Review Sheet Numbers Apply', j));
  j.p.undo();
  eq('S4r undo: all of it back', [j.p.metadata.work_areas.map(r => r.sheet_label), j.p.metadata.page_labels_custom],
    [['A3', 'A2', 'A4'], {}]);
  cases.push(await stateOf('S4r undone', j));
  j.p.redo();
  cases.push(await stateOf('S4r redone', j));
}
// S4n a record NOT in step with its sheet's number is not touched by a renumber
{
  const parts = jobParts();
  parts.metadata.work_areas[1] = { ...parts.metadata.work_areas[1], sheet_label: 'X9' };
  const j = await openBytes(await fileOf(parts));
  j.p.setPageLabel(1, 'A2.0');
  eq('S4n: a record holding another number than its sheet\'s is left for the desktop\'s proof',
    j.p.metadata.work_areas.map(r => r.sheet_label), ['A3', 'X9', 'A4']);
  const k = await openBytes(BYTES);
  k.p.setPageLabel(1, 'A2');
  eq('S4n: a "renumber" to the same number changes no record',
    k.p.metadata.work_areas.map(r => r.sheet_label), ['A3', 'A2', 'A4']);
}
// S5 the Landing's main shape deleted (its run takes over), an edit, undo, redo, undo
{
  const j = await openBytes(BYTES);
  const main = j.p.measurements[2].find(m => m.group_id === 'g-1' && !m.group_child);
  j.p.dropShapes([main._uid]);
  const heir = j.p.measurements[2].find(m => m.group_id === 'g-1');
  eq('S5: the run that takes the Landing over is in its area', heir && heir.work_area, 'wa-aaaa0001');
  const s = j.p.measurements[2].find(m => m.name === 'Stringer');
  j.p.updateItem(s._uid, { unit_cost: 2 });
  j.p.undo(); j.p.redo(); j.p.undo();
  cases.push(await stateOf('S5 drop a main shape, edit, undo, redo, undo', j));
}
// S6 delete A4 then A3: two areas with work go
{
  const j = await openBytes(BYTES);
  let before = recs(j.p);
  await deleteSheet(j, 3);
  funnel.push(['S6a', before, { delete: 3 }, recs(j.p)]);
  before = recs(j.p);
  await deleteSheet(j, 2);
  funnel.push(['S6b', before, { delete: 2 }, recs(j.p)]);
  eq('S6: the item on no sheet that was in Stairs is ordinary work now (no tag naming a gone area)',
    j.p.measurements[STANDALONE_PAGE].map(m => m.work_area ?? null), [null]);
  cases.push(await stateOf('S6 delete two area sheets', j));
}
// S7 delete A2, the sheet of an area with NO work: its number and size prove it
{
  const j = await openBytes(BYTES);
  const before = recs(j.p);
  await deleteSheet(j, 1);
  funnel.push(['S7', before, { delete: 1 }, recs(j.p)]);
  eq('S7: Garage roof went with its sheet', recs(j.p).map(r => r.area_id), ['wa-aaaa0001', 'wa-aaaa0003']);
  cases.push(await stateOf('S7 delete an empty area\'s sheet', j));
  const k = await openBytes(BYTES);
  await deleteSheet(k, 1, { knowSize: false });
  eq('S7u: with the sheet\'s size unknown nothing proves it is the area\'s: kept, its page untouched',
    recs(k.p).map(r => [r.area_id, r.page]), [['wa-aaaa0001', 1], ['wa-aaaa0002', 1], ['wa-aaaa0003', 2]]);
}
// S8 a blank, unnumbered area sheet: number blank, size and no work decide
{
  const parts = jobParts();
  parts.metadata.page_labels = ['A1', '', 'A3', 'A4'];
  parts.metadata.work_areas[1] = { ...parts.metadata.work_areas[1], sheet_label: '' };
  const j = await openBytes(await fileOf(parts));
  cases.push(await stateOf('S8 an area on a sheet with no number, opened and saved', j));
  const before = recs(j.p);
  await deleteSheet(j, 1);
  funnel.push(['S8', before, { delete: 1 }, recs(j.p)]);
  cases.push(await stateOf('S8 its sheet deleted', j));
}
// STALE: a job 3.10 moved; the web deletes the sheet a stale record names
let staleWeb = null;
{
  const j = await openBytes(STALE_BYTES);
  const before = recs(j.p);
  cases.push({ kind: 'funnel', name: 'stale: the desktop funnel on unproven records', records: before, op: { delete: 1 } });
  await deleteSheet(j, 1);                     // SK, which Garage roof's stale index names
  staleWeb = recs(j.p);
  eq('stale: the fit guard keeps every area (Garage roof\'s page untouched)',
    staleWeb.map(r => [r.area_id, r.page]), [['wa-aaaa0001', 1], ['wa-aaaa0002', 1], ['wa-aaaa0003', 2]]);
  cases.push(await stateOf('stale: after the web deleted SK', j));
}
for (const [name, records, op] of funnel) cases.push({ kind: 'funnel', name: `funnel ${name}`, records, op });

// words and records
{
  const parts = jobParts();
  const st = { kind: 'words', metadata: parts.metadata, measurements: parts.measurements,
    annotations: parts.annotations, sizes: [SIZE.big, SIZE.big, SIZE.big, SIZE.small] };
  for (let pg = 0; pg < 4; pg++) cases.push({ ...st, name: `words ${pg}`, page: pg });
  // two areas on one sheet, a repeated name, a run that is not counted
  const md2 = JSON.parse(JSON.stringify(parts.metadata));
  md2.work_areas.push({ area_id: 'wa-aaaa0004', label: 'stairs', color: [0.5, 0.5, 0.5], list_id: '',
    page: 2, sheet_label: 'A3', sheet_size: SIZE.big, points: sq(2000, 2000, 300) });
  const m2 = JSON.parse(JSON.stringify(parts.measurements));
  m2[2].push(it({ type: 'count', name: 'Balusters', label: 'Balusters', points: [[2100, 2100]], value: 1, work_area: 'wa-aaaa0004' }),
    it({ type: 'count', name: 'Rail posts', label: 'Rail posts', points: [[2150, 2100]], value: 1, work_area: ' wa-aaaa0004 ' }));
  cases.push({ ...st, name: 'words two areas', metadata: md2, measurements: m2, page: 2 });
  webSide.words = [0, 1, 2, 3].map(pg => WA.workAreaPageWords(parts.metadata, parts.measurements, pg));
  webSide.words2 = WA.workAreaPageWords(md2, m2, 2);
  const messy = {
    work_areas: [
      { area_id: ' wa-1 ', label: '  Stairs  ', color: [0.1, 0.2, 0.3], page: '2', points: [[0, 0], [10.126, 0], ['5', 5]], extra: 'kept' },
      { area_id: 'wa-1', label: 'dup id', page: 1, points: sq(0, 0, 5) },
      { area_id: 'wa-2', label: 'too few', page: 1, points: [[0, 0], [1, 1]] },
      { area_id: 'wa-3', label: 'bad page', page: 'x', points: sq(0, 0, 5) },
      { area_id: 'wa-4', label: 'STAIRS', color: [2, 0, 0], page: 2.7, points: sq(1.005, 2.675, 5) },
      { area_id: 'wa-5', label: '   ', page: true, points: sq(0, 0, 5), list_id: ' tl-x ' },
      { area_id: '', label: 'no id', page: 0, points: sq(0, 0, 5) },
      'not a record',
      { area_id: 'wa-6', label: '!!!', page: -1, color: 'red', points: sq(0, 0, 5) },
      { area_id: 'wa-7', label: 'Work Area', page: 0, color: [0.123456, 0.5, 1], points: sq(0, 0, 5) },
    ],
  };
  cases.push({ kind: 'records', name: 'records messy', metadata: messy });
  cases.push({ kind: 'records', name: 'records job', metadata: parts.metadata });
  webSide.recordsMessy = WA.areaRecords(messy);
  webSide.recordsJob = WA.areaRecords(parts.metadata);
}

// promoteChild through its producer (promoteMastersLeaving: a sheet delete)
const PROMOTE = [
  ['tagged master, untagged run', { work_area: 'wa-1' }, {}],
  ['untagged master, a stray tag on the run', {}, { work_area: 'wa-9' }],
  ['a padded tag', { work_area: '  wa-2 ' }, {}],
  ['both tagged, differently', { work_area: 'wa-1' }, { work_area: 'wa-2' }],
  ['with a takeoff and a Group', { work_area: 'wa-1', takeoff_list: 'tl-1', in_group: 'gr-1' }, { takeoff_list: 'tl-2', in_group: 'gr-2' }],
  ['a blank tag', { work_area: '   ' }, { work_area: 'wa-3' }],
];
webSide.promote = {};
for (const [name, d, h] of PROMOTE) {
  const doomed = it({ type: 'area', name: 'Floor', label: 'Floor', points: sq(0, 0, 10), value: 5, group_id: 'g-9', ...d });
  const heir = it({ type: 'area', name: 'Floor', label: 'Floor', points: sq(20, 0, 10), value: 7, group_id: 'g-9', group_child: true, ...h });
  cases.push({ kind: 'promote', name: `promote ${name}`, doomed: JSON.parse(JSON.stringify(doomed)), heir: JSON.parse(JSON.stringify(heir)) });
  const meas = { 0: [doomed], 1: [heir] };
  promoteMastersLeaving(meas, 0);
  webSide.promote[name] = meas[1][0];
}

// PAR-3 the open sentence counts the areas of the takeoff the iPad shows
{
  const lists = [{ list_id: 'tl-d', label: 'Deck' }];
  const a = (id, lid, page) => ({ area_id: id, label: id, color: [0.5, 0.5, 0.5], list_id: lid, page,
    sheet_label: 'A1', sheet_size: SIZE.big, points: sq(100, 100, 500) });
  eq('the open sentence: an area of a takeoff the iPad hides is not said to show here',
    WA.workAreasOpenWords({ takeoff_lists: lists, work_areas: [a('wa-1', 'tl-d', 0)] }), '');
  eq('...one in Main and one in Deck: Main\'s only',
    WA.workAreasOpenWords({ takeoff_lists: lists, work_areas: [a('wa-1', 'tl-d', 0), a('wa-2', '', 1)] }),
    'This job has 1 work area (1 sheet), made on the desktop: here its work shows as ordinary work, and it is kept.');
  eq('...a takeoff the job has no record of is Main (the desktop\'s heal)',
    WA.workAreasOpenWords({ takeoff_lists: lists, work_areas: [a('wa-1', 'tl-gone', 0), a('wa-2', ' tl-d ', 1)] }),
    'This job has 1 work area (1 sheet), made on the desktop: here its work shows as ordinary work, and it is kept.');
}

console.log('-- 7. what the web does not read passes through byte for byte --');
{
  const keys = Object.keys(SEEN);
  const textOf = (bytes, k) => {
    const t = new TextDecoder().decode(bytes);
    const m = t.match(new RegExp(`"${k}":\\s*"[^"]*"`));
    return m ? m[0] : null;
  };
  // the bytes the file the job was opened from holds for each key
  const want = keys.map(k => textOf(BYTES, k));
  ok('the file made for the job holds each key', want.every((w, i) => w && w.endsWith(`"${SEEN[keys[i]]}"`)), JSON.stringify(want));
  for (const c of cases.filter(x => x.kind === 'state' && x.bytes)) {
    eq(`${c.name}: ${keys.join(', ')} as written`, keys.map(k => textOf(c.bytes, k)), want);
  }
  // the reading path itself: open, edit, save, undo, save
  const j = await openBytes(BYTES);
  const s = j.p.measurements[2].find(m => m.name === 'Stringer');
  j.p.updateItem(s._uid, { unit_cost: 3 });
  const b1 = await saveOf(j.p, j.s);
  j.p.undo();
  const b2 = await saveOf(j.p, j.s);
  eq('open, edit, save: the keys as written', keys.map(k => textOf(b1, k)), want);
  eq('...undo, save: the same', keys.map(k => textOf(b2, k)), want);
  eq('...and the job is the file it opened (the work areas and their tags whole)',
    [JSON.parse(JSON.stringify(j.p.buildSaveMetadata().work_areas)), JSON.stringify(j.p.buildSaveMetadata().measurements)],
    [(await openBytes(BYTES)).p.buildSaveMetadata().work_areas, JSON.stringify((await openBytes(BYTES)).p.buildSaveMetadata().measurements)]);
}

console.log('-- 8. main.js wires it --');
{
  const main = await readFile(path.join(ROOT, 'js', 'main.js'), 'utf8');
  const body = name => {
    const at = main.indexOf(`function ${name}(`);
    if (at < 0) return '';
    const next = main.indexOf('\nfunction ', at + 10);
    const nextA = main.indexOf('\nasync function ', at + 10);
    const end = Math.min(...[next, nextA].filter(x => x > 0));
    return main.slice(at, end);
  };
  const del = body('deleteCurrentPage');
  ok('Delete Sheet asks with the work areas\' words', /workAreaPageWords\(app\.project\.metadata, app\.project\.measurements, asked\)/.test(del)
    && del.indexOf('workAreaPageWords') < del.indexOf('D.confirmDialog')
    // ...in the sentence the question carries (desktop: _hid + " " + _waw)
    && /const hid = \(hidTo \+ ' ' \+ waw\)\.trim\(\);/.test(del)
    && /\+ \(hid \? ` \$\{hid\}` : ''\),/.test(del));
  ok('...re-checks them at "changed while open"', (del.match(/workAreaPageWords\(/g) || []).length === 2);
  ok('...reads the sheet\'s true size before the question and before the delete, and hands it on',
    del.indexOf('sheetPxSize(app.pages, asked)') > 0 && del.indexOf('sheetPxSize(') < del.indexOf('D.confirmDialog')
    && del.indexOf('sheetPxSize(') < del.indexOf('app.pages.removePage(idx)')
    && /notePageRemoved\(idx, \{ size: askedSize \}\)/.test(del));
  const rev = body('reviewSheetLabels');
  ok('Review Sheet Numbers\' Apply goes through applySheetNumbers (one step, the areas restamped)',
    /app\.project\.applySheetNumbers\(/.test(rev) && !/page_labels_custom\s*=/.test(rev));
  const open = body('sayLeftOutAtOpen');
  ok('opening a job says its work areas, on the takeoffs sentence\'s one line', /workAreasOpenWords\(app\.project\.metadata\)/.test(open));
  eq('the open sentence (T0 words until R6)', [WA.workAreasOpenWords(jobParts().metadata), WA.workAreasOpenWords({}),
    WA.workAreasOpenWords({ work_areas: [jobParts().metadata.work_areas[0]] })],
  ['This job has 3 work areas (3 sheets), made on the desktop: here their work shows as ordinary work, and they are kept.',
    '', 'This job has 1 work area (1 sheet), made on the desktop: here its work shows as ordinary work, and it is kept.']);
  const sw = await readFile(path.join(ROOT, 'sw.js'), 'utf8');
  ok('sw.js precaches js/core/work-areas.js', sw.includes("'js/core/work-areas.js'"));
}

let diff = 'skipped: no PTT_DESKTOP_SRC';
if (live) {
  console.log('-- 1-3, 6. the desktop\'s own proof, heal, funnel, words, records and promote --');
  const inFile = path.join(dir, 'cases.json');
  await writeFile(inFile, JSON.stringify(cases.map(({ bytes, ...c }) => c)));
  const t = await python('cases', inFile);
  const A = t.answers;
  ok('the lifted set reaches the desktop\'s helpers (work_area_of, _set_work_area, takeoff_list_scoped)',
    ['work_area_of', '_set_work_area', 'takeoff_list_scoped', 'work_area_points', 'free_work_area_name']
      .every(n => t.lifted.includes(n)), t.lifted.join(', '));
  for (const c of cases.filter(x => x.kind === 'state')) {
    const a = A[c.name];
    if (c.name.startsWith('stale')) continue;
    eq(`${c.name}: the desktop's proof and heal say nothing`, [a.said, a.heal], [[], '']);
    eq(`${c.name}: ...and take no tag off`, a.tags_after, a.tags_before);
    ok(`${c.name}: ...and change no record by value`, a.value_changed === false);
  }
  for (const [name, , , web] of funnel) {
    eq(`${name}: the web's records == the desktop funnel's, key for key`, web, A[`funnel ${name}`].work_areas);
  }
  {
    const st = A['stale: after the web deleted SK'];
    const desk = A['stale: the desktop funnel on unproven records'].work_areas;
    ok('stale: the desktop\'s own funnel, on records it had not proven, WOULD drop Garage roof (a live area)',
      Array.isArray(desk) && !desk.some(r => r.area_id === 'wa-aaaa0002'), JSON.stringify(desk));
    ok('stale: on the web\'s file the desktop removes no area', !st.said.some(x => /removed/.test(x)) && !st.heal,
      JSON.stringify([st.said, st.heal]));
    eq('stale: ...and finds each one on its own sheet', st.records.map(r => r.slice(0, 2)),
      [['wa-aaaa0001', 2], ['wa-aaaa0002', 1], ['wa-aaaa0003', 3]]);
    eq('stale: ...no tag taken off', st.tags_after, st.tags_before);
  }
  eq('Delete Sheet\'s words == _work_area_page_words, every sheet', webSide.words,
    [0, 1, 2, 3].map(pg => A[`words ${pg}`].words));
  eq('...two areas on one sheet (a repeated name made unique, a run not counted)', webSide.words2, A['words two areas'].words);
  eq('the records as the desktop reads them (work_areas: repairs, unique names, rounding)',
    webSide.recordsMessy, A['records messy'].records);
  eq('...the job\'s', webSide.recordsJob, A['records job'].records);
  for (const [name] of PROMOTE) {
    eq(`promote ${name}: the heir == _promote_child's`, webSide.promote[name], A[`promote ${name}`].heir);
  }
  diff = 'live differential run';
}

await rm(dir, { recursive: true, force: true });
if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- the iPad keeps the desktop's work areas on their sheets; `
  + `the desktop's own proof and heal say nothing (${diff})`);
