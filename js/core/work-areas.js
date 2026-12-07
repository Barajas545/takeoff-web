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
//   goesWithSheet / workAreaEvidence -- the fit guard of a sheet delete;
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
 * THE FIT GUARD of a sheet delete. The desktop's funnel drops a record whose
 * page is deleted -- safe there, because every record was proven on open.
 * The iPad proves nothing, and a job last moved by 3.10 can reach it with a
 * record whose page index names ANOTHER sheet; dropping by index would
 * delete a live area. So a record whose page is deleted goes with it only
 * when the deleted sheet IS the area's:
 *
 *   * its sheet number (not blank) and its pixel size are the deleted
 *     sheet's;
 *   * or every piece of its tagged work sits on the deleted sheet;
 *   * or its number is blank, its size is the deleted sheet's and it has no
 *     work anywhere (the desktop proof's step 3: nothing says otherwise);
 *   * a record with no proof fields (sheet_label / sheet_size) is taken by
 *     its index, as the desktop takes it, unless its work is elsewhere.
 *
 * Anything else is kept with its page untouched, for the desktop's proof to
 * place on the next open. `sheet` = {index, label (sheetLabelRaw), size
 * ([w, h] true pixels, or null when unknown), evidence (workAreaEvidence)}.
 * An unknown size proves nothing: only the work decides.
 */
export function goesWithSheet(rec, sheet) {
  if (!isDict(rec) || !sheet) return false;
  const on = sheet.evidence?.get(idStr(rec.area_id)) || new Set();
  const allHere = on.size > 0 && [...on].every(p => p === sheet.index);
  if (allHere) return true;
  const size = rec.sheet_size;
  const hasProof = rec.sheet_label !== undefined && rec.sheet_label !== null
    && Array.isArray(size) && size.length >= 2;
  if (!hasProof) return on.size === 0;
  const lab = idStr(rec.sheet_label);
  let want = null;
  const w = pyFloat(size[0]), h = pyFloat(size[1]);
  if (w !== null && h !== null && Number.isFinite(w) && Number.isFinite(h)) {
    want = [pyRoundInt(w), pyRoundInt(h)];
  }
  const got = Array.isArray(sheet.size) ? sheet.size.map(v => pyRoundInt(Number(v))) : null;
  const sizeFits = !!(want && got && want[0] === got[0] && want[1] === got[1]);
  if (lab) return sizeFits && lab === sheet.label;
  return sizeFits && on.size === 0;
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
 *  it -- or ''. (desktop _work_area_page_words) */
export function workAreaPageWords(md, measurements, idx) {
  const recs = areaRecords(md).filter(r => r.page === idx);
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
