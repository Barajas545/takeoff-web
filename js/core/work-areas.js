// work-areas.js -- the desktop's WORK AREAS (3.11), kept safe on the iPad.
//
// A work area is a named, coloured part of one sheet that the desktop takes
// off on its own. It is two things in the file, both written by the desktop:
//
//   * a record in metadata.work_areas:
//       {area_id: "wa-...", label: "Stairs", color: [r, g, b], list_id: "",
//        page: 12, sheet_label: "A2.1", sheet_size: [w, h], points: [[x, y], ...]}
//   * a TAG on the work made in it: `work_area: "wa-..."` on its items and
//     marks (absent = in no area).
//
// This round the iPad does not draw, enter or report areas (the desktop
// does). What it must do is KEEP them: a sheet deleted, added or renumbered
// here must leave every record on its own sheet, or the desktop's open-time
// proof (_work_area_sheet_proof) finds an area on the wrong sheet or none.
//
// The desktop's own functions this ports, by name:
//   WORK_AREA_KEY, workAreaMayCarry, workAreaOf,   WORK_AREA_KEY, work_area_may_carry,
//   setWorkArea                                    work_area_of, _set_work_area
//   areaRecords                                    PDFCacheViewer.work_areas
//   sheetLabelRaw                                  PDFCacheViewer._sheet_label_raw
//   workAreaPageWords                              PDFCacheViewer._work_area_page_words
// and the web's own (the iPad does not prove records on open, so it cannot
// trust a record's page index the way the desktop's funnel does):
//   sheetDeleteJudge / workAreaDeleteSizes / workAreaEvidence
//                                     -- the fit guard of a sheet delete:
//                                        the desktop proof's steps, run on
//                                        the record of the deleted sheet;
//   restampSheetLabels                -- a sheet-number change, said to the
//                                        records that were in step with it;
//   workAreasOpenWords                -- what opening the job says of them.
//
// Pure: no DOM, no Project. The metadata and the stores are handed in.

import { isTakeoffType, pyInt } from './revisions.js';
import { classStrip, pyCasefold } from './classify.js';
import { cleanTakeoffName, idStr, takeoffLists } from './takeoff-lists.js';
import { pyRound, pyRoundInt } from './pyformat.js';
import { TAKEOFF_PALETTE } from '../render/theme.js';

/** The item's key that names its work area (desktop WORK_AREA_KEY). */
export const WORK_AREA_KEY = 'work_area';
/** How long a work area's name may be (desktop WORK_AREA_NAME_MAX). */
export const WORK_AREA_NAME_MAX = 60;
/** The colour a record that holds none is read as: the palette's first. */
const FIRST_COLOUR = TAKEOFF_PALETTE[0].slice(0, 3);

const isDict = v => !!v && typeof v === 'object' && !Array.isArray(v);

/** Can this piece of work belong to a work area? Every item and every mark
 *  can, but a callout pin and a picture kept for the sheet overlay.
 *  (desktop work_area_may_carry) */
export function workAreaMayCarry(x) {
  if (!isDict(x)) return false;
  if (x.type === 'page_ref') return false;
  if (x.subtype === 'cad' && x.as_overlay) return false;
  return true;
}

/** The work area a piece of work was made in; '' when none -- read as the
 *  desktop reads it, str(x or "").strip(). (desktop work_area_of) */
export function workAreaOf(x) {
  if (!workAreaMayCarry(x)) return '';
  return idStr(x[WORK_AREA_KEY]);
}

/** THE ONE WAY the tag is written: SET when `areaId` names one and `dst`
 *  may carry it, POPPED otherwise. (desktop _set_work_area) */
export function setWorkArea(dst, areaId) {
  if (!isDict(dst)) return;
  const aid = idStr(areaId);
  if (aid && workAreaMayCarry(dst)) dst[WORK_AREA_KEY] = aid;
  else delete dst[WORK_AREA_KEY];
}

// Python's float() of a JSON value, or null where float() raises.
function pyFloat(v) {
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const t = classStrip(v).toLowerCase();
    if (/^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/.test(t)) return Number(t);
    if (/^[+-]?(inf|infinity)$/.test(t)) return t.startsWith('-') ? -Infinity : Infinity;
    if (/^[+-]?nan$/.test(t)) return NaN;
  }
  return null;
}

/** An area record's outline as [[x, y], ...] floats, or [] when it is not
 *  one (fewer than 3 finite numeric corners). (desktop work_area_points) */
export function workAreaPoints(rec) {
  const pts = isDict(rec) ? rec.points : null;
  if (!pts) return [];
  if (!Array.isArray(pts)) return [];
  const out = [];
  for (const p of pts) {
    if (!Array.isArray(p) || p.length < 2) return [];
    const x = pyFloat(p[0]), y = pyFloat(p[1]);
    if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) return [];
    out.push([x, y]);
  }
  return out.length >= 3 ? out : [];
}

/** A stored colour read back as [r, g, b] 0..1, or the palette's first.
 *  (desktop work_area_colour) */
export function workAreaColour(c) {
  if (Array.isArray(c) && c.length >= 3) {
    const v = c.slice(0, 3).map(pyFloat);
    if (v.every(x => x !== null && x >= 0 && x <= 1)) return v;
  }
  return FIRST_COLOUR.slice();
}

/** A work area's name as a file may hold it; '' when nothing is left that
 *  could name one. (desktop clean_work_area_name: clean_takeoff_name's rules) */
export function cleanWorkAreaName(name) {
  return cleanTakeoffName(name);
}

/** `name`, or the first "name (2)", "name (3)" ... no other work area has in
 *  any capitals. (desktop free_work_area_name) */
export function freeWorkAreaName(name, taken = []) {
  const nm = cleanWorkAreaName(name) || 'Work Area';
  const low = new Set([...(taken || [])].map(t => pyCasefold(idStr(t))));
  if (!low.has(pyCasefold(nm))) return nm;
  const chars = Array.from(nm);
  for (let n = 2; ; n += 1) {
    const tail = ` (${n})`;
    const got = chars.slice(0, Math.max(0, WORK_AREA_NAME_MAX - tail.length)).join('')
      .replace(/ +$/, '') + tail;
    if (!low.has(pyCasefold(got))) return got;
  }
}

/**
 * The job's work areas, as copies, put right as the desktop reads them
 * (PDFCacheViewer.work_areas): a record with no id, a repeated id, fewer
 * than 3 numeric corners or no whole-number page is no area and is left
 * out; names are made unique in the job; a colour that is not one is the
 * palette's first. Any other field is kept. Never writes `md`.
 */
export function areaRecords(md) {
  const out = [];
  const recs = isDict(md) ? md.work_areas : null;
  if (!Array.isArray(recs)) return out;
  const seen = new Set(), taken = [];
  for (const r of recs) {
    if (!isDict(r)) continue;
    const aid = idStr(r.area_id);
    if (!aid || seen.has(aid)) continue;
    const pts = workAreaPoints(r);
    if (!pts.length) continue;
    const page = pyInt(r.page);
    if (!page.ok) continue;
    seen.add(aid);
    const rec = { ...r };
    rec.area_id = aid;
    rec.page = page.n;
    rec.points = pts.map(([x, y]) => [pyRound(x, 2), pyRound(y, 2)]);
    rec.color = workAreaColour(r.color).map(v => pyRound(v, 3));
    rec.list_id = idStr(r.list_id);
    rec.label = freeWorkAreaName(cleanWorkAreaName(r.label) || 'Work Area', taken);
    taken.push(rec.label);
    out.push(rec);
  }
  return out;
}

/** A main sheet's own number as typed or read -- '' when it has none. Not
 *  project.pageLabel, whose "Pag: 7" stand-in is no number.
 *  (desktop _sheet_label_raw) */
export function sheetLabelRaw(md, i) {
  const custom = isDict(md?.page_labels_custom) ? md.page_labels_custom : {};
  const labels = Array.isArray(md?.page_labels) ? md.page_labels : [];
  const lbl = custom[String(i)] || (i >= 0 && i < labels.length ? labels[i] : '');
  return classStrip(lbl || '');
}

/** {area id: Set of main page indices} -- where each area's tagged items and
 *  marks sit (the desktop proof's evidence: pages 0..pageCount-1 only). */
export function workAreaEvidence(measurements, annotations, pageCount) {
  const evid = new Map();
  for (const store of [measurements, annotations]) {
    for (const [k, lst] of Object.entries(store || {})) {
      const pg = Number(k);
      if (!Number.isInteger(pg) || pg < 0 || pg >= pageCount) continue;
      for (const x of lst || []) {
        const a = workAreaOf(x);
        if (!a) continue;
        if (!evid.has(a)) evid.set(a, new Set());
        evid.get(a).add(pg);
      }
    }
  }
  return evid;
}

/**
 * THE FIT GUARD of a sheet delete. The desktop's funnel drops the record
 * whose page is deleted -- safe there, because every record was proven on
 * open (_work_area_sheet_proof). The iPad proves nothing, and a job last
 * moved by 3.10 (or by the iPad before v37) can reach it with a record whose
 * page index names ANOTHER sheet: dropping by index could delete a live
 * area, and keep the one whose sheet really goes.
 *
 * So each record is put through the desktop proof's own steps, in its
 * order, on the job as it is BEFORE the delete (proofPlace), and a record
 * goes with the deleted sheet only when the proof would have placed it
 * there -- the desktop, which proved it on open, would then drop it:
 *
 *   * the record of the deleted sheet: all its tagged work on that sheet,
 *     it goes (the proof keeps it there or drops it -- gone either way); no
 *     proof fields (sheet_label / sheet_size), taken by its index as the
 *     desktop takes it, unless its work is elsewhere; else the proof: here,
 *     it goes; ANOTHER sheet, {page} -- it moves there, as the proof moves
 *     it; found nowhere (step 5: the proof keeps it on this sheet to be
 *     checked, or drops it), it goes, as it would on the desktop;
 *   * the record of another sheet: it goes only when the proof places it
 *     on the deleted sheet; when the deleted sheet has its number and the
 *     proof places it on a third sheet, {page} -- it moves there (with its
 *     twin gone, step 1 would take its own out-of-date page as proven);
 *     else 'keep' (the funnel moves it as ever).
 *
 * A size the proof needs and could not be read proves nothing: the record
 * is kept ('keep': the deleted sheet's with its page untouched, for the
 * desktop's proof to place on the next open). An area is never dropped on
 * a guess.
 *
 * `ctx` = {index, labels: [sheetLabelRaw of every sheet], sizes: {page:
 * [w, h] true pixels, or null when it could not be read}, evidence
 * (workAreaEvidence)} -- see sheetDeleteJudge. A size the steps need that
 * is not in `sizes` is NEEDED: the answer is then {need: [pages]}, which
 * workAreaDeleteSizes reads; the judge itself reads it as 'keep'. An
 * unknown size proves nothing.
 */
function deleteVerdict(rec, ctx) {
  if (!isDict(rec) || !ctx) return 'keep';
  const pg = pyInt(rec.page === undefined ? -1 : rec.page);
  if (!pg.ok) return 'keep';
  const page = pg.n;
  const d = ctx.index;
  const on = ctx.evidence?.get(idStr(rec.area_id)) || new Set();
  const size = rec.sheet_size;
  const hasProof = rec.sheet_label !== undefined && rec.sheet_label !== null
    && Array.isArray(size) && size.length >= 2;
  if (page === d) {
    if (on.size > 0 && [...on].every(p => p === d)) return 'goes';
    if (!hasProof) return on.size === 0 ? 'goes' : 'keep';
    const v = proofPlace(rec, ctx, page, on);
    if (v.need) return v;
    if (v === 'unknown') return 'keep';
    if (v === 'unproven') return 'goes';
    return v.page === d ? 'goes' : { page: v.page };
  }
  // Another sheet's record. The proof can place it on the deleted sheet
  // only by its work (all of it there) or by the deleted sheet's number.
  if (!hasProof) return 'keep';
  const lab = idStr(rec.sheet_label);
  const labels = ctx.labels || [];
  const maybe = (on.size === 1 && on.has(d))
    || (labels[d] === lab && (on.size === 0 || on.has(d)));
  // ...and when the deleted sheet has its number (not blank), the delete
  // changes what that number proves: with the other sheet of its number
  // and size gone, the proof's step 1 takes the record's OWN page as proven
  // -- an out-of-date page, when the proof run now places the area
  // elsewhere by its work (its sheet renumbered by 3.10 or v36), and the
  // heal then takes the tags off that work.
  const twin = !!lab && labels[d] === lab;
  if (!maybe && !twin) return 'keep';
  const v = proofPlace(rec, ctx, page, on);
  if (v.need) return v;
  if (typeof v !== 'object') return 'keep';
  if (v.page === d) return 'goes';
  // So it moves where the proof puts it now, as the desktop's open-time
  // proof would have moved it before the delete.
  return twin && v.page !== page ? { page: v.page } : 'keep';
}

/**
 * Where the desktop's _work_area_sheet_proof puts record `rec` (recorded
 * on `page`, its work on the sheets `on`), for a record with its proof
 * fields: {page} (steps 1-4), 'unproven' (step 5: kept where it is to be
 * checked, or dropped), {need: [pages]} when a size it must compare is not
 * read yet, 'unknown' when one could not be read.
 */
function proofPlace(rec, ctx, page, on) {
  const size = rec.sheet_size;
  const lab = idStr(rec.sheet_label);
  let want = null;
  const w = pyFloat(size[0]), h = pyFloat(size[1]);
  if (w !== null && h !== null && Number.isFinite(w) && Number.isFinite(h)) {
    want = [pyRoundInt(w), pyRoundInt(h)];
  }
  const labels = ctx.labels || [];
  const n = labels.length;
  const sizes = ctx.sizes || {};
  const need = new Set();
  // Is sheet p's true size the record's? true / false, or undefined when it
  // is not known (needed, or unreadable).
  const sizeIs = p => {
    if (!want || !(p >= 0 && p < n)) return false;
    const s = sizes[String(p)];
    if (s === undefined) { need.add(p); return undefined; }
    if (!Array.isArray(s)) return undefined;
    return pyRoundInt(Number(s[0])) === want[0] && pyRoundInt(Number(s[1])) === want[1];
  };
  // the proof's _fits(p): its number and its size
  const fits = p => (labels[p] === lab ? sizeIs(p) : false);
  const stuck = () => (need.size ? { need: [...need] } : 'unknown');
  const sameLab = [];
  for (let p = 0; p < n; p++) if (labels[p] === lab) sameLab.push(p);
  // 1. its number (not blank) and size, and no other sheet has both
  if (lab) {
    const fp = fits(page);
    if (fp === undefined) return stuck();
    if (fp) {
      const others = sameLab.filter(p => p !== page).map(fits);
      if (others.some(x => x === undefined)) return stuck();
      if (!others.some(Boolean)) return { page };
    }
  }
  // 2. its tagged work all on ONE sheet of its size
  if (on.size === 1) {
    const ev = [...on][0];
    const s = sizeIs(ev);
    if (s === undefined) return stuck();
    if (s) return { page: ev };
  }
  // 3. its number and size where it is, none of its work elsewhere
  if (page >= 0 && page < n) {
    const fp = fits(page);
    if (fp === undefined) return stuck();
    if (fp && (on.size === 0 || on.has(page))) return { page };
  }
  // 4. ONE sheet with its number and size (among those its work is on)
  const cand = on.size ? [...on].filter(p => labels[p] === lab) : sameLab;
  const f = cand.map(p => [p, fits(p)]);
  if (f.some(([, x]) => x === undefined)) return stuck();
  const hits = f.filter(([, x]) => x).map(([p]) => p);
  if (hits.length === 1) return { page: hits[0] };
  // 5. none or several
  return 'unproven';
}

function deleteContext(md, measurements, annotations, pageCount, index, sizes) {
  return {
    index,
    labels: Array.from({ length: Math.max(0, pageCount) }, (_, p) => sheetLabelRaw(md, p)),
    sizes,
    evidence: workAreaEvidence(measurements, annotations, pageCount),
  };
}

/**
 * The judge of a delete of sheet `index`, on the job as it is NOW (before
 * the delete): a function rec -> 'goes' | 'keep' | {page} (deleteVerdict;
 * {page} names the sheet, as numbered before the delete, the record moves
 * to; 'keep' = the funnel's move, never a drop). `sizes` = the true sizes
 * workAreaDeleteSizes read; a size it did not read keeps the record. The
 * numbers and the work are read when the judge is made: make it before a
 * funnel shifts them.
 */
export function sheetDeleteJudge(md, measurements, annotations, pageCount, index, sizes = {}) {
  const ctx = deleteContext(md, measurements, annotations, pageCount, index, sizes || {});
  return rec => {
    const v = deleteVerdict(rec, ctx);
    return v && v.need ? 'keep' : v;
  };
}

/** Does this record go with the deleted sheet? (`judge` = a
 *  sheetDeleteJudge) */
export function goesWithSheet(rec, judge) {
  return !!judge && judge(rec) === 'goes';
}

/** How many sheets' sizes one delete may read for its judge. A raster set
 *  where every sheet is unnumbered could ask for all of them (step 4 for an
 *  area with no number and no work); past this the record is kept. */
export const DELETE_SIZE_READS = 24;

/**
 * The true pixel sizes (sheetPxSize) the judge of a delete of sheet `index`
 * needs, read before the question is asked: {page: [w, h] or null}. Only
 * the sheets the proof's steps reach are read -- the deleted sheet, the
 * sheets sharing a record's number, the sheets its work is on -- and only
 * for the records the delete could take (the deleted sheet's, and those
 * its number or work could place there).
 */
export async function workAreaDeleteSizes(pages, md, measurements, annotations, pageCount, index) {
  const sizes = {};
  const recs = isDict(md) && Array.isArray(md.work_areas) ? md.work_areas.filter(isDict) : [];
  if (!recs.length) return sizes;
  const ctx = deleteContext(md, measurements, annotations, pageCount, index, sizes);
  let read = 0;
  for (;;) {
    const fresh = new Set();
    for (const r of recs) {
      const v = deleteVerdict(r, ctx);
      if (v && v.need) for (const p of v.need) if (!(String(p) in sizes)) fresh.add(p);
    }
    if (!fresh.size) break;
    for (const p of fresh) {
      read += 1;
      sizes[String(p)] = read <= DELETE_SIZE_READS ? await sheetPxSize(pages, p) : null;
    }
  }
  return sizes;
}

/** Take the tag of each area in `ids` off every item and mark of `stores`
 *  (an area that went with its sheet: its work left elsewhere -- an item on
 *  no sheet, say -- is ordinary work now, as the desktop's save-time heal
 *  makes it). Returns how many tags were taken off. */
export function dropWorkAreaTags(stores, ids) {
  const gone = new Set(ids || []);
  if (!gone.size) return 0;
  let n = 0;
  for (const store of stores) {
    for (const lst of Object.values(store || {})) {
      for (const x of lst || []) {
        if (isDict(x) && WORK_AREA_KEY in x && gone.has(workAreaOf(x))) {
          setWorkArea(x, '');
          n += 1;
        }
      }
    }
  }
  return n;
}

/**
 * A sheet-number change, said to the work-area records on those sheets: a
 * record whose sheet_label was the sheet's OLD number takes the new one.
 * `oldLabels` is {page index: sheetLabelRaw before the change}; read the new
 * numbers from `md` after it. Only records that were in step are touched --
 * one holding another number was not proven here, and the desktop's proof
 * decides it. sheet_size is never touched. Call it inside the transact that
 * changes the number, so one Undo takes both back.
 */
export function restampSheetLabels(md, oldLabels) {
  if (!isDict(md) || !Array.isArray(md.work_areas) || !md.work_areas.length) return 0;
  let n = 0;
  const out = md.work_areas.map(r => {
    if (!isDict(r) || r.sheet_label === undefined || r.sheet_label === null) return r;
    const p = pyInt(r.page);
    if (!p.ok || !Object.prototype.hasOwnProperty.call(oldLabels, String(p.n))) return r;
    const was = oldLabels[String(p.n)];
    const now = sheetLabelRaw(md, p.n);
    if (now === was) return r;
    if (idStr(r.sheet_label) !== was) return r;
    n += 1;
    return { ...r, sheet_label: now };
  });
  if (n) md.work_areas = out;
  return n;
}

/** Delete Sheet's words about the work areas on sheet `idx` -- they go with
 *  it -- or ''. (desktop _work_area_page_words) The desktop names every
 *  record of the sheet, each proven on open; the iPad names the records its
 *  delete will remove: `judge` = the sheetDeleteJudge the delete itself
 *  uses, so the question and the delete never disagree. With no judge,
 *  every record of the sheet (the desktop's words on a proven job). */
export function workAreaPageWords(md, measurements, idx, judge = null) {
  const recs = areaRecords(md).filter(r => (judge ? judge(r) === 'goes' : r.page === idx));
  if (!recs.length) return '';
  const parts = recs.map(r => {
    const n = (measurements?.[idx] || []).filter(m => isDict(m) && isTakeoffType(m)
      && !m.group_child && workAreaOf(m) === r.area_id).length;
    return r.label + (n ? ` (${n} item${n === 1 ? '' : 's'})` : '');
  });
  const one = recs.length === 1;
  return `Work area${one ? '' : 's'} ${parts.join(', ')} ${one ? 'is' : 'are'} on it and `
    + `${one ? 'goes' : 'go'} with it.`;
}

/** What opening a job with work areas says of them here, or ''. Only the
 *  areas of the takeoff the iPad shows (Main: list_id '', or one the job
 *  has no takeoff for, as the desktop's heal reads it) -- an area of a
 *  takeoff it hides does not show here at all, and takeoffsOpenWords says
 *  that takeoff is not shown. */
export function workAreasOpenWords(md) {
  const others = new Set(takeoffLists(md).map(r => r.list_id));
  const regs = areaRecords(md).filter(r => !others.has(r.list_id));
  if (!regs.length) return '';
  const sheets = new Set(regs.map(r => r.page)).size;
  const one = regs.length === 1;
  // TODO(R6): Work Areas T1 lands in R6 (the user's Q1 answer: see and work
  // in areas). Then word this the T1 way -- "Double-tap an outline to work
  // in one." -- in place of "shows here as ordinary work".
  return `This job has ${regs.length} work area${one ? '' : 's'} (${sheets} sheet${sheets === 1 ? '' : 's'}), `
    + `made on the desktop: here ${one ? 'its' : 'their'} work shows as ordinary work, and `
    + `${one ? 'it is' : 'they are'} kept.`;
}

/** A sheet's true pixel size [w, h] from the page store -- the PNG's own
 *  (nativeSize), a full decode (pageSize) only when that is not known; null
 *  when neither answers. Never a reduced copy's size. (desktop
 *  _sheet_px_size: the image's own size) */
export async function sheetPxSize(pages, i) {
  let nat = null;
  try { nat = await pages.nativeSize(i); } catch { nat = null; }
  if (!nat || !nat.width || !nat.height) {
    try { nat = await pages.pageSize(i); } catch { nat = null; }
  }
  if (!nat || !nat.width || !nat.height) return null;
  return [Math.round(nat.width), Math.round(nat.height)];
}
