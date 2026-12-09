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
//   8. main.js wires it: the delete question, the true sizes, Review Apply
//      and the open sentence (text checks: the DOM-bound functions);
//   9. the delete judge follows the desktop proof's ORDER: a sheet number
//      proves an area's sheet only when no other sheet of its size has it,
//      else its work decides; on stale jobs (3.10 / v36 moved sheets, a
//      Duplicate Page copy, unnumbered raster sheets, spaced numbers,
//      marks-only areas, records with no proof fields, a size that could
//      not be read) each area the delete could take goes or stays exactly
//      as the desktop's proof-then-delete has it, the question names
//      exactly the areas that went, and the file it saves is one the
//      desktop's proof and heal say nothing about. Also: a renumbered
//      unnumbered area sheet, a spaced record number, the funnel on a messy
//      record list, and the open sentence counting only the shown takeoff.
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
import { ToolController } from '../js/tools/controller.js';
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

console.log('-- 5b. a sheet\'s size is read from its PNG\'s HEAD, never the whole sheet --');
{
  // The iPad asks every area sheet's size when a job with areas opens (the
  // desktop's proof, R6a) and Delete Sheet asks up to 24: each must be a
  // read of the sheet's first few KB, as revisionPageSize reads one -- not
  // the whole sheet (megabytes over the portal's range reads) inflated.
  const { deflateSync } = await import('node:zlib');
  const { randomBytes } = await import('node:crypto');
  const sheet = (w, h) => {
    const b = new Uint8Array(33 + 600000);
    b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    const dv = new DataView(b.buffer);
    dv.setUint32(8, 13); b.set([0x49, 0x48, 0x44, 0x52], 12);
    dv.setUint32(16, w); dv.setUint32(20, h);
    b.set(randomBytes(600000), 33);                 // pixels that do not deflate
    return new Uint8Array(deflateSync(b));
  };
  const read = { bytes: 0 };
  const counted = blob => ({
    size: blob.size,
    slice: (a, b) => { const part = blob.slice(a, b); read.bytes += part.size; return part; },
    arrayBuffer: () => { read.bytes += blob.size; return blob.arrayBuffer(); },
    stream: () => { read.bytes += blob.size; return blob.stream(); },
  });
  const s = new PageStore();
  const dims = [[5400, 3600], [2592, 1728], [1728, 2592]];
  s.sources = dims.map(([w, h]) => ({ kind: 'slice', data: counted(new Blob([sheet(w, h)])), width: 0, height: 0 }));
  const got = [];
  for (let i = 0; i < dims.length; i++) got.push(await WA.sheetPxSize(s, i));
  eq('5b. each sheet\'s true size, from its head', got, dims);
  ok('5b. ...reading at most 8 KB of each sheet (never the whole 600 KB sheet)', read.bytes <= 8192 * dims.length,
    `${read.bytes} bytes read for ${dims.length} sheets`);
  const before = read.bytes;
  for (let i = 0; i < dims.length; i++) await WA.sheetPxSize(s, i);
  eq('5b. ...and once read, kept with the sheet (no second read)', read.bytes, before);
  // a sheet whose head is not a PNG: the whole-sheet reads still answer
  const bad = new PageStore();
  bad.addPage({ kind: 'png', data: png.small });
  eq('5b. a sheet already in memory answers as before', await WA.sheetPxSize(bad, 0), SIZE.small);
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
const STALE_PARTS = jobParts({ stale: true });
const STALE_BYTES = await fileOf(STALE_PARTS);

// main.js deleteCurrentPage's route: the true sizes the work areas' judge
// needs, read BEFORE the delete, then the store and the project told.
// `knowSize: false` -- no size could be read.
async function deleteSheet(j, idx, { knowSize = true } = {}) {
  const sizes = knowSize ? await WA.workAreaDeleteSizes(j.s, j.p.metadata, j.p.measurements,
    j.p.annotations, j.p.pageCount, idx) : {};
  j.s.removePage(idx);
  j.p.notePageRemoved(idx, { sizes });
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

// ── 9. THE DELETE JUDGE follows the desktop proof's order (R1 review) ──────
// A sheet number proves an area's sheet only when no other sheet of its size
// has it; else the work decides (PAR-1, TT-1). The question names exactly
// the areas the delete removes (PAR-2, TT-2). Each case: the job as the iPad
// gets it, deleted through main.js's route (workAreaDeleteSizes ->
// sheetDeleteJudge -> workAreaPageWords -> notePageRemoved({sizes})); the
// desktop is handed the SAME job before the delete (its open-time proof,
// then Delete Page's words and funnel on the proven job: kind
// 'proofdelete') and the file the iPad saves after it (kind 'state').
const area = (id, label, page, sheetLabel, size, extra = {}) => ({ area_id: id, label,
  color: [0.5, 0.5, 0.5], list_id: '', page, sheet_label: sheetLabel, sheet_size: SIZE[size],
  points: sq(100, 100, 500), ...extra });
const line = (name, wa) => it({ type: 'distance', name, label: name, points: [[150, 150], [525, 150]],
  value: 10, ...(wa ? { work_area: wa } : {}) });
const count = (name, wa) => it({ type: 'count', name, label: name, points: [[300, 300]], value: 1,
  ...(wa ? { work_area: wa } : {}) });
const mark = wa => ({ subtype: 'highlight', points: sq(120, 120, 50), color: [1, 1, 0, 0.3],
  ...(wa ? { work_area: wa } : {}) });
function job9({ labels, sheets, areas, measurements = {}, annotations = {}, custom = {}, lists = null }) {
  const metadata = { project_name: 'Made-up work-area job (R1 review)', dpi: 150, pixels_per_foot: 37.5,
    page_labels: labels, page_labels_custom: custom, page_names: {}, revisions: [], ...SEEN, work_areas: areas };
  if (lists) metadata.takeoff_lists = lists;
  return { metadata, measurements, annotations, sheets: sheets.map(k => png[k]) };
}
// A sheet added at `at` by a program that moves the work with its page but
// not the records (3.10, or the iPad up to v36): every record after it is
// one sheet out of date.
function staleInsert(parts, at, sheet, label) {
  const shift = store => Object.fromEntries(Object.entries(store).map(([k, v]) => {
    const n = Number(k);
    return [n >= at ? n + 1 : n, v];
  }));
  const metadata = { ...parts.metadata, page_labels: [...parts.metadata.page_labels] };
  metadata.page_labels.splice(at, 0, label);
  const sheets = [...parts.sheets];
  sheets.splice(at, 0, png[sheet]);
  return { metadata, measurements: shift(parts.measurements), annotations: shift(parts.annotations), sheets };
}
const tagsOf = p => {
  const out = [];
  for (const [k, st] of [['M', p.measurements], ['A', p.annotations]]) {
    for (const [pg, lst] of Object.entries(st)) {
      for (const x of lst || []) {
        if (x && 'work_area' in x) out.push(`${k} ${pg} ${x.name || x.subtype} ${x.work_area}`);
      }
    }
  }
  return out.sort();
};
// main.js deleteCurrentPage's route, step for step
async function mainDelete(j, d) {
  const md = j.p.metadata;
  const sizes = await WA.workAreaDeleteSizes(j.s, md, j.p.measurements, j.p.annotations, j.p.pageCount, d);
  const judge = () => WA.sheetDeleteJudge(md, j.p.measurements, j.p.annotations, j.p.pageCount, d, sizes);
  const words = WA.workAreaPageWords(md, j.p.measurements, d, judge());
  const recheck = WA.workAreaPageWords(md, j.p.measurements, d, judge());
  j.s.removePage(d);
  j.p.notePageRemoved(d, { sizes });
  return { words, recheck, sizes };
}
const judged = [];
async function judgedDelete(name, parts, d, want = {}) {
  const j = await openBytes(await fileOf(parts));
  const pre = await stateOf(`${name} | before`, j);
  cases.push({ ...pre, kind: 'proofdelete', page: d });
  const rawMd = JSON.parse(JSON.stringify(j.p.metadata));
  const rawMeas = JSON.parse(JSON.stringify(j.p.measurements));
  const raw = recs(j.p);
  const got = await mainDelete(j, d);
  const after = recs(j.p);
  const rec = { name, d, raw, rawMd, rawMeas, after, tags: tagsOf(j.p), ...got, want, p: j.p };
  cases.push(await stateOf(`${name} | after`, j));
  judged.push(rec);
  return rec;
}
const ids = rs => (Array.isArray(rs) ? rs.map(r => r.area_id) : []);
const pages = rs => (Array.isArray(rs) ? rs.map(r => [r.area_id, r.page]) : []);

console.log('-- 9. the delete judge: the desktop proof\'s order --');
// J1 (PAR-1) A1 A2 A3 A3 A4 -> 3.10 deleted A2. Stairs' record names the
// SECOND A3; its work is on the first. He deletes the second A3.
{
  const r = await judgedDelete('J1 two sheets share the area\'s number: the work decides', job9({
    labels: ['A1', 'A3', 'A3', 'A4'], sheets: ['big', 'big', 'big', 'small'],
    areas: [area('wa-s1', 'Stairs', 2, 'A3', 'big')],
    measurements: { 1: [line('Stringer', 'wa-s1')] },
  }), 2, { silent: true });
  eq('J1: Stairs is kept and moved to the first A3, the sheet its work is on', pages(r.after), [['wa-s1', 1]]);
  eq('J1: ...the Stringer keeps its area', r.tags, ['M 1 Stringer wa-s1']);
  eq('J1: ...and the question names no area', r.words, '');
}
// J2 (TT-1) A1, A2 (Stairs + Stringer + a highlight), A2 again (Duplicate
// Page) -> v36 deleted A1. Stairs' record names the copy. He deletes the copy.
{
  const r = await judgedDelete('J2 a Duplicate Page copy named by an old index', job9({
    labels: ['A2', 'A2', 'A4'], sheets: ['big', 'big', 'small'],
    areas: [area('wa-1', 'Stairs', 1, 'A2', 'big'), area('wa-3', 'Deck', 2, 'A4', 'small')],
    measurements: { 0: [line('Stringer', 'wa-1')], 2: [line('Joist', 'wa-3')] },
    annotations: { 0: [mark('wa-1')] },
  }), 1, { silent: true });
  eq('J2: Stairs moves to sheet 0 with its work; Deck moves up', pages(r.after), [['wa-1', 0], ['wa-3', 1]]);
  eq('J2: ...no tag taken off', r.tags, ['A 0 highlight wa-1', 'M 0 Stringer wa-1', 'M 1 Joist wa-3']);
  eq('J2: ...and the question names no area', r.words, '');
  // J2b its sheet renumbered since (A2 -> A2.1, record not restamped) and
  // its record one sheet out of date: no number proves it, its work does
  const r2 = await judgedDelete('J2b the area\'s sheet renumbered, its record out of date', job9({
    labels: ['A2.1', 'SK'], sheets: ['big', 'big'],
    areas: [area('wa-1', 'Stairs', 1, 'A2', 'big')],
    measurements: { 0: [line('Stringer', 'wa-1')] },
  }), 1, { silent: true });
  eq('J2b: Stairs follows its work to sheet 0', [pages(r2.after), r2.words, r2.tags],
    [[['wa-1', 0]], '', ['M 0 Stringer wa-1']]);
}
// J3 (PAR-2, TT-2) the live v36 adds a blank sheet after A1 of the 3.11
// job (records not moved): Garage roof's page names the blank. He deletes it.
{
  const r = await judgedDelete('stale J3 a blank sheet v36 added, deleted again',
    staleInsert(jobParts(), 1, 'tall', ''), 1, { sameWords: true });
  eq('J3: the question adds nothing about a work area', r.words, '');
  ok('J3: Garage roof is kept, on its own sheet A2', pages(r.after).some(([a, pg]) => a === 'wa-aaaa0002' && pg === 1),
    JSON.stringify(pages(r.after)));
  eq('J3: ...no tag taken off', r.tags.length, 7);
}
// J4 (TT-2) the job 3.10 moved (SK after A1); he deletes the REAL A2.
{
  const r = await judgedDelete('stale J4 the real sheet of a stale record deleted', STALE_PARTS, 2, { sameWords: true });
  eq('J4: the question names Garage roof (the area on A2), not Stairs (whose work is on A3)',
    r.words, 'Work area Garage roof is on it and goes with it.');
  eq('J4: Garage roof goes; Stairs moves to its own sheet A3 (now sheet 2)',
    pages(r.after).filter(([a]) => a !== 'wa-aaaa0003'), [['wa-aaaa0001', 2]]);
}
// J5 (TT-4 size-any-known) a number that matches the deleted sheet with a
// size that does not, the right size on another sheet with that number
{
  const r = await judgedDelete('J5 the number fits, the size does not; another sheet has both', job9({
    labels: ['A1', 'A2', 'A2'], sheets: ['big', 'tall', 'big'],
    areas: [area('wa-g', 'Garage roof', 1, 'A2', 'big')],
  }), 1, { silent: true });
  eq('J5: Garage roof is kept, moved to the A2 of its size', pages(r.after), [['wa-g', 1]]);
  eq('J5: ...the question names no area', r.words, '');
}
// J5b the number fits, the size does not, and no other sheet: found
// nowhere -- the desktop's proof removes it, and so does the iPad's delete
{
  const r = await judgedDelete('J5b the number fits, the size does not, found nowhere', job9({
    labels: ['A1', 'A2', 'A3'], sheets: ['big', 'tall', 'big'],
    areas: [area('wa-g', 'Garage roof', 1, 'A2', 'big')],
  }), 1, { silent: true, sameWords: false });
  eq('J5b: Garage roof goes, and the question says so', [pages(r.after), r.words],
    [[], 'Work area Garage roof is on it and goes with it.']);
}
// J6 (TT-4 marks) an area whose only work is a mark, on another sheet of
// its number; and an area that goes leaving a mark tagged on another sheet
{
  const r = await judgedDelete('J6 an area with only a mark, two sheets of its number', job9({
    labels: ['A3', 'A3', 'A4'], sheets: ['big', 'big', 'small'],
    areas: [area('wa-m', 'Landing', 1, 'A3', 'big'), area('wa-d', 'Deck', 2, 'A4', 'small')],
    measurements: { 2: [line('Joist', 'wa-d')] },
    annotations: { 0: [mark('wa-m')] },
  }), 1, { silent: true });
  eq('J6: Landing follows its mark to sheet 0', pages(r.after), [['wa-m', 0], ['wa-d', 1]]);
  const r2 = await judgedDelete('J6b an area goes; its mark copied to another sheet loses its tag', job9({
    labels: ['A1', 'A4'], sheets: ['big', 'small'],
    areas: [area('wa-d', 'Deck', 1, 'A4', 'small')],
    measurements: { 1: [count('Posts', 'wa-d')] },
    annotations: { 0: [mark('wa-d')], 1: [mark('wa-d')] },
  }), 1, { silent: true });
  eq('J6b: Deck goes with A4 (its number, its size, no other sheet)', [pages(r2.after), r2.words],
    [[], 'Work area Deck (1 item) is on it and goes with it.']);
  eq('J6b: ...the mark it left on A1 is ordinary work now', r2.tags, []);
}
// J7 (TT-4 unnumbered with work) his raster sets: sheets with no number
{
  const r = await judgedDelete('J7 an unnumbered area sheet with work on it and on another', job9({
    labels: ['A1', '', ''], sheets: ['big', 'big', 'big'],
    areas: [area('wa-p', 'Porch', 1, '', 'big')],
    measurements: { 1: [line('Ledger', 'wa-p')], 2: [line('Beam', 'wa-p')] },
  }), 1, { silent: true });
  eq('J7: Porch goes with its sheet (step 3: its size, its work there)', [pages(r.after), r.tags], [[], []]);
  const r2 = await judgedDelete('J7b an unnumbered area whose work all sits on another sheet', job9({
    labels: ['', '', 'A3'], sheets: ['big', 'big', 'big'],
    areas: [area('wa-p', 'Porch', 1, '', 'big')],
    measurements: { 0: [line('Ledger', 'wa-p')] },
  }), 1, { silent: true });
  eq('J7b: Porch follows its work to sheet 0', [pages(r2.after), r2.words], [[['wa-p', 0]], '']);
  const r3 = await judgedDelete('J7c an unnumbered area with no work, two blank sheets of its size', job9({
    labels: ['A1', '', ''], sheets: ['big', 'big', 'big'],
    areas: [area('wa-p', 'Porch', 1, '', 'big')],
  }), 1, { silent: true });
  eq('J7c: Porch goes with its sheet', pages(r3.after), []);
}
// J8 (TT-4 spaced number) numbers with spaces round them are the numbers
{
  const r = await judgedDelete('J8 a sheet number with spaces round it', job9({
    labels: [' A2 ', 'X1'], sheets: ['big', 'big'],
    areas: [area('wa-g', 'Garage roof', 1, 'A2', 'big')],
  }), 1, { silent: true });
  eq('J8: Garage roof is found on " A2 " and kept', pages(r.after), [['wa-g', 0]]);
}
// J9 (TT-4 no proof fields) a record without sheet_label / sheet_size: taken
// by its index (the desktop's rule) -- unless its work is elsewhere, which
// the iPad, proving nothing, keeps (a deliberate difference)
{
  const np = (extra = {}) => ({ area_id: 'wa-n', label: 'Old area', color: [0.5, 0.5, 0.5], list_id: '',
    page: 1, points: sq(100, 100, 500), ...extra });
  const r = await judgedDelete('J9 a record with no proof fields', job9({
    labels: ['A1', 'A2'], sheets: ['big', 'big'], areas: [np()],
  }), 1, { silent: true });
  eq('J9: taken by its index', pages(r.after), []);
  // (the desktop's heal takes the Plate out of the area before and after:
  // its sheet is not the area's -- so the saved file is not checked here)
  const r2 = await judgedDelete('stale J9b a record with no proof fields, its work elsewhere', job9({
    labels: ['A1', 'A2', 'A3'], sheets: ['big', 'big', 'big'], areas: [np()],
    measurements: { 0: [line('Plate', 'wa-n')] },
  }), 1, { deliberate: ['wa-n'], sameWords: false, after: 'skip' });
  eq('J9b: kept, its page untouched (the iPad proves nothing)', [pages(r2.after), r2.words], [[['wa-n', 1]], '']);
}
// J10 another sheet's stale record whose own sheet is deleted, and a size
// the judge could not read
{
  const parts = job9({
    labels: ['A1', 'A2', 'A3'], sheets: ['big', 'big', 'big'],
    areas: [area('wa-g', 'Garage roof', 0, 'A2', 'big')],
  });
  const r = await judgedDelete('J10 a record that names the sheet before its own', parts, 1, { silent: true });
  eq('J10: its own sheet A2 deleted: it goes, and is named', [pages(r.after), r.words],
    [[], 'Work area Garage roof is on it and goes with it.']);
  const j = await openBytes(await fileOf(parts));
  j.s.removePage(1);
  j.p.notePageRemoved(1, { sizes: {} });
  eq('J10u: no size read: nothing proves it, the funnel only moves it', pages(recs(j.p)), [['wa-g', 0]]);
  const k = await openBytes(await fileOf(job9({ labels: ['A1', 'A2'], sheets: ['big', 'big'],
    areas: [area('wa-g', 'Garage roof', 1, 'A2', 'big')] })));
  k.s.removePage(1);
  k.p.notePageRemoved(1, { sizes: { 1: null } });
  eq('J10n: a size that could not be read keeps the record, its page untouched', pages(recs(k.p)), [['wa-g', 1]]);
}
// J12 (R1 pass 2) another sheet's record, one sheet out of date, naming an
// A3 when its own sheet was renumbered A5 by 3.10; a second A3 of its size
// exists. Before the delete its number proves nothing (two A3s) and the
// proof finds it by its work on A5. He deletes the OTHER A3: with it gone,
// the record's own A3 is the only sheet of its number, so step 1 would keep
// it there and the heal would take the Stringer out of the area -- it must
// move to A5 now, as the proof would have moved it.
{
  const r = await judgedDelete("stale J12 the other sheet of a stale record's number deleted", job9({
    labels: ['A1', 'A3', 'A3', 'A5'], sheets: ['big', 'big', 'big', 'big'],
    areas: [area('wa-s1', 'Stairs', 1, 'A3', 'big')],
    measurements: { 3: [line('Stringer', 'wa-s1')] },
  }), 2, { silent: true });
  eq('J12: Stairs moves to A5 (now sheet 2), the sheet its work is on', pages(r.after), [['wa-s1', 2]]);
  eq('J12: ...the Stringer keeps its area', r.tags, ['M 2 Stringer wa-s1']);
  eq('J12: ...and the question names no area', r.words, '');
  // J12b the same with the record AFTER the deleted sheet
  const r2 = await judgedDelete('stale J12b the same, the record after the deleted sheet', job9({
    labels: ['A1', 'A3', 'A5', 'A3'], sheets: ['big', 'big', 'big', 'big'],
    areas: [area('wa-s1', 'Stairs', 3, 'A3', 'big')],
    measurements: { 2: [line('Stringer', 'wa-s1')] },
  }), 1, { silent: true });
  eq('J12b: Stairs moves to A5 (now sheet 1)', [pages(r2.after), r2.tags, r2.words],
    [[['wa-s1', 1]], ['M 1 Stringer wa-s1'], '']);
  // J12c a twin number, the record's own page proven by its work there:
  // nothing moves (the funnel's move only)
  const r3 = await judgedDelete("J12c a twin number, the area's work on its own sheet", job9({
    labels: ['A1', 'A3', 'A3', 'A5'], sheets: ['big', 'big', 'big', 'big'],
    areas: [area('wa-s1', 'Stairs', 1, 'A3', 'big')],
    measurements: { 1: [line('Stringer', 'wa-s1')] },
  }), 2, { silent: true });
  eq('J12c: Stairs stays on its A3', [pages(r3.after), r3.tags, r3.words],
    [[['wa-s1', 1]], ['M 1 Stringer wa-s1'], '']);
}
// J11 how much a delete reads: only the sheets the proof reaches
{
  const many = job9({
    labels: Array.from({ length: 40 }, (_, i) => `S${i}`), sheets: Array(40).fill('small'),
    areas: [area('wa-1', 'One', 5, 'S5', 'small'), area('wa-2', 'Two', 30, 'S30', 'small')],
  });
  const j = await openBytes(await fileOf(many));
  const sizes = await WA.workAreaDeleteSizes(j.s, j.p.metadata, j.p.measurements, j.p.annotations, j.p.pageCount, 5);
  eq('J11: deleting S5 reads S5 only (no other sheet has its number; Two cannot be on it)',
    Object.keys(sizes), ['5']);
  const blank = job9({ labels: Array(40).fill(''), sheets: Array(40).fill('small'),
    areas: [area('wa-1', 'One', 5, '', 'big')] });
  const k = await openBytes(await fileOf(blank));
  const s2 = await WA.workAreaDeleteSizes(k.s, k.p.metadata, k.p.measurements, k.p.annotations, k.p.pageCount, 5);
  ok(`J11: 40 unnumbered sheets: at most ${WA.DELETE_SIZE_READS} read, the rest unknown`,
    Object.values(s2).filter(Array.isArray).length <= WA.DELETE_SIZE_READS && Object.keys(s2).length === 40,
    JSON.stringify(Object.keys(s2).length));
  eq('J11: ...and the record is kept, not dropped on a guess',
    WA.sheetDeleteJudge(k.p.metadata, k.p.measurements, k.p.annotations, k.p.pageCount, 5, s2)(k.p.metadata.work_areas[0]),
    'keep');
}
for (const r of judged) {
  // the question and the delete ask one judge: the words name exactly the
  // areas that went
  const gone = new Set(ids(r.raw).filter(a => !ids(r.after).includes(a)));
  eq(`${r.name}: the question names exactly the areas the delete removed`, r.words,
    WA.workAreaPageWords(r.rawMd, r.rawMeas, r.d, rec => (gone.has(rec.area_id) ? 'goes' : 'keep')));
  eq(`${r.name}: ...and the "changed while open" recheck reads the same`, r.recheck, r.words);
}

// TT-3 an area on a sheet with NO number, another unnumbered sheet of its
// size: he types a number on the iPad. The area takes it, or the desktop's
// proof moves the area to the other blank sheet.
{
  const j = await openBytes(await fileOf(job9({
    labels: ['A1', '', ''], sheets: ['big', 'big', 'big'],
    areas: [area('wa-2', 'Garage roof', 1, '', 'big')],
  })));
  j.p.setPageLabel(1, 'A5');
  eq('S4z: an unnumbered area sheet renumbered: the area takes the number', recs(j.p).map(r => r.sheet_label), ['A5']);
  cases.push(await stateOf('S4z renumber an area sheet that had no number', j));
  j.p.undo();
  eq('S4z undo: the number and the area\'s back to blank', [WA.sheetLabelRaw(j.p.metadata, 1), recs(j.p)[0].sheet_label], ['', '']);
  cases.push(await stateOf('S4z undone', j));
}
// TT-4 a record holding its number with spaces round it, and a detected
// number with spaces round it: both are the number
{
  const j = await openBytes(await fileOf(job9({
    labels: ['A1', ' A2 ', 'A3'], sheets: ['big', 'big', 'big'],
    areas: [area('wa-2', 'Garage roof', 1, ' A2', 'big')],
  })));
  cases.push(await stateOf('S4s a spaced number, opened and saved', j));
  j.p.setPageLabel(1, 'A2.1');
  eq('S4s: the spaced record is in step with its sheet and takes the new number',
    recs(j.p).map(r => r.sheet_label), ['A2.1']);
  cases.push(await stateOf('S4s renumber a sheet whose area holds its number with spaces', j));
}
// TT-4 the funnel on a messy record list: a page that is no whole number
// is left out, '2' and 2.7 and true are read as Python's int() reads them
{
  const messy = [
    { area_id: 'wa-x', label: 'bad page', page: 'x', points: sq(0, 0, 5) },
    { area_id: 'wa-s', label: 'text page', page: '2', points: sq(0, 0, 5) },
    { area_id: 'wa-f', label: 'float page', page: 2.7, points: sq(0, 0, 5) },
    { area_id: 'wa-b', label: 'bool page', page: true, points: sq(0, 0, 5) },
    { area_id: 'wa-u', label: 'no page', points: sq(0, 0, 5) },
    'not a record',
  ];
  const parts = job9({ labels: ['A1', 'A2', 'A3', 'A4'], sheets: ['big', 'big', 'big', 'small'], areas: messy });
  const j = await openBytes(await fileOf(parts));
  const before = recs(j.p);
  await deleteSheet(j, 0);
  funnel.push(['M1', before, { delete: 0 }, recs(j.p)]);
  cases.push({ kind: 'funnel', name: 'funnel M1', records: before, op: { delete: 0 } });
  const k = await openBytes(await fileOf(parts));
  const b2 = recs(k.p);
  addBlank(k, 1);
  funnel.push(['M2', b2, { insert_after: 0 }, recs(k.p)]);
  cases.push({ kind: 'funnel', name: 'funnel M2', records: b2, op: { insert_after: 0 } });
  cases.push({ kind: 'records', name: 'records messy funnel job', metadata: parts.metadata });
  webSide.openMessy = WA.workAreasOpenWords(parts.metadata);
}
// PAR-3 the open sentence counts the areas of the takeoff the iPad shows
{
  const lists = [{ list_id: 'tl-d', label: 'Deck' }];
  const a = (id, lid, page) => area(id, id, page, 'A1', 'big', { list_id: lid });
  eq('the open sentence: an area of a takeoff the iPad hides is not said to show here',
    WA.workAreasOpenWords({ takeoff_lists: lists, work_areas: [a('wa-1', 'tl-d', 0)] }), '');
  eq('...one in Main and one in Deck: Main\'s only',
    WA.workAreasOpenWords({ takeoff_lists: lists, work_areas: [a('wa-1', 'tl-d', 0), a('wa-2', '', 1)] }),
    'This job has 1 work area (1 sheet). Double-tap an outline to work in one.');
  eq('...a takeoff the job has no record of is Main (the desktop\'s heal)',
    WA.workAreasOpenWords({ takeoff_lists: lists, work_areas: [a('wa-1', 'tl-gone', 0), a('wa-2', ' tl-d ', 1)] }),
    'This job has 1 work area (1 sheet). Double-tap an outline to work in one.');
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

// ── 10. the iPad shows an area only where the desktop's proof places it ──
// A job last moved by 3.10, or by the iPad before v37, can carry a record
// whose page names ANOTHER sheet. The desktop proves every record on open
// (_work_area_sheet_proof); the iPad asks the same proof (workAreaProof)
// before it draws an outline or files work in one -- each area on the sheet
// the proof places it on, that page written into its record once, as the
// desktop writes it on open (v37 review WA-1) -- and shows none it
// cannot place (their work then shows as ordinary work, and the open
// sentence says so). Differential: the proof's verdict on every job of
// section 9 before its delete, and on these, against the desktop's own.
console.log('-- 10. an area is shown where the desktop\'s proof places it --');
const proofCases = [];        // [name, web proof] -- compared in the live block
function controllerOf(p, page) {
  const canvas = { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {},
    style: {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const viewport = { zoom: 1, width: 1024, height: 768, toScreen: (x, y) => [x, y], toPage: (x, y) => [x, y],
    eventToPage: e => [e.clientX, e.clientY], panBy() {} };
  return new ToolController({ canvas, viewport, project: p, currentPage: () => page.n, host: {} });
}
/** The app's wiring (main.js workAreaSheetSize): each sheet's true size, read
 *  from the page store first. */
async function provenJob(parts) {
  const j = await openBytes(await fileOf(parts));
  const sizes = [];
  for (let i = 0; i < j.p.pageCount; i++) sizes.push(await WA.sheetPxSize(j.s, i));
  j.p.sheetSizeOf = q => (q >= 0 && q < sizes.length ? sizes[q] : null);
  return { ...j, sizes };
}
const newItem = name => it({ type: 'area', name, label: name, points: sq(200, 200, 100), value: 1 });
{
  // P2: Kitchen drawn on A2 (then page 1) by 3.11, one item in it; 3.10 (or
  // the live v36 iPad) deleted A1 and moved the item, not the record.
  const stale = () => job9({ labels: ['A2', 'A3'], sheets: ['big', 'big'],
    areas: [area('wa-k', 'Kitchen', 1, 'A2', 'big')],
    measurements: { 0: [line('Old', 'wa-k')] } });
  const j = await provenJob(stale());
  const page = { n: 1 };
  const c = controllerOf(j.p, page);
  eq('stale record: no outline on sheet A3, the page its record names', c.outlinesHere().map(r => r.label), []);
  page.n = 0;
  eq('...its outline on A2, the sheet the desktop\'s proof finds it on', c.outlinesHere().map(r => r.label), ['Kitchen']);
  eq('...and that sheet is written into its record, as the desktop\'s open-time proof writes it (v37 review WA-1; '
    + 'it was left for the desktop to move until then)', j.p.metadata.work_areas.map(r => r.page), [0]);
  c.activeWorkArea = 'wa-k';
  const onA3 = j.p.addItem(1, newItem('New on A3'));
  const onA2 = j.p.addItem(0, newItem('New on A2'));
  eq('in Kitchen, work made on A3 is not filed in it; work made on A2 is', [onA3.work_area || '', onA2.work_area || ''],
    ['', 'wa-k']);
  c.activeWorkArea = '';
  const st = await stateOf('stale P2: worked in on the iPad', j);
  cases.push(st);
  const ctl = await stateOf('stale P2: control, untouched', await openBytes(await fileOf(stale())));
  cases.push(ctl);
  proofCases.push(['P2 stale record', stale(), j.p.workAreaProofNow()]);
  // P2 control on old code: with no proof (no sizes hook) the record is
  // taken as it is -- the outline on A3. That is what the hook changes.
  const bare = await openBytes(await fileOf(stale()));
  eq('(without the proof the record would be drawn on A3: the case this guards)',
    controllerOf(bare.p, { n: 1 }).outlinesHere().map(r => r.label), ['Kitchen']);
}
{
  // An area the proof cannot place (step 5: its number is on no sheet, its
  // size fits where it is): the desktop keeps it to be checked; the iPad
  // does not show it, shows its work as ordinary work, and says so.
  const parts = job9({ labels: ['A1', 'B7'], sheets: ['big', 'big'],
    areas: [area('wa-x', 'Pantry', 1, 'A2', 'big'), area('wa-d', 'Deck', 0, 'A1', 'big')],
    // its work on two sheets of its size, its number on none: steps 1-4 fail
    measurements: { 1: [line('Shelf', 'wa-x')], 0: [line('Joist', 'wa-d'), count('Bin', 'wa-x')] } });
  const j = await provenJob(parts);
  const c = controllerOf(j.p, { n: 1 });
  const proof = j.p.workAreaProofNow();
  eq('an area the proof cannot place is not shown', [c.outlinesHere().map(r => r.label), proof.get('wa-x')], [[], 'check']);
  const shelf = j.p.measurements[1][0];
  eq('...its work is ordinary work: painted, tappable, listed', [c.inView(shelf), c.hitTest([300, 150])?.item?.name, c.inListing(shelf)],
    [true, 'Shelf', true]);
  c.activeWorkArea = 'wa-x';
  eq('...and no work is filed in it', j.p.addItem(1, newItem('More')).work_area || '', '');
  c.activeWorkArea = '';
  eq('...the open sentence counts the area shown and names the one it cannot place',
    WA.workAreasOpenWords(j.p.metadata, { pageCount: j.p.pageCount, proof }),
    'This job has 1 work area (1 sheet). Double-tap an outline to work in one. Work area Pantry (sheet A2) '
      + 'could not be matched to its sheet here, so it is not shown and its work shows as ordinary work — '
      + 'open the job on the desktop to check.');
  proofCases.push(['step 5 kept to check', parts, proof]);
  // a size not read yet: not shown until it is, never guessed
  const k = await openBytes(await fileOf(parts));
  k.p.sheetSizeOf = () => undefined;
  eq('a sheet size not read yet: the area is not shown until it is', controllerOf(k.p, { n: 0 }).outlinesHere().length, 0);
}
{
  // R6a pass 2: an EMPTY area on a stale record (A1 deleted by 3.10 or the
  // v36 iPad: Porch drawn on A2, then page 1; the record still says page 1),
  // placed by the proof on A2 by its number alone. He renumbers A2 on the
  // iPad: the record is that sheet's area, so it takes the new number (its
  // page is the one the proof wrote on open) -- still shown there, and the desktop's proof
  // still finds it there. Left with the old number, no sheet has it: the
  // area vanished from the iPad at once (he was put out of it, "gone") and
  // the desktop kept it on A3, the wrong sheet, "to be checked".
  const parts = () => job9({ labels: ['A2', 'A3'], sheets: ['big', 'big'],
    areas: [area('wa-p', 'Porch', 1, 'A2', 'big')] });
  const shown = p => p.workAreasShown().map(r => [r.label, r.page]);
  const j = await provenJob(parts());
  eq('empty stale area: shown on A2, the sheet its number is on', shown(j.p), [['Porch', 0]]);
  j.p.setPageLabel(0, 'A2R');
  eq('...renumbered there on the iPad (Sheet number), it is still shown on that sheet', shown(j.p), [['Porch', 0]]);
  eq('...its record takes the new number; its page is the sheet the proof wrote when the job was opened (v37 review WA-1)',
    j.p.metadata.work_areas.map(r => [r.page, r.sheet_label]), [[0, 'A2R']]);
  j.p.undo();
  eq('...one Undo puts the number and the record back', [shown(j.p), j.p.metadata.work_areas.map(r => r.sheet_label)],
    [[['Porch', 0]], ['A2']]);
  j.p.redo();
  cases.push({ ...(await stateOf('stale empty area renumbered', j)), kind: 'proof' });
  const k = await provenJob(parts());
  k.p.applySheetNumbers([['A2S', ''], ['A3', '']]);
  eq("...and by Review Sheet Numbers' Apply the same", [shown(k.p), k.p.metadata.work_areas.map(r => r.sheet_label)],
    [[['Porch', 0]], ['A2S']]);
  cases.push({ ...(await stateOf('stale empty area renumbered by Review', k)), kind: 'proof' });
  // ...and the sheet its record names (A3, page 1), renumbered: not its sheet
  const m = await provenJob(parts());
  m.p.setPageLabel(1, 'A2');
  eq('...the sheet its stale record names is not its sheet: renumbering that one leaves the record',
    m.p.metadata.work_areas.map(r => r.sheet_label), ['A2']);
}
{
  // WA-1 (v37 review): the proof is the desktop's OPEN-time proof, asked
  // once. A raster set (no sheet numbers), three sheets of one size; the
  // record says page 2 (3.10 or the v36 iPad deleted a sheet before it),
  // its one item is on page 1. The desktop proves it onto page 1 by its
  // work (step 2) and writes page 1; deleting the work after that leaves it
  // there. Asked again after every edit, the iPad moved it to page 2 when
  // its last item went -- while he was in it -- and saved page 2, where the
  // desktop then kept it, on the wrong sheet, in silence.
  const SZ = [5400, 3600];
  const rec0 = { area_id: 'wa-1', label: 'Kitchen', color: [1, 0, 0], list_id: '', page: 2,
    sheet_label: '', sheet_size: SZ, points: sq(100, 100, 400) };
  const job = () => ({
    metadata: { page_labels: ['', '', ''], pixels_per_foot: 50, dpi: 150, work_areas: [structuredClone(rec0)] },
    annotations: {},
    measurements: { 1: [{ type: 'count', name: 'Outlets', points: [[200, 200]], value: 1, work_area: 'wa-1', visible: true }] },
    pageCount: 3, revisionCounts: [] });
  const fileOfP = p => ({ metadata: JSON.parse(JSON.stringify(p.buildSaveMetadata())),
    measurements: JSON.parse(JSON.stringify(p.measurements)), annotations: {}, sizes: [SZ, SZ, SZ] });
  const p = new Project();
  p.loadFrom(job());
  p.sheetSizeOf = () => SZ.slice();
  const c = controllerOf(p, { n: 1 });
  eq('WA-1: a stale record placed by its work (proof step 2) is shown on the sheet its work is on',
    c.workAreaRecords().map(r => r.page), [1]);
  eq('WA-1: ...that sheet is written into the record, as the desktop\'s open-time proof writes it, and the job is '
    + 'unsaved -- no undo level', [recs(p).map(r => r.page), p.dirty, p.canUndo], [[1], true, false]);
  // (v37 fix-r2 FC-2) ...and the job SAYS why it is unsaved, as the desktop
  // says it when it opens the job ("its sheet ... had moved -- found it"),
  // once: the sheet named as the lifted desktop names it ("sheet #N")
  const saidMoves = pp => (typeof pp.takeWorkAreaMoves === 'function' && typeof WA.workAreaMovedWords === 'function'
    ? WA.workAreaMovedWords(pp.takeWorkAreaMoves(), q => `sheet #${q + 1}`) : '(nothing says it)');
  webSide.movedWA1 = [saidMoves(p), saidMoves(p)];
  eq('WA-1 (FC-2): ...and says why: the area\'s sheet had moved and was found, once',
    webSide.movedWA1, [['Work area Kitchen: its sheet sheet #2 had moved — found it.'], []]);
  c.activeWorkArea = 'wa-1';
  ok('WA-1: ...in it on that sheet, the wash is painted', !!c.workAreaPainted());
  c.selected = new Set([p.measurements[1][0]._uid]);
  c.deleteSelected();
  eq('WA-1: its last item deleted, the area stays on its sheet and he is still in it, its wash painted',
    [c.workAreaRecords().map(r => r.page), recs(p).map(r => r.page), c.activeWorkArea, !!c.workAreaPainted()],
    [[1], [1], 'wa-1', true]);
  const emptied = fileOfP(p);
  const made = c._file(1, { type: 'count', name: 'Switches', points: [[220, 220]], value: 1, visible: true, notes: '' });
  eq('WA-1: ...the next item he draws there is filed in it, and shown', [made.work_area, c.inView(made)], ['wa-1', true]);
  c.activeWorkArea = '';
  const worked = fileOfP(p);
  eq('WA-1: the files it saves say the proven sheet', [emptied.metadata.work_areas.map(r => r.page),
    worked.metadata.work_areas.map(r => r.page)], [[1], [1]]);
  p.undo();
  p.undo();
  eq('WA-1: two Undos put his work back, and the area where it was proven',
    [c.workAreaRecords().map(r => r.page), recs(p).map(r => r.page), (p.measurements[1] || []).map(m => m.name)],
    [[1], [1], ['Outlets']]);
  cases.push({ kind: 'proof', name: 'WA-1 the original', ...job(), sizes: [SZ, SZ, SZ] });
  cases.push({ kind: 'proof', name: 'WA-1 the iPad\'s save, its work deleted', ...emptied });
  cases.push({ kind: 'proof', name: 'WA-1 the iPad\'s save, worked in', ...worked });
  // an undo level made before the sheet sizes were read: its picture of the
  // job gets the proven sheet too, so no Ctrl+Z puts the stale one back
  const q = new Project();
  q.loadFrom(job());
  let size = undefined;
  q.sheetSizeOf = () => size;
  eq('WA-1: a sheet size not read yet: the area not shown, its record not touched',
    [q.workAreasShown().length, recs(q).map(r => r.page), q.dirty], [0, [2], false]);
  q.addItem(0, it({ type: 'area', name: 'Early', points: sq(10, 10, 50), value: 1 }));
  size = SZ.slice();
  q.noteSheetSizes();
  eq('WA-1: once read, placed and written', [q.workAreasShown().map(r => r.page), recs(q).map(r => r.page)], [[1], [1]]);
  q.undo();
  eq('WA-1: ...and the Undo of an edit made before then does not put the stale sheet back',
    [recs(q).map(r => r.page), q.workAreasShown().map(r => r.page), (q.measurements[0] || []).length], [[1], [1], 0]);
  q.redo();
  eq('WA-1: ...nor its Redo', recs(q).map(r => r.page), [1]);
  // another job: proven afresh
  q.loadFrom(job());
  eq('WA-1: the next job opened is proven afresh', [q.workAreasShown().map(r => r.page), recs(q).map(r => r.page)],
    [[1], [1]]);
}
{
  // (v37 fix-r2 FC-2) three areas: Deck's record names A1's page but its
  // number is A2 and it has no work (found by its NUMBER, proof step 4);
  // Porch has no number and its work is all on A1 (found by its WORK, step
  // 2); Stairs is where it says. Deck's sheet size is read last, so it is
  // moved last -- and still said first, in the job's order, as the desktop
  // says them. Each move once.
  const SZ = [5400, 3600];
  const rec = (id, label, page, lab) => ({ area_id: id, label, color: [0, 0, 1], list_id: '', page,
    sheet_label: lab, sheet_size: SZ, points: sq(100, 100, 400) });
  const job = () => ({
    metadata: { page_labels: ['A1', 'A2', 'A3'], pixels_per_foot: 50, dpi: 150,
      work_areas: [rec('wa-d', 'Deck', 0, 'A2'), rec('wa-p', ' Porch ', 2, ''), rec('wa-s', 'Stairs', 2, 'A3')] },
    annotations: {},
    measurements: { 0: [{ type: 'count', name: 'Post', points: [[200, 200]], value: 1, work_area: 'wa-p', visible: true }] },
    pageCount: 3, revisionCounts: [] });
  const p = new Project();
  p.loadFrom(job());
  let late = true;
  p.sheetSizeOf = q => (q === 1 && late ? undefined : SZ.slice());
  eq('FC-2: Porch is placed by its work at once, Deck waits for its sheet\'s size',
    [p.workAreasShown().map(r => [r.area_id, r.page]).sort(), recs(p).map(r => r.page)],
    [[['wa-p', 0], ['wa-s', 2]], [0, 0, 2]]);
  late = false;
  p.noteSheetSizes();
  p.workAreasShown();                         // the next frame
  eq('FC-2: ...then Deck, by its number', recs(p).map(r => r.page), [1, 0, 2]);
  const said = typeof p.takeWorkAreaMoves === 'function' && typeof WA.workAreaMovedWords === 'function'
    ? [WA.workAreaMovedWords(p.takeWorkAreaMoves(), q => `sheet #${q + 1}`), p.takeWorkAreaMoves()] : '(nothing says it)';
  webSide.movedMixed = said;
  eq('FC-2: both moves are said, in the job\'s order, Deck by its number and Porch by the sheet its work is on; '
    + 'Stairs, where it was, is not; and each is said once',
  said, [['Work area Deck: its sheet A2 had moved — found it.', 'Work area Porch: its sheet sheet #1 had moved — found it.'],
    []]);
  cases.push({ kind: 'proof', name: 'FC-2 moved by number and by work', ...job(), sizes: [SZ, SZ, SZ] });
}
{
  // (v37 review TQ-F2) found by its WORK, though its record has a number of
  // its own -- a stale one (A9, no sheet of the job has it): the sentence
  // names the sheet its work is on (A3, "sheet #3" as the lifted desktop
  // names it), never the record's stale number. In FC-2 every area found by
  // its work has no number, so the two ways of naming it read the same.
  const SZ = [5400, 3600];
  const job = () => ({
    metadata: { page_labels: ['A1', 'A2', 'A3'], pixels_per_foot: 50, dpi: 150, work_areas: [{ area_id: 'wa-q',
      label: 'Garage', color: [0, 0, 1], list_id: '', page: 0, sheet_label: 'A9', sheet_size: SZ,
      points: sq(100, 100, 400) }] },
    annotations: {},
    measurements: { 2: [{ type: 'count', name: 'Post', points: [[200, 200]], value: 1, work_area: 'wa-q', visible: true }] },
    pageCount: 3, revisionCounts: [] });
  const p = new Project();
  p.loadFrom(job());
  p.sheetSizeOf = () => SZ.slice();
  eq('FC-2b: an area with a stale number (A9) and its work on A3 is placed on A3, by its work',
    [p.workAreasShown().map(r => [r.area_id, r.page]), recs(p).map(r => r.page)], [[['wa-q', 2]], [2]]);
  const said = typeof p.takeWorkAreaMoves === 'function' && typeof WA.workAreaMovedWords === 'function'
    ? [WA.workAreaMovedWords(p.takeWorkAreaMoves(), q => `sheet #${q + 1}`), p.takeWorkAreaMoves()] : '(nothing says it)';
  webSide.movedStale = said;
  eq('FC-2b: ...and says the sheet its work is on, never the stale number it no longer has; once',
    said, [['Work area Garage: its sheet sheet #3 had moved — found it.'], []]);
  cases.push({ kind: 'proof', name: 'FC-2b found by its work, a stale number', ...job(), sizes: [SZ, SZ, SZ] });
}
{
  // (v37 fix-r2 R2-FTD-1) A picture of the job the CANVAS holds while a
  // gesture is under way -- a drag's (taken at the press), the eraser's
  // (taken at the press, filed at its first deletion) -- across the moment
  // the open-time proof writes an area's sheet. The sizes the proof needs
  // are read in the background (seconds on a portal job), so a drag can
  // straddle it. The picture must come back with the proven sheet: an
  // Undo, a cancelled drag or a trembled press otherwise put the stale
  // sheet back under a verdict never asked again -- the area drawn, entered
  // and filed on the wrong sheet for the rest of the job, and saved there.
  // The WA-1 job: the record says page 2, its work is on page 1.
  const SZ = [5400, 3600];
  const job = () => ({
    metadata: { page_labels: ['', '', ''], pixels_per_foot: 50, dpi: 150, work_areas: [{ area_id: 'wa-1',
      label: 'Kitchen', color: [1, 0, 0], list_id: '', page: 2, sheet_label: '', sheet_size: SZ, points: sq(100, 100, 400) }] },
    annotations: { 0: [{ type: 'highlight', subtype: 'stroke', points: [[700, 300], [900, 300]], width: 8,
      color: [255, 255, 0], visible: true }] },
    measurements: {
      1: [{ type: 'count', name: 'Outlets', points: [[200, 200]], value: 1, work_area: 'wa-1', visible: true }],
      0: [{ type: 'count', name: 'Hose bib', points: [[600, 600]], value: 1, visible: true, notes: '' }] },
    pageCount: 3, revisionCounts: [] });
  const rig = () => {
    const pj = new Project();
    pj.loadFrom(job());
    let size;
    pj.sheetSizeOf = () => size;
    return { pj, arrive: () => { size = SZ.slice(); pj.noteSheetSizes(); pj.workAreasShown(); } };
  };
  const where = pj => [pj.workAreasShown().map(r => r.page), recs(pj).map(r => r.page)];
  const mev = (type, x, y) => ({ type, pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, button: 0,
    preventDefault() {}, stopPropagation() {}, ctrlKey: false, shiftKey: false, altKey: false, metaKey: false });
  {
    // a drag of an ordinary item, by the canvas's own press, move and release
    const { pj, arrive } = rig();
    const c = controllerOf(pj, { n: 0 });
    eq('FTD-1: before the sizes are read the area is not shown and its record says page 2', where(pj), [[], [2]]);
    const bib = pj.measurements[0][0];
    c.selected = new Set([bib._uid]);
    c._onPointerDown(mev('pointerdown', 600, 600));
    ok('FTD-1 drag: the press on the selected item holds a picture of the job', !!c._preDrag);
    arrive();                                   // a frame during the drag
    eq('FTD-1 drag: the sizes arrive mid-drag: the proof puts the area on page 1 and writes it', where(pj), [[1], [1]]);
    c._onPointerMove(mev('pointermove', 640, 640));
    c._onPointerMove(mev('pointermove', 680, 680));
    c._onPointerUp(mev('pointerup', 680, 680));
    eq('FTD-1 drag: ...the drag moved the item and filed its own undo level',
      [pj.measurements[0][0].points, pj.undoLabel], [[[680, 680]], 'Reshape']);
    pj.undo();
    eq('FTD-1 drag: its Undo puts the item back and leaves the area on the sheet the proof found (page 1), '
      + 'never the stale page 2', [pj.measurements[0][0].points, ...where(pj)], [[[600, 600]], [1], [1]]);
    pj.redo();
    eq('FTD-1 drag: ...and its Redo too', where(pj), [[1], [1]]);
  }
  {
    // the eraser: pressed on nothing, the sizes arrive, the sweep reaches a
    // mark -- its undo level is the picture from the press
    const { pj, arrive } = rig();
    const c = controllerOf(pj, { n: 0 });
    await c.setMode('erase', { ask: false });
    c._onPointerDown(mev('pointerdown', 300, 900));
    ok('FTD-1 erase: the press holds the sweep\'s picture', !!c._eraseSnapshot);
    arrive();
    c._onPointerMove(mev('pointermove', 800, 300));
    c._onPointerUp(mev('pointerup', 800, 300));
    eq('FTD-1 erase: the sweep took the mark off, as one undo level', [(pj.annotations[0] || []).length, pj.undoLabel],
      [0, 'Erase']);
    pj.undo();
    eq('FTD-1 erase: its Undo puts the mark back and leaves the area on the proven sheet',
      [(pj.annotations[0] || []).length, ...where(pj)], [1, [1], [1]]);
  }
  {
    // a drag put back, not filed (a cancelled drag, a trembled press):
    // the Project's restore() of the held picture
    const { pj, arrive } = rig();
    pj.workAreasShown();
    const pre = pj.snapshot();
    arrive();
    pj.restore(pre);
    eq('FTD-1 restore: a picture held from before the proof, put back, keeps the proven sheet', where(pj), [[1], [1]]);
  }
  {
    // ...and only a picture taken BEFORE the proof wrote the sheet: one
    // taken after keeps the page it says, though that is the page the
    // proof moved it from (a sheet added before it since)
    const { pj, arrive } = rig();
    arrive();
    pj.notePagesInserted(0, 1);
    eq('FTD-1 after: a sheet added before it moves the area to page 2, the page the proof moved it from',
      where(pj), [[2], [2]]);
    const after = pj.snapshot();
    pj.restore(after);
    eq('FTD-1 after: ...a picture taken then, put back, keeps page 2', where(pj), [[2], [2]]);
    pj.addItem(0, it({ type: 'area', name: 'Later', points: sq(10, 10, 50), value: 1 }));
    pj.undo();
    eq('FTD-1 after: ...and so does the Undo of an edit made then', where(pj), [[2], [2]]);
  }
}
{
  // P5: the open sentence counts only the areas whose sheet is in the job
  const md = { page_labels: ['A1', 'A2', 'A3'], work_areas: [
    { area_id: 'wa-a', label: 'Kitchen', page: 0, points: sq(1, 1, 8), list_id: '' },
    { area_id: 'wa-b', label: 'Stairs', page: 7, points: sq(1, 1, 8), list_id: '' }] };
  eq('the open sentence leaves out an area whose sheet is not in the job (the desktop\'s heal drops it first)',
    WA.workAreasOpenWords(md, { pageCount: 3 }), 'This job has 1 work area (1 sheet). Double-tap an outline to work in one.');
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
  ok('Delete Sheet asks with the work areas\' words, judged by the delete\'s own judge',
    /workAreaPageWords\(app\.project\.metadata, app\.project\.measurements, asked,\s*sheetDeleteJudge\(app\.project\.metadata, app\.project\.measurements, app\.project\.annotations,\s*app\.project\.pageCount, asked, askedSizes\)\)/.test(del)
    && /const waw = areaWords\(\);/.test(del)
    && del.indexOf('const waw = areaWords();') < del.indexOf('D.confirmDialog')
    // ...in the sentence the question carries (desktop: _hid + " " + _waw)
    && /const hid = \(hidTo \+ ' ' \+ waw\)\.trim\(\);/.test(del)
    && /\+ \(hid \? ` \$\{hid\}` : ''\),/.test(del));
  ok('...re-checks them at "changed while open" with the same judge',
    (del.match(/areaWords\(\)/g) || []).length === 2 && (del.match(/workAreaPageWords\(/g) || []).length === 1
    && del.lastIndexOf('areaWords()') > del.indexOf('D.confirmDialog'));
  ok('...reads the true sizes the judge needs before the question and before the delete, and hands them on',
    /await workAreaDeleteSizes\(app\.pages, app\.project\.metadata,\s*app\.project\.measurements, app\.project\.annotations, app\.project\.pageCount, asked\)/.test(del)
    && del.indexOf('workAreaDeleteSizes(') < del.indexOf('D.confirmDialog')
    && del.indexOf('workAreaDeleteSizes(') < del.indexOf('app.pages.removePage(idx)')
    && /notePageRemoved\(idx, \{ sizes: askedSizes \}\)/.test(del));
  const rev = body('reviewSheetLabels');
  ok('Review Sheet Numbers\' Apply goes through applySheetNumbers (one step, the areas restamped)',
    /app\.project\.applySheetNumbers\(/.test(rev) && !/page_labels_custom\s*=/.test(rev));
  const open = body('sayLeftOutAtOpen');
  ok('opening a job says its work areas, on the takeoffs sentence\'s one line -- as the proof places them',
    /workAreasOpenWords\(md, \{ pageCount: app\.project\.pageCount, proof \}\)/.test(open)
    && /await workAreaProofRead\(\)|workAreaProofRead\(\)\.then/.test(open));
  ok('...and first says each area the proof moved, in the desktop\'s words, once (fix-r2 FC-2)',
    /const moves = app\.project\.takeWorkAreaMoves\(\);/.test(open)
    && /const moved = workAreaMovedWords\(moves, sheetWords\)\.join\(' '\);/.test(open)
    && /\[tw, moved, workAreasOpenWords\(md, /.test(open)
    && open.indexOf('takeWorkAreaMoves') > open.indexOf('workAreaProofRead()'));
  ok('the app hands the Project each sheet\'s true size for the proof', /app\.project\.sheetSizeOf = p => workAreaSheetSize\(p\);/.test(main));
  eq('the open sentence (T1 words: desktop _work_area_open_words, with the iPad double-tap)', [WA.workAreasOpenWords(jobParts().metadata), WA.workAreasOpenWords({}),
    WA.workAreasOpenWords({ work_areas: [jobParts().metadata.work_areas[0]] })],
  ['This job has 3 work areas (3 sheets). Double-tap an outline to work in one.',
    '', 'This job has 1 work area (1 sheet). Double-tap an outline to work in one.']);
  ok('...and a job the proof moved an area of opens UNSAVED, as the desktop\'s does (_work_areas_fixed -> _unsaved; '
    + 'the open marks the job saved after the proof first wrote it: v37 review TD-1)',
    /if \(moves\.length\) app\.project\.markDirty\(\);/.test(open)
    && open.indexOf('markDirty') > open.indexOf('takeWorkAreaMoves') && open.indexOf('markDirty') > open.indexOf('job !== waJob'));
  const sw = await readFile(path.join(ROOT, 'sw.js'), 'utf8');
  ok('sw.js precaches js/core/work-areas.js', sw.includes("'js/core/work-areas.js'"));
}

let diff = 'skipped: no PTT_DESKTOP_SRC';
if (live) {
  console.log('-- 1-3, 6. the desktop\'s own proof, heal, funnel, words, records and promote --');
  for (const [name, parts] of proofCases) {
    cases.push({ ...(await stateOf(`proof ${name}`, await openBytes(await fileOf(parts)))), kind: 'proof' });
  }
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
  // 9. the delete judge against the desktop: the proof on the job before
  // the delete, then its Delete Page; and the file the iPad saves after
  for (const r of judged) {
    const pd = A[`${r.name} | before`];
    const st = A[`${r.name} | after`];
    const deskAfter = new Map(pd.records.map(([a, pg]) => [a, pg]));
    const webAfter = new Map(pages(r.after).map(([a, pg]) => [a, pg]));
    const rawIds = ids(r.raw);
    const scope = new Set([
      ...r.raw.filter(x => x.page === r.d).map(x => x.area_id),
      ...rawIds.filter(a => !webAfter.has(a)),
      ...rawIds.filter(a => !deskAfter.has(a)),
    ].filter(a => !(r.want.deliberate || []).includes(a)));
    eq(`${r.name}: each area the delete could take goes or stays as on the desktop (its proof, then its delete)`,
      [...scope].sort().map(a => [a, webAfter.has(a) ? webAfter.get(a) : '<gone>']),
      [...scope].sort().map(a => [a, deskAfter.has(a) ? deskAfter.get(a) : '<gone>']));
    ok(`${r.name}: ...never an area the desktop keeps`, rawIds.filter(a => !webAfter.has(a)).every(a => !deskAfter.has(a)),
      JSON.stringify([pages(r.after), pd.records, pd.said]));
    if (r.want.sameWords !== false && !(r.want.deliberate || []).length) {
      eq(`${r.name}: the question's words == the desktop's Delete Page words on the proven job`, r.words, pd.words);
    }
    if (r.want.after === 'skip') continue;
    if (r.want.silent) {
      eq(`${r.name}: on the iPad's file the desktop's proof and heal say nothing`, [st.said, st.heal], [[], '']);
    } else {
      ok(`${r.name}: on the iPad's file the desktop removes no area and asks to check none`,
        !st.said.some(x => /removed|could not be matched/.test(x)) && !st.heal, JSON.stringify([st.said, st.heal]));
    }
    eq(`${r.name}: ...and takes no tag off`, st.tags_after, st.tags_before);
  }
  // 10. where the desktop's proof puts each area == the iPad's proof
  const verdicts = (md, proof) => {
    const placed = [], check = [];
    for (const rec of WA.areaRecords(md)) {
      const v = proof && proof.get(rec.area_id);
      if (v && typeof v === 'object' && Number.isInteger(v.page)) placed.push([rec.area_id, v.page]);
      else if (v === 'check') { placed.push([rec.area_id, rec.page]); check.push(rec.label); }
    }
    return { placed, check: check.sort() };
  };
  const deskVerdicts = a => ({ placed: a.proven,
    check: a.said.map(x => (/^Work area (.+?) could not be matched to its sheet.*check it/.exec(x) || [])[1])
      .filter(Boolean).sort() });
  let nProof = 0;
  for (const c of cases.filter(x => x.kind === 'proofdelete')) {
    const proof = WA.workAreaProof(c.metadata, c.measurements, c.annotations, c.sizes.length,
      q => (q >= 0 && q < c.sizes.length ? c.sizes[q] : null));
    eq(`${c.name}: where each area is == the desktop's open-time proof (workAreaProof)`,
      verdicts(c.metadata, proof), deskVerdicts(A[c.name]));
    nProof += 1;
  }
  for (const [name, parts, proof] of proofCases) {
    eq(`${name}: where each area is == the desktop's open-time proof`, verdicts(parts.metadata, proof),
      deskVerdicts(A[`proof ${name}`]));
    nProof += 1;
  }
  ok('the proof was compared on the delete jobs and the stale ones', nProof >= 15, String(nProof));
  for (const nm of ['stale empty area renumbered', 'stale empty area renumbered by Review']) {
    eq(`${nm} on the iPad: the desktop's proof finds it on the sheet he renumbered`, deskVerdicts(A[nm]),
      { placed: [['wa-p', 0]], check: [] });
  }
  {
    const w = A['stale P2: worked in on the iPad'];
    const k = A['stale P2: control, untouched'];
    // (the iPad wrote the proven sheet into the record when it opened the
    // job, as the desktop does: the desktop has nothing to find moved on
    // the iPad's file, and finds it moved on the untouched one -- v37 WA-1)
    eq('P2: on the job the iPad worked in, the desktop says nothing; on the untouched job it finds Kitchen moved',
      [w.said, w.heal, k.said.length, k.heal, /had moved/.test(k.said[0] || '')], [[], '', 1, '', true]);
    eq('P2: ...takes no tag off (the work made in Kitchen on A2 stays in it)', w.tags_after, w.tags_before);
    ok('P2: ...and the new work is in Kitchen', w.tags_after.filter(x => x.endsWith('wa-k')).length === 2,
      JSON.stringify(w.tags_after));
  }
  {
    const o = A['WA-1 the original'];
    const e = A['WA-1 the iPad\'s save, its work deleted'];
    const w = A['WA-1 the iPad\'s save, worked in'];
    eq('WA-1: the desktop opening the original finds Kitchen on page 1, and says it moved',
      [o.proven, o.said.length, /had moved/.test(o.said[0] || '')], [[['wa-1', 1]], 1, true]);
    eq('WA-1: ...opening the iPad\'s save whose work was deleted: page 1, the sheet the iPad showed, nothing said',
      [e.proven, e.said], [[['wa-1', 1]], []]);
    eq('WA-1: ...and the one worked in: page 1, nothing said', [w.proven, w.said], [[['wa-1', 1]], []]);
    // (fix-r2 FC-2) what the iPad says when it moves it == what the desktop
    // says when it moves it, word for word
    eq('WA-1 (FC-2): the iPad says the move as the desktop\'s open-time proof says it',
      webSide.movedWA1, [o.said.filter(x => /had moved/.test(x)), []]);
    const m = A['FC-2 moved by number and by work'];
    eq('FC-2: on the job moved by number and by work, the desktop places them where the iPad does',
      m.proven, [['wa-d', 1], ['wa-p', 0], ['wa-s', 2]]);
    eq('FC-2: ...and says what the iPad says, word for word and in the same order', webSide.movedMixed, [m.said, []]);
    const q = A['FC-2b found by its work, a stale number'];
    eq('FC-2b: on the area with a stale number found by its work, the desktop places it where the iPad does',
      q.proven, [['wa-q', 2]]);
    eq('FC-2b: ...and says what the iPad says, word for word', webSide.movedStale, [q.said, []]);
  }
  eq('the open sentence on a messy record list counts the areas the desktop reads',
    webSide.openMessy, `This job has ${A['records messy funnel job'].records.length} work areas `
      + `(${new Set(A['records messy funnel job'].records.map(x => x.page)).size} sheets). `
      + 'Double-tap an outline to work in one.');
  diff = 'live differential run';
}

await rm(dir, { recursive: true, force: true });
if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- the iPad keeps the desktop's work areas on their sheets; `
  + `the desktop's own proof and heal say nothing (${diff})`);
