// THE WORKBOOK == THE DESKTOP'S, MONEY KEPT (round R5b; the estimator's
// decision of 2026-12-07, Q2: "Excel gets the desktop's sheets and columns
// with Rate and Total $ added at the right end and the GRAND TOTAL kept").
//
// The desktop's REAL export, run offscreen (tests/workbook-python-truth.py:
// TakeoffReportDialog._export_excel as it is, its save box answered, its
// message boxes and reveal_in_explorer stood in for), and the web's
// exportWorkbook on the same job, its download caught -- both files read
// back by the same openpyxl. Over the job below (every kind of item: an
// area with a Sub-group, a slope roof costed ' Labor ', a ruler, a polyline
// with a credit line filed on another floor, an older qty_per line and a
// line whose name is null (a blank Material cell, as the desktop's), a
// count named with spaces round it, an array, every pin, a grid, a tile, a
// note, a callout and a pitch marker carrying lines, a reference distance,
// a multi-sheet item whose stored total carries a run the book leaves out,
// a Group, a child shape, an item of no quantity, one named by its label,
// counted nails at two box prices, two items on no sheet, a floor, a trade
// and a Sub-group in lower case beside capitals, one Sub-group under two
// trades of one floor) and every filter
// the desktop's window has (rulers in and out, a floor, a trade, Labor
// Only, Material Only):
//
//   1. The sheets, their names, order, frozen head row and column widths.
//   2. Takeoff, Materials and All Items: every cell of the desktop's, row
//      for row and column for column -- its heads, its LABOR / MATERIAL,
//      Floor Level, Category and Sub-group bands (merged across the row),
//      every item row and "   ↳" line, its words, its Type words, its Page,
//      its Notes. A quantity the desktop writes as text the web writes as
//      the same number (the same digits under 0.00, or General), so Excel
//      can add it up; the desktop's text is that number's, to the digit.
//      Nothing of the desktop's is left out and nothing put between.
//   3. The money kept: Rate and Total $ at the right end of the Takeoff and
//      Materials sheets (the head row says so) and nowhere else; All Items
//      is the desktop's 14 columns with its own money. Under the desktop's
//      Takeoff rows only: a blank row, any line filed on the filter's floor
//      or trade under an item that is not, the rest of the whole boxes, and
//      the GRAND TOTAL -- the desktop's own Estimate Summary (its real
//      ReportCenterDialog, the same floor, trade and rulers) LABOR and
//      MATERIAL TOTALs as printed, added up; the Total $ cells above it come
//      within a cent of it. Materials: its TOTAL the sum of its cells.
//   4. Every row's money its own: each Takeoff and each Materials row's Rate
//      and Total $ are the desktop's for that item or line (its All Items
//      row, by name and parent), row by row.
//
//   5. The desktop's colours (TakeoffReportDialog._export_excel's palette):
//      every cell's fill, font colour, bold and size, the head row centred
//      and every band and data cell set to the left (v37 leftovers: the web
//      left them to Excel's General, a number to the right), and the money
//      cells at the right end in their row's colours and alignment.
//
// KNOWN (declared, counted): a quantity the desktop writes with an exponent
// ('1.23456e+06') is the same number here, and Excel's General shows it in
// plain digits.
//
// Needs the desktop source (PTT_DESKTOP_SRC), PyQt5 and openpyxl: SKIPS
// without the source.
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

let fails = 0;
let checks = 0;
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  if (fails <= 40) console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 900)}` : ''}`);
  return false;
}
const J = v => JSON.stringify(v);

// ── the job (synthetic: no client, no real sheet) ────────────────────────
const SQ = [[0, 0], [320, 0], [320, 240], [0, 240]];
const nails = (name, qty, per, boxPrice, ct = 'material', more = {}) => {
  const d = { name, qty, qty_mode: 'total', unit: 'EA', box_of: per, cost_type: ct, framing_gen: true };
  if (boxPrice !== null) d.unit_cost = boxPrice / per;
  return { ...d, ...more };
};
const line = (name, qty, unit, uc, ct = 'material', more = {}) =>
  ({ name, qty, qty_mode: 'total', unit, unit_cost: uc, cost_type: ct, ...more });
const shape = (type, name, more = {}) => ({ type, name, label: name, ppf: 10, visible: true, points: SQ, ...more });
const JOB = {
  0: [
    shape('area', 'Roof deck', { value: 243.51724, floor_level: 'Level 1', category: 'Framing', sub_category: 'Deck',
      unit_cost: 2, cost_type: 'material', notes: 'east side', purpose: 'sheathing', associated_items: [
        { name: 'Sheathing', qty: 0.03125, qty_mode: 'per_unit', unit: 'sheet', unit_cost: 30, cost_type: 'material' },
        nails('16d Common nails', 1841, 2500, 45.0),
        line('Hangers', 12, 'EA', 1.375, 'material', { purpose: 'joists', notes: 'LUS26' }),
      ] }),
    shape('slope_area', 'Roof labor', { value: 100.125, pitch: 6, floor_level: 'Level 1', category: 'Roofing',
      cost_type: 'Labor ', unit_cost: 1.5 }),
    // a priced ruler: both programs let a Measure ruler carry a rate; it is
    // in the money only when "Include dimensions" is ticked (v37 review MP-1)
    shape('distance', 'Ruler', { value: 12.5, floor_level: 'Level 1', category: 'Framing', unit_cost: 2.0 }),
    shape('polyline', 'Wall run', { value: 30.125, floor_level: 'Level 2', category: 'Framing', unit_cost: 3,
      associated_items: [line('Credit', 4, 'EA', -2.5, 'material', { floor_level: 'Level 1' }),
        { name: 'Studs', qty_per: 0.75, unit: 'EA', unit_cost: 4 }, line(null, 1, 'EA', 2)] }),
    shape('count', ' Posts ', { points: [[1, 1], [2, 2], [3, 3]], floor_level: 'Level 2', category: '', unit_cost: 25 }),
    shape('linear_count', 'Joists', { value: 7.9, spacing_in: 16, floor_level: '', category: 'Framing', unit_cost: 9 }),
    shape('window', 'W', { win_width: '3-0', win_height: '4-0', win_number: 'W1', floor_level: 'Level 1',
      category: 'Openings', unit_cost: 300, points: [[5, 5]] }),
    shape('door', 'D', { floor_level: 'Level 1', category: 'Openings', points: [[6, 6]] }),
    shape('partition', 'P', { part_width: '2x4', floor_level: 'Level 2', category: 'Openings', points: [[7, 7]] }),
    shape('header', 'H', { hdr_width: '6-0', hdr_height: '', floor_level: 'Level 2', category: 'Openings', points: [[8, 8]] }),
    shape('grid', 'Slab grid', { value: 50, floor_level: 'Level 1', category: 'Concrete', unit_cost: 4.25 }),
    shape('tile', 'Tile', { value: 120.5, floor_level: 'Level 1', category: 'Finish', tiles_needed: 140, tile_w_in: 12,
      tile_h_in: 12, pattern: 'grid', waste_pct: 10 }),
    { type: 'textnote', text: 'Check this', notes: 'a note', points: [[9, 9]],
      associated_items: [line('Note line', 2, 'EA', 5)] },
    { type: 'page_ref', name: 'A2.1', target_page: 1, points: [[10, 10]] },
    { type: 'pitch', name: 'Eave', value: 6.25, points: [[0, 0], [48, 25]],
      associated_items: [line('Flashing', 2, 'LF', 1.5)] },
    { type: 'ref_distance', name: 'Ref', value: 4, points: [[0, 0], [10, 0]] },
    { type: 'group', name: 'A group', group_id: 'g-1' },
    shape('area', 'Child run', { value: 9, group_child: true, floor_level: 'Level 1', category: 'Framing' }),
    shape('area', 'Zero pad', { value: 0, floor_level: 'Level 1', category: 'Concrete', unit_cost: 5,
      associated_items: [line('Bags', 3, 'EA', 7)] }),
    { ...shape('area', '', { value: 12.345, floor_level: 'Level 2', category: 'Framing', sub_category: 'Deck' }), label: 'Label only' },
    // The order of the bands is Python's sorted(), by code point: a floor,
    // a trade and a Sub-group in lower case come AFTER the capitals
    // ('Level 2' before 'basement', 'Roofing' before 'carpentry', 'Deck'
    // before 'beam'), where a language order puts them first.
    shape('polyline', 'Sill', { value: 42.25, floor_level: 'basement', category: 'Framing', unit_cost: 1.1,
      associated_items: [line('Anchor bolts', 14, 'EA', 1.6)] }),
    shape('area', 'Blocking run', { value: 20, floor_level: 'Level 1', category: 'carpentry', unit_cost: 1,
      associated_items: [line('Blocks', 10, 'EA', 0.8)] }),
    shape('area', 'Beam pocket', { value: 6, floor_level: 'Level 2', category: 'Framing', sub_category: 'beam',
      unit_cost: 2, associated_items: [line('Shims', 4, 'EA', 0.25),
        line('Hold-downs', 2, 'EA', 9.5, 'material', { sub_category: 'Deck' })] }),
    // A multi-sheet item whose stored total still carries a run the book
    // leaves out (on page 1, traced on a version 'rv-left' the sheet is not
    // counted from): 50 own + 30 + 120 stored as 200. The desktop holds 80
    // (_sync_group, run first by the harness); the web counts 80 too
    // (asCounted) -- its Qty, its line's 40 LF and their money.
    shape('area', 'Long deck', { value: 200, own_value: 50, group_id: 'g-long', floor_level: 'Level 2',
      category: 'Framing', unit_cost: 1.5, associated_items: [
        { name: 'Joist tape', qty: 0.5, qty_mode: 'per_unit', unit: 'LF', unit_cost: 0.2, cost_type: 'material' }] }),
    // One Sub-group under two trades of one floor: 'Deck' under Level 1's
    // Framing and again under its Roofing, with a trade of no Sub-group
    // between them -- the desktop's band says 'Deck' twice, on both sheets.
    shape('area', 'Underlayment', { value: 88.5, floor_level: 'Level 1', category: 'Roofing', sub_category: 'Deck',
      unit_cost: 0.75, associated_items: [line('Felt', 2, 'roll', 31)] }),
  ],
  1: [
    shape('area', 'Floor B', { value: 768, floor_level: 'Level 2', category: 'Framing', unit_cost: 0.5,
      associated_items: [nails('16d Common nails', 1300, 2500, 50.0), line('Framing labor', 768, 'sq ft', 1.25, 'labor'),
        line('Screws', 300, 'EA', 0.05, 'material', { category: 'Hardware', floor_level: 'Level 1' })] }),
    shape('area', 'Labor pad', { value: 64.5, floor_level: 'Level 2', category: 'Concrete', cost_type: 'labor',
      unit_cost: 2.0 }),
    shape('area', 'Long deck', { value: 30, group_id: 'g-long', group_child: true, floor_level: 'Level 2',
      category: 'Framing' }),
    shape('area', 'Long deck', { value: 120, group_id: 'g-long', group_child: true, rev_id: 'rv-left',
      floor_level: 'Level 2', category: 'Framing' }),
  ],
  '-1000': [
    { type: 'standalone', name: 'Spare nails', qty: 2.5, unit: 'BOX', unit_cost: 10, floor_level: 'Level 1',
      category: 'Hardware' },
    { type: 'standalone', name: 'Blocking', qty: 1234565, unit: '', floor_level: '', category: '' },
  ],
};

// ── the desktop's ────────────────────────────────────────────────────────
const CASES = [
  { id: 'all', dims: true },
  { id: 'noRulers', dims: false },
  { id: 'level1', dims: false, floor: 'Level 1' },
  { id: 'level2', dims: true, floor: 'Level 2' },
  { id: 'framing', dims: false, trade: 'Framing' },
  { id: 'hardware', dims: false, trade: 'Hardware' },
  { id: 'labor', dims: true, ctype: 'labor' },
  { id: 'material', dims: false, ctype: 'material' },
  // Reports > Export Excel… (runAction: exportWorkbook(app.project,
  // pageFinalLabel), no filters). The desktop reaches its workbook only
  // through the Report Center, whose "Include dimensions" is off until he
  // ticks it: the same file, and its GRAND TOTAL the Estimate's (v37 MP-1)
  { id: 'menu', dims: false, menu: true },
];
const work = await mkdtemp(path.join(os.tmpdir(), 'ptt-workbook-'));
function python(args, input = null) {
  return new Promise((resolve, reject) => {
    const p = execFile('python', ['-B', path.join(here, 'workbook-python-truth.py'), ...args],
      { maxBuffer: 1 << 28, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (err, o, errText) => {
        if (!String(o || '').trim()) { reject(new Error(errText || (err && err.message) || 'no output')); return; }
        resolve(JSON.parse(o));
      });
    if (input !== null) p.stdin.end(JSON.stringify(input));
  });
}
const desk = await python([DESKTOP_SRC], { job: JOB, cases: CASES, work });
if (desk.error) {
  console.log(`    FAIL the desktop's Excel export could not be run:\n    ${desk.error}`);
  console.log('\n1 check FAILED');
  process.exit(1);
}

// ── the web's ────────────────────────────────────────────────────────────
let blob = null;
globalThis.document = {
  createElement: () => ({ click() {}, remove() {}, set href(v) {}, set download(v) {} }),
  body: { appendChild() {} },
};
globalThis.URL.createObjectURL = b => { blob = b; return 'blob:x'; };
globalThis.URL.revokeObjectURL = () => {};
const R = await import('../js/ui/reports.js');
const H = await import('../js/ui/report-html.js');
const { Project } = await import('../js/core/project.js');
const { pyFixed } = await import('../js/core/pyformat.js');
const project = () => {
  const p = new Project();
  p.loadFrom({ metadata: { project_name: 'Job', page_labels: ['X1.0', 'X2.0'], dpi: 150 },
    measurements: structuredClone(JOB), annotations: {}, pageCount: 2 });
  return p;
};
const label = i => `X${i + 1}.0`;
const webFilters = c => ({ floor: c.floor ?? null, category: c.trade ?? null, costType: c.ctype || 'all',
  includeDims: c.dims });
const files = {};
for (const c of CASES) {
  blob = null;
  if (c.menu) await R.exportWorkbook(project(), label);
  else await R.exportWorkbook(project(), label, webFilters(c));
  ok(`${c.id}: the web writes a workbook`, !!blob);
  if (!blob) continue;
  files[c.id] = path.join(work, `web-${c.id}.xlsx`);
  await writeFile(files[c.id], Buffer.from(await blob.arrayBuffer()));
}
const read = await python(['--read', ...Object.values(files)]);
const web = Object.fromEntries(Object.entries(files).map(([id, f]) => [id, read[f]]));

// ── compared ─────────────────────────────────────────────────────────────
const blank = v => v === null || v === undefined || v === '';
const isNum = v => typeof v === 'number';
const MONEY_HEAD = ['Rate', 'Total $'];
const letter = n => String.fromCharCode(65 + n);
// the cells the desktop writes f"{v:.2f}" (value_and_unit): an item's Qty /
// Value, and a line's Parent Qty, of an area or a length
const FIXED2_TYPES = new Set(['Area', 'Slope Area', 'Grid', 'Tile', 'Distance', 'Polyline']);
const FIXED2_COLS = new Set(['Qty / Value', 'Parent Qty']);
let fixed2Cells = 0;
let styled = 0;
let known = 0;
let cells = 0;
let bands = 0;
let moneyRows = 0;
/** A web cell against the desktop's: the same text, or the same number --
 *  the desktop's text that number's digits (under 0.00 its two places).
 *  `fixed2`: the desktop writes this cell to two places, always (an area's
 *  or a length's f"{v:.2f}"), so only 0.00 shows it: General would show
 *  12.5 where the desktop's text is 12.50. */
function sameCell(w, fmt, d, fixed2 = false) {
  if (blank(d)) return blank(w);
  if (!isNum(w)) return w === d;
  if (isNum(d)) return w === d;
  if (typeof d !== 'string' || Number(d) !== w) return false;
  if (fmt === '0.00') return d === pyFixed(w, 2);
  if (fixed2) return false;
  if (fmt !== 'General') return false;
  if (/e/.test(d)) known += 1;            // KNOWN: General shows plain digits
  return true;
}
const moneyOf = s => {
  const all = String(s || '').match(/\$-?[\d,]+\.\d\d(?!\d)/g) || [];
  return all.length ? Number(all[all.length - 1].replace(/[$,]/g, '')) : 0;
};
for (const c of CASES) {
  const d = desk.cases[c.id];
  const w = web[c.id];
  const tag = `${c.id}:`;
  if (!ok(`${tag} the desktop exported (${d && d.said})`, d && d.book && J(d.said) === J(['Export Complete'])) || !w) continue;
  ok(`${tag} the sheets, in the desktop's order`, J(w.sheets.map(s => s.name)) === J(d.book.sheets.map(s => s.name)),
    J(w.sheets.map(s => s.name)));
  for (const ds of d.book.sheets) {
    const ws = w.sheets.find(s => s.name === ds.name);
    if (!ws) continue;
    const st = `${tag} ${ds.name}`;
    const nD = ds.rows[0].length;
    const money = ds.name !== 'All Items';
    ok(`${st}: the head row frozen, as the desktop's`, ws.freeze === ds.freeze && ds.freeze === 'A2', `${ws.freeze} vs ${ds.freeze}`);
    ok(`${st}: the desktop's column widths`, Object.entries(ds.widths).every(([k, v]) => ws.widths[k] === v),
      `${J(ws.widths)} vs ${J(ds.widths)}`);
    ok(`${st}: the desktop's heads${money ? ', then Rate and Total $ at the right end' : ', and no more'}`,
      J(ws.rows[0]) === J([...ds.rows[0], ...(money ? MONEY_HEAD : [])]), J(ws.rows[0]));
    // every row of the desktop's, cell for cell, in its place
    let bad = 0;
    for (let r = 1; r < ds.rows.length; r += 1) {
      const wr = ws.rows[r] || [];
      for (let k = 0; k < nD; k += 1) {
        cells += 1;
        const fixed2 = FIXED2_COLS.has(ds.rows[0][k]) && FIXED2_TYPES.has(ds.rows[r][4]);
        if (fixed2) fixed2Cells += 1;
        if (!sameCell(wr[k], (ws.formats[r] || [])[k], ds.rows[r][k], fixed2)) {
          bad += 1;
          if (bad <= 6) ok(`${st} row ${r + 1} ${ds.rows[0][k]}: the desktop's cell`, false,
            `${J(wr[k])} (${(ws.formats[r] || [])[k]}) vs ${J(ds.rows[r][k])}\n         web row ${J(wr)}\n         desk row ${J(ds.rows[r])}`);
        }
      }
      // the money cells: on an item's or a line's row only, numbers
      if (money) {
        const extra = wr.slice(nD);
        const isBand = ds.merged.includes(`A${r + 1}:${letter(nD - 1)}${r + 1}`);
        if (isBand) bands += 1;
        if (!extra.every(v => blank(v) || (!isBand && isNum(v)))) {
          bad += 1;
          ok(`${st} row ${r + 1}: Rate and Total $ hold money or nothing, and nothing on a band`, false, J(wr));
        }
        if (extra.some(isNum)) moneyRows += 1;
      }
    }
    ok(`${st}: every one of the desktop's ${ds.rows.length - 1} rows, cell for cell`, bad === 0, `${bad} differing`);
    // ...in the desktop's colours: every cell of its, the head row's too,
    // the fill, the font's colour, bold and size (a band's under its merge
    // is its first cell's), and its alignment -- the head row centred, every
    // other cell to the left; and the money cells at the right end wear
    // their row's, the desktop's last cell's
    let badStyle = 0;
    for (let r = 0; r < ds.rows.length; r += 1) {
      const want = ds.styles[r] || [];
      const got = (ws.styles || [])[r] || [];
      const paint = s => (s ? J(s.slice(0, 5)) : 'merged');
      for (let k = 0; k < got.length; k += 1) {
        const d = k < nD ? want[k] : (want[nD - 1] && want[0] ? want[nD - 1] : null);
        if (k >= nD && !d) continue;                   // (a band's merge)
        styled += 1;
        if (paint(got[k]) !== paint(d)) {
          badStyle += 1;
          if (badStyle <= 4) ok(`${st} row ${r + 1} ${ds.rows[0][k] ?? MONEY_HEAD[k - nD]}: the desktop's colours`, false,
            `${J(got[k])} vs ${J(d)}  (row ${J(ws.rows[r])})`);
        }
      }
    }
    ok(`${st}: every cell in the desktop's colours and alignment`, badStyle === 0, `${badStyle} differing`);
    // the bands merged across the whole row, the money columns too
    const nW = nD + (money ? 2 : 0);
    const want = ds.merged.map(m => m.replace(/^A(\d+):[A-Z]+(\d+)$/, (_, a, b) => `A${a}:${letter(nW - 1)}${b}`)).sort();
    ok(`${st}: the desktop's bands, merged across the row`, J([...ws.merged].sort()) === J(want),
      `${J(ws.merged)} vs ${J(want)}`);
    if (ds.name === 'All Items') {
      ok(`${st}: the desktop's rows and no more`, ws.rows.length === ds.rows.length, `${ws.rows.length} vs ${ds.rows.length}`);
      continue;
    }
    // under the desktop's rows: what the web adds
    const tail = ws.rows.slice(ds.rows.length);
    const sumAbove = rows => rows.reduce((n, row) => n + (isNum(row[nD + 1]) ? row[nD + 1] : 0), 0);
    if (ds.name === 'Takeoff') {
      const grand = tail[tail.length - 1] || [];
      const mid = tail.slice(1, -1);
      ok(`${st}: under the desktop's rows a blank row, then the GRAND TOTAL last`,
        tail.length >= 2 && tail[0].every(blank) && grand[0] === 'GRAND TOTAL'
        && grand.slice(1, nD + 1).every(blank), J(tail));
      ok(`${st}: between them only lines filed here under an item that is not, and the rest of the whole boxes`,
        mid.every(row => (/^ {3}↳ /.test(row[3] || '') && /^\(material of /.test(row[8] || ''))
          || row[3] === 'Counted nails and screws: the rest of the whole boxes'), J(mid));
      const held = isNum(grand[nD + 1]) ? grand[nD + 1] : 0;
      const p = project();
      const items = R.collectItems(p, label, webFilters(c));
      ok(`${st}: GRAND TOTAL is the Estimate's own figure (H.grandMoney), to the cent`,
        held === (H.moneyShows(H.grandMoney(items, R.poolPlanOf(p))) ? H.grandMoney(items, R.poolPlanOf(p)) : 0),
        `${held}`);
      if (d.sections) {
        const deskGrand = d.sections.reduce((n, [, s]) => n + moneyOf(s), 0);
        ok(`${st}: GRAND TOTAL == the desktop Estimate's LABOR and MATERIAL TOTALs as printed, added up`,
          Math.abs(held - deskGrand) < 0.005, `${held} vs ${J(d.sections)}`);
      }
      const above = sumAbove(ws.rows.slice(1, -1));
      ok(`${st}: ...within a cent of the Total $ cells above it`, Math.abs(above - held) <= 0.01 + 1e-9, `${above} vs ${held}`);
      if (c.floor || c.trade) {
        const filed = items.filter(e => e.standaloneMat).length;
        ok(`${st}: each line filed here under an item that is not, a row of its own`,
          mid.filter(row => /^ {3}↳ /.test(row[3] || '')).length === filed, `${filed} lines`);
      }
    } else {
      const total = tail[tail.length - 1] || [];
      // (a sheet with no line on it, and no boxes to buy, ends at its heads)
      ok(`${st}: under the desktop's rows a blank row, the rest of the whole boxes, and the TOTAL last`,
        (tail.length === 0 && ds.rows.length === 1)
        || (tail.length >= 2 && tail[0].every(blank) && total[0] === 'TOTAL'
        && tail.slice(1, -1).every(row => row[6] === 'Counted nails and screws: the rest of the whole boxes')), J(tail));
      ok(`${st}: TOTAL is the sum of the Total $ cells above it`,
        Math.abs((isNum(total[nD + 1]) ? total[nD + 1] : 0) - sumAbove(ws.rows.slice(1, -1))) < 1e-9, J(total));
    }
  }
}
// Each Takeoff row's money is the desktop's own for that item or line: its
// row on the desktop's All Items sheet (by name and parent), ItemUnitCost
// round(rate, 4) and ItemTotalCost round(qty * rate, 2) -- and a row with
// no money here has none there, but for the lines of a note, a callout or
// a pitch marker, which no report prices (the desktop's export lists them).
const { pyRound } = await import('../js/core/pyformat.js');
let priced = 0;
for (const c of CASES) {
  const d = desk.cases[c.id];
  const w = web[c.id];
  if (!d || !d.book || !w) continue;
  const all = d.book.sheets.find(s => s.name === 'All Items').rows.slice(1);
  const strip = v => String(v ?? '').trim();
  const deskRow = (name, parent) => all.filter(r => strip(r[0]) === name && strip(r[1]) === parent);
  const tk = w.sheets.find(s => s.name === 'Takeoff').rows;
  const nDesk = d.book.sheets.find(s => s.name === 'Takeoff').rows.length;
  let parent = '';
  let parentType = '';
  const used = new Set();
  for (let r = 1; r < nDesk; r += 1) {
    const row = tk[r] || [];
    if (blank(row[4])) continue;                       // a band
    const isLine = /^ {3}↳ /.test(row[3] || '');
    const name = isLine ? strip(row[3].replace(/^ {3}↳ /, '')) : strip(row[3]);
    if (!isLine) { parent = name; parentType = row[4]; }
    // (a line of no name: "↳ None" here, the desktop's f-string; its All
    // Items name is its stored null, a blank cell)
    const cands = [...deskRow(name, isLine ? parent : ''), ...(isLine && name === 'None' ? deskRow('', parent) : [])]
      .filter(x => !used.has(x));
    const dr = cands[0];
    if (dr) used.add(dr);
    const [rate, cost] = [row[9], row[10]];
    if (isNum(cost) || isNum(rate)) {
      priced += 1;
      ok(`${c.id}: Takeoff row ${r + 1} (${row[3]}): its Rate and Total $ are the desktop's for it`,
        !!dr && (isNum(rate) ? pyRound(rate, 4) === dr[11] : blank(dr[11]))
        && (isNum(cost) ? pyRound(cost, 2) === dr[12] : blank(dr[12])), `${J([rate, cost])} vs ${J(dr)}`);
    } else {
      ok(`${c.id}: Takeoff row ${r + 1} (${row[3]}): no money here, none there (or a line no report prices)`,
        !dr || blank(dr[12]) || (isLine && ['Textnote', 'Page_Ref', 'Pitch'].includes(parentType)), J(dr));
    }
  }
}
ok("...rows with money compared with the desktop's own", priced > 40, String(priced));

// ...and each Materials row's money is its OWN line's: the desktop's All
// Items row of that line (Material by name, Parent Item by name), its
// ItemUnitCost and ItemTotalCost -- row by row, so money that moved to
// another line's row (two lines of one item swapped, each line one along)
// is caught here, where a TOTAL that adds up the same cells cannot see it.
let matPriced = 0;
for (const c of CASES) {
  const d = desk.cases[c.id];
  const w = web[c.id];
  if (!d || !d.book || !w) continue;
  const all = d.book.sheets.find(s => s.name === 'All Items').rows.slice(1);
  const strip = v => String(v ?? '').trim();
  const mt = w.sheets.find(s => s.name === 'Materials').rows;
  const nDesk = d.book.sheets.find(s => s.name === 'Materials').rows.length;
  const used = new Set();
  for (let r = 1; r < nDesk; r += 1) {
    const row = mt[r] || [];
    if (blank(row[4])) continue;                       // a band
    const [parent, parentType, name] = [strip(row[3]), row[4], strip(row[6])];
    const dr = all.find(x => !used.has(x) && x[3] === 'Material' && strip(x[0]) === name && strip(x[1]) === parent);
    if (dr) used.add(dr);
    const [rate, cost] = [row[10], row[11]];
    const tag = `${c.id}: Materials row ${r + 1} (${row[6]} of ${row[3]})`;
    if (isNum(cost) || isNum(rate)) {
      matPriced += 1;
      ok(`${tag}: its Rate and Total $ are the desktop's for that line`,
        !!dr && (isNum(rate) ? pyRound(rate, 4) === dr[11] : blank(dr[11]))
        && (isNum(cost) ? pyRound(cost, 2) === dr[12] : blank(dr[12])), `${J([rate, cost])} vs ${J(dr)}`);
    } else {
      ok(`${tag}: no money here, none there (or a line no report prices)`,
        !dr || blank(dr[12]) || ['Textnote', 'Page_Ref', 'Pitch'].includes(parentType), J(dr));
    }
  }
}
ok("...Materials rows with money compared with the desktop's own, line by line", matPriced > 40, String(matPriced));

// the job is the case: the bands in code-point order differ from a
// language's, and a Sub-group's band comes again under a second trade
// (the MATERIAL section's bands: LABOR has its own floors before it)
const bandsOf = (book, sheet) => {
  const col = book.sheets.find(s => s.name === sheet).rows.map(r => String(r[0] ?? ''));
  return col.slice(col.indexOf('MATERIAL') + 1)
    .filter(t => /^( {2}Floor Level: | {4}Category: | {6}\S)/.test(t));
};
for (const sheet of ['Takeoff', 'Materials']) {
  const b = web.all ? bandsOf(web.all, sheet) : [];
  const floors = b.filter(t => t.startsWith('  Floor Level: ')).map(t => t.slice(15));
  const L = floors.lastIndexOf('Level 2');
  ok(`the job: on the ${sheet} sheet, 'basement' comes after 'Level 2' (by code point; a language order puts it first)`,
    L >= 0 && floors.indexOf('basement') > L, J(floors));
  const i1 = b.indexOf('  Floor Level: Level 1');
  const l1 = b.slice(i1 + 1, b.findIndex((t, k) => k > i1 && t.startsWith('  Floor Level: ')));
  const cats = l1.filter(t => t.startsWith('    Category: ')).map(t => t.slice(14));
  ok(`the job: on the ${sheet} sheet, Level 1's 'carpentry' comes after its 'Roofing'`,
    cats.indexOf('carpentry') > cats.indexOf('Roofing') && cats.indexOf('Roofing') >= 0, J(cats));
  ok(`the job: on the ${sheet} sheet, Level 1 says the Sub-group 'Deck' under Framing and again under Roofing`,
    l1.filter(t => t === '      Deck').length >= 2, J(l1));
}
// the job is the case: a multi-sheet item whose stored total (200) still
// carries a run the book leaves out, which the desktop holds as 80 -- and
// both sheets say 80 sq ft and its line 40 LF
ok("the job: the desktop's _sync_group holds the multi-sheet item at 80 (its left-out run not added), stored 200",
  desk.synced && desk.synced['g-long'] === 80 && JOB[0].find(m => m.group_id === 'g-long').value === 200, J(desk.synced));
{
  const tk = web.all ? web.all.sheets[0].rows : [];
  const r = tk.findIndex(x => x[3] === 'Long deck');
  ok('the job: the Takeoff sheet says Long deck 80.00 sq ft, its Joist tape 40 (0.5 per LF)',
    r > 0 && tk[r][5] === 80 && /^40 {2}\(0\.5 per LF\)$/.test(String(tk[r + 1] && tk[r + 1][5])), J([tk[r], tk[r + 1]]));
}
// the job is the case: it has bands, money, a credit and a rest row
const allTk = web.all && web.all.sheets[0].rows;
ok('the job: the Takeoff sheet carries a credit, a price per nail and the rest of the whole boxes',
  !!allTk && allTk.some(r => isNum(r[10]) && r[10] < 0) && allTk.some(r => isNum(r[9]) && r[9] > 0 && r[9] < 0.05)
  && allTk.some(r => r[3] === 'Counted nails and screws: the rest of the whole boxes'));
ok('the job: a floor filter files a line under an item on another floor (Credit, Screws on Level 1)',
  !!web.level1 && web.level1.sheets[0].rows.filter(r => /^ {3}↳ (Credit|Screws)$/.test(r[3] || '') && /^\(material of/.test(r[8] || '')).length === 2);
ok('the job: the desktop lists a note, a callout and a pitch marker, and the web does too',
  !!allTk && ['Textnote', 'Page_Ref', 'Pitch'].every(t => allTk.some(r => r[4] === t)));

// Reports > Export CSV… goes the same way: the menu's call (no filters)
// writes the Report Center's default file, rulers left out, as the desktop's
// Data Tables CSV with "Include dimensions" off (v37 MP-1)
{
  const csvOf = async filters => {
    blob = null;
    if (filters === undefined) R.exportCsv(project(), label);
    else R.exportCsv(project(), label, filters);
    return blob ? await blob.text() : null;
  };
  const menu = await csvOf(undefined);
  const off = await csvOf({ includeDims: false });
  const on = await csvOf({ includeDims: true });
  ok("Export CSV…: the menu's file is the Report Center's default (rulers left out)",
    menu !== null && menu === off, menu);
  ok('...and ticking Include dimensions adds the ruler (the job is the case)',
    on !== null && on !== off && /\nRuler,/.test(on) && !/\nRuler,/.test(off || ''));
}

await rm(work, { recursive: true, force: true });
ok("the job: areas and lengths (held to the desktop's two places, under 0.00) on both sheets", fixed2Cells > 60,
  String(fixed2Cells));
console.log(`   (${cells} cells of the desktop's compared, ${fixed2Cells} of them two places always, ${styled} cells' colours, ${bands} bands, ${moneyRows} rows with money, every one aligned as the desktop's; KNOWN: ${known} quantities the desktop writes with an exponent, the same number here)`);
console.log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- the workbook is the desktop's (${DESKTOP_SRC}), cell for cell, with Rate and Total $ at the right end and the Estimate's GRAND TOTAL`);
process.exit(fails ? 1 : 0);
