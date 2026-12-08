// THE ROUND TRIP, through both real programs.
//
//   1. The DESKTOP (pdf_fast_viewer.py, offscreen) builds a 3.05 job the way
//      he builds one: an original set; ASI 1 reissues sheets and ADDS A2.5 in
//      the middle; a second revision reissues two more and adds A7.0 and
//      A8.0; takeoff on revisions through the real canvas (the first takeoff
//      books its drawing, Yes to counting a reissue); callout pins and a
//      note stamped with a revision; a wall that spans three sheets; a
//      vertical line drawn with the Pitch tool, whose rise the save writes
//      as the bare word Infinity (Python's json.dumps). Saved. (This app
//      later renames that line, as the Properties dialog's OK does, and
//      nudges it with the arrow keys: both recompute it, and it must still
//      reach the desktop as its own Infinity, 'vertical' -- not '0:12'.)
//   2. THIS APP opens that file and must price it exactly as the desktop
//      does — every counted item and quantity, the Report's rows, which
//      drawing each sheet counts from, the sheets a revision added, where
//      every pin points, what every tile says, and the picture it laid over
//      A6.0 as the overlay to compare (3.06): the sheet's record, its look,
//      the flagged picture.
//   3. It then EDITS: the first takeoff on A5.0's newest drawing (booking
//      it), a count on the ADDED sheet A7.0 (its own drawing must be
//      takeable), and DELETES A1.0 — the first sheet, holding the wall's
//      master — so every index after it moves. Saved. Then it deletes that
//      wall from the Items list and saves again: the desktop must reopen it
//      with no shape of the wall left to heal back into the bid.
//   4. The DESKTOP reopens what this app saved, asks nothing, and reads back
//      every total, every sheet_origin, every pin and the overlay exactly as
//      this app left them (the overlay put up again in its look) — and its
//      Delete Revision removes the untouched sheet that
//      revision added, and no original sheet.
//   6. THIS APP renames a floor, the framing engine's trade, the pins' trade
//      and a pin kind's sub-category (Round 7) on the desktop test's own
//      fixture; the DESKTOP reads the same names, files its new pins where
//      the web recorded (metadata pin_filing), and its framing engine's
//      merge rule leaves the renamed lines where the web filed them.
//   7. TWO TAKEOFFS (desktop 3.08): the DESKTOP makes a job of House and
//      Deck with its own takeoff tools (New Takeoff, Main renamed, Move to
//      Takeoff, left in Deck); THIS APP edits House through every door it
//      has that writes the job (21, each through its own producer) and saves
//      it twice -- the same bytes; the DESKTOP reopens it with the same
//      registry, takeoff and Main name, every item in its takeoff and Group
//      (the promoted heirs in their masters'), every stored total its own,
//      Deck's included, and an open that put nothing right and said nothing
//      (a hand-split copy shows the heal is heard when it speaks).
//  7b. ...and with a run left filed in a Group its item is not in (3.07's
//      put-back): BOTH programs delete the sheets of those items' main
//      shapes, each by its own Delete Page / Delete Sheet, and leave the
//      same items, tags, Groups (the heirs in none: desktop 3.08's
//      set-or-pop) and totals; this app's save of it, twice the same bytes,
//      reopens on the desktop as made, in silence.
//   8. THE FLOOR ROUNDS: the DESKTOP makes framed floors with every key its
//      rounds 1-6 write (rooms, pieces and notes with and without a room,
//      an extra, a line left out, counted nails, an applied floor, on a
//      calibrated sheet); this app's untouched save reopens equal and
//      silent; its Materials-manager edits and a main shape's Delete leave
//      the job the desktop's own doors leave doing the same.
//   9. A NEW SHEET SCALE: this app sets a framed sheet to another scale and
//      draws a line there; every old item keeps its value and stamp, the
//      new line is measured at the new scale, and the desktop reopens it in
//      silence, reads each shape at its own scale and its vertex grab moves
//      none.
//  10. ONE HANGER LINE FOR TWO PURPOSES (desktop round 9, framing_parts):
//      two-room floors with a crawl hatch and a typed opening, with nothing
//      decided, one purpose left out, an extra on one purpose, the combined
//      row left out. This app lists and reports them as the desktop does,
//      carries framing_parts through a save exactly, and its Remove and
//      typed quantity on such a row leave the job the desktop's own
//      Materials manager leaves; the desktop's engine works both out again
//      the same way. A Remove or number on the hatch-alone line, then a
//      framing-window decision that joins or splits the purposes, ends where
//      the desktop's own edits end; and a job saved before round 9 opens on
//      the round-9 desktop as the file itself does.
//
// Needs the desktop source and its Python (PyQt5, PIL); SKIPS otherwise.
// Nothing it writes is kept: a temp folder, removed at the end.
//
// Run: node tests/desktop-round-trip.mjs
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { openProject, writeProject, STANDALONE_PAGE } from '../js/core/takeoff-file.js';
import { recompute } from '../js/core/measure.js';
import { stringifyPyJson } from '../js/core/py-json.js';
import { Project, resyncGroups, takeoffFingerprint } from '../js/core/project.js';
import { PageStore } from '../js/core/page-store.js';
import { ToolController } from '../js/tools/controller.js';
import {
  CountingModel, applyBooking, isTakeoffItem, takeoffQuantityWords, takeoffMoveWords, hiddenTakeoffsWords,
  takeoffNaming, setTakeoffNaming,
} from '../js/core/counting.js';
import { newestVersionOf, itemRevId } from '../js/core/revisions.js';
import { collectItems } from '../js/ui/reports.js';
import {
  renameClassification, projectValues, pinFiling, PIN_KINDS, CLASS_FIELDS, unfiledItems, assignClassification,
} from '../js/core/classify.js';
import { takeoffListOf, inTakeoffList, takeoffNamingOf, WEB_TAKEOFF } from '../js/core/takeoff-lists.js';
import { workAreaPageWords, sheetDeleteJudge, workAreaDeleteSizes } from '../js/core/work-areas.js';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';
import * as FLL from '../js/core/framing-lines.js';
import { mergeEdit, noteRemoved, materialsResult, framingNotes, priceShown, priceOut } from '../js/ui/assemblies.js';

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
  console.log(`FAIL ${label}\n  got  ${a}\n  want ${b}`);
  return false;
}
const ok = (label, cond, detail = '') => {
  checks += 1;
  if (cond) return true;
  fails += 1;
  console.log(`FAIL ${label}${detail ? `\n  ${detail}` : ''}`);
  return false;
};

if (!(await haveDesktopSource())) skip('the desktop source (PTT_DESKTOP_SRC)');

async function desktop(...args) {
  let stdout = '';
  try {
    ({ stdout } = await run('python', [driver, ...args], {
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

/** The same summary the desktop driver prints, read by THIS app. */
function webSummary(project) {
  const n = project.pageCount;
  const md = project.metadata;
  const model = new CountingModel({ metadata: md, measurements: project.measurements, pageCount: n });
  const labs = Array.from({ length: n }, (_, i) => model.pageLabel(i));
  const lab = p => (p >= 0 && p < n ? labs[p] : (p === -1000 ? 'standalone' : `page ${p}`));
  const r4 = q => Math.round(q * 10000) / 10000;
  const counted = [];
  for (const [m, [, [q, u], pg]] of model.countedQuantities()) {
    counted.push([lab(pg), m.name || m.label || '', r4(q), u, model.revName(m.rev_id)]);
  }
  counted.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  const sums = {};
  for (const [, , q, u] of counted) sums[u] = r4((sums[u] || 0) + q);
  const estimate = collectItems(project, i => model.pageLabel(i))
    .map(e => [e.name || '', r4(e.qty)]).sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  const origin = {};
  for (const [k, v] of Object.entries(md.sheet_origin || {})) {
    origin[lab(Number(k))] = [model.revName(v[0]), Number(v[1]), v.length > 2 ? v[2] : null];
  }
  const book = {};
  for (const [k, v] of Object.entries(md.sheet_version || {})) book[lab(Number(k))] = model.revName(v);
  const marks = [];
  for (const [k, lst] of Object.entries(project.measurements)) {
    for (const m of lst || []) {
      if (m.type === 'page_ref') {
        const rp = Number.isInteger(m.ref_page) ? m.ref_page : -1;
        marks.push(['pin', lab(Number(k)), model.revName(m.rev_id), rp >= 0 ? lab(rp) : null]);
      } else if (m.type === 'textnote') {
        marks.push(['note', lab(Number(k)), model.revName(m.rev_id), m.text]);
      }
    }
  }
  marks.sort((a, b) => (a.map(String).join('\u0000') < b.map(String).join('\u0000') ? -1 : 1));
  const tiles = {};
  for (const [p, s] of Object.entries(model.sheetTileStates())) tiles[lab(Number(p))] = s.text;
  const newest = {};
  for (let i = 0; i < n; i++) newest[labs[i]] = model.revName(newestVersionOf(i, md.revisions, 'date', md.sheet_origin));
  const groups = [];
  for (const [k, lst] of Object.entries(project.measurements)) {
    for (const m of lst || []) {
      if (m.group_id && !m.group_child) groups.push([lab(Number(k)), m.name, r4(Number(m.value) || 0)]);
    }
  }
  groups.sort();
  // Every pitch line: its value as Python's json.dumps writes it, its label, angle.
  const pitch = [];
  for (const lst of Object.values(project.measurements)) {
    for (const m of lst || []) {
      if (m.type === 'pitch') pitch.push([stringifyPyJson(m.value), m.label, r4(Number(m.angle_deg) || 0)]);
    }
  }
  pitch.sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
  // Each sheet's saved overlay record, by label, as the desktop driver
  // reports it (overlays()): what it compares, its tint, fade and look, and
  // for a picture whether the picture on that sheet still carries its flag.
  const overlays = {};
  for (const [k, st] of Object.entries(md.page_overlays || {})) {
    const p = Number(k);
    const rec = { color: (st.color || []).map(c => r4(Number(c))), alpha: st.alpha ?? null,
      mode: st.mode ?? null, invert: st.invert ?? null, cutoff: st.cutoff ?? null };
    if (st.image_id) {
      const pics = (project.annotations[p] || []).filter(a => a.subtype === 'cad'
        && a.etype === 'image' && String(a.id) === String(st.image_id));
      Object.assign(rec, { kind: 'picture', matched: !!st.matched,
        flagged: pics.map(a => !!a.as_overlay) });
    } else if (st.rev_id != null) {
      Object.assign(rec, { kind: 'revision', of: model.revName(st.rev_id) });
    } else {
      const op = st.overlay_page;
      Object.assign(rec, { kind: 'sheet', of: Number.isInteger(op) && op >= 0 && op < n ? labs[op] : null });
    }
    overlays[lab(p)] = rec;
  }
  const byLabel = Object.fromEntries(Object.entries(overlays)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return { labels: labs, origin, book, counted, sums, estimate, marks, tiles, newest, groups,
    overlays: byLabel, revisions: model.revs.map(r => model.revName(r.id)), pitch };
}

/** A white sheet as PNG bytes (Add Blank Sheet's page: main.js draws it on a canvas). */
function blankPng(w, h) {
  const crcT = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); Buffer.from(data).copy(out, 8);
    out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const raw = Buffer.alloc((w * 3 + 1) * h, 255);
  for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/**
 * What the desktop says on opening a save, judged against what it says on
 * opening its OWN edits of the same job. Since its round 9 an open that
 * works a framed list out otherwise names those items ("Opened with this
 * version's framing rules: the material list of A, B was worked out
 * again..."). This app has no framing engine: when it deletes a framed
 * item's shape, the desktop's Delete re-frames at once but this app's
 * cannot, so the desktop does it on opening and names that item -- which
 * is what this app told him (framedChangeWords). So: the same open, the
 * same questions, and the items named are the desktop's own plus, at
 * most, the ones whose shape this app changed.
 */
function sameOpen(c2, c3, shapeChanged) {
  const said = c => (c.heard || []).map(([w, t]) => [w, /^Opened with this version's framing rules/.test(t) ? 'RELISTED' : t]);
  const named = c => {
    const t = (c.heard || []).map(([, x]) => x).find(x => /^Opened with this version's framing rules/.test(x)) || '';
    // (3.09 names two items "the material lists of A and B", three "A, B and C")
    const m = t.match(/material lists? of (.*?) (?:was|were) worked out again/);
    return m ? m[1].split(/, | and /).sort() : [];
  };
  const mine = named(c3);
  const want = [...new Set([...mine, ...named(c2).filter(n => shapeChanged.includes(n))])].sort();
  const sameWords = JSON.stringify(said(c2).filter(([, t]) => t !== 'RELISTED'))
    === JSON.stringify(said(c3).filter(([, t]) => t !== 'RELISTED'));
  // (a list worked out again on opening marks the job changed: Save keeps it)
  const unsaved = c3.unsaved || named(c2).length > mine.length;
  return { ok: c2.unsaved === unsaved && JSON.stringify(c2.asked) === JSON.stringify(c3.asked) && sameWords
    && JSON.stringify(named(c2)) === JSON.stringify(want) && mine.every(n => named(c2).includes(n)),
  detail: JSON.stringify({ web: [c2.unsaved, c2.heard], desktop: [c3.unsaved, c3.heard] }) };
}

const SAME = ['labels', 'origin', 'book', 'counted', 'sums', 'estimate', 'marks', 'tiles',
  'newest', 'groups', 'overlays', 'revisions', 'pitch'];
// The overlay the desktop lays over A6.0 in `make`, as it must come back.
const A6_OVERLAY = { color: [1, 0.3, 0.3], alpha: 0.5, mode: 'original', invert: true, cutoff: 180,
  kind: 'picture', matched: false, flagged: [true] };

const dir = await mkdtemp(path.join(tmpdir(), 'ptt-roundtrip-'));
try {
  // ── 1. the desktop builds the job ──
  const made = path.join(dir, 'desktop.takeoff');
  console.log('-- 1. the desktop builds a 3.05 job --');
  const d1 = await desktop('make', made);
  ok('the desktop added A2.5, A7.0 and A8.0 as sheets', Object.keys(d1.origin).sort().join() === 'A2.5,A7.0,A8.0',
    JSON.stringify(d1.origin));
  ok('and its takeoff is on revisions', d1.counted.some(r => r[4]) && Object.keys(d1.book).length >= 2,
    JSON.stringify(d1.book));
  eq('and it laid a picture over A6.0 as the overlay, flagged, in a look of its own',
    d1.overlays, { 'A6.0': A6_OVERLAY });
  eq('and its Pitch tool drew a vertical line, saved as the bare word Infinity',
    d1.pitch, [['Infinity', 'vertical', 90]]);
  eq('...which the desktop says is \'vertical\', with no number on its hover', d1.pitchSays, [['vertical', '']]);

  // ── 2. this app opens it and prices it the same ──
  console.log('\n-- 2. this app opens it: the same job, the same price --');
  const f = await openProject(new Blob([await readFile(made)]));
  const project = new Project();
  project.loadFrom({ metadata: f.metadata, annotations: f.annotations,
    measurements: f.measurements, pageCount: f.pageCount,
    revisionCounts: f.revisions.map(s => s.length) });
  const store = new PageStore();
  store.setFromProject(f);
  const w1 = webSummary(project);
  for (const k of SAME) eq(`opened: ${k}`, w1[k], d1[k]);

  // ── 3. this app edits, deletes a sheet, and saves ──
  console.log('\n-- 3. this app takes off, deletes the first sheet, saves --');
  let page = 0;
  const canvas = { addEventListener() {}, setPointerCapture() {}, style: {} };
  const c = new ToolController({ canvas, viewport: { zoom: 1 }, project,
    currentPage: () => page, host: {} });
  const filed = [];
  c.addEventListener('takeoff-filed', ev => filed.push(ev.detail));
  const lab0 = i => project.pageLabel(i);
  const idx = l => Array.from({ length: project.pageCount }, (_, i) => lab0(i)).indexOf(l);

  // A5.0: nothing taken off it; its newest drawing is REV 2. The app lands
  // there (newestOf) and the first takeoff books it.
  page = idx('A5.0');
  const r2 = project.metadata.revisions.find(r => newestVersionOf(page, project.metadata.revisions,
    'date', project.metadata.sheet_origin) === String(r.id));
  ok('A5.0 opens on REV 2', !!r2);
  c.setVersionView(String(r2.id), r2.match[String(page)]);
  c._commit({ type: 'area', name: 'Wall A5', label: 'Wall A5', value: 12.25,
    points: [[10, 10], [185, 10], [185, 185], [10, 185]], visible: true, ppf: 50 }, 'Area');
  // Worded on the job as the filing left it, as the app says it.
  const bk = filed.at(-1).booking;
  const bkSaid = bk && bk.says ? new CountingModel({ metadata: project.metadata,
    measurements: project.measurements, pageCount: project.pageCount })
    .firstTakeoffSaid(page, bk.rid, bk.before) : '';
  ok('the first takeoff on A5.0 booked REV 2, and said so by quantity',
    /A5\.0 now counts from REV 2 — the drawing you are taking off; in your totals: 12\.2 sq ft of Wall A5 comes in\./.test(bkSaid),
    bkSaid || JSON.stringify(bk));

  // A7.0: a sheet REV 2 ADDED. Its own drawing is its newest — takeable.
  page = idx('A7.0');
  eq('the ADDED sheet\'s own drawing is its newest (not locked read-only)',
    newestVersionOf(page, project.metadata.revisions, 'date', project.metadata.sheet_origin), '');
  c.setVersionView('', null);
  c.countSpec = { name: 'Posts', color: [1, 0, 0, 1] };
  c._addCountPoint([100, 100]);
  c._addCountPoint([200, 100]);
  eq('two posts on A7.0\'s own drawing, unstamped',
    project.measurements[page].filter(m => m.type === 'count').map(m => [m.points.length, m.rev_id ?? '']),
    [[2, '']]);

  // Delete A1.0 — the first sheet, holding the wall's master shape.
  const del = idx('A1.0');
  store.removePage(del);
  project.notePageRemoved(del);
  // The desktop's vertical pitch line, renamed as the Properties dialog's
  // OK does it (main.js: Object.assign, then recompute) and nudged by the
  // arrow keys through the real controller: both recompute it.
  const pitchRow = [...project.allItems()].find(([, m]) => m.type === 'pitch');
  ok('the desktop\'s vertical pitch line is here, holding its Infinity', !!pitchRow && pitchRow[1].value === Infinity);
  if (pitchRow) {
    const [pk, line] = pitchRow;
    project.transact('Edit item', () => { Object.assign(line, { name: 'Gable end' }); recompute(line); });
    // on the drawing it was drawn on (a revision's): the arrows move what is on screen
    page = pk;
    c.setVersionView(String(line.rev_id || ''), line.rev_page ?? null);
    c.select([line._uid]);
    const x0 = line.points[0][0];
    const took = c.handleKey({ key: 'ArrowRight', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false,
      preventDefault() {}, stopPropagation() {} });
    ok('...renamed, and nudged 10 px by Shift+Right Arrow', took && line.points[0][0] === x0 + 10 && line.name === 'Gable end',
      JSON.stringify([took, x0, line.points]));
    ok('...and still the desktop\'s Infinity, vertical', line.value === Infinity && line.label === 'Gable end',
      JSON.stringify([String(line.value), line.label]));
    c.select([]);
    c.setVersionView('', null);
  }
  const w2 = webSummary(project);
  eq('every ADDED sheet kept its origin, one row up, date and all', w2.origin,
    { 'A2.5': ['ASI 1', 1, '02/10/2026'], 'A7.0': ['REV 2', 2, '03/01/2026'],
      'A8.0': ['REV 2', 3, '03/01/2026'] });
  eq('the wall lives on in its runs: 25 + 35 LF', w2.groups, [['A4.0', 'Footing', 60]]);
  const savedPath = path.join(dir, 'web.takeoff');
  const blob = await writeProject({
    metadata: project.buildSaveMetadata(),
    pageSources: store.saveSources(),
    revisionSources: store.saveRevisionSources(),
  });
  await writeFile(savedPath, new Uint8Array(await blob.arrayBuffer()));

  // ── 3b. ...and again with the wall deleted from the Items list ──
  // The list's Delete used to take the item off ONE sheet: its runs stayed
  // on the others, and the desktop's open-time heal (one_main_shape) made
  // the first of them the item again -- the deleted wall, back in the bid.
  // Now every shape goes, so the desktop has nothing to heal.
  console.log('\n-- 3b. this app deletes the multi-sheet wall from the Items list, saves again --');
  const wallRow = [...project.allItems()].find(([, m]) => m.name === 'Footing' && !m.group_child);
  ok('the wall is still a multi-sheet item before the delete', !!wallRow
    && [...project.allItems()].filter(([, m]) => m.group_id === wallRow[1].group_id).length === 2);
  project.removeItems([wallRow[1]._uid]);
  eq('no shape of the wall is left on any sheet',
    [...project.allItems()].filter(([, m]) => m.group_id === wallRow[1].group_id).length, 0);
  const w3 = webSummary(project);
  const deletedPath = path.join(dir, 'web-deleted.takeoff');
  const blob3 = await writeProject({
    metadata: project.buildSaveMetadata(),
    pageSources: store.saveSources(),
    revisionSources: store.saveRevisionSources(),
  });
  await writeFile(deletedPath, new Uint8Array(await blob3.arrayBuffer()));
  const d4 = await desktop('check', deletedPath);
  for (const k of SAME) eq(`reopened after the list's Delete: ${k}`, d4[k], w3[k]);
  eq('the desktop healed nothing back into the bid: no wall', d4.groups, []);
  eq('...and asked nothing', d4.asked, []);

  // ── 4. the desktop reopens what this app saved ──
  console.log('\n-- 4. the desktop reopens it --');
  const d2 = await desktop('check', savedPath);
  for (const k of SAME) eq(`reopened on the desktop: ${k}`, d2[k], w2[k]);
  eq('the renamed, nudged pitch line reaches the desktop as its own Infinity, under its new name',
    d2.pitch, [['Infinity', 'Gable end', 90]]);
  eq('...and the desktop still says \'vertical\' of it, with no number on its hover (a 0 read \'0:12\')',
    d2.pitchSays, [['vertical', '']]);
  eq('opening asked nothing (nothing to repair, nothing left out)', d2.asked, []);
  eq('the picture overlay came back on A6.0 -- record, flag and look -- moved up a row with its sheet',
    d2.overlays, { 'A6.0': A6_OVERLAY });
  eq('...and arriving on A6.0 puts it up: a picture, Original colours, inverted, cut off at 180',
    d2.overlayUp, { 'A6.0': [true, true, 'original', true, 180] });
  eq('Delete Revision would remove only what the revisions added', d2.plans, {
    'ASI 1': { added: ['A2.5'], drop: [], keep: ['A2.5'] },
    'REV 2': { added: ['A7.0', 'A8.0'], drop: ['A8.0'], keep: ['A7.0'] },
  });

  console.log('\n-- 5. Delete Revision on the desktop removes no original sheet --');
  const d3 = await desktop('delete-rev', savedPath, 'REV 2');
  ok('the revision was deleted', d3.deleted, d3.status);
  const originals = ['A2.0', 'A3.0', 'A4.0', 'A5.0', 'A6.0'];
  eq('every original sheet is still there', originals.filter(l => d3.labels.includes(l)), originals);
  ok('the untouched sheet it added went with it', !d3.labels.includes('A8.0'), JSON.stringify(d3.labels));
  ok('the one he took off stayed', d3.labels.includes('A7.0') && d3.labels.includes('A2.5'));
  const dq = d3.asked.find(a => /Delete it/.test(a[1]));
  ok('and the question named the quantities that leave',
    !!dq && /11\.6 sq ft of Wall A3 new/.test(dq[1]) && /Wall A5/.test(dq[1]),
    `${JSON.stringify(d3.asked)} / ${d3.status}`);

  // ── 6. a rename on the web, read by the desktop (Round 7) ──
  // The desktop test's own fixture (tests/data/rename-truth.json: synthetic,
  // its framed wall made by framing.py's own functions) on the desktop's job;
  // this app renames a floor, the framing engine's trade, the pins' trade
  // and a pin kind's sub-category, and saves. The desktop must read the same
  // names, file new pins where the web recorded, and a framing recompute
  // must leave the renamed lines where the web filed them.
  console.log('\n-- 6. this app renames floors and trades; the desktop reads them back --');
  const RT = JSON.parse(await readFile(new URL('./data/rename-truth.json', import.meta.url), 'utf-8')).rename;
  const f6 = await openProject(new Blob([await readFile(made)]));
  const pj = new Project();
  pj.loadFrom({ metadata: f6.metadata, annotations: f6.annotations, measurements: f6.measurements,
    pageCount: f6.pageCount, revisionCounts: f6.revisions.map(s => s.length) });
  const st6 = new PageStore();
  st6.setFromProject(f6);
  for (const [pg, lst] of RT.fixtures.pins) {
    const key = String(pg);
    pj.measurements[key] = [...(pj.measurements[key] || []), ...JSON.parse(JSON.stringify(lst))];
  }
  const renames = [
    ['floor_level', 'Level 1', '1st Floor', null],
    ['category', 'Framing', 'Wood Framing', null],
    ['category', 'Doors & Windows', 'Openings', null],
    ['sub_category', 'Partitions', 'Interior Walls', { category: 'Wood Framing' }],
  ];
  const got6 = renames.map(([fld, o, nu, sc]) => renameClassification(pj, fld, o, nu, sc));
  ok('the four renames each wrote something', got6.every(c => c && c.items > 0), JSON.stringify(got6));
  eq('...and recorded where windows, doors and partitions go', pj.metadata.pin_filing, {
    window: { category: 'Openings' }, door: { category: 'Openings' },
    partition: { category: 'Wood Framing', sub_category: 'Interior Walls' } });
  const renamedPath = path.join(dir, 'web-renamed.takeoff');
  const blob6 = await writeProject({
    metadata: pj.buildSaveMetadata(),
    pageSources: st6.saveSources(),
    revisionSources: st6.saveRevisionSources(),
  });
  await writeFile(renamedPath, new Uint8Array(await blob6.arrayBuffer()));
  const d6 = await desktop('classes', renamedPath);
  const dc = d6.classes;
  for (const fld of CLASS_FIELDS) {
    eq(`the desktop reads this job's ${fld} names as the web does (project_values)`, dc.values[fld],
      projectValues(pj.measurements, fld));
  }
  ok('...and no old name is left', !dc.values.floor_level.includes('Level 1') && !dc.values.category.includes('Framing')
    && !dc.values.category.includes('Doors & Windows'), JSON.stringify(dc.values));
  eq('the desktop files new pins where the web recorded (_pin_filing)', dc.pinFiling,
    Object.fromEntries(PIN_KINDS.map(k => [k, pinFiling(pj.metadata, k)])));
  eq('...its metadata holds the web\'s record as written', dc.metaPinFiling, pj.metadata.pin_filing);
  eq('...a door and a window placed with the desktop\'s own pin tools go under Openings', dc.placed,
    [['door', 'Openings', 'Level 9'], ['window', 'Openings', 'Level 9']]);
  const wall = dc.framed['Wall B'];
  ok('the framed wall came through with its answers', !!wall, JSON.stringify(Object.keys(dc.framed)));
  if (wall) {
    eq('a framing recompute (the engine\'s own merge rule) leaves every renamed line where the web filed it',
      wall.recomputed, wall.saved);
    eq('...the lines, as the web wrote them', wall.saved, {
      Strap: ['Wood Framing', '1st Floor'], Shims: ['Wood Framing', ''], Crane: ['Hardware', '1st Floor'],
      '2x6 stud': ['Wood Framing', ''] });
    eq('...and the answers it re-attaches them from', wall.extras,
      [['e1', 'Wood Framing', '1st Floor'], ['e2', 'Wood Framing', ''], ['e3', 'Wood Framing', '1st Floor']]);
  }
  eq('opening the renamed job asked nothing', d6.asked, []);

  // ── 7. two takeoffs (desktop 3.08), through every door this app has ──
  // The desktop makes the job with its own takeoff tools (make-two: New
  // Takeoff with its name asked, Main renamed House, Move to Takeoff, the
  // job left in Deck). This app opens it and edits House through EVERY door
  // that writes the job -- the doors are js/'s callers of the Project's
  // writers (addItem, updateItem, removeItems, dropShapes, setVisible,
  // transact, pushUndo, setPageScale, notePagesInserted,
  // notePageRemoved, setPageLabel, setPageName, addAnnotation, the booking,
  // undo and redo): each is driven through the producer the app's button
  // drives (ToolController's pointer events and keys, main.js's own
  // countThisVersion / askCountAfterTakeoff / deleteCurrentPage lifted by
  // text, classify.js's rename and Set with the scope the Items list builds).
  // Saved by the real writer, twice: the same bytes. The DESKTOP then
  // reopens it: the same registry, the same takeoff it was left in, Main's
  // name, every item in the takeoff this app saved it in (the promoted heirs
  // in their masters'), every stored total its own (Deck's included), and an
  // open that put NOTHING right and said nothing. A hand-split copy is
  // reopened too, to show the desktop's heal is heard when it speaks.
  // (No Add Shape and no Duplicate Page door exists here: nothing in js/
  // appends a shape to an item or copies a sheet.)
  console.log('\n-- 7. two takeoffs: the desktop makes them, this app edits through every door, the desktop reopens --');
  const TAGK = 'takeoff_list';
  const TL_KEYS = ['takeoff_lists', 'takeoff_list_active', 'takeoff_main_label'];
  const madeTwo = path.join(dir, 'two.takeoff');
  const t1 = await desktop('make-two', madeTwo);
  const deck = t1.deck;
  ok('the desktop made Deck by New Takeoff, renamed Main House, and left the job in Deck',
    /^tl-/.test(deck) && JSON.stringify(t1.lists) === JSON.stringify([{ list_id: deck, label: 'Deck' }])
    && t1.active === deck && t1.main === 'House' && !t1.asked.length, JSON.stringify(t1));
  const ft = await openProject(new Blob([await readFile(madeTwo)]));
  const keys0 = TL_KEYS.map(k => JSON.stringify(ft.metadata[k]));
  const pt = new Project();
  pt.loadFrom({ metadata: ft.metadata, annotations: ft.annotations, measurements: ft.measurements,
    pageCount: ft.pageCount, revisionCounts: ft.revisions.map(s => s.length) });
  const st = new PageStore();
  st.setFromProject(ft);
  const idxT = l => Array.from({ length: pt.pageCount }, (_, i) => pt.pageLabel(i)).indexOf(l);
  const isDeck = m => takeoffListOf(m) === deck;
  const shapeOf = (name, l, child = false) => (pt.measurements[idxT(l)] || [])
    .find(m => m.name === name && !!m.group_child === child);
  const deckItems = () => [...pt.allItems()].filter(([, m]) => isDeck(m));
  const deck0 = deckItems().length;
  ok('the job holds Deck\'s work: Deck boards (X1.0 + X2.0 + X3.0), Beam (X4.0 + X3.0), Rail (moved), Posts, Window 2, '
    + 'Ledger in Stairs, Screws', deck0 === 11 && isDeck(shapeOf('Rail', 'X4.0')) && isDeck(shapeOf('Beam', 'X4.0')),
  JSON.stringify(deckItems().map(([, m]) => m.name)));
  let pgT = 0;
  let countAnswer = null;
  const onT = {};
  const ct = new ToolController({
    canvas: { addEventListener: (t, f) => { onT[t] = f; }, setPointerCapture() {}, releasePointerCapture() {}, style: {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }) },
    viewport: { zoom: 1, toPage: q => q, eventToPage: ev => [ev.clientX, ev.clientY], toScreen: (x, y) => [x, y],
      panBy() {}, ensureVisible() {} },
    project: pt, currentPage: () => pgT,
    host: { askCountItem: async () => (countAnswer ? structuredClone(countAnswer) : null) } });
  const ptr = (type, x, y) => ({ pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1,
    clientX: x, clientY: y, type, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false,
    preventDefault() {}, stopPropagation() {} });
  const dragT = async (x0, y0, x1, y1) => {
    onT.pointerdown(ptr('pointerdown', x0, y0));
    for (let k = 1; k <= 6; k += 1) onT.pointermove(ptr('pointermove', x0 + (x1 - x0) * k / 6, y0 + (y1 - y0) * k / 6));
    onT.pointerup(ptr('pointerup', x1, y1));
    for (let i = 0; i < 4; i += 1) await new Promise(r => setImmediate(r));
  };
  // main.js's own doors, lifted by text and run with the real counting functions
  const MAIN = await readFile(new URL('../js/main.js', import.meta.url), 'utf-8');
  const MAIN_FNS = ['countThisVersion', 'askCountAfterTakeoff', 'stillOn', 'deleteCurrentPage'];
  const mainText = n => {
    const at = [`\nasync function ${n}(`, `\nfunction ${n}(`].map(h => MAIN.indexOf(h)).find(i => i >= 0);
    return at === undefined ? null : MAIN.slice(at + 1, MAIN.indexOf('\n}\n', at) + 2);
  };
  const texts = MAIN_FNS.map(mainText);
  ok(`main.js has ${MAIN_FNS.join(', ')}`, texts.every(Boolean));
  const said = [];
  // (on `pt` and `st`, or -- 7b -- on another job's project and page store)
  const mainRunOn = async (proj, store, fnName, page, revId, ...args) => {
    const env = {
      app: { project: proj, currentPage: page, editing: true, pages: store },
      versionView: { revId },
      countingModel: () => new CountingModel({ metadata: proj.metadata, measurements: proj.measurements,
        pageCount: proj.pageCount }),
      D: { confirmDialog: async (t, m) => { said.push(['asked', m]); return true; }, alertDialog: async (t, m) => said.push(['alert', m]) },
      countAsked: new Set(), setStatus: t => said.push(['status', t]),
      sayPrice: t => said.push(['price', typeof t === 'function' ? t() : t]), afterBookChange() {},
      applyBooking, resyncGroups, itemRevId, takeoffFingerprint, isTakeoffItem, takeoffQuantityWords, takeoffMoveWords,
      hiddenTakeoffsWords, takeoffNaming, pageFinalLabel: i => proj.pageLabel(i), leftByChoice: () => false,
      calloutPreview: { clearCache() {} }, thumbs: { refresh() {} }, pageImage: null, goToPage: async () => {},
      // main.js's work-area imports (v37 R1): Delete Sheet's words, its judge and the true sizes
      workAreaPageWords, sheetDeleteJudge, workAreaDeleteSizes,
      // (v37 R6: Delete Sheet notes the work area he is in; here he is in none)
      controller: { activeWorkAreaRecord: () => null, activeWorkArea: '' }, waDropped: null, waPageOp: false,
      // (R6a: a sheet op holds the area check and runs it once after its sentence)
      waLayoutHold: false, workAreaSheetCheck() {},
    };
    const body = MAIN_FNS.map((n, i) => `const ${n} = (${texts[i]});`).join('\n');
    // eslint-disable-next-line no-new-func
    const f = new Function('env', `with (env) { ${body}\nreturn ${fnName}; }`)(env);
    setTakeoffNaming(() => takeoffNamingOf(proj.metadata, proj.measurements, WEB_TAKEOFF));
    try { return await f(...args); } finally { setTakeoffNaming(null); }
  };
  const mainRun = (...a) => mainRunOn(pt, st, ...a);
  const doors = [];
  const door = (name, cond, detail = '') => { doors.push(name); ok(`door: ${name}`, cond, detail); };
  const tagOf = m => (m && TAGK in m ? m[TAGK] : null);

  // + Add item (runAction 'add-standalone' -> Project.addItem, the form's shape)
  const glue = pt.addItem(STANDALONE_PAGE, { type: 'standalone', name: 'Glue', label: 'Glue', qty: 2, value: 2,
    unit: 'ea', floor_level: '', category: '', sub_category: '', cost_type: 'material', unit_cost: 1.5 }, { label: 'Add item' });
  door('+ Add item: filed in House (no tag)', tagOf(glue) === null);
  // a tool's takeoff (ToolController._commit -> _file)
  pgT = idxT('X1.0');
  ct.setVersionView('', null);
  ct._commit({ type: 'area', name: 'Patio', label: 'Patio', value: 12, ppf: 10, visible: true,
    points: [[400, 400], [460, 400], [460, 440], [400, 440]], floor_level: 'Level 1', category: 'Concrete' }, 'Area');
  door('a tool\'s takeoff on X1.0: filed in House', !!shapeOf('Patio', 'X1.0') && tagOf(shapeOf('Patio', 'X1.0')) === null);
  // count taps by the Item box's name, on a sheet where Deck has its own
  // Posts: the Count tool armed from its form, "Posts" typed, two clicks
  countAnswer = { spec: { name: 'Outlets', label: 'Outlets', category: 'Electrical', floor_level: '',
    cost_type: 'material', unit_cost: 0, color: [0.5, 0.5, 0.5, 0.35] } };
  await ct.setMode('count');
  countAnswer = null;
  ct.options.pendingName = 'Posts';
  for (const [x, y] of [[600, 500], [640, 500]]) {
    onT.pointerdown(ptr('pointerdown', x, y));
    onT.pointerup(ptr('pointerup', x, y));
    for (let i = 0; i < 4; i += 1) await new Promise(r => setImmediate(r));
  }
  const postsX1 = (pt.measurements[idxT('X1.0')] || []).filter(m => m.type === 'count' && m.name === 'Posts');
  door('two count taps "Posts" on X1.0: a new House Posts of 2, Deck\'s Posts still 2 and Deck\'s',
    JSON.stringify(postsX1.map(m => [tagOf(m), m.points.length]).sort()) === JSON.stringify([[deck, 2], [null, 2]].sort()),
    JSON.stringify(postsX1.map(m => [tagOf(m), m.points.length])));
  ct.setMode('pan');
  // a heading's Rename, inside House (the scope ItemsPanel.renameFromHeader builds in a job of several)
  const deckFraming = () => deckItems().filter(([, m]) => m.category === 'Framing').length;
  const df0 = deckFraming();
  const rn = renameClassification(pt, 'category', 'Framing', 'Carpentry', { takeoff: WEB_TAKEOFF });
  door('a heading\'s Rename Framing -> Carpentry in House: House\'s renamed, Deck\'s keep Framing',
    !!rn && rn.items > 0 && df0 > 0 && deckFraming() === df0
    && ![...pt.allItems()].some(([, m]) => !isDeck(m) && m.category === 'Framing'), JSON.stringify([rn, df0, deckFraming()]));
  // Set floor level for the blank items (ItemsPanel.assignFromHeader's every-item targets: House's)
  const unfiledT = unfiledItems(pt.measurements, 'floor_level').filter(m => inTakeoffList(m, WEB_TAKEOFF));
  const deckBlank = unfiledItems(pt.measurements, 'floor_level').filter(isDeck);
  const asg = assignClassification(pt, 'floor_level', 'Level 2', unfiledT);
  door('Set floor level of House\'s blank items: Deck\'s blank ones stay blank',
    !!asg && asg.items > 0 && deckBlank.length > 0 && deckBlank.every(m => !String(m.floor_level || '').trim()),
    JSON.stringify([asg, deckBlank.length]));
  // the Properties dialog's writes (main.js: updateItem, an 'Edit item' level, Materials)
  const slab = shapeOf('Slab', 'X1.0');
  pt.updateItem(slab._uid, { notes: 'poured in two pours' });
  pt.transact('Edit item', () => { Object.assign(slab, { name: 'Slab A', label: 'Slab A', unit_cost: 2 }); recompute(slab); });
  pt.updateItem(slab._uid, { associated_items: [{ name: 'Rebar', qty: 2, qty_mode: 'total', unit_cost: 3 }] },
    { label: 'Materials' });
  door('Properties: notes, name, price and materials of House\'s Slab', slab.name === 'Slab A'
    && (slab.associated_items || []).length === 1 && tagOf(slab) === null);
  // Hide (the item menu's and the list's eye)
  const outlets = shapeOf('Outlets', 'X1.0');
  pt.setVisible([outlets._uid], false);
  door('Hide House\'s Outlets', outlets.visible === false);
  // the arrow keys (a Nudge level) and a corner dragged (a Reshape level), by the controller's own handlers
  ct.select([slab._uid]);
  const x0 = slab.points[0][0];
  const nudged = ct.handleKey({ key: 'ArrowRight', shiftKey: true, ctrlKey: false, metaKey: false, altKey: false,
    preventDefault() {}, stopPropagation() {} });
  door('Shift+Right Arrow nudges House\'s Slab 10 px', nudged && slab.points[0][0] === x0 + 10);
  ct.select([]);
  // (its lower-left corner: nudged, its right edge sits on Wall M's left one)
  const [cx, cy] = slab.points[3];
  await dragT(cx, cy, cx - 10, cy + 10);
  door('a corner of House\'s Slab dragged', slab.points[3][0] === cx - 10 && slab.points[3][1] === cy + 10,
    JSON.stringify(slab.points));
  // a box highlight (markup: an annotation, through the controller's own press and release)
  const ann0 = (pt.annotations[idxT('X1.0')] || []).length;
  ct.setMode('highlight_rect');
  await dragT(700, 100, 760, 160);
  ct.setMode('pan');
  door('a box highlight on X1.0 (markup)', (pt.annotations[idxT('X1.0')] || []).length === ann0 + 1);
  // the canvas's Delete of a run, and of a main shape (its run takes the item over)
  pgT = idxT('X2.0');
  const wallRun = shapeOf('Wall M', 'X2.0', true);
  ct.select([wallRun._uid]);
  door('the canvas\'s Delete of House\'s Wall M run on X2.0', ct.deleteSelected() === 1 && !shapeOf('Wall M', 'X2.0', true));
  const fence = shapeOf('Fence', 'X2.0');
  ct.select([fence._uid]);
  const n1 = ct.deleteSelected();
  const fenceHeir = shapeOf('Fence', 'X3.0');
  door('the canvas\'s Delete of House\'s Fence main shape on X2.0: its X3.0 run is the item now, still House\'s',
    n1 === 1 && !!fenceHeir && !fenceHeir.group_child && tagOf(fenceHeir) === null, JSON.stringify(fenceHeir));
  // the list's Delete of a whole item (deleteWholeItem -> removeItems)
  const joists = shapeOf('Joists', 'X2.0');
  pt.removeItems([joists._uid]);
  door('the Items list\'s Delete of House\'s Joists', !shapeOf('Joists', 'X2.0'));
  // a booking: a takeoff on Rev B of X2.0, "Count Rev B?" Yes (it rides the level), Undo, Redo
  ct.setVersionView('r2', 0);
  ct._commit({ type: 'area', name: 'Rail B', label: 'Rail B', value: 6, ppf: 10, visible: true,
    points: [[100, 100], [160, 100], [160, 140]], floor_level: 'Level 1', category: 'Railing' }, 'Area');
  const railB = (pt.measurements[pgT] || []).find(m => m.name === 'Rail B');
  await mainRun('askCountAfterTakeoff', pgT, 'r2', pgT, railB, pt.undoTop, 'k');
  const working = () => new CountingModel({ metadata: pt.metadata, measurements: pt.measurements, pageCount: pt.pageCount })
    .workingVersionOf(pgT);
  door('a takeoff on Rev B of X2.0, and Yes to counting it: the booking rides its level',
    working() === 'r2' && !!pt.undoTop.booking && tagOf(railB) === null);
  pt.undo();
  door('...Undo: the takeoff and the booking go back', working() === '' && !(pt.measurements[pgT] || []).some(m => m.name === 'Rail B'));
  pt.redo();
  door('...Redo: both come back', working() === 'r2' && (pt.measurements[pgT] || []).some(m => m.name === 'Rail B'));
  ct.setVersionView('', null);
  await mainRun('countThisVersion', pgT, '');
  door('Count this version: X2.0 counts from its own drawing again (Deck boards\' run there counts again)', working() === '');
  // the scale: a new one on X1.0 and on X3.0 (Deck's runs there too: the scale is the sheet's); every item keeps its own
  pt.setPageScale(idxT('X1.0'), 20);
  const beamRun = shapeOf('Beam', 'X3.0', true);
  const beamWas = [beamRun.ppf, beamRun.value, beamRun.scale_label];
  pt.setPageScale(idxT('X3.0'), 12.5);
  door('the scale: X1.0 and X3.0 set -- Deck\'s Beam run there keeps its own scale and value',
    pt.pagePpf(idxT('X1.0')) === 20 && pt.pagePpf(idxT('X3.0')) === 12.5
      && JSON.stringify([beamRun.ppf, beamRun.value, beamRun.scale_label]) === JSON.stringify(beamWas),
    JSON.stringify([pt.pagePpf(idxT('X1.0')), beamRun.ppf, beamWas]));
  // Add Blank Sheet after X2.0 (main.js: PageStore.addPage, notePagesInserted, its label and title)
  const at = idxT('X2.0') + 1;
  st.addPage({ kind: 'png', data: blankPng(800, 600), width: 800, height: 600 }, at);
  pt.notePagesInserted(at, 1);
  pt.setPageLabel(at, 'X2.5');
  pt.setPageName(at, 'Inserted sheet');
  door('Add Blank Sheet after X2.0: every sheet after it moves up one', pt.pageCount === 5 && st.pageCount === 5
    && idxT('X3.0') === at + 1 && isDeck(shapeOf('Deck boards', 'X3.0', true)));
  // Delete Sheet of X4.0, which holds Deck's Beam main shape (main.js deleteCurrentPage)
  pgT = idxT('X4.0');
  said.length = 0;
  await mainRun('deleteCurrentPage', pgT, '');
  const beamHeir = shapeOf('Beam', 'X3.0');
  door('Delete Sheet X4.0, holding Deck\'s Beam main shape: its X3.0 run is the item now, in Deck',
    pt.pageCount === 4 && st.pageCount === 4 && idxT('X4.0') < 0 && !!beamHeir && !beamHeir.group_child && isDeck(beamHeir),
    JSON.stringify([pt.pageCount, beamHeir]));
  ok('...and the question said what of Deck went with it', said.some(([k, t]) => k === 'asked' && /takeoff Deck/.test(t)),
    JSON.stringify(said));
  // the sheet's name and number (Sheets: Rename) and Project Info
  pt.setPageLabel(idxT('X2.5'), 'X2.6');
  pt.transact('Project info', () => Object.assign(pt.metadata, { project_notes: 'Synthetic job.' }));
  door('a sheet renamed, and Project Info', idxT('X2.6') >= 0 && pt.metadata.project_notes === 'Synthetic job.');
  eq('the doors driven', doors.length, 21);
  eq('after every door, the three takeoff keys are as the desktop wrote them', TL_KEYS.map(k => JSON.stringify(pt.metadata[k])),
    keys0);
  eq('...and Deck still holds its 11 items, less the one that went with X4.0 (Rail) and the Beam shape there',
    deckItems().length, deck0 - 2);

  // saved by the real writer, twice: the same bytes (the stamp is to the minute -- a minute turning between
  // the two saves is the clock's, not the writer's, and they are made again)
  const saveT = async () => new Uint8Array(await (await writeProject({ metadata: pt.buildSaveMetadata(),
    pageSources: st.saveSources(), revisionSources: st.saveRevisionSources() })).arrayBuffer());
  let sa = null;
  let sb = null;
  for (let tries = 0; tries < 3; tries += 1) {
    const m0 = new Date().getMinutes();
    sa = await saveT();
    sb = await saveT();
    if (new Date().getMinutes() === m0) break;
  }
  ok('saving the same project twice gives the same bytes', sa.length === sb.length && sa.every((x, i) => x === sb[i]),
    `${sa.length} vs ${sb.length} bytes`);
  const savedTwo = path.join(dir, 'two-web.takeoff');
  await writeFile(savedTwo, sa);
  // this app's own reading of what it saved
  const fs2 = await openProject(new Blob([sa]));
  const ps2 = new Project();
  const rawItems = structuredClone(fs2.measurements);
  ps2.loadFrom({ metadata: fs2.metadata, annotations: fs2.annotations, measurements: fs2.measurements,
    pageCount: fs2.pageCount, revisionCounts: fs2.revisions.map(s => s.length) });
  // [sheet, type, name, tag, child, the Group it is filed in] -- the tag and
  // the Group as the store holds them (null when the key is absent), the
  // desktop driver's item_rows()
  const rowsOf = (proj, store) => {
    const labOf = k => (Number(k) === STANDALONE_PAGE ? 'standalone' : proj.pageLabel(Number(k)));
    return Object.keys(store).sort((a, b) => Number(a) - Number(b)).flatMap(k => (store[k] || []).map(m =>
      [labOf(k), m.type, m.name || m.text || m.label || '', TAGK in m ? m[TAGK] : null, !!m.group_child,
        m.in_group === undefined ? null : m.in_group]));
  };
  const webItems = rowsOf(ps2, rawItems);
  const w7 = webSummary(ps2);
  const d7 = await desktop('check-two', savedTwo);
  const two = d7.two || {};
  eq('the desktop reads the takeoffs as the desktop wrote them: the registry, the takeoff it was left in, Main\'s name',
    [two.lists, two.active, two.main], [t1.lists, t1.active, t1.main]);
  eq('...and opens it in Deck, Main called House', [two.registry, two.in, two.mainName], [t1.lists, deck, 'House']);
  eq('every item in the takeoff and the Group this app saved it in, the promoted heirs in their masters\' '
    + '(the desktop\'s reading)', two.items, webItems);
  ok('opening it put NOTHING right: not marked unsaved, each open-time check said nothing',
    two.unsaved === false && Array.isArray(two.heard) && two.heard.some(([n]) => n === '_heal_takeoff_lists')
    && two.heard.some(([n]) => n === '_heal_item_groups') && two.heard.every(([, t]) => t === ''), JSON.stringify(two.heard));
  eq('...no heal words, and nothing left for the heal to do', [two.healWords, two.healAgain, d7.asked], [[], '', []]);
  for (const k of ['labels', 'book', 'counted', 'sums', 'groups']) eq(`reopened on the desktop: ${k}`, d7[k], w7[k]);
  const deckTotals = rows => rows.filter(r => ['Deck boards', 'Beam'].includes(r[1]));
  ok('...Deck\'s stored totals are the ones this app saved: no total re-added on opening',
    deckTotals(w7.groups).length === 2 && JSON.stringify(deckTotals(d7.groups)) === JSON.stringify(deckTotals(w7.groups)),
    JSON.stringify([deckTotals(d7.groups), deckTotals(w7.groups)]));

  // ...and the probe hears a heal when there is one: the same save with one
  // of Deck boards' runs hand-split into House (the desktop puts it back, and says so)
  const fsx = await openProject(new Blob([sa]));
  const split = Object.values(fsx.measurements).flat().find(m => m.name === 'Deck boards' && m.group_child);
  delete split[TAGK];
  const px = new Project();
  px.loadFrom({ metadata: fsx.metadata, annotations: fsx.annotations, measurements: fsx.measurements,
    pageCount: fsx.pageCount, revisionCounts: fsx.revisions.map(s => s.length) });
  const stx = new PageStore();
  stx.setFromProject(fsx);
  const splitPath = path.join(dir, 'two-split.takeoff');
  await writeFile(splitPath, new Uint8Array(await (await writeProject({ metadata: px.buildSaveMetadata(),
    pageSources: stx.saveSources(), revisionSources: stx.saveRevisionSources() })).arrayBuffer()));
  const dx = await desktop('check-two', splitPath);
  ok('a hand-split item: the desktop\'s heal is heard (marked unsaved, its words said) -- the check above can hear one',
    dx.two && dx.two.unsaved === true && dx.two.heard.some(([n, t]) => n === '_heal_item_groups' && t),
    JSON.stringify(dx.two && dx.two.heard));

  // ── 7b. a run filed in a Group its item is not in: the heir takes the item's filing, none included ──
  // 3.07's put-back of a sheet kept aside (and 3.08's own, before its round 3
  // fixes) brought a run back filed in a Group he had taken the item out of;
  // deleting the item's main shape then handed the item that Group -- for a
  // House item, a Group of ANOTHER takeoff. Desktop 3.08 pops the heir's
  // in_group when the doomed main shape has none (_promote_child, R3RF-2),
  // and so does this app (project.js promoteChild). The answer is the
  // DESKTOP's own Delete Page of the same sheets of the same job: item for
  // item, tag and Group, and every total; then this app's save of it
  // reopens on the desktop as it was made, saying nothing.
  console.log('\n-- 7b. a run filed in a Group its item is not in: both programs delete its main shape\'s sheet --');
  const idxOf = (proj, l) => Array.from({ length: proj.pageCount }, (_, i) => proj.pageLabel(i)).indexOf(l);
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
  const [p0, s0] = loadT(await openProject(new Blob([await readFile(madeTwo)])));
  const shape0 = (name, l, child) => (p0.measurements[idxOf(p0, l)] || []).find(m => m.name === name
    && !!m.group_child === child);
  const stairs0 = [...p0.allItems()].map(([, m]) => m).find(m => m.type === 'group' && m.name === 'Stairs');
  const staleRuns = [shape0('Fence', 'X3.0', true), shape0('Beam', 'X3.0', true)];
  const staleMains = [shape0('Fence', 'X2.0', false), shape0('Beam', 'X4.0', false)];
  ok('the job: Deck\'s Group Stairs; House\'s Fence (X2.0 + X3.0) and Deck\'s Beam (X4.0 + X3.0), in no Group',
    !!stairs0 && takeoffListOf(stairs0) === deck && staleRuns.every(Boolean)
    && staleMains.every(m => m && !('in_group' in m)) && takeoffListOf(staleMains[0]) === ''
    && takeoffListOf(staleMains[1]) === deck,
    JSON.stringify([stairs0, ...staleRuns, ...staleMains].map(m => m && [m.name, takeoffListOf(m), m.in_group])));
  // ...their X3.0 runs left filed in Stairs, as that put-back leaves them
  for (const r of staleRuns) if (r) r.in_group = stairs0.group_item_id;
  const stalePath = path.join(dir, 'two-stale.takeoff');
  await writeFile(stalePath, await saveOf(p0, s0));
  const dd = await desktop('delete-pages', stalePath, 'X2.0', 'X4.0');
  ok('the desktop opened it asking nothing, and asked its Delete Page question for each sheet',
    dd.openAsked.length === 0 && dd.asked.filter(([t]) => t === 'Delete Page').length === 2, JSON.stringify(dd.asked));
  // this app: the same sheets, by its own Delete Sheet (main.js deleteCurrentPage)
  const [p7, s7] = loadT(await openProject(new Blob([await readFile(stalePath)])));
  said.length = 0;
  for (const l of ['X2.0', 'X4.0']) await mainRunOn(p7, s7, 'deleteCurrentPage', idxOf(p7, l), '');
  ok('this app deleted X2.0 and X4.0 (each asked, as the desktop asks)',
    p7.pageCount === 2 && idxOf(p7, 'X2.0') < 0 && idxOf(p7, 'X4.0') < 0
    && said.filter(([k]) => k === 'asked').length === 2, JSON.stringify([p7.pageCount, said]));
  const heirs7 = ['Fence', 'Beam'].map(n => (p7.measurements[idxOf(p7, 'X3.0')] || []).find(m => m.name === n));
  eq('the two heirs on X3.0: main shapes now, in their item\'s takeoff, in NO Group (the stale filing popped)',
    heirs7.map(m => m && [!!m.group_child, takeoffListOf(m), m.in_group === undefined ? null : m.in_group]),
    [[false, '', null], [false, deck, null]]);
  eq('...item for item what the DESKTOP\'s own Delete Page leaves: every sheet, tag and Group',
    rowsOf(p7, p7.measurements), dd.items);
  const w7b = webSummary(p7);
  for (const k of ['labels', 'counted', 'sums', 'groups']) eq(`...and its ${k}`, w7b[k], dd[k]);
  // ...saved twice (the same bytes), and the desktop reopens it as it was made, in silence
  let sc = null;
  let sd = null;
  for (let tries = 0; tries < 3; tries += 1) {
    const m0 = new Date().getMinutes();
    sc = await saveOf(p7, s7);
    sd = await saveOf(p7, s7);
    if (new Date().getMinutes() === m0) break;
  }
  ok('saving it twice gives the same bytes', sc.length === sd.length && sc.every((x, i) => x === sd[i]),
    `${sc.length} vs ${sd.length} bytes`);
  const saved7b = path.join(dir, 'two-stale-web.takeoff');
  await writeFile(saved7b, sc);
  const f7b = await openProject(new Blob([sc]));
  const [p7b] = loadT(await openProject(new Blob([sc])));
  const d7b = await desktop('check-two', saved7b);
  const two7b = d7b.two || {};
  eq('the desktop reopens it: the registry, the takeoff it was left in, Main\'s name as made',
    [two7b.lists, two7b.active, two7b.main, two7b.in, two7b.mainName], [t1.lists, t1.active, t1.main, deck, 'House']);
  eq('...every item in the takeoff and Group this app saved', two7b.items, rowsOf(p7b, structuredClone(f7b.measurements)));
  ok('...and put nothing right and said nothing', two7b.unsaved === false && Array.isArray(two7b.heard)
    && two7b.heard.every(([, t]) => t === '') && JSON.stringify([two7b.healWords, two7b.healAgain, d7b.asked])
    === JSON.stringify([[], '', []]), JSON.stringify([two7b.heard, two7b.healWords, d7b.asked]));
  for (const k of ['labels', 'counted', 'sums', 'groups']) eq(`...reopened: ${k}`, d7b[k], webSummary(p7b)[k]);

  // ═══ 8. the floor rounds: every new key through a web open, edit and save ═══
  // The DESKTOP makes three framed floors with every key its floor rounds
  // write (rooms, pieces and notes with and without a room, an extra, a line
  // left out, counted nails, an applied floor, on a calibrated sheet whose
  // scale LABEL is not its stamp). THIS APP opens and saves it untouched:
  // the desktop reopens it equal, in silence, twice the same bytes. Then
  // THIS APP edits it -- the Materials manager on the floor with the extra
  // (a quantity typed over the extra's line, a price on a counted nail line,
  // an engine line removed) and on the applied floor (a frozen line renamed,
  // one removed), and the floor's MAIN shape deleted -- and the DESKTOP does
  // the same edits with its own doors on the same file: both saves reopen on
  // the desktop as the same job, by its own readers.
  console.log('\n-- 8. the floor rounds: rooms, pieces, notes, extras, left out, applied, counted nails --');
  {
    const made = path.join(dir, 'floor.takeoff');
    await desktop('make-floor', made);
    const c0 = await desktop('check-floor', made);
    const reads0 = c0.reads || {};
    ok('the desktop made it: a floor of three rooms with an extra, a line left out and counted nails; an applied floor',
      reads0['Floor R'] && reads0['Floor R'].adds.length === 1 && reads0['Floor R'].excluded.length === 1
      && reads0['Floor R'].counted > 0 && reads0['Floor A'] && reads0['Floor A'].applied
      && reads0['Floor A'].marks > 0, JSON.stringify(reads0));
    const quiet = c => c.unsaved === false && (c.heard || []).every(([, t]) => t === '') && !(c.asked || []).length;
    ok('...and opening it puts nothing right and says nothing', quiet(c0), JSON.stringify([c0.heard, c0.asked]));
    const fileBytes = await readFile(made);
    const f0 = await openProject(new Blob([fileBytes]));
    const keysIn = (rows, k) => rows.filter(([, m]) => k in m).length;
    ok('...every key is in the file: framing_excluded, framing_line_adds, framing_applied, floor_room, '
      + 'box_of, framing_add, an int mark, the pieces\' and notes\' rooms, every shape\'s ppf',
      keysIn(c0.rows, 'framing_excluded') && keysIn(c0.rows, 'framing_line_adds') && keysIn(c0.rows, 'framing_applied')
      && keysIn(c0.rows, 'floor_room') && c0.rows.every(([, m]) => Number(m.ppf) > 0)
      && JSON.stringify(c0.rows).includes('"box_of"') && JSON.stringify(c0.rows).includes('"framing_add"')
      && JSON.stringify(c0.rows).includes('"_picture_notes"') && JSON.stringify(c0.rows).includes('"framing_applied":0'));

    // (a) opened and saved, nothing changed
    const [pa, sa] = loadT(f0);
    const b1 = await saveOf(pa, sa);
    const b1b = await saveOf(pa, sa);
    ok('this app saves it twice: the same bytes', b1.length === b1b.length && b1.every((x, i) => x === b1b[i]));
    const p1 = path.join(dir, 'floor-web.takeoff');
    await writeFile(p1, b1);
    const c1 = await desktop('check-floor', p1);
    ok('the desktop reopens this app\'s save in silence', quiet(c1), JSON.stringify([c1.heard, c1.asked]));
    // (the one key this app adds: `visible: true` where a desktop item has
    // none -- spec G10, read the same by both programs)
    const seen = rows => rows.map(([l, m]) => [l, Object.fromEntries(Object.entries(m)
      .filter(([k, v]) => !(k === 'visible' && v === true)))]);
    ok('...where it adds anything, it is only `visible: true`', c1.rows.every(([, m], i) =>
      Object.keys(m).filter(k => !(k in c0.rows[i][1])).every(k => k === 'visible' && m[k] === true)));
    eq('...every item whole, key for key: rooms, pieces, notes, extras, left out, applied, counted, ppf',
      seen(c1.rows), seen(c0.rows));
    eq('...and its readers read the same: extras, left out, applied, int marks, counted, each shape\'s scale',
      c1.reads, c0.reads);

    // (b) edited here, and the same edits by the desktop's own doors
    const [pe, se] = loadT(await openProject(new Blob([fileBytes])));
    const main = name => [...pe.allItems()].map(([, m]) => m).find(m => m.name === name && !m.group_child);
    const formOf = (ex, changes) => ({   // what assemblies.js editLine closes with
      name: String(ex.name || '').trim(), purpose: String(ex.purpose || '').trim(),
      qty: Number(ex.qty ?? ex.qty_per ?? 1) || 0,
      qty_mode: ex.qty_mode ?? (('qty_per' in ex && !('qty_mode' in ex)) ? 'per_unit' : 'total'),
      unit: String(ex.unit || 'each').trim() || 'each', unit_cost: Number(ex.unit_cost ?? 0) || 0,
      cost_type: ex.cost_type || 'material', floor_level: String(ex.floor_level || '').trim(),
      category: String(ex.category || '').trim(), sub_category: String(ex.sub_category || '').trim(),
      notes: ex.notes || '', ...changes });
    const edits = [];
    const manage = (item, plan) => {
      let lines = (item.associated_items || []).map(l => ({ ...l }));
      const suppressed = Array.isArray(item.framing_suppressed) ? [...item.framing_suppressed] : [];
      const desk = [];
      for (const [pick, change] of plan) {
        const i = lines.findIndex(pick);
        if (i < 0) { ok('a line to edit is there', false, String(pick)); continue; }
        const l = lines[i];
        const ref = { key: FLL.lineKey(l), mark: Number.isInteger(l.framing_applied) ? l.framing_applied : null };
        if (change) {
          const form = formOf(l, change);
          lines[i] = mergeEdit(l, form);
          desk.push({ do: 'edit', ...ref, form });
        } else {
          noteRemoved(suppressed, lines.splice(i, 1)[0]);
          desk.push({ do: 'delete', ...ref });
        }
      }
      pe.setMaterials(item._uid, materialsResult(item, lines, suppressed));
      edits.push({ op: 'materials', item: item.name, lines: desk });
    };
    const fR = main('Floor R');
    const xLine = (fR.associated_items || []).find(l => l.framing_add);
    manage(fR, [
      [l => l === xLine || (l.framing_add && l.name === xLine.name), { qty: Number(xLine.qty) + 5 }],
      [l => FLL.countedBoxOf(l) > 0, { unit_cost: 0.02 }],
      [l => l.framing_gen && /^subfloor/i.test(String(l.purpose || '')) && !FLL.countedBoxOf(l), null],
    ]);
    const fA = main('Floor A');
    manage(fA, [
      [l => l.framing_applied === 0, { name: 'Joists (his own name)' }],
      [l => l.framing_applied === 1, null],
    ]);
    const onX1 = pe.measurements[idxOf(pe, 'X1.0')] || [];
    pe.dropShapes([onX1.find(m => m.name === 'Floor R' && !m.group_child)._uid]);
    edits.push({ op: 'delete-shape', item: 'Floor R', sheet: 'X1.0' });
    const heirR = main('Floor R');
    ok('this app: the extra went with the typed quantity, the removal is remembered, the frozen line kept its mark',
      heirR && !('framing_line_adds' in heirR) && (heirR.framing_suppressed || []).length === 1
      && (main('Floor A').associated_items || []).some(l => l.name === 'Joists (his own name)' && l.framing_applied === 0),
      JSON.stringify([heirR && heirR.framing_line_adds, heirR && heirR.framing_suppressed]));
    ok('...and the deleted room\'s own piece and note were named after it before it went',
      heirR && heirR.framing.params._floor_edits.find(e => e.id === 'run1').room
      && heirR.framing.params._picture_notes.find(n => n.id === 'n1').room
      === heirR.framing.params._floor_edits.find(e => e.id === 'run1').room,
      JSON.stringify(heirR && heirR.framing.params._floor_edits));
    const b2 = await saveOf(pe, se);
    const b2b = await saveOf(pe, se);
    ok('this app saves the edited job twice: the same bytes', b2.length === b2b.length && b2.every((x, i) => x === b2b[i]));
    const p2 = path.join(dir, 'floor-web-edited.takeoff');
    await writeFile(p2, b2);
    const editsPath = path.join(dir, 'floor-edits.json');
    await writeFile(editsPath, JSON.stringify(edits));
    const p3 = path.join(dir, 'floor-desk-edited.takeoff');
    await desktop('edit-floor', made, editsPath, p3);
    const c2 = await desktop('check-floor', p2);
    const c3 = await desktop('check-floor', p3);
    // Since desktop round 9 an open that works a floor's list out otherwise
    // says so: this app's save must open with the words the desktop's own
    // edits open with, not more.
    const o8 = sameOpen(c2, c3, ['Floor R']);
    ok('the desktop reopens this app\'s edited save as it reopens its own edits; it may name only Floor R more, '
      + 'whose shape this app deleted', o8.ok, o8.detail);
    // a room named when its shape went is random on both sides
    const known = new Set(JSON.stringify(c0.rows).match(/"r[0-9a-z]{8}"/g) || []);
    const masked = rows => JSON.parse(JSON.stringify(rows, (k, v) => ((k === 'room' || k === 'floor_room')
      && typeof v === 'string' && /^r[0-9a-f]{8}$/.test(v) && !known.has(`"${v}"`) ? 'NEW' : v)));
    eq('...every item as the desktop\'s own edits leave it: the lines, the decisions beside them, the rooms',
      seen(masked(c2.rows)), seen(masked(c3.rows)));
    eq('...and its readers read the same of both', c2.reads, c3.reads);
    ok('...the applied floor says what was changed and removed, as after its own edit',
      c2.reads['Floor A'] && c2.reads['Floor A'].changes && c2.reads['Floor A'].changes[0].length === 1
      && c2.reads['Floor A'].changes[1].length === 1 && c2.reads['Floor A'].marksInt,
      JSON.stringify(c2.reads['Floor A']));
  }
  // ═══ 9. a new sheet scale: every item keeps its own (his rule, 2026-11-30) ═══
  // THIS APP opens the desktop's floor job and sets X1.0 to 1/8" (18.75 px/ft;
  // the sheet was calibrated at 10.37). Floor R's main shape and the applied
  // Floor A are on it: neither changes. A new line drawn there is measured at
  // the new scale. Saved twice; the DESKTOP opens it in silence, holds every
  // old item exactly as it made it, reads each old shape at its own 10.37
  // (_framing_ppf), the new line at 18.75 (recovered from its points and
  // value, as for any line a web save carries), and its own vertex grab
  // moves no shape. One Undo of each step here gives the untouched save.
  console.log('\n-- 9. a new sheet scale: every item keeps its own, and the desktop reads it so --');
  {
    const made = path.join(dir, 'floor.takeoff');
    const c0 = await desktop('check-keep-scale', made);
    ok('the baseline: the desktop\'s own vertex grab moves none of its own shapes',
      c0.remeasure.shapes > 0 && c0.remeasure.moved === 0, JSON.stringify(c0.remeasure));
    const [pk, sk] = loadT(await openProject(new Blob([await readFile(made)])));
    // what the untouched save holds; project_modified is the minute it is
    // saved, so it is left out of the comparison
    const held = () => { const m = pk.buildSaveMetadata(); delete m.project_modified; return JSON.stringify(m); };
    const meta0 = held();
    const x1 = idxOf(pk, 'X1.0');
    const NEW = 18.75;                                   // 1/8" at 150 dpi
    const look = () => JSON.stringify(Object.entries(pk.measurements)
      .map(([pg, l]) => [pg, l.map(m => [m.name, m.value, m.perimeter ?? null, m.ppf, m.scale ?? null, m.scale_label])]));
    const before = look();
    const cc = pk.changeCount;
    pk.setPageScale(x1, NEW);
    eq('this app: X1.0 is at 1/8" for new measurements', pk.pagePpf(x1), NEW);
    eq('...every item keeps its value, perimeter, ppf and scale, on every sheet', look(), before);
    eq('...in one undo step, marked unsaved', [pk.changeCount - cc, pk.undoLabel, pk.dirty], [1, 'Set sheet scale', true]);
    const line = pk.addItem(x1, { type: 'distance', name: 'New line', label: 'New line', value: 0,
      points: [[100, 600], [100 + NEW * 12, 600]], color: [0, 0.8, 0.2, 1] }, { label: 'Distance' });
    recompute(line);
    eq('a line drawn after it is measured at the new scale', [line.ppf, line.value], [NEW, 12]);
    const bk = await saveOf(pk, sk);
    const bk2 = await saveOf(pk, sk);
    ok('this app saves it twice: the same bytes', bk.length === bk2.length && bk.every((x, i) => x === bk2[i]));
    const pK = path.join(dir, 'floor-new-scale.takeoff');
    await writeFile(pK, bk);
    const c1 = await desktop('check-keep-scale', pK);
    const quiet = c => c.unsaved === false && (c.heard || []).every(([, t]) => t === '') && !(c.asked || []).length;
    ok('the desktop reopens it in silence', quiet(c1), JSON.stringify([c1.heard, c1.asked]));
    const seen = rows => rows.map(([l, m]) => [l, Object.fromEntries(Object.entries(m)
      .filter(([k, v]) => !(k === 'visible' && v === true)))]);
    const old = rows => rows.filter(([, m]) => m.name !== 'New line');
    eq('...every old item exactly as the desktop made it: values, perimeters, stamps, scale words',
      seen(old(c1.rows)), seen(c0.rows));
    eq('...its readers read the same of every framed item, each shape at its own 10.37', c1.reads, c0.reads);
    const newRow = (c1.rows.find(([, m]) => m.name === 'New line') || [])[1] || {};
    const newPpf = (c1.ppfs.find(([, n]) => n === 'New line') || [])[2];
    ok('...the new line: 12 ft, read at 18.75 px/ft', newRow.value === 12 && Math.abs(newPpf - NEW) < 1e-6,
      JSON.stringify([newRow, newPpf]));
    eq('...the old shapes read at the scale they were drawn at', c1.ppfs.filter(r => r[1] !== 'New line'), c0.ppfs);
    eq('...and every shape re-measured through the desktop\'s own vertex grab: none moves',
      [c1.remeasure.shapes, c1.remeasure.moved, c1.remeasure.units], [c0.remeasure.shapes + 1, 0, 0]);
    pk.undo();
    pk.undo();
    eq('...two Undos here (the line, the scale): the untouched save again', held(), meta0);
    eq('...and the sheet is at its own scale again', pk.pagePpf(x1), 10.37);
  }
  // ═══ 10. one hanger line for two purposes (desktop round 9: framing_parts) ═══
  // The DESKTOP makes two-room floors with a crawl hatch and a typed opening,
  // whose ONE hanger line serves the hatch and the tail joists (it carries
  // framing_parts: the hangers of each purpose): nothing decided (H, Q), the
  // tails left out alone (T: the hatch's line alone), an extra on the tails
  // alone (X: two lines), the combined row left out (E: both purposes
  // stored). This app has no framing engine and cannot split a line, so it
  // must show the lines as the desktop left them, carry framing_parts through
  // a save exactly, and write, for what it CAN do to such a row (Remove it,
  // type a quantity over it), exactly what the desktop's own Materials
  // manager writes for the same row. The desktop then reopens both saves and
  // works every floor out again with its engine: the same lines, the same
  // totals, the same words.
  console.log('\n-- 10. one hanger line for the crawl hatch and the tail joists (framing_parts) --');
  {
    const made = path.join(dir, 'parts.takeoff');
    const m0 = await desktop('make-parts', made);
    const [hatchRole, tailRole] = m0.roles;
    const c0 = await desktop('check-parts', made);
    const quiet = c => c.unsaved === false && (c.heard || []).every(([, t]) => t === '') && !(c.asked || []).length
      && !(c.relisted || []).length;
    ok('the desktop made it, and reopens its own save in silence', quiet(c0), JSON.stringify([c0.heard, c0.relisted]));
    const deskItem = (c, name) => (c.rows.find(([, m]) => m.name === name && !m.group_child) || [])[1] || {};
    const hangers = m => (m.associated_items || []).filter(l => /LUS210 hanger/.test(String(l.name)))
      .map(l => [l.purpose, l.qty, l.framing_parts || null]);
    const HATCH = 'Crawl access hatch — headers and the cut joist';
    const TAIL = 'Tail joists at openings';
    eq('...Floor H: one hanger line for both, 4 + 6', hangers(deskItem(c0, 'Floor H')),
      [[`${HATCH}; ${TAIL}`, 10, [[HATCH, 4], [TAIL, 6]]]]);
    eq('...Floor T (tails left out alone): the hatch\'s line alone', hangers(deskItem(c0, 'Floor T')), [[HATCH, 4, null]]);
    eq('...Floor X (an extra on the tails alone): two lines', hangers(deskItem(c0, 'Floor X')),
      [[HATCH, 4, null], [TAIL, 8, null]]);
    eq('...Floor E (the combined row left out): no hanger line, both purposes stored',
      [hangers(deskItem(c0, 'Floor E')), deskItem(c0, 'Floor E').framing_excluded], [[], [hatchRole, tailRole]]);

    // (a) this app opens it: the lines it shows and reports are the desktop's
    const bytes0 = await readFile(made);
    const [pa, sa] = loadT(await openProject(new Blob([bytes0])));
    const webItem = (p, name) => [...p.allItems()].map(([, m]) => m).find(m => m.name === name && !m.group_child);
    for (const n of ['Floor H', 'Floor Q', 'Floor T', 'Floor X', 'Floor E']) {
      eq(`this app lists ${n}'s lines as the desktop does`, (webItem(pa, n).associated_items || [])
        .map(l => [l.name, l.purpose, l.qty]), (deskItem(c0, n).associated_items || []).map(l => [l.name, l.purpose, l.qty]));
    }
    eq('...and its report rows are the desktop\'s', webSummary(pa).estimate, c0.estimate);
    eq('...what the desktop left out is said in its words: both purposes of Floor E\'s one line',
      framingNotes(webItem(pa, 'Floor E')).filter(t => /Do not include/.test(t)),
      // (saved here with no round-10 mark, as this fixture's maker writes it:
      // said as a list from before 3.09)
      [`Left out in the desktop's framing window (Do not include): ${FLL.roleWords(hatchRole)}, `
        + `${FLL.roleWords(tailRole)}. Saved by a desktop build before 3.09: where one of those lines also `
        + 'bought something else, the desktop works out on opening whether all of it was left out. '
        + 'They are in no report.']);
    const webIds = p => Object.fromEntries(Object.keys(c0.ids).map(n => [n, (webItem(p, n).associated_items || [])
      .filter(l => l.framing_gen).map(l => [FLL.lineKey(l), FLL.lineRole(l)])]));
    eq('...every engine line\'s key and role, the combined one too, are framing.py\'s', webIds(pa), c0.ids);
    const b1 = await saveOf(pa, sa);
    const b1b = await saveOf(pa, sa);
    ok('this app saves it twice: the same bytes', b1.length === b1b.length && b1.every((x, i) => x === b1b[i]));
    const p1 = path.join(dir, 'parts-web.takeoff');
    await writeFile(p1, b1);
    const c1 = await desktop('check-parts', p1);
    ok('the desktop reopens this app\'s save in silence, nothing worked out otherwise', quiet(c1),
      JSON.stringify([c1.heard, c1.relisted]));
    const seen = rows => rows.map(([l, m]) => [l, Object.fromEntries(Object.entries(m)
      .filter(([k, v]) => !(k === 'visible' && v === true)))]);
    eq('...every item whole, framing_parts and every decision exactly as the desktop wrote them (4.0 stays 4.0)',
      seen(c1.rows), seen(c0.rows));
    eq('...the same totals', c1.estimate, c0.estimate);
    eq('...and its readers read the same', c1.reads, c0.reads);

    // (b) edited here, and the same edits by the desktop's own doors (its
    // Materials manager, Delete on the canvas)
    const [pe, se] = loadT(await openProject(new Blob([bytes0])));
    const formOf = (ex, changes) => ({
      name: String(ex.name || '').trim(), purpose: String(ex.purpose || '').trim(),
      qty: Number(ex.qty ?? ex.qty_per ?? 1) || 0,
      qty_mode: ex.qty_mode ?? (('qty_per' in ex && !('qty_mode' in ex)) ? 'per_unit' : 'total'),
      unit: String(ex.unit || 'each').trim() || 'each', unit_cost: Number(ex.unit_cost ?? 0) || 0,
      cost_type: ex.cost_type || 'material', floor_level: String(ex.floor_level || '').trim(),
      category: String(ex.category || '').trim(), sub_category: String(ex.sub_category || '').trim(),
      notes: ex.notes || '', ...changes });
    const edits = [];
    const manage = (item, plan) => {
      const lines = (item.associated_items || []).map(l => ({ ...l }));
      const suppressed = Array.isArray(item.framing_suppressed) ? [...item.framing_suppressed] : [];
      const desk = [];
      for (const [pick, change] of plan) {
        const i = lines.findIndex(pick);
        if (i < 0) { ok(`a line to edit is on ${item.name}`, false, String(pick)); continue; }
        const l = lines[i];
        const ref = { key: FLL.lineKey(l), mark: null };
        if (change) {
          const form = formOf(l, change);
          lines[i] = mergeEdit(l, form);
          desk.push({ do: 'edit', ...ref, form });
        } else {
          noteRemoved(suppressed, lines.splice(i, 1)[0]);
          desk.push({ do: 'delete', ...ref });
        }
      }
      pe.setMaterials(item._uid, materialsResult(item, lines, suppressed));
      edits.push({ op: 'materials', item: item.name, lines: desk });
    };
    const both = l => Array.isArray(l.framing_parts);
    manage(webItem(pe, 'Floor H'), [[both, null]]);
    manage(webItem(pe, 'Floor Q'), [[both, { qty: 13 }]]);
    manage(webItem(pe, 'Floor X'), [[l => l.framing_add && l.purpose === TAIL, { qty: 9 }]]);
    // ...and Floor Q's MAIN shape deleted: its heir on X2.0 takes the lines over
    const qMain = (pe.measurements[idxOf(pe, 'X1.0')] || []).find(m => m.name === 'Floor Q' && !m.group_child);
    pe.dropShapes([qMain._uid]);
    edits.push({ op: 'delete-shape', item: 'Floor Q', sheet: 'X1.0' });
    const hW = webItem(pe, 'Floor H');
    const qW = webItem(pe, 'Floor Q');
    const xW = webItem(pe, 'Floor X');
    const qLine = qW.associated_items.find(both);
    ok('this app: the combined line removed is remembered by its one key; typed over, it keeps its parts; '
      + 'the tails\' extra went with the number typed over it; Floor Q\'s heir on X2.0 carries all of it',
      JSON.stringify(hW.framing_suppressed) === JSON.stringify([FLL.lineKey(
        webItem(pa, 'Floor H').associated_items.find(both))])
      && qLine && qLine.qty_override === 13 && (pe.measurements[idxOf(pe, 'X2.0')] || []).includes(qW)&& JSON.stringify(qLine.framing_parts) === JSON.stringify([[HATCH, 4], [TAIL, 6]])
      && !('framing_line_adds' in xW) && !(xW.associated_items.some(l => l.framing_add)),
      JSON.stringify([hW.framing_suppressed, qLine, xW.framing_line_adds]));
    const b2 = await saveOf(pe, se);
    const b2b = await saveOf(pe, se);
    ok('this app saves the edited job twice: the same bytes', b2.length === b2b.length && b2.every((x, i) => x === b2b[i]));
    const p2 = path.join(dir, 'parts-web-edited.takeoff');
    await writeFile(p2, b2);
    const editsPath = path.join(dir, 'parts-edits.json');
    await writeFile(editsPath, JSON.stringify(edits));
    const p3 = path.join(dir, 'parts-desk-edited.takeoff');
    await desktop('edit-floor', made, editsPath, p3);
    const c2 = await desktop('check-parts', p2);
    const c3 = await desktop('check-parts', p3);
    const o10 = sameOpen(c2, c3, ['Floor Q']);
    ok('the desktop reopens this app\'s edited save as it reopens its own edits; it may name only Floor Q more, '
      + 'whose shape this app deleted', o10.ok, o10.detail);
    eq('...every item as the desktop\'s own edits leave it, after its engine works each floor out again',
      seen(c2.rows), seen(c3.rows));
    eq('...the same totals', c2.estimate, c3.estimate);
    eq('...and its readers read the same of both', c2.reads, c3.reads);
    eq('...Floor H: the combined line stays removed', hangers(deskItem(c2, 'Floor H')), []);
    eq('...the floors this app did not touch are as the desktop made them',
      seen(c2.rows.filter(([, m]) => ['Floor T', 'Floor E'].includes(m.name))),
      seen(c0.rows.filter(([, m]) => ['Floor T', 'Floor E'].includes(m.name))));
    // The desktop's own rule, followed and not judged here: a number typed
    // over the tails' line drops the extra that split it off, so its engine
    // puts the two purposes back on one line when it opens the job (the
    // typed number was the split line's) and says the list changed. Both
    // doors lead there.
    eq('...Floor X: both reopen as one line again, and say so', [hangers(deskItem(c2, 'Floor X')).map(([pu, q]) => [pu, q]),
      c2.relisted.includes('Floor X')], [[[`${HATCH}; ${TAIL}`, 10]], true]);

    // (c) a Remove or a typed number on the HATCH-ALONE line (the line the
    // desktop splits off when the tails are decided about), and on the
    // combined line, then a later framing-window decision that joins or
    // splits the purposes again. The desktop keys the combined line by the
    // hatch's purpose (framing.split_line_parts), so such a Remove or number
    // follows the line across the join: that is the desktop's design (open
    // there, not this app's to decide). What this app owes is to write what
    // the desktop's own Materials manager writes, so that whatever the
    // desktop's engine does with the decision afterwards, it does the same
    // with this app's save.
    {
      const [pc, sc] = loadT(await openProject(new Blob([bytes0])));
      const editsC = [];
      const manageC = (item, pick, change) => {
        const lines = (item.associated_items || []).map(l => ({ ...l }));
        const suppressed = Array.isArray(item.framing_suppressed) ? [...item.framing_suppressed] : [];
        const i = lines.findIndex(pick);
        if (i < 0) { ok(`a line to edit is on ${item.name}`, false); return; }
        const ref = { key: FLL.lineKey(lines[i]), mark: null };
        if (change) {
          const form = formOf(lines[i], change);
          lines[i] = mergeEdit(lines[i], form);
          editsC.push({ op: 'materials', item: item.name, lines: [{ do: 'edit', ...ref, form }] });
        } else {
          noteRemoved(suppressed, lines.splice(i, 1)[0]);
          editsC.push({ op: 'materials', item: item.name, lines: [{ do: 'delete', ...ref }] });
        }
        pc.setMaterials(item._uid, materialsResult(item, lines, suppressed));
      };
      manageC(webItem(pc, 'Floor T'), l => l.purpose === HATCH, null);       // Remove the hatch-alone line
      manageC(webItem(pc, 'Floor X'), l => l.purpose === HATCH, { qty: 7 }); // 7 over the hatch-alone line
      manageC(webItem(pc, 'Floor Q'), both, { qty: 13 });                     // 13 over the combined line
      const p4 = path.join(dir, 'parts-web-hatch.takeoff');
      await writeFile(p4, await saveOf(pc, sc));
      const editsC_ = path.join(dir, 'parts-edits-hatch.json');
      await writeFile(editsC_, JSON.stringify(editsC));
      const p5 = path.join(dir, 'parts-desk-hatch.takeoff');
      await desktop('edit-floor', made, editsC_, p5);
      const planC = path.join(dir, 'parts-plan.json');
      await writeFile(planC, JSON.stringify([
        { item: 'Floor T', set: { excluded: [] } },          // Include again the tails
        { item: 'Floor X', set: { adds: {} } },              // the extra on the tails taken off
        { item: 'Floor Q', set: { excluded: [tailRole] } },  // Do not include the tails
      ]));
      const d4 = await desktop('decide-parts', p4, planC);
      const d5 = await desktop('decide-parts', p5, planC);
      const noFile = s => String(s || '').split('   ·   ').filter(x => !/outside your project library/.test(x));
      ok('the desktop took a decision on each of the three floors (and saw the hatch-alone lines)',
        ['open', 'window', 'after'].every(k => Object.keys(d4[k] || {}).length === 3)
        && (d4.open['Floor X'] || []).some(r => r[0] === HATCH && r[1] === 7), JSON.stringify(d4.open));
      for (const k of ['open', 'window', 'after', 'excluded']) {
        eq(`a framing-window decision after this app's edits of the hatch-alone and combined lines: the desktop's `
          + `${k === 'open' ? 'lines as opened' : k === 'window' ? 'window rows' : k === 'after' ? 'lines after' : 'left-out purposes'}`
          + ' are those after its own edits', d4[k], d5[k]);
      }
      eq('...and it says the same', [noFile(d4.status), d4.asked], [noFile(d5.status), d5.asked]);
    }

    // (d) a job saved by the desktop BEFORE round 9 (tests/data/
    // hanger-parts-r8.takeoff): there one hanger line served the hatch and
    // the tails with no framing_parts (Floors H, Q and X keep it; on Floor T
    // that line was removed, framing_suppressed), and on Floor E he left that
    // whole row out, which that desktop stored as the hatch's role alone. The
    // round-9 desktop reads that as 'the hatch only' and buys the tails'
    // hangers when it opens the job (open in framing.py). This app carries
    // the file through unchanged: whatever the desktop makes of the file
    // itself, it makes of this app's save, in the same words.
    {
      const r8 = path.join(here, 'data', 'hanger-parts-r8.takeoff');
      const [pr, sr] = loadT(await openProject(new Blob([await readFile(r8)])));
      // the file holds what tests/data/README.md says it holds
      const lineKeys = n => (webItem(pr, n).associated_items || []).filter(l => /LUS210 hanger/.test(String(l.name)))
        .map(l => [l.framing_key, l.framing_parts || null]);
      const combined = 'Simpson LUS210 hanger|LUS210|EA|crawl acces hatch';
      eq('the fixture is what its README says: one combined line on H, Q and X, removed on T, left out on E',
        ['Floor H', 'Floor Q', 'Floor T', 'Floor X', 'Floor E'].map(n => [n, lineKeys(n),
          webItem(pr, n).framing_suppressed || null, webItem(pr, n).framing_excluded || null]),
        [['Floor H', [[combined, null]], null, null], ['Floor Q', [[combined, null]], null, null],
          ['Floor T', [], [combined], null], ['Floor X', [[combined, null]], null, null],
          ['Floor E', [], null, [hatchRole]]]);
      const e = webItem(pr, 'Floor E');
      eq('a job from before round 9: this app shows Floor E with its hanger row left out, as that desktop left it',
        [hangers(e), e.framing_excluded, framingNotes(e).filter(t => /Do not include/.test(t)).length],
        [[], [hatchRole], 1]);
      const p6 = path.join(dir, 'parts-r8-web.takeoff');
      await writeFile(p6, await saveOf(pr, sr));
      const c6 = await desktop('check-parts', p6);
      const c7 = await desktop('check-parts', r8);
      const noFile = c => (c.heard || []).map(([w, t]) => [w, String(t).split('   ·   ')
        .filter(x => !/outside your project library/.test(x)).join('   ·   ')]);
      eq('...the round-9 desktop opens this app\'s save as it opens the file itself: the same items',
        seen(c6.rows), seen(c7.rows));
      eq('...the same totals, the same lists worked out again, the same words',
        [c6.estimate, c6.relisted, noFile(c6), c6.asked, c6.unsaved], [c7.estimate, c7.relisted, noFile(c7), c7.asked, c7.unsaved]);
      const tails = hangers(deskItem(c7, 'Floor E')).filter(([pu]) => pu === TAIL);
      if (tails.length) {
        console.log(`  KNOWN (desktop framing.py, not this app): the round-9 desktop buys ${tails[0][1]} tail-joist `
          + 'hangers on Floor E that he had left out before round 9');
      }
    }
  }
  // ═══ 11. desktop 3.09: round 10's keys and the price of one box ═══
  // The DESKTOP makes floors with what its round 10 and 3.09 write: openings
  // he placed beyond the count of openings (one drawn red, NOT BOUGHT; one
  // marked 'Buy it'), a floor started blank with strongbacks bought only
  // across bought joists, a girder he took over on its form, a crawl hatch
  // on a floor whose first room is too small for it, and a box price on a
  // counted nail line. This app has no framing engine: it must keep every
  // one of those keys exactly, and what it CAN change (a box price typed in
  // its Materials form, a quantity typed over a line) it writes as the
  // desktop's own Materials manager writes it. Then a job saved by a desktop
  // build before round 9 (the desktop's own tests/pre_r9_exclusion.takeoff,
  // its 'Do not include' lists with no round-10 mark): opened, saved and
  // reopened on the desktop, its lists come back byte for byte.
  console.log('\n-- 11. desktop 3.09: round 10\'s keys and the price of one box --');
  {
    const made = path.join(dir, 'r10.takeoff');
    await desktop('make-r10', made);
    const c0 = await desktop('check-parts', made);
    const quiet = c => c.unsaved === false && (c.heard || []).every(([, t]) => t === '') && !(c.asked || []).length
      && !(c.relisted || []).length;
    ok('the desktop made it, and reopens its own save in silence', quiet(c0), JSON.stringify([c0.heard, c0.relisted]));
    const deskItem = (c, name) => (c.rows.find(([, m]) => m.name === name && !m.group_child) || [])[1] || {};
    const edits0 = n => ((deskItem(c0, n).framing || {}).params || {})._floor_edits || [];
    ok('...with the keys round 10 writes: openings he placed beyond the count, one marked Buy it; a blank floor '
      + 'with strongbacks; a girder taken over; a box price on a counted nail line',
    edits0('Floor O').filter(e => e.kind === 'opening' && e.answered).length === 3
      && edits0('Floor O').some(e => e.buy_at === 1)
      && deskItem(c0, 'Floor O').framing.params.opening_count === 2
      && deskItem(c0, 'Floor B').framing.params._floor_blank && deskItem(c0, 'Floor B').framing.params.strongbacks === '2x6'
      && edits0('Floor G').some(e => e.kind === 'beam' && e.taken === true)
      && (deskItem(c0, 'Floor O').associated_items || []).some(l => FLL.countedBoxPrice(l) === 45),
    JSON.stringify(['Floor O', 'Floor B', 'Floor G'].map(n => deskItem(c0, n).framing)));
    const seen = rows => rows.map(([l, m]) => [l, Object.fromEntries(Object.entries(m)
      .filter(([k, v]) => !(k === 'visible' && v === true)))]);
    const webItem = (p, name) => [...p.allItems()].map(([, m]) => m).find(m => m.name === name && !m.group_child);

    // (a) opened here and saved, nothing changed
    const bytes0 = await readFile(made);
    const [pa, sa] = loadT(await openProject(new Blob([bytes0])));
    const nailO = (webItem(pa, 'Floor O').associated_items || []).find(l => FLL.countedBoxPrice(l) > 0);
    eq('this app shows the counted 16d line\'s price as the price of one box', priceShown(nailO), '45.00');
    eq('...and its report rows are the desktop\'s', webSummary(pa).estimate, c0.estimate);
    const b1 = await saveOf(pa, sa);
    const b1b = await saveOf(pa, sa);
    ok('this app saves it twice: the same bytes', b1.length === b1b.length && b1.every((x, i) => x === b1b[i]));
    const p1 = path.join(dir, 'r10-web.takeoff');
    await writeFile(p1, b1);
    const c1 = await desktop('check-parts', p1);
    ok('the desktop reopens this app\'s save in silence, nothing worked out otherwise', quiet(c1),
      JSON.stringify([c1.heard, c1.relisted]));
    eq('...every item whole: the openings, Buy it, the blank floor, the taken girder, the box price, key for key',
      seen(c1.rows), seen(c0.rows));
    eq('...the same totals, and its readers read the same', [c1.estimate, c1.reads], [c0.estimate, c0.reads]);

    // (b) edited here: a box price typed in the Materials form on Floor O's
    // counted 16d line, a quantity typed over Floor G's girder line, and an
    // untouched OK on Floor B's counted line ($55 a box: a price per nail of
    // more places than the box shows); the desktop does the same with its
    // own Materials manager AND its own line form, only the typed figure set
    // on it (`typed`): the price per nail each stores is its own program's
    // answer, never this app's handed over. Both saves reopen on the desktop
    // as the same job.
    const [pe, se] = loadT(await openProject(new Blob([bytes0])));
    const formOf = (ex, changes) => ({
      name: String(ex.name || '').trim(), purpose: String(ex.purpose || '').trim(),
      qty: Number(ex.qty ?? ex.qty_per ?? 1) || 0,
      qty_mode: ex.qty_mode ?? (('qty_per' in ex && !('qty_mode' in ex)) ? 'per_unit' : 'total'),
      unit: String(ex.unit || 'each').trim() || 'each',
      unit_cost: priceOut(ex, priceShown(ex), String(ex.unit || 'each')),
      cost_type: ex.cost_type || 'material', floor_level: String(ex.floor_level || '').trim(),
      category: String(ex.category || '').trim(), sub_category: String(ex.sub_category || '').trim(),
      notes: ex.notes || '', ...changes });
    const edits = [];
    const manage = (item, plan) => {
      const lines = (item.associated_items || []).map(l => ({ ...l }));
      const desk = [];
      for (const [pick, change, typed] of plan) {
        const i = lines.findIndex(pick);
        if (i < 0) { ok('a line to edit is there', false, String(pick)); continue; }
        const form = formOf(lines[i], change(lines[i]));
        desk.push({ do: 'edit', key: FLL.lineKey(lines[i]), mark: null, typed: typed(lines[i]) });
        lines[i] = mergeEdit(lines[i], form);
      }
      pe.setMaterials(item._uid, materialsResult(item, lines,
        Array.isArray(item.framing_suppressed) ? [...item.framing_suppressed] : []));
      edits.push({ op: 'materials', item: item.name, lines: desk });
    };
    const is16d = l => FLL.countedBoxOf(l) > 0 && /^16d gun nail/.test(String(l.name));
    manage(webItem(pe, 'Floor O'), [[is16d, l => ({ unit_cost: priceOut(l, '50', l.unit) }),
      () => ({ box_price: 50 })]]);
    manage(webItem(pe, 'Floor G'), [[l => l.framing_gen && /^girder$/i.test(String(l.purpose || '')),
      l => ({ qty: Number(l.qty) + 2 }), l => ({ qty: Number(l.qty) + 2 })]]);
    manage(webItem(pe, 'Floor B'), [[l => FLL.countedBoxOf(l) > 0, () => ({}), () => ({})]]);
    const o16 = (webItem(pe, 'Floor O').associated_items || []).find(is16d);
    ok('this app: $50 typed in the box price is stored per nail, the box price / the box size',
      o16 && o16.unit_cost === 50 / o16.box_of && FLL.countedBoxPrice(o16) === 50, JSON.stringify(o16));
    const bB = (webItem(pe, 'Floor B').associated_items || []).find(l => FLL.countedBoxOf(l) > 0);
    const bB0 = (deskItem(c0, 'Floor B').associated_items || []).find(l => FLL.countedBoxOf(l) > 0);
    ok('...an untouched OK keeps the stored price exactly (a price per nail of more places than the box shows)',
      bB && bB0 && bB.unit_cost === bB0.unit_cost && bB0.unit_cost === 55 / bB0.box_of
      && Number(bB0.unit_cost.toFixed(2)) !== bB0.unit_cost,
      JSON.stringify([bB && bB.unit_cost, bB0 && bB0.unit_cost]));
    const b2 = await saveOf(pe, se);
    const b2b = await saveOf(pe, se);
    ok('this app saves the edited job twice: the same bytes', b2.length === b2b.length && b2.every((x, i) => x === b2b[i]));
    const p2 = path.join(dir, 'r10-web-edited.takeoff');
    await writeFile(p2, b2);
    const editsPath = path.join(dir, 'r10-edits.json');
    await writeFile(editsPath, JSON.stringify(edits));
    const p3 = path.join(dir, 'r10-desk-edited.takeoff');
    await desktop('edit-floor', made, editsPath, p3);
    const c2 = await desktop('check-parts', p2);
    const c3 = await desktop('check-parts', p3);
    const o11 = sameOpen(c2, c3, []);
    ok('the desktop reopens this app\'s edited save as it reopens its own edits (no heal, nothing more said)',
      o11.ok && JSON.stringify(c2.relisted) === JSON.stringify(c3.relisted), o11.detail);
    eq('...every item as the desktop\'s own edits leave it: round 10\'s keys untouched, the box price per nail',
      seen(c2.rows), seen(c3.rows));
    eq('...the same totals, and its readers read the same', [c2.estimate, c2.reads], [c3.estimate, c3.reads]);
    const keys10 = c => ['Floor O', 'Floor B', 'Floor G', 'Floor H'].map(n => deskItem(c, n).framing);
    eq('...and the floors\' answers and pieces are byte for byte the desktop\'s first save',
      JSON.stringify(keys10(c2)), JSON.stringify(keys10(c0)));

    // (c) a job saved before round 9: its 'Do not include' lists have no mark
    const pre = path.join(path.dirname(DESKTOP_SRC), 'tests', 'pre_r9_exclusion.takeoff');
    let preBytes = null;
    try { preBytes = await readFile(pre); } catch { preBytes = null; }
    if (!preBytes) {
      console.log('  (no tests/pre_r9_exclusion.takeoff beside the desktop source: part (c) not run)');
    } else {
      const copy = path.join(dir, 'pre-r9.takeoff');
      await writeFile(copy, preBytes);
      const d0 = await desktop('check-parts', copy);
      const [pp, sp] = loadT(await openProject(new Blob([preBytes])));
      const noFile = c => (c.heard || []).map(([w, t]) => [w, String(t).split('   ·   ')
        .filter(x => !/outside your project library/.test(x)).join('   ·   ')]);
      const lists = rows => rows.filter(([, m]) => !m.group_child && m.framing_excluded)
        .map(([, m]) => [m.name, JSON.stringify(m.framing_excluded)]);
      const webLists = [...pp.allItems()].map(([, m]) => m).filter(m => !m.group_child && m.framing_excluded)
        .map(m => [m.name, JSON.stringify(m.framing_excluded)]);
      ok('the old job has \'Do not include\' lists with no round-10 mark',
        lists(d0.rows).length > 0 && lists(d0.rows).every(([, l]) => !l.includes(FLL.EXCLUDED_MARK)), JSON.stringify(lists(d0.rows)));
      eq('...this app reads them as the file holds them', webLists, lists(d0.rows));
      const said = [...pp.allItems()].map(([, m]) => m).filter(m => !m.group_child && m.framing_excluded)
        .map(m => framingNotes(m).find(t => /Do not include/.test(t)) || '');
      ok('...and says each was saved before 3.09, the desktop deciding on opening', said.every(t => /before 3\.09/.test(t)),
        JSON.stringify(said));
      const b3 = await saveOf(pp, sp);
      const b3b = await saveOf(pp, sp);
      ok('this app saves it twice: the same bytes', b3.length === b3b.length && b3.every((x, i) => x === b3b[i]));
      const p4 = path.join(dir, 'pre-r9-web.takeoff');
      await writeFile(p4, b3);
      const d1 = await desktop('check-parts', p4);
      eq('the desktop reopens this app\'s save as it opens the old file itself: every list byte for byte',
        lists(d1.rows), lists(d0.rows));
      eq('...every item whole', seen(d1.rows), seen(d0.rows));
      eq('...the same totals, lists worked out again, words, questions',
        [d1.estimate, d1.relisted, noFile(d1), d1.asked, d1.unsaved], [d0.estimate, d0.relisted, noFile(d0), d0.asked, d0.unsaved]);
    }
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}

console.log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass — desktop -> web -> desktop: every total, every sheet_origin `
    + 'and every pin as the other program left it');
process.exit(fails ? 1 : 0);
