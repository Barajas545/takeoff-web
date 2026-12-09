// The Report Center's money on one job == the desktop 3.10's REAL
// ReportCenterDialog, run offscreen (tests/report-center-python-truth.py sets
// its own combos and ticks and asks _build_html; nothing lifted or copied).
//
// The job is the case the reports are hardest on: counted nail lines at two
// box prices, an unpriced one, a screw line filed under its own trade, a
// labor item carrying nails, an older item's own BOX line -- and a counted
// line whose own floor differs from its item's (the desktop keeps a floor he
// set on a line). Over every report x floor x trade x Materials x grouping:
//
//   1. Estimate / Material Takeoff / Labor Estimate: each section's TOTAL
//      (whole boxes at the box price) and the sentence under it. A floor or
//      trade its item does not match still reports a line that does match,
//      as a row of its own (desktop _collect's standalone_mat).
//   2. Quantity Summary: each box row and each section's money, with the
//      Materials tick on or off (the desktop merges the lines either way).
//   3. Material List: the nail band, boxed per the filter.
//   4. The Floor and Trade choices (a line's own trade is one).
//   5. The Excel export (the desktop's sheets with Rate and Total $ at the
//      right end, round R5b; tests/workbook-truth.mjs holds every cell of
//      them to the desktop's own): GRAND TOTAL == the Estimate's (== the
//      desktop's sections added up), a counted line's price per nail to its
//      places and its Notes the line's own, each total its column's sum;
//      the rest-of-the-boxes row's Notes == the Estimate's sentence word for
//      word. GRAND
//      TOTAL again on the job with a counted line costed LABOR, whose boxes
//      the desktop buys apart from the MATERIAL section's.
//
// And a second job for desktop 3.10, whose boxes are shared across NAMES
// only for one nail at one box price, decided once over the whole job: the
// 16d under his yard's name at the same price (one set of boxes) and priced
// two ways on the job (alone everywhere, said so on one floor), an 8d named
// twice at one price but one line Labor (apart), screws at a box price that
// is not a whole number of cents (apart, said so), and an older item's own
// box line of the 16d under the yard's name -- every report x floor x trade
// again, and the workbook's GRAND TOTAL.
//
// And two small jobs: (6) three shares a running + adds to a cent more than
// Python's sum() does -- every amount in a sentence is added as the desktop
// adds it; (7) a job with a LABOR section whose products of one screw sit
// in both sections -- the rest row's Notes are the Estimate's sentence
// under each total, never one sentence over both sections' boxes.
//
// And the rest row's money against its own Notes, on every job: the cell,
// rounded as Python rounds it, is the money the Notes name for the row --
// the one section's other part, or with two sections the last sentence's
// total (each section's part is rounded on its own, so the two can add up
// to a cent apart: (8) a job where they do, whose row is Python's own sum of
// the sections' box money less the lines' shares, to the last bit). An
// older item's box lines are said once in the row, not once per section.
//
// And the estimator's decision of 2026-12-05 -- MATCH THE DESKTOP:
//   9. the Quantity Summary's section totals word for word: money alone
//      ("MATERIAL TOTAL: $X"), only with the costs shown, "$0.00" for a
//      section not priced when the other is, none on a job priced nowhere;
//  10. a job with items and lines on no floor and no trade (one floor of
//      spaces): every report, filtered to the blank floor and trade too,
//      both groupings, Materials and Subtotals on and off -- each group
//      heading, Subtotal and Total row in print order ("(No Floor Level)",
//      "Total (No Floor Level): ...", "Subtotal (Uncategorized): ..."), the
//      Material List's floor and room bands for every line, the money and
//      the workbook's GRAND TOTAL;
//  11. the same groups and rows on the first two jobs;
//  12. cost types: 'Labor', ' LABOR ', 'labor ' are LABOR and 'Material',
//      'sub', blank and none MATERIAL (one predicate, isLaborCost). The
//      desktop 3.10 leaves odd values out of both sections (KNOWN), so the
//      odd job is compared with the desktop on the same job written as the
//      rule reads it -- every case, the workbook, the CSV's ItemCostType.
//      With a desktop source that follows the rule (3.11, which has
//      _is_labor) it is also compared as it is, every case and the
//      workbook. 12b: a second job with every way a cost type is written
//      ('Labor', 'LABOR', ' labor ', blank, null, none, 'material',
//      'Material', 'x') on items, lines and counted nails and screws whose
//      boxes are shared by name -- the same comparisons;
//  13. rows by name in small letters, as Python sorts text;
//  14. a row with no name named as the desktop's _collect names it --
//      '(unnamed)' for an item, '(material)' for a line, under its item, on
//      a row of its own and on the Material List -- names trimmed, and every
//      report sorting and adding the rows up by that name;
//  15. the Quantity Summary on every job: every row in its section, its
//      quantity, unit, money, count of lines and words == the desktop's.
//
// And the estimator's decisions of 2026-12-05, the second pass:
//  16. an ITEM priced negative or zero is no money (desktop rate_for_report:
//      blank Rate and Total, nothing added), a LINE priced negative is a
//      credit as the desktop's _collect prices it ($-40.00, taken off its
//      totals; a counted one has no box price and its nails are boxed as
//      unpriced) -- every report x floor x trade x tick x grouping, the
//      workbook, and the CSV's rows and text against the desktop's own
//      TakeoffReportDialog._collect_items and csv.writer;
//  16b. "show the credit everywhere" (his decision of 2026-12-05, desktop
//      3.11's _money_shows / _carries_money): a total prints its money
//      whenever it is not zero to the cent -- a subtotal, a section TOTAL,
//      a Quantity Summary total, the GRAND TOTAL and the workbook's totals
//      print a credit, "$-250.00"; a report whose only money is a credit
//      has its Rate and Total columns; the GRAND TOTAL is the section totals
//      printed above it added up, nothing said under it; a total of exactly
//      zero (prices that cancel, to the cent or to a float's last bit)
//      prints none, never "$0.00" in a grouped total or "$-0.00" anywhere.
//      KNOWN: a 3.10 source printed no money in a total of zero or less and
//      no money columns on a credit-only report; against it the web is held
//      to what that rule makes of the web's own report (webFor), and
//      exactly to every other word, row and amount -- which means a
//      credit's AMOUNT in a Subtotal or a floor / trade Total is never
//      checked against 3.10 (it prints none there): only a 3.11 source
//      checks it, and the run against 3.10 says so;
//  16c. the 3.11 review of 16b: a counted nail line priced below zero (its
//      subtotals carry its money, the section total buys its boxes at no
//      price and the sentence under it says so; a labor item carrying one
//      says its LABOR total is that much more), and the workbook's rest of
//      the whole boxes taking that money back out, so its GRAND TOTAL is
//      the Estimate's and the Items footer's (it was $-2.40 against no
//      money); the GRAND TOTAL its sections AS PRINTED added up, to the
//      cent ($10.01 + $-5.00 = $5.01, where the raw lines made $5.00); the
//      Items footer's cents for an amount under half a dollar ("$-0.40",
//      never "$-0"); a money cell never "$-0.00", and a report whose only
//      money rounds to nothing with no money columns -- every report, floor,
//      trade and tick against the desktop's;
//  18. (v37, the estimator's decision of 2026-12-07) the Items list's
//      footer under its floor and group filters == the Estimate filtered
//      to the same floor and trade, to the cent, == the desktop's: the
//      scout's job ($187.00, where the listed item alone is $135.00), a
//      floor and group that list nothing while lines are filed there
//      ("0 items · $..."), one where nothing is at all, floors whose end
//      characters only Python's strip() or only JS's trim() takes, and the
//      first two jobs; the footer's words and hover text; LAB stays the
//      listed items' money, said so; and the Report Center's Floor and
//      Trade choices and the filtered Estimate's groups and rows on these
//      jobs == the desktop's (floors stripped as Python strips them);
// 18b. the footer under those filters on jobs whose items not listed carry
//      lines it must count or must not (a multi-sheet item and its child
//      shape, a stale master value, a revision not booked, another
//      takeoff's item, a Measure ruler, a Group container, a count with no
//      points) == the web Estimate == the desktop's over the store it hands
//      its Report Center;
// 19c. (v37 R6b review) an area's report and the whole takeoff's on a job
//      traced on a revision, booked and not: the desktop's dialog handed
//      its window's OWN counted_filter (and revision_label), composed with
//      _takeoff_keep / _work_area_keep as _open_report composes it, word
//      for word -- what counts, the line over the totals and the closing
//      "Not counted" bands, other versions and waiting, in the desktop's
//      own markup with no translation (Kitchen's never naming work outside
//      it); and a
//      two-sheet item whose run lies outside the area's store, re-added by
//      the whole job's counting model;
//  on every job, every grouped report's rows and the lines under them --
//  name, quantity, unit, Rate and Total cells as printed -- and the
//  Material List: no Subtotal row under a room (the desktop has none),
//  nothing but its bands, column heads and lines.
//
// Needs the desktop source (PTT_DESKTOP_SRC) and PyQt5: SKIPS without the
// source. PTT_DESKTOP_SRC names any pdf_fast_viewer.py -- the published 3.10
// or a 3.11 build's (its framing.py beside it): one that reads cost types by
// the rule is compared on the odd jobs as they are, every case; one that
// shows a credit in a total (3.11's _money_shows) is compared on every
// credit as it is, with no KNOWN difference at all.
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

let fails = 0;
let checks = 0;
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return;
  fails += 1;
  if (fails <= 40) console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 900)}` : ''}`);
}
const J = v => JSON.stringify(v);

// ── the job (synthetic: no client, no real sheet) ────────────────────────
function nails(name, qty, per, boxPrice, ct = 'material', more = {}) {
  const d = { name, qty, qty_mode: 'total', unit: 'EA', box_of: per, cost_type: ct, framing_gen: true };
  if (boxPrice !== null) d.unit_cost = boxPrice / per;
  return { ...d, ...more };
}
const line = (name, qty, unit, uc, ct = 'material', more = {}) =>
  ({ name, qty, qty_mode: 'total', unit, unit_cost: uc, cost_type: ct, ...more });
const item = (name, floor, cat, mats, ct = 'material', uc = 0) => ({
  type: 'area', name, label: name, floor_level: floor, category: cat, cost_type: ct, value: 768,
  ppf: 10, visible: true, unit_cost: uc, points: [[0, 0], [320, 0], [320, 240], [0, 240]],
  associated_items: mats,
});
const JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [
    line('2x10 joist', 100, 'LF', 2.0),
    nails('16d Common nails', 1841, 2500, 45.0),
    nails('8d nails', 900, 5000, null),
    line('Framing labor', 768, 'sq ft', 1.25, 'labor'),
  ], 'material', 0.5),
  item('Floor B', 'Level 2', 'Framing', [
    line('2x10 joist', 80, 'LF', 2.0),
    nails('16d Common nails', 1300, 2500, 50.0),
    // his own floor on a counted line (the desktop keeps it)
    nails('16d Common nails', 700, 2500, 45.0, 'material', { floor_level: 'Level 1' }),
    nails('SDS screws', 130, 100, 30.0, 'material', { category: 'Hardware' }),
  ]),
  item('Deck labor', 'Level 1', 'Decking', [
    nails('16d Common nails', 400, 2500, 45.0),
    line('Deck labor', 200, 'sq ft', 3.0, 'labor'),
  ], 'labor', 1.0),
  item('Old floor', 'Level 1', 'Framing', [
    line('16d Common nails', 2, 'BOX', 40.0),
    line('Plywood', 24, 'EA', 30.0),
  ]),
] };

// desktop 3.10: one nail under several names (the engine's key names the nail)
const K16 = '16d gun nail 3-1/2x.131 2500ct|GN16D|EA|nails';
const K8 = '8d gun nail 2-3/8x.113 5000ct|GN8D|EA|nails';
const KSDS = 'SDS screw 1/4x2-1/2|SDS25212|EA|screws';
const NAIL_310_JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [
    nails('16d Common nails', 1841, 2500, 45.0, 'material', { framing_key: K16 }),
    nails('16D YARD SKU 4471', 700, 2500, 45.0, 'material', { framing_key: K16 }),
    nails('8d nails', 600, 5000, 49.99, 'material', { framing_key: K8 }),
    nails('8D YARD', 615, 5000, 49.99, 'labor', { framing_key: K8 }),
    nails('SDS A', 130, 100, 14.9625, 'material', { framing_key: KSDS, category: 'Hardware' }),
  ]),
  item('Floor B', 'Level 2', 'Framing', [
    nails('16d Common nails', 400, 2500, 45.0, 'material', { framing_key: K16 }),
    nails('Gun nail 16d', 1200, 2500, 45.0, 'material', { framing_key: K16 }),
    nails('16D YARD SKU 4471', 900, 2500, 60.0, 'material', { framing_key: K16, floor_level: 'Level 2' }),
    nails('SDS B', 50, 100, 14.9625, 'material', { framing_key: KSDS, category: 'Hardware' }),
  ]),
  item('Old floor', 'Level 1', 'Framing', [
    line('16D YARD SKU 4471', 1, 'BOX', 40.0, 'material', { framing_key: '16d gun nail 3-1/2x.131 2500ct|GN16D|BOX|nails' }),
    line('Plywood', 24, 'EA', 30.0),
  ]),
] };

const CASES = [];
for (const key of ['estimate', 'mto', 'labor', 'rollup', 'matlist']) {
  for (const [floor, trade] of [[null, null], ['Level 1', null], ['Level 2', null],
    [null, 'Framing'], [null, 'Decking'], [null, 'Hardware']]) {
    for (const materials of [true, false]) {
      for (const groupBy of [0, 1]) {
        CASES.push({ id: `c${CASES.length}`, key, floor, trade, materials, groupBy, costs: true, subtotals: true });
      }
    }
  }
}

// The same job with the labor item's counted line costed LABOR: its boxes are
// the LABOR section's own, so the workbook must box the two sections apart
// (pooling them buys one box fewer -- the 3.09 third-pass review's finding).
const LABOR_NAILS_JOB = structuredClone(JOB);
LABOR_NAILS_JOB[0][2].associated_items[0].cost_type = 'labor';

// A LABOR item carrying three counted MATERIAL lines whose shares are 6.39,
// 17.5 and 2.745: added with a running + they make 26.635 ($26.64), added
// with Python's sum() as the desktop adds them 26.634999999999998 ($26.63).
// The MATERIAL sentence names that money three times; each must say $26.63.
const PENNY_JOB = { 0: [
  item('Labor item', 'Level 1', 'Framing', [
    nails('8d nails', 710, 5000, 45.0, 'material', { framing_key: K8 }),
    nails('16d nails', 350, 1000, 50.0, 'material', { framing_key: K16 }),
    nails('Joist nails', 61, 1000, 45.0, 'material', { framing_key: 'joist nail|JN|EA|nails' }),
  ], 'labor', 1.0),
  item('Material item', 'Level 1', 'Framing', [], 'material', 1.0),
] };

// One screw under two names, one of them on a line costed LABOR with no
// price and one at a box price that is not a whole number of cents, beside a
// LABOR item of its own: the Estimate has a LABOR section, and the
// workbook's rest-of-the-boxes Notes must still be its sentence, not one
// sentence over both sections' boxes (that named "SDS A" twice).
const APART_JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [nails('SDS A', 2859, 100, null, 'labor', { framing_key: KSDS })]),
  item('Floor B', 'Level 1', 'Framing', [nails('SDS A', 701, 100, 45.005, 'material', { framing_key: KSDS })]),
  item('Floor C', 'Level 1', 'Framing', [nails('SDS B', 2974, 100, 45.0, 'material', { framing_key: KSDS })]),
  item('Crew', 'Level 1', 'Framing', [], 'labor', 1.0),
] };

// Two sections whose other parts of the boxes are $25.99 (LABOR) and $8.00
// (MATERIAL), while the two together are 33.995 -- $34.00 added as Python
// adds (each section's box money with sum(), then the two), $33.99 with one
// running + over all the box money. The row must say $34.00 and say why the
// parts above it add up to $33.99.
const SPLIT_JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [
    nails('N0 nails', 25, 100, 0.7),
    nails('N1 screws', 174, 100, 99.97, 'labor'),
    nails('N2 nails', 1382, 1000, 12.1),
  ], 'material', 1.0),
  item('Crew', 'Level 1', 'Framing', [], 'labor', 1.0),
] };

async function deskRun(job, cases, { rows = false, metadata, settings, takeoffName, more = {} } = {}) {
  const out = await new Promise((resolve, reject) => {
    const p = execFile('python', ['-B', path.join(here, 'report-center-python-truth.py'), DESKTOP_SRC],
      { maxBuffer: 1 << 28, windowsHide: true }, (err, o, errText) => {
        if (!String(o || '').trim()) { reject(new Error(errText || (err && err.message) || 'no output')); return; }
        resolve(JSON.parse(o));
      });
    p.stdin.end(JSON.stringify({ job, cases, rows, metadata, settings, takeoff_name: takeoffName, ...more }));
  });
  if (out.error) {
    console.log(`    FAIL the desktop's Report Center could not be run:\n    ${out.error}`);
    console.log('\n1 check FAILED');
    process.exit(1);
  }
  return out;
}
const desk = await deskRun(JOB, CASES, { rows: true });
const deskLaborNails = await deskRun(LABOR_NAILS_JOB, [CASES[0]]);
const desk310 = await deskRun(NAIL_310_JOB, CASES);
const deskPenny = await deskRun(PENNY_JOB, [CASES[0]]);
const deskApart = await deskRun(APART_JOB, [CASES[0]]);
const deskSplit = await deskRun(SPLIT_JOB, [CASES[0]]);

// Does the desktop source read here show a credit in a total (3.11's
// _money_shows: the estimator's decision of 2026-12-05, "show the credit
// everywhere")? 3.10 printed no money in a total of zero or less, and no
// Rate / Total columns on a report whose only money is a credit.
const CREDITS = !!desk.credits;
// KNOWN (a 3.10 source only): the comparisons that differ from it by that
// rule alone, each named by its case -- said at the end; none against 3.11
const knownCredit = new Set();
// every amount a report prints, a credit's minus sign too
const amounts = html => strip(html).match(/\$-?[\d,]+\.\d\d(?!\d)/g) || [];
// the desktop's report without its "Generated by" line
const deskBody = d => d.replace(/Generated by[\s\S]*$/, '');
/**
 * The web's report of case `c` as the desktop source read here prints it.
 * Against a source that shows a credit (3.11): the web's own report, as it
 * is. Against 3.10 (KNOWN, its one difference by design): a report on
 * which the desktop prints no money columns and no money at all, and the
 * web its money columns with no amount above nothing in them (a credit,
 * $0.00, or -- the lines not listed -- none), is the web's report with
 * the costs unticked (3.10's inc_costs: no Rate / Total
 * columns, no money in a total); otherwise each total's credit money is
 * taken off its words ("768 sq ft   ·   $-250.00" reads "768 sq ft"), and a
 * Quantity Summary section total 3.10 printed "$-0.00" (a sum that cancels
 * to a hair below nothing) is read so, that total alone. A positive
 * amount, a row, a cell or a word is never touched: those stay exact.
 */
function webFor(c, materials, pj, d, tag) {
  const w = webHtml(c, materials, pj);
  if (CREDITS || c.key === 'matlist' || !d) return w;
  let k;
  const roll = c.key === 'rollup';
  const deskCols = roll ? rollupTotals(d).length > 0 : deskCells(d).some(r => r.length > 4);
  const webCols = roll ? rollupTotals(w).length > 0 : webCells(w).some(r => r.length > 4);
  if (webCols && !deskCols && !amounts(deskBody(d)).length
      && amounts(w).every(a => a.startsWith('$-') || a === '$0.00')) {
    k = webHtml({ ...c, costs: false }, materials, pj);
  } else {
    k = w.replace(/(: &nbsp;[^<]*?)(?: {3}· {3})?\$-[\d,]+\.\d\d(?=<\/)/g, '$1');
    if (c.key === 'rollup') {
      // each section's total row against the desktop's, in order
      const dTot = rollupTotals(d);
      let i = 0;
      k = k.replace(/(<font color="white">)((?:LABOR|MATERIAL) TOTAL:[^<]*)(<\/font>)/g, (all, a, t, z) => {
        const dt = dTot[i++];
        return dt !== undefined && /\$-0\.00$/.test(dt) && t.replace(/\$0\.00$/, '$-0.00') === dt ? a + dt + z : all;
      });
    }
  }
  // ...and 3.10 says nothing under a total of the counted lines priced below
  // zero (the 3.11 review's two sentences): taken off, an emptied row too
  k = k.replace(/ ?Nails and screws: the counted nails and screws on this report are priced below zero, \$-[\d,]+\.\d\d on their own lines\. A box of nails or screws has no price below zero, so this total buys their boxes at no price and leaves that \$-[\d,]+\.\d\d out\./g, '')
    .replace(/ ?The \$-[\d,]+\.\d\d that the counted nails and screws of these items carry goes to the (?:LABOR|MATERIAL) total, with the boxes, so this total is \$[\d,]+\.\d\d more than its items add up to\./g, '')
    .replace(/(style="font-size:8pt;"><i><font color="[^"]*">) /g, '$1')
    .replace(/<tr><td colspan="\d+" align="right" style="font-size:8pt;"><i><font color="[^"]*"><\/font><\/i><\/td><\/tr>/g, '');
  if (k !== w) knownCredit.add(tag);
  return k;
}

const R = await import('../js/ui/reports.js');
const { pyRound } = await import('../js/core/pyformat.js');
const { Project } = await import('../js/core/project.js');
const project = (job = JOB) => {
  const p = new Project();
  p.loadFrom({ metadata: { project_name: 'Job', page_labels: ['X1.0'], dpi: 150 },
    measurements: structuredClone(job), annotations: {}, pageCount: 1 });
  return p;
};
const P = project();
const label = () => 'X1.0';
const strip = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ').trim();
const dollars = s => (s.match(/\$[\d,]+\.\d\d(?!\d)/g) || []);
const webHtml = (c, materials = c.materials, pj = P) => R.buildReportHtml(pj, label, c.key,
  { floor: c.floor, category: c.trade },
  { groupBy: c.groupBy ? 'tf' : 'ft', notes: false, sheets: false, materials,
    subtotals: c.subtotals, costs: c.costs, totalsOnly: false });

// the Material List's nail band, as [boxes, unit, name, said] rows
function deskBand(html) {
  const at = html.search(/Nails and screws - /);
  if (at < 0) return null;
  return [...html.slice(at).matchAll(/font-weight:bold;">([^<]*)<\/span><\/td><td[^>]*><span[^>]*>&nbsp;([^<]*)<\/span><\/td><td[^>]*><span style="font-size:10pt;font-weight:bold;">([^<]*)<\/span><\/td><td[^>]*><span[^>]*>&nbsp;([^<]*)<\/span>/g)]
    .map(m => [strip(m[1]), strip(m[2]), strip(m[3]), strip(m[4])]);
}
// v37: the web prints the desktop's own markup (report-html.js, the
// estimator's decisions of 2026-12-05 and 2026-12-07), so the
// desktop's reader reads the web's page too: no reader of the web's own
// markup is left to agree with itself.
const webBand = html => deskBand(html);
const head = html => ((html.match(/Nails and screws - [^<]*/) || [''])[0]).trim();
// the sentence under each section's TOTAL, as printed (either program's)
const saidRows = html => [...html.matchAll(/style="font-size:8pt;"><i><font color="[^"]*">(.*?)<\/font><\/i>/g)].map(m => strip(m[1]));

// The Quantity Summary's section total rows, as printed (either program's:
// one markup since v37).
function rollupTotals(html) {
  return [...html.matchAll(/<font color="white">((?:LABOR|MATERIAL) TOTAL:[^<]*)<\/font>/g)].map(m => strip(m[1]));
}

// The Quantity Summary's rows' names, in print order (the desktop sorts
// them by name.lower() as Python does: '#8 screw', 'Zinc strap', 'écrou').
function rollupNames(html) {
  return [...html.matchAll(/<tr(?: bgcolor="[^"]*")?><td>([^<]*)(?:<font[^>]*>[^<]*<\/font>)?<\/td><td align="right">/g)].map(m => strip(m[1]));
}

// The Quantity Summary's rows, in print order, each as [name, its words, qty,
// unit, money, lines], with each section's total row where it is printed:
// a row that moved from one section to the other, or a row whose quantity,
// money or count of lines differs, is seen.
function rollupRows(html) {
  const re = /<tr(?: bgcolor="[^"]*")?><td>([^<]*?)(?: <font[^>]*>(.*?)<\/font>)?<\/td><td align="right">([^<]*)<\/td><td>([^<]*)<\/td>(?:<td align="right"><b>([^<]*)<\/b><\/td>)?<td align="right">([^<]*)<\/td><\/tr>|<font color="white">((?:LABOR|MATERIAL) TOTAL:[^<]*)<\/font>/g;
  return [...html.matchAll(re)].map(m => (m[7] !== undefined ? ['total', strip(m[7])]
    : [strip(m[1]), strip(m[2] || ''), strip(m[3]), strip(m[4]), strip(m[5] || ''), strip(m[6])]));
}

// The Estimate / Material Takeoff / Labor Estimate's groups, in print order:
// each floor (or trade) heading, each trade (or floor) heading, each
// Subtotal and Total row with its words, each section's TOTAL. The web
// heads a named group "Floor: Level 1" and totals it "Total Floor Level 1"
// where the desktop prints "Level 1" and "Total Level 1" (the web's own
// words since its first build, not in the decision); those two prefixes are
// taken off the web's. A blank floor or trade is printed as the desktop
// prints it, word for word: "(No Floor Level)", "Total (No Floor Level): ...",
// "Subtotal (Uncategorized): ..." (the decision of 2026-12-05). And each
// Sub-group band (['sub', name]) and each item row (['row', its name]), so
// a Sub-group band the web leaves out, or rows in another order than the
// desktop's (by name in small letters, as Python sorts), are seen too.
function deskGroups(html) {
  const re = /<tr><td colspan="\d+" style="font-size:8\.5pt; color:[^;"]*;">&nbsp;&nbsp;&nbsp;&nbsp;<b>([^<]*)<\/b><\/td><\/tr>|<tr(?: bgcolor="[^"]*")?><td>(?:&nbsp;){6}(?!&nbsp;)([^<]*)|<tr><td colspan="\d+" style="font-size:10pt; color:[^;"]*;"><b>([^<]*)<\/b><\/td><\/tr>|<tr><td colspan="\d+" style="font-size:9pt; color:[^;"]*;">&nbsp;&nbsp;<b>([^<]*)<\/b><\/td><\/tr>|<i>Subtotal ([^<]*?): &nbsp;([^<]*)<\/i><\/td><\/tr>|<b><font color="[^"]*">Total ([^<]*?): &nbsp;([^<]*)<\/font><\/b><\/td><\/tr>|<b><font color="white">(LABOR|MATERIAL) TOTAL: &nbsp;([^<]*)<\/font>/g;
  return [...html.matchAll(re)].map(m => groupRow(m.slice(1), s => s));
}
// one parsed row of either report, from its regex's groups: [sub, row, g1,
// g2, subtotal x2, total x2, section x2]
const groupRow = (g, named) => (g[0] !== undefined ? ['sub', strip(g[0])]
  : g[1] !== undefined ? ['row', strip(g[1])]
    : g[2] !== undefined ? ['g1', named(strip(g[2]))]
      : g[3] !== undefined ? ['g2', named(strip(g[3]))]
        : g[4] !== undefined ? ['subtotal', strip(g[4]), strip(g[5])]
          : g[6] !== undefined ? ['total', named(strip(g[6])), strip(g[7])]
            : ['section', g[8], strip(g[9])]);
// v37: the web prints the desktop's own markup (report-html.js, the
// estimator's decisions of 2026-12-05 and 2026-12-07), so the
// desktop's reader reads the web's page too: no reader of the web's own
// markup is left to agree with itself.
const webGroups = html => deskGroups(html);

// The Material List's lines (not the nail band), each with the floor band
// and the room band it is printed under: [floor, room, qty, unit, name], in
// print order (the web prints each floor-and-room as one heading, the
// desktop a floor band and a room band under it): a floor's rooms together
// under it, each floor and each room where it was first seen.
function deskListLines(html) {
  const out = [];
  let floor = null, room = null;
  const re = /<td bgcolor="(#595959|#d9d9d9)" align="center"><span[^>]*>([^<]*)<\/span>|font-weight:bold;">([^<]*)<\/span><\/td><td[^>]*><span[^>]*>&nbsp;([^<]*)<\/span><\/td><td[^>]*><span style="font-size:10pt;font-weight:bold;">([^<]*)<\/span>/g;
  for (const m of html.matchAll(re)) {
    if (m[1]) {
      const t = strip(m[2]);
      if (/^Nails and screws - /.test(t)) break;
      if (m[1] === '#595959') { floor = t; room = null; } else room = t;
    } else out.push([floor, room, strip(m[3]), strip(m[4]), strip(m[5])]);
  }
  return out;
}
// v37: the web prints the desktop's own markup (report-html.js, the
// estimator's decisions of 2026-12-05 and 2026-12-07), so the
// desktop's reader reads the web's page too: no reader of the web's own
// markup is left to agree with itself.
const webListLines = html => deskListLines(html);
// ...and its bands, in print order: [floor, room] for each room band (the
// desktop's floor band printed once over its rooms; the web's one heading
// per floor-and-room, never a floor-and-room twice)
function deskListHeads(html) {
  const out = [];
  let floor = null;
  for (const m of html.matchAll(/<td bgcolor="(#595959|#d9d9d9)" align="center"><span[^>]*>([^<]*)<\/span>/g)) {
    const t = strip(m[2]);
    if (/^Nails and screws - /.test(t)) break;
    if (m[1] === '#595959') floor = t; else out.push([floor, t]);
  }
  return out;
}
// v37: the web prints the desktop's own markup (report-html.js, the
// estimator's decisions of 2026-12-05 and 2026-12-07), so the
// desktop's reader reads the web's page too: no reader of the web's own
// markup is left to agree with itself.
const webListHeads = html => deskListHeads(html);

// Each row of a grouped report and each line printed under it, in print
// order: ['row' or 'line', name, qty, unit, Rate, Total] -- Rate and Total
// as printed ('' for a blank cell), none at all where the report has no
// money columns (the desktop shows them only when something is priced above
// nothing). A row's name without the words after it ('(material of X)' on
// the desktop, 'for X' on the web: each program's own).
function deskCells(html) {
  const re = /<tr(?: bgcolor="[^"]*")?><td>(?:&nbsp;){6}(?!&nbsp;)([^<]*)(?: <font[^>]*>[^<]*<\/font>)?<\/td><td align="right">([^<]*)<\/td><td>([^<]*)<\/td>(?:<td align="right">([^<]*)<\/td><td align="right"><b>([^<]*)<\/b><\/td>)?|<tr><td>(?:&nbsp;){9}↳ <font[^>]*>([^<]*)<\/font><\/td><td align="right"><font[^>]*>([^<]*)<\/font><\/td><td><font[^>]*>([^<]*)<\/font><\/td>(?:<td align="right"><font[^>]*>([^<]*)<\/font><\/td><td align="right"><font[^>]*>([^<]*)<\/font><\/td>)?/g;
  return [...html.matchAll(re)].map(m => (m[1] !== undefined
    ? ['row', strip(m[1]), strip(m[2]), strip(m[3]), ...(m[4] !== undefined ? [strip(m[4]), strip(m[5])] : [])]
    : ['line', strip(m[6]), strip(m[7]), strip(m[8]), ...(m[9] !== undefined ? [strip(m[9]), strip(m[10])] : [])]));
}
// v37: the web prints the desktop's own markup (report-html.js, the
// estimator's decisions of 2026-12-05 and 2026-12-07), so the
// desktop's reader reads the web's page too: no reader of the web's own
// markup is left to agree with itself.
const webCells = html => deskCells(html);
// The Material List's rows that are neither a band, the column heads nor a
// line (a Subtotal row was one)
// The Material List's rows that are neither a band, the column heads nor a
// line (a Subtotal row was one): every <tr> of the page that is none of
// the desktop's
function webListOddRows(html) {
  return [...html.matchAll(/<tr[^>]*>(?:(?!<\/tr>).)*<\/tr>/gs)].map(m => m[0])
    .filter(t => !/^<tr><td bgcolor="#(?:000000|595959|d9d9d9)" align="center"><span[^>]*>[^<]*<\/span><\/td><\/tr>$/.test(t)
      && !/^<tr><td width="6%"><span[^>]*>L#:<\/span><\/td>/.test(t)
      && !/^<tr><td width="6%" style="[^"]*"><span[^>]*>\d+<\/span><\/td>/.test(t)
      && !/^<tr><td style="vertical-align:top;">/.test(t))
    .map(strip);
}

/** The groups of every grouped report and the Material List's bands ==
 *  the desktop's, on every case of `cases`. */
function compareBands(deskOut, pj, jobTag, cases) {
  let n = 0;
  for (const c of cases) {
    const d = deskOut.html[c.id];
    if (d === null || d === undefined) continue;
    const tag = `${jobTag}${c.key} floor=${J(c.floor)} trade=${J(c.trade)} materials=${c.materials} group=${c.groupBy} subtotals=${c.subtotals}`;
    const w = webFor(c, c.materials, pj, d, tag);
    if (c.key === 'matlist') {
      n += 1;
      ok(`${tag}: each line under its floor band and its room band, in print order`, J(webListLines(w)) === J(deskListLines(d)),
        `${J(webListLines(w))}\n         vs ${J(deskListLines(d))}`);
      ok(`${tag}: each floor's rooms together, in the order first seen`, J(webListHeads(w)) === J(deskListHeads(d)),
        `${J(webListHeads(w))}\n         vs ${J(deskListHeads(d))}`);
      // the desktop's list has no Subtotal row under a room's table (the
      // decision of 2026-12-05): every row the web prints is a band, the
      // column heads, or a line
      const odd = webListOddRows(w);
      ok(`${tag}: no row but the bands, the column heads and the lines (no Subtotal under a room)`,
        odd.length === 0 && !/Subtotal/.test(strip(d)), J(odd));
    } else if (['estimate', 'mto', 'labor'].includes(c.key)) {
      n += 1;
      ok(`${tag}: each group heading, Sub-group band, item row, Subtotal and Total row, and each section's TOTAL`,
        J(webGroups(w)) === J(deskGroups(d)), `${J(webGroups(w))}\n         vs ${J(deskGroups(d))}`);
      ok(`${tag}: each row and each line under it -- its name, quantity, unit, Rate and Total`,
        J(webCells(w)) === J(deskCells(d)), `${J(webCells(w))}\n         vs ${J(deskCells(d))}`);
    }
  }
  return n;
}

function compareJob(deskOut, pj, jobTag, cases = CASES, { boxRows = true } = {}) {
let compared = 0;
for (const c of cases) {
  const d = deskOut.html[c.id];
  if (d === null) continue;
  compared += 1;
  const tag = `${jobTag}${c.key} floor=${c.floor} trade=${c.trade} materials=${c.materials} group=${c.groupBy}`;
  const w = webFor(c, c.materials, pj, d, tag);
  if (c.key === 'matlist') {
    ok(`${tag}: the nail band's heading`, head(w) === head(d), `${head(w)} vs ${head(d)}`);
    ok(`${tag}: the nail band's boxes`, J(webBand(w)) === J(deskBand(d)), `${J(webBand(w))}\n         vs ${J(deskBand(d))}`);
  } else if (c.key === 'rollup') {
    // each section's total row, word for word: its money alone ("MATERIAL
    // TOTAL: $1,234.50"), only with the costs shown, $0.00 where the
    // desktop prints it (the decision of 2026-12-05)
    ok(`${tag}: each section's total row, word for word`, J(rollupTotals(w)) === J(rollupTotals(d)),
      `${J(rollupTotals(w))}\n         vs ${J(rollupTotals(d))}`);
    ok(`${tag}: every row's name, in the desktop's order`, J(rollupNames(w)) === J(rollupNames(d)),
      `${J(rollupNames(w))}\n         vs ${J(rollupNames(d))}`);
    const wr = rollupRows(w);
    const dr = rollupRows(d);
    ok(`${tag}: every row in its section -- its quantity, unit, money, count of lines and words`,
      J(wr) === J(dr) && dr.filter(r => r[0] !== 'total').length === rollupNames(d).length,
      `${J(wr)}\n         vs ${J(dr)}`);
    const boxRowsOf = html => [...html.matchAll(/<td>([^<]*) <font[^>]*>\((.*?)\)<\/font><\/td><td align="right">(.*?)<\/td><td>BOX<\/td>(?:<td align="right"><b>(.*?)<\/b><\/td>)?/g)]
      .map(m => [strip(m[1]), strip(m[2]), m[3], m[4] || '']);
    const ws = boxRowsOf(w);
    const ds = boxRowsOf(d);
    ok(`${tag}: each box row (boxes, money, the words)`, J(ws) === J(ds), `${J(ws)}\n         vs ${J(ds)}`);
    if (boxRows) ok(`${tag}: ...a job with counted nails has box rows here`, c.trade === 'Decking' || ws.length > 0, J(ws));
  } else {
    const wt = [...w.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/td>/g)].map(m => [m[1], strip(m[2])]);
    const dt = [...d.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)].map(m => [m[1], strip(m[2])]);
    ok(`${tag}: each section's TOTAL`, J(wt) === J(dt), `${J(wt)}\n         vs ${J(dt)}`);
    const ws = saidRows(w);
    const ds = saidRows(d);
    if (!CREDITS && J(ws) !== J(ds)
        && /priced below zero carry|carry goes to the (?:LABOR|MATERIAL) total/.test(strip(webHtml(c, c.materials, pj)))) {
      // KNOWN (3.10): a counted line priced below zero beside counted lines
      // priced above it is said apart (3.11 review, second pass) -- its
      // money is not netted into what the lines carry of the boxes', and a
      // labor item's lines above and below zero are each said; 3.10 netted
      // them. NOT CHECKED here (said at the end)
      knownCredit.add(tag);
    } else {
      ok(`${tag}: the sentence under each total, word for word`, J(ws) === J(ds), `${J(ws)}\n         vs ${J(ds)}`);
    }
  }
}
return compared;
}

console.log('-- 1-3. every report x floor x trade x Materials x grouping == the desktop\'s --');
const compared = compareJob(desk, P, '');
ok('every case the desktop can make was compared (the Hardware trade among them)',
  compared === CASES.length, `${compared} of ${CASES.length}`);
console.log('-- 1-3 (3.10). one nail under several names: the same, every report and filter --');
const P310 = project(NAIL_310_JOB);
const compared310 = compareJob(desk310, P310, '3.10 job: ');
ok('3.10 job: the cases its floors and trades allow were compared', compared310 >= CASES.length - 20,
  `${compared310} of ${CASES.length}`);
{
  // the comparisons can see the 3.10 rules only if the reports say them
  const said = Object.values(desk310.html).filter(Boolean).join(' ');
  for (const re of [/one nail under \d names at one box price, boxed together/, /priced differently|more than one box price/,
    /is labor and|is material and/, /not a whole number of cents/, /more than one box price on the job/,
    /BOX bought by older items/]) {
    ok(`3.10 job: the desktop's reports say ${re} (and the web's equal them)`, re.test(strip(said)));
  }
}

// the Quantity Summary does not depend on the Materials tick (the desktop's
// _rollup_html walks every item's lines whatever it says)
for (const c of CASES.filter(x => x.key === 'rollup')) {
  ok(`rollup floor=${c.floor} trade=${c.trade}: the same with Materials off as on`,
    webHtml(c, false) === webHtml(c, true));
}

console.log('-- 4. the Floor and Trade choices == the desktop\'s combos --');
const choices = field => (typeof R.distinct === 'function' ? R.distinct(P, field) : 'no distinct() exported');
ok('the floors', J(choices('floor_level')) === J(desk.floors), `${J(choices('floor_level'))} vs ${J(desk.floors)}`);
ok('the trades (a line\'s own trade among them)', J(choices('category')) === J(desk.trades),
  `${J(choices('category'))} vs ${J(desk.trades)}`);
// (v37 leftovers) a job whose only things with no floor and no trade are
// drafting aids -- a note, a Measure ruler, a pitch marker, a callout, a
// Group -- offers no "(No Floor Level)" or "(Uncategorized)": the desktop
// leaves an aid's blank out ("if fl or not aid"); a floor or trade an aid
// really carries is offered, and an aid's lines are not read
const AIDS_JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [line('2x10 joist', 100, 'LF', 2.0)], 'material', 1.0),
  { type: 'textnote', text: 'note', points: [[1, 1]], visible: true },
  { type: 'distance', value: 18, ppf: 10, visible: true, points: [[0, 0], [180, 0]] },
  { type: 'pitch', value: 6, floor_level: 'Roof deck', category: '', visible: true, points: [[0, 0], [10, 10]] },
  { type: 'page_ref', name: 'A1', category: 'Callouts', visible: true, points: [[5, 5]],
    associated_items: [{ name: 'Callout line', qty: 1, qty_mode: 'total', unit: 'EA', unit_cost: 1, category: 'Aid trade' }] },
  { type: 'group', name: 'G', label: 'G', visible: true, members: [] },
] };
const deskAids = await deskRun(AIDS_JOB, [CASES[0]]);
const PA = project(AIDS_JOB);
ok('drafting aids alone unfiled: the floors == the desktop\'s, no blank among them',
  J(R.distinct(PA, 'floor_level')) === J(deskAids.floors) && !deskAids.floors.includes(''),
  `${J(R.distinct(PA, 'floor_level'))} vs ${J(deskAids.floors)}`);
ok('...the trades == the desktop\'s, no blank among them, an aid\'s own trade in, its line\'s not',
  J(R.distinct(PA, 'category')) === J(deskAids.trades) && !deskAids.trades.includes('')
  && deskAids.trades.includes('Callouts') && !deskAids.trades.includes('Aid trade'),
  `${J(R.distinct(PA, 'category'))} vs ${J(deskAids.trades)}`);

console.log('-- 5. the Excel export: one GRAND TOTAL for one job --');
// The workbook as the download receives it (a stored ZIP of inline strings).
let blob = null;
globalThis.document = {
  createElement: () => ({ click() {}, remove() {}, set href(v) {}, set download(v) {} }),
  body: { appendChild() {} },
};
globalThis.URL.createObjectURL = b => { blob = b; return 'blob:x'; };
globalThis.URL.revokeObjectURL = () => {};
const unxml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const num = c => (c && typeof c.v === 'number' ? c.v : 0);
const money = v => `$${v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
const between = (rows, from, upTo) => rows.slice(from, upTo).filter(Boolean);
async function workbook(job) {
  blob = null;
  await R.exportWorkbook(project(job), label, {});
  const zip = Buffer.from(await blob.arrayBuffer());
  const files = {};
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50;) {
    const size = zip.readUInt32LE(at + 18);
    const nLen = zip.readUInt16LE(at + 26);
    const xLen = zip.readUInt16LE(at + 28);
    const name = zip.slice(at + 30, at + 30 + nLen).toString('utf8');
    const start = at + 30 + nLen + xLen;
    files[name] = zip.slice(start, start + size).toString('utf8');
    at = start + size;
  }
  const fmts = {};
  for (const m of (files['xl/styles.xml'] || '').matchAll(/<numFmt numFmtId="(\d+)" formatCode="([^"]*)"\/>/g)) fmts[m[1]] = unxml(m[2]);
  const xfs = [...((files['xl/styles.xml'] || '').match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/) || ['', ''])[1]
    .matchAll(/<xf numFmtId="(\d+)"/g)].map(m => fmts[m[1]] || '');
  const sheetRows = n => {
    const rows = [];
    for (const r of (files[`xl/worksheets/sheet${n}.xml`] || '').matchAll(/<row r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[2].matchAll(/<c r="([A-Z]+)\d+"(?: s="(\d+)")?(?: t="(\w+)")?>([\s\S]*?)<\/c>/g)) {
        const col = c[1].charCodeAt(0) - 65;
        const v = c[3] === 'inlineStr' ? unxml((c[4].match(/<t[^>]*>([\s\S]*?)<\/t>/) || ['', ''])[1])
          : Number((c[4].match(/<v>(.*?)<\/v>/) || ['', 'NaN'])[1]);
        row[col] = { v, fmt: xfs[Number(c[2] || 0)] };
      }
      rows[Number(r[1]) - 1] = row;
    }
    return rows;
  };
  return { tk: sheetRows(1), ms: sheetRows(2) };
}

// The Items list's footer (its money: reports.js footMoney over its job,
// over what the list totals -- the kinds it lists)
const PANEL_EXCLUDED = new Set(['distance', 'textnote', 'page_ref', 'pitch', 'ref_distance', 'group']);
{
  const ITEMS_SRC = (await readFile(path.join(here, '..', 'js/ui/items-panel.js'), 'utf-8')).replace(/\r\n/g, '\n');
  ok('the Items footer\'s money is reports.js footMoney over its job',
    ITEMS_SRC.includes('    const cost = footMoney(this._footProject(), items, { model: this._model, plan: this._footPlanNow(),\n')
    && ITEMS_SRC.includes("import { footMoney, poolPlanOf, filterPasses, workAreaReport } from './reports.js';\n")
    && ITEMS_SRC.includes(`const EXCLUDED = new Set([${[...PANEL_EXCLUDED].map(t => `'${t}'`).join(', ')}]);`));
  // The model the footer is handed is never stale: a model reads the store
  // and metadata it was made with, so one made before undo / open replaced
  // project.measurements or project.metadata would price the job as it WAS
  // (a sheet booked to a revision, its nails still sharing boxes: $474 where
  // the job is $429). So: this._model is made in refresh() only, before its
  // first _updateFoot call, refresh() never waits (no await), and the footer
  // is built from refresh() alone -- the model and the footer of one rebuild.
  const refresh = (ITEMS_SRC.match(/\n {2}refresh\(\) \{\n[\s\S]*?\n {2}\}\n/) || [''])[0];
  const madeAt = refresh.indexOf('    this._model = ');
  ok('the Items footer is handed the counting model of its own rebuild, never a stale one',
    madeAt > 0 && madeAt < refresh.indexOf('this._updateFoot(') && !/\bawait\b/.test(refresh)
    && (ITEMS_SRC.match(/this\._model = /g) || []).length === 1
    && (ITEMS_SRC.match(/this\._updateFoot\(/g) || []).length
      === (refresh.match(/this\._updateFoot\(/g) || []).length);
}
// The money a printed total names: its dollars, a credit's minus sign too
const moneyOf = s => { const d = (s.match(/\$-?[\d,]+\.\d\d(?!\d)/g) || [])[0]; return d === undefined ? null : Number(d.replace(/[$,]/g, '')); };
// Does a total of `v` print its money: not zero to the cent (the harness's
// own words for the rule, not the web's moneyShows)
const shows = v => !['$0.00', '$-0.00'].includes(money(v));
const cents = v => Number(money(v).replace(/[$,]/g, ''));
// The desktop Estimate's own row and line Total cells, added up, in each
// section: [LABOR|MATERIAL, the cells' sum, does its total say boxes]
function deskSectionCells(html) {
  const out = [];
  let from = 0;
  for (const m of html.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)) {
    const cells = deskCells(html.slice(from, m.index));
    const sum = cells.reduce((n, c) => n + (c.length > 5 ? moneyOf(c[5]) || 0 : 0), 0);
    from = m.index + m[0].length;
    const next = html.slice(from).search(/(?:LABOR|MATERIAL) TOTAL: &nbsp;/);
    const after = html.slice(from, next < 0 ? undefined : from + next);
    out.push([m[1], sum, /Nails and screws: /.test(strip(after))]);
  }
  return out;
}

// One job's GRAND TOTAL ("show the credit everywhere", the estimator's
// decision of 2026-12-05): each section's TOTAL on the web's Estimate == the
// desktop's, a credit too ("$-250.00"); the GRAND TOTAL == the section
// totals printed above it added up (the page adds up as printed, and
// nothing is said under it) == the desktop Estimate's sections added up; a
// total of exactly zero prints no money; the rest-of-the-boxes row on both
// sheets (`boxes`); each workbook total the sum of its column whenever that
// is not zero to the cent, a credit too, and no Notes; and the Items list's
// footer the same money. KNOWN (a 3.10 source): it printed a section of
// zero or less with no money, so its credit is read from the desktop's own
// cells of that section; on a report whose only money is a credit it
// printed no cells either, and the web is held to its own page alone.
async function grandChecks(job, deskEstimateHtml, tag, { boxes = true } = {}) {
  const { tk, ms } = await workbook(job);
  const est = R.buildReportHtml(project(job), label, 'estimate', {}, { groupBy: 'ft', notes: false, sheets: false,
    materials: true, subtotals: true, costs: true, totalsOnly: false });
  const estGrand = (strip((est.match(/GRAND TOTAL: &nbsp;(.*?)<\/td>/) || ['', ''])[1])
    .match(/\$-?[\d,]+\.\d\d(?!\d)/g) || [])[0];
  const webSects = [...est.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/td>/g)].map(m => [m[1], moneyOf(strip(m[2]))]);
  const deskSects = [...deskEstimateHtml.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)]
    .map(m => [m[1], moneyOf(strip(m[2]))]);
  ok(`${tag}Estimate: nothing said under the GRAND TOTAL (the page adds up as printed)`,
    !/class="grandsaid"/.test(est) && !/, a credit\b/.test(strip(est)), strip(est).slice(-400));
  ok(`${tag}Estimate: no total prints "$-0.00", and no grouped total "$0.00"`,
    !/\$-0\.00/.test(strip(est)) && ![...est.matchAll(/: &nbsp;([^<]*)<\/(?:td|i|font)>/g)].some(m => /\$0\.00/.test(m[1])), strip(est));
  const webSum = webSects.reduce((n, [, v]) => n + (v || 0), 0);
  ok(`${tag}Estimate: GRAND TOTAL == its section totals as printed, added up, a credit too (none at exactly zero)`,
    estGrand === (shows(webSum) ? money(webSum) : undefined), `${estGrand} vs ${J(webSects)}`);
  // each section's money == the desktop's
  let deskWant = deskSects;
  let compared = true;
  if (!CREDITS) {
    const am = amounts(est);
    if (!amounts(deskBody(deskEstimateHtml)).length && am.some(a => a.startsWith('$-'))
        && am.every(a => a.startsWith('$-') || a === '$0.00')) {
      // KNOWN: a credit-only report -- 3.10 prints no money and no cells
      compared = false;
      knownCredit.add(`${tag}Estimate (credits only)`);
    } else {
      const cells = deskSectionCells(deskEstimateHtml);
      deskWant = deskSects.map(([n, v], i) => {
        if (v !== null) return [n, v];
        const [cn, sum, boxed] = cells[i] || [];
        return [n, cn === n && !boxed && sum < -0.004 ? cents(sum) : null];
      });
      if (J(deskWant) !== J(deskSects)) knownCredit.add(`${tag}Estimate`);
    }
  }
  if (compared) {
    ok(`${tag}Estimate: each section's TOTAL money == the desktop's, a credit too${CREDITS ? '' : ' (3.10: its own cells of a section it prints with no money)'}`,
      J(webSects) === J(deskWant), `${J(webSects)}\n         vs ${J(deskWant)} (desktop prints ${J(deskSects)})`);
    const grandWant = deskWant.reduce((n, [, v]) => n + (v || 0), 0);
    ok(`${tag}...GRAND TOTAL == the desktop Estimate's LABOR and MATERIAL totals added up`,
      estGrand === (shows(grandWant) ? money(grandWant) : undefined), `${estGrand} vs ${money(grandWant)}`);
  }
  const grandRow = tk.filter(Boolean).find(r => r[0] && r[0].v === 'GRAND TOTAL');
  const cellMoney = c => (c && typeof c.v === 'number' ? money(c.v) : undefined);
  ok(`${tag}Takeoff: GRAND TOTAL == the Estimate Summary's GRAND TOTAL (whole boxes at the box price)`,
    !!grandRow && cellMoney(grandRow[10]) === estGrand, `${grandRow && cellMoney(grandRow[10])} vs ${estGrand}`);
  // (the Takeoff sheet: Item / Material 3, Unit 6, Notes 8, Rate 9, Total $
  // 10; the Materials sheet: Material 6, Unit 8, Notes 9, Rate 10, Total $ 11)
  const tkBody = between(tk, 1, tk.indexOf(grandRow));
  const tkSum = tkBody.reduce((n, r) => n + num(r[10]), 0);
  // a workbook total: the sum of its column whenever that is not zero to the
  // cent (a credit too), else no money -- and never a Notes sentence
  const sumOrNone = (row, sum, [tot, notes]) => (shows(sum)
    ? !!row[tot] && typeof row[tot].v === 'number' && Math.abs(sum - row[tot].v) < 1e-9
    : !(row[tot] && typeof row[tot].v === 'number')) && !((row[notes] || {}).v);
  // (the GRAND TOTAL is the Estimate's figure, his decision 2026-12-06: the
  // Total cells above it come within a cent of it -- a section of parts of a
  // cent rounds as it prints -- and it has no Notes)
  const grandHeld = grandRow && grandRow[10] && typeof grandRow[10].v === 'number' ? grandRow[10].v : 0;
  ok(`${tag}...and within a cent of the Total cells above it, a credit too, no Notes`,
    !!grandRow && Math.abs(tkSum - grandHeld) <= 0.01 + 1e-9 && !((grandRow[8] || {}).v),
    `${tkSum} vs ${J(grandRow && grandRow.slice(8))}`);
  const msTotal = ms.filter(Boolean).find(r => r[0] && r[0].v === 'TOTAL');
  const msBody = between(ms, 1, ms.indexOf(msTotal));
  const msSum = msBody.reduce((n, r) => n + num(r[11]), 0);
  ok(`${tag}Materials: TOTAL is the sum of the Total cells above it, a credit too, no Notes`,
    !msTotal ? msBody.length === 0 : sumOrNone(msTotal, msSum, [11, 9]), `${msSum} vs ${J(msTotal && msTotal.slice(9))}`);
  // the Items list's footer (whole job, nothing filtered): the Estimate's
  // GRAND TOTAL, counted nails as whole boxes
  const pj = project(job);
  const listed = Object.values(pj.measurements).flat().filter(m => m && !PANEL_EXCLUDED.has(m.type) && !m.group_child);
  const foot = R.footMoney(pj, listed);
  ok(`${tag}the Items list's footer money == the Estimate's GRAND TOTAL`,
    (shows(foot) ? money(foot) : undefined) === estGrand, `${foot} vs ${estGrand}`);
  // ...and the same money to the cent when the panel hands in its own
  // counting model (items-panel.js passes this._model, made in its rebuild)
  const panelModel = R.countingOf(pj);
  const footM = R.footMoney(pj, listed, { model: panelModel });
  ok(`${tag}...the same footer money with the Items panel's own counting model handed in`,
    footM === foot, `${footM} vs ${foot}`);
  // ...and with the job's plan handed in too, as the panel hands in the one
  // it keeps (_footPlanNow): the same money to the cent
  const footP = R.footMoney(pj, listed, { model: panelModel, plan: R.poolPlanOf(pj, panelModel) });
  ok(`${tag}...the same footer money with the job's nail plan handed in`, footP === foot, `${footP} vs ${foot}`);
  let restRow = null;
  if (boxes) {
    restRow = tkBody.find(r => r[3] && /rest of the whole boxes/.test(r[3].v));
    ok(`${tag}...one row charges the rest of the whole boxes, and says why`,
      !!restRow && /Nails and screws: \d+ boxes/.test((restRow[8] || {}).v || ''), J(restRow));
    // the money the row's Notes name for the whole row: the last sentence's
    // total when two sections each name their other part, else the one other
    // part -- and the cell, rounded as Python rounds it, says the same
    const restNote = restRow ? strip((restRow[8] || {}).v || '') : '';
    const parts = [...restNote.matchAll(/the other (\$[\d,]+\.\d\d) is the part/g)].map(m => m[1]);
    const together = (restNote.match(/This row is the two together, (\$[\d,]+\.\d\d)/) || [])[1];
    // (with counted lines priced below zero beside priced boxes, the last
    // sentence names the row even when one part is said above: 3.11 review)
    const rowSaid = together || parts[0];
    ok(`${tag}...its money, rounded as Python rounds it, is the money its Notes name for the row`,
      !!restRow && !!rowSaid && money(pyRound(num(restRow[10]), 2)) === rowSaid
      && (parts.length + [...restNote.matchAll(/priced below zero carry \$-/g)].length > 1) === !!together,
      `${restRow && num(restRow[10])} vs ${J(parts)} / ${together}`);
    ok(`${tag}Materials: the rest of the whole boxes among its rows`,
      msBody.some(r => r[6] && /rest of the whole boxes/.test(r[6].v)));
  }
  return { tkBody, msBody, restRow, est, webSects, deskSects, estGrand, tk, ms, foot };
}

const { tkBody, msBody, restRow, est } = await grandChecks(JOB, desk.html.c0, '');
// The row's Notes are the Estimate's own sentence, word for word -- apart from
// the clause on money under LABOR items, which only the Estimate (where the
// LABOR total is beside it) says.
const estSaid = saidRows(est)
  .find(s => /^Nails and screws: /.test(s)) || '';
const estSaidNoLabor = estSaid.replace(/ \([^()]*under LABOR items[^()]*\)/, '');
ok('...the row\'s Notes are the Estimate\'s sentence word for word (older items\' own box lines among it)',
  !!restRow && strip((restRow[8] || {}).v || '') === estSaidNoLabor
  && /buy 2 more boxes of these on their own box lines/.test(estSaidNoLabor)
  && estSaidNoLabor !== estSaid,
  `${J(restRow && restRow[8])}\n         vs ${J(estSaidNoLabor)}`);
const counted = tkBody.filter(r => r[3] && /^ {3}↳ 16d Common nails$/.test(r[3].v) && r[6] && r[6].v === 'EA');
ok('Takeoff: a counted line\'s Rate is its price per nail, shown to its places ($0.018, not $0.02)',
  counted.length === 4 && counted.every(r => r[9].fmt === '"$"#,##0.00####'), J(counted.map(r => r[9])));
// (its Notes are the desktop's: the line's own, which name no box price --
// the All Items sheet's ItemDescription does, in the desktop's own words)
ok('...and its Notes are its own (the desktop\'s), no box price in them',
  counted.every(r => !/per box of/.test((r[8] || {}).v || '')), J(counted.map(r => r[8])));
const msCounted = msBody.filter(r => r[6] && /16d Common nails/.test(r[6].v) && r[8] && r[8].v === 'EA');
ok('Materials: a counted line\'s Rate to its places, its Notes its own',
  msCounted.length === 4 && msCounted.every(r => r[10].fmt === '"$"#,##0.00####'
    && !/per box of/.test((r[9] || {}).v || '')), J(msCounted.map(r => [r[10], r[9]])));

// The rest row's Notes, as the desktop's Estimate (CASES[0]) words it: the
// sentence under each section's total, LABOR then MATERIAL, without what only
// a section total can say -- money under the other section's items, and the
// share carried off to the other section's total.
const deskSaidOf = html => [...html.matchAll(/style="font-size:8pt;"><i><font color="[^"]*">(.*?)<\/font><\/i>/g)]
  .map(m => strip(m[1]));
// In one cell an older item's box lines are said once (the same clause under
// the second total is left out), and two sections' other parts are followed
// by the row's own money, `cell` rounded as Python rounds it -- with what the
// parts add up to when that is a cent apart.
const deskRestWords = (html, cell = null) => {
  const seen = new Set();
  const out = deskSaidOf(html).filter(x => /^Nails and screws: /.test(x))
    .map(x => x.replace(/ \([^()]*under (?:LABOR|MATERIAL) items[^()]*\)/, '')
      .replace(/ The \$[\d,]+\.\d\d that the counted nails and screws of these items carry is charged in the (?:LABOR|MATERIAL) total, with the boxes, so this total is that much less than its items add up to\./, '')
      .replace(/ Items that do not count their nails buy [^.]* more box(?:es)? of these on their own box lines, in their own money\./,
        m => (seen.has(m) ? '' : (seen.add(m), m))));
  const parts = out.flatMap(x => [...x.matchAll(/the other \$([\d,]+\.\d\d) is the part/g)])
    .map(m => Math.round(Number(m[1].replace(/,/g, '')) * 100));
  if (parts.length > 1) {
    const row = money(pyRound(cell, 2));
    const sum = money(parts.reduce((a, b) => a + b, 0) / 100);
    out.push(`This row is the two together, ${row}`
      + (sum !== row ? ` (each part above is rounded to the cent on its own, so the two add up to ${sum})` : '') + '.');
  }
  return out.join(' ');
};
const webSaidOf = html => saidRows(html);
ok('...and so are the desktop Estimate\'s own sentences, as the workbook takes them',
  !!restRow && strip((restRow[8] || {}).v || '') === deskRestWords(desk.html.c0, num(restRow[10])),
  `${J(restRow && restRow[8])}\n         vs ${J(deskRestWords(desk.html.c0, num(restRow && restRow[10])))}`);

// desktop 3.10: the workbook's GRAND TOTAL on the job of one nail under several names
await grandChecks(NAIL_310_JOB, desk310.html.c0, '3.10 job: ');

console.log('-- 6. one sum, one amount: the money a sentence names is added as the desktop adds it --');
{
  const est = webHtml(CASES[0], true, project(PENNY_JOB));
  ok('the sentences under the Estimate\'s totals, word for word', J(webSaidOf(est)) === J(deskSaidOf(deskPenny.html.c0)),
    `${J(webSaidOf(est))}\n         vs ${J(deskSaidOf(deskPenny.html.c0))}`);
  // the case bites only if the desktop says the cent a running + does not
  const d = deskSaidOf(deskPenny.html.c0).join(' ');
  ok('...the desktop names $26.63 every time (the job is the case)',
    /The \$26\.63 that the counted nails/.test(d) && /carry \$26\.63 of it \(\$26\.63 of it under LABOR items/.test(d)
    && !/26\.64/.test(d), d);
  const { restRow: pennyRest } = await grandChecks(PENNY_JOB, deskPenny.html.c0, 'one sum: ');
  ok('one sum: the rest row\'s Notes are the desktop Estimate\'s sentence', !!pennyRest
    && strip((pennyRest[8] || {}).v || '') === deskRestWords(deskPenny.html.c0, num(pennyRest[10])),
  `${J(pennyRest && pennyRest[8])}\n         vs ${J(deskRestWords(deskPenny.html.c0, num(pennyRest && pennyRest[10])))}`);
  // the case bites only if the row's money is on the half cent the sum of
  // its shares decides (Python's sum() of them is 113.36500000000001, a
  // running + 113.365 -- $113.36 as Python rounds it)
  ok('one sum: the rest row\'s money is the $113.37 its Notes name, not $113.36',
    !!pennyRest && money(pyRound(num(pennyRest[10]), 2)) === '$113.37'
    && /the other \$113\.37 is the part/.test(strip((pennyRest[8] || {}).v || '')),
    `${pennyRest && num(pennyRest[10])}`);
}

console.log('-- 7. the rest row\'s Notes with a LABOR section: the Estimate\'s sentences, one per section --');
{
  const est = webHtml(CASES[0], true, project(APART_JOB));
  ok('the sentences under the Estimate\'s totals, word for word', J(webSaidOf(est)) === J(deskSaidOf(deskApart.html.c0)),
    `${J(webSaidOf(est))}\n         vs ${J(deskSaidOf(deskApart.html.c0))}`);
  const { restRow: apartRest } = await grandChecks(APART_JOB, deskApart.html.c0, 'with a LABOR section: ');
  const note = strip((apartRest && apartRest[8] || {}).v || '');
  ok('with a LABOR section: the rest row\'s Notes are the desktop Estimate\'s sentence word for word',
    note === deskRestWords(deskApart.html.c0, num(apartRest && apartRest[10])),
    `${J(note)}\n         vs ${J(deskRestWords(deskApart.html.c0, num(apartRest && apartRest[10])))}`);
  ok('...which names each product once (the case: "SDS A" is on both sections\' lines)',
    (note.match(/“SDS A” \(/g) || []).length === 1 && /not a whole number of cents;/.test(note), note);
}

// A counted line costed LABOR: its boxes are the LABOR section's, bought apart
// from the MATERIAL section's (pooled, the two would share a last box).
const { restRow: laborRest } = await grandChecks(LABOR_NAILS_JOB, deskLaborNails.html.c0, 'a counted line costed labor: ');
// both sections charge boxes here: one sentence each, as the Estimate prints them
const laborWords = deskRestWords(deskLaborNails.html.c0, num(laborRest && laborRest[10]));
ok('...its rest row\'s Notes are the desktop Estimate\'s two sentences, LABOR then MATERIAL',
  !!laborRest && strip((laborRest[8] || {}).v || '') === laborWords
  && (laborWords.match(/Nails and screws: /g) || []).length === 2,
  `${J(laborRest && laborRest[8])}\n         vs ${J(laborWords)}`);
// the 16d's older box line is the job's: the desktop says it under both
// totals, the row once (twice in one cell it reads as 4 boxes)
ok('...which say the older item\'s 2 boxes once, as the desktop says them under each total',
  (laborWords.match(/buy 2 more boxes of these on their own box lines/g) || []).length === 1
  && (deskSaidOf(deskLaborNails.html.c0).join(' ').match(/buy 2 more boxes of these on their own box lines/g) || []).length === 2,
  laborWords);
const deskLaborBoxes = [...deskLaborNails.html.c0.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)]
  .map(m => m[1] + ' ' + ((strip(m[2]).match(/(\d+) BOX/) || ['', '0'])[1]));
ok('...the desktop boxes that job in both sections (the case the test is for)',
  J(deskLaborBoxes) === J(['LABOR 1', 'MATERIAL 5']), J(deskLaborBoxes));

console.log('-- 8. two sections whose other parts are rounded a cent apart from the row --');
{
  const est = webHtml(CASES[0], true, project(SPLIT_JOB));
  ok('the sentences under the Estimate\'s totals, word for word', J(webSaidOf(est)) === J(deskSaidOf(deskSplit.html.c0)),
    `${J(webSaidOf(est))}\n         vs ${J(deskSaidOf(deskSplit.html.c0))}`);
  const { restRow: splitRest, tkBody: splitBody } = await grandChecks(SPLIT_JOB, deskSplit.html.c0, 'split: ');
  const note = strip((splitRest && splitRest[8] || {}).v || '');
  const cellV = num(splitRest && splitRest[10]);
  ok('split: the rest row\'s Notes are the desktop Estimate\'s two sentences and the row\'s own money',
    note === deskRestWords(deskSplit.html.c0, cellV), `${J(note)}\n         vs ${J(deskRestWords(deskSplit.html.c0, cellV))}`);
  // the job is the case: the desktop's parts add to $33.99, the row is $34.00
  const deskParts = [...deskSaidOf(deskSplit.html.c0).join(' ').matchAll(/the other (\$[\d,]+\.\d\d) is the part/g)].map(m => m[1]);
  ok('split: the desktop names $25.99 and $8.00, and the row says $34.00 and why they add to $33.99',
    J(deskParts) === J(['$25.99', '$8.00'])
    && /This row is the two together, \$34\.00 \(each part above is rounded to the cent on its own, so the two add up to \$33\.99\)\.$/.test(note),
    `${J(deskParts)} / ${note}`);
  // ...and the row's money is Python's own: each section's box money with
  // sum(), the two added, less sum() of the counted lines' Total cells
  const lineCells = splitBody.filter(r => r[3] && /^ {3}↳ N\d /.test(r[3].v)).map(r => num(r[10]));
  const py = await new Promise((resolve, reject) => {
    const p = execFile('python', ['-B', '-c', [
      'import json, math, sys',
      'd = json.load(sys.stdin)',
      'box = lambda rows: sum(math.ceil(q / per) * price for q, per, price in rows)',
      'print(json.dumps(box(d["labor"]) + box(d["material"]) - sum(d["cells"])))',
    ].join('\n')], { windowsHide: true }, (err, o) => (err ? reject(err) : resolve(JSON.parse(o))));
    p.stdin.end(JSON.stringify({ labor: [[174, 100, 99.97]], material: [[25, 100, 0.7], [1382, 1000, 12.1]], cells: lineCells }));
  });
  ok('split: the row\'s money is Python\'s sum of each section\'s boxes less sum() of the lines, to the last bit',
    lineCells.length === 3 && cellV === py && money(pyRound(py, 2)) === '$34.00', `${cellV} vs ${py} (${J(lineCells)})`);
}

// ── the estimator's decision of 2026-12-05: match the desktop ─────────────

console.log('-- 9. the Quantity Summary\'s section totals: the money alone, as the desktop prints them --');
// costs on and off, on the job above (a section's rows of LF, EA and BOX
// once read "29 LF · 29 BOX" there), on a job whose LABOR section is not
// priced while its MATERIAL is (the desktop prints "LABOR TOTAL: $0.00"),
// and on a job priced nowhere (no total row at all, costs on or off)
const ZERO_LABOR_JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [
    line('2x10 joist', 29, 'LF', 2.0),
    nails('16d Common nails', 1841, 2500, 45.0),
    line('Framing labor', 768, 'sq ft', 0, 'labor'),
  ]),
  item('Crew', 'Level 1', 'Framing', [], 'labor', 0),
] };
const UNPRICED_JOB = { 0: [
  item('Floor A', 'Level 1', 'Framing', [
    line('2x10 joist', 29, 'LF', 0),
    nails('16d Common nails', 1841, 2500, null),
    line('Framing labor', 768, 'sq ft', 0, 'labor'),
  ]),
  item('Crew', 'Level 1', 'Framing', [], 'labor', 0),
] };
const ROLLUP_CASES = [];
for (const [floor, trade] of [[null, null], ['Level 1', null], [null, 'Framing'], [null, 'Hardware']]) {
  for (const materials of [true, false]) {
    for (const costs of [true, false]) {
      ROLLUP_CASES.push({ id: `r${ROLLUP_CASES.length}`, key: 'rollup', floor, trade, materials, groupBy: 0, costs, subtotals: true });
    }
  }
}
// (one desktop at a time: the machine is shared)
const deskRollJob = await deskRun(JOB, ROLLUP_CASES);
const deskRollZero = await deskRun(ZERO_LABOR_JOB, ROLLUP_CASES);
const deskRollNone = await deskRun(UNPRICED_JOB, ROLLUP_CASES);
{
  let n = 0;
  n += compareJob(deskRollJob, P, 'costs on/off: ', ROLLUP_CASES);
  n += compareJob(deskRollZero, project(ZERO_LABOR_JOB), 'LABOR not priced: ', ROLLUP_CASES, { boxRows: false });
  n += compareJob(deskRollNone, project(UNPRICED_JOB), 'priced nowhere: ', ROLLUP_CASES, { boxRows: false });
  // (the two small jobs have no Hardware trade to choose: 4 cases each)
  ok('every Quantity Summary case was compared', n === 3 * ROLLUP_CASES.length - 8, `${n}`);
  // the cases are the cases: the desktop prints a total only with the costs
  // shown, money alone, $0.00 for the unpriced LABOR, nothing when priced
  // nowhere -- and the web's rows had units in them before
  const dAll = rollupTotals(deskRollJob.html.r0);
  ok('...the desktop\'s totals on the job are money alone', dAll.length === 2
    && dAll.every(s => /^(LABOR|MATERIAL) TOTAL: \$[\d,]+\.\d\d$/.test(s)), J(dAll));
  ok('...none with the costs off', rollupTotals(deskRollJob.html.r1).length === 0
    && rollupTotals(webHtml(ROLLUP_CASES[1], true, P)).length === 0);
  ok('...LABOR TOTAL: $0.00 where LABOR is not priced',
    J(rollupTotals(deskRollZero.html.r0)) === J(['LABOR TOTAL: $0.00', 'MATERIAL TOTAL: $103.00']),
    J(rollupTotals(deskRollZero.html.r0)));
  ok('...no total row on a job priced nowhere, costs on',
    rollupTotals(deskRollNone.html.r0).length === 0 && /Framing labor/.test(deskRollNone.html.r0));
}

console.log('-- 10. a blank floor and a blank trade: "(No Floor Level)" and "(Uncategorized)", as the desktop prints them --');
// items on no floor (one of spaces), on no trade, on neither; lines that
// carry their own floor or trade, one of them blank; counted nails on a
// floorless item; a LABOR item on neither -- every report, both groupings,
// Materials and Subtotals on and off, filtered to the blank floor and the
// blank trade too. Sub-groups on items and lines, one on an item with no
// trade ('Kitchen': its Material List room is still "(Uncategorized)", and
// the grouped reports band it under the trade), one on a line of its own
// ('Blocks'); items of one group whose names are out of order ('Zeta',
// 'alpha', 'Floor A': the desktop prints them by name in small letters);
// and Level 1 met again after the floorless 'Loose floor' with another trade
// (the Material List prints a floor's rooms together, under it).
const subOf = (m, sub) => ({ ...m, sub_category: sub });
const BLANK_JOB = { 0: [
  item('Zeta', 'Level 1', 'Framing', [line('Alpha line', 3, 'EA', 1.0)], 'material', 1.0),
  subOf(item('Floor A', 'Level 1', 'Framing', [
    line('2x10 joist', 100, 'LF', 2.0),
    nails('16d Common nails', 1841, 2500, 45.0),
    line('Framing labor', 768, 'sq ft', 1.25, 'labor'),
  ], 'material', 0.5), 'Joists'),
  item('Loose floor', '', 'Framing', [
    line('2x10 joist', 40, 'LF', 2.0),
    nails('16d Common nails', 900, 2500, 45.0),
  ]),
  subOf(item('Spaces floor', '   ', '', [
    line('Plywood', 12, 'EA', 30.0),
    line('Blocking', 20, 'LF', 1.5, 'material', { floor_level: 'Level 1', sub_category: 'Blocks' }),
  ]), 'Kitchen'),
  item('alpha', 'Level 1', 'Framing', [], 'material', 1.0),
  subOf(item('Kitchen floor', 'Level 1', '', [line('Underlayment', 12, 'EA', 20.0)]), 'Kitchen'),
  item('Rim', 'Level 1', 'Decking', [line('Rim board', 30, 'LF', 2.5)]),
  item('No trade', 'Level 2', '', [line('Hanger', 10, 'EA', 3.0, 'material', { category: 'Hardware' })]),
  subOf(item('Crew blank', '', '', [line('Crew labor', 40, 'hr', 55.0, 'labor')], 'labor', 2.0), 'Crew'),
  item('Deck', 'Level 2', 'Decking', [line('Deck boards', 50, 'LF', 4.0, 'material', { floor_level: '' })]),
] };
const BAND_CASES = [];
for (const key of ['estimate', 'mto', 'labor', 'matlist', 'rollup']) {
  for (const [floor, trade] of [[null, null], ['', null], [null, ''], ['Level 1', null], ['Level 2', null],
    [null, 'Framing'], [null, 'Hardware']]) {
    for (const materials of [true, false]) {
      for (const groupBy of [0, 1]) {
        for (const subtotals of (['matlist', 'rollup'].includes(key) ? [true] : [true, false])) {
          if (key !== 'matlist' && key !== 'rollup' || groupBy === 0) {
            BAND_CASES.push({ id: `b${BAND_CASES.length}`, key, floor, trade, materials, groupBy, costs: true, subtotals });
          }
        }
      }
    }
  }
}
const deskBlank = await deskRun(BLANK_JOB, BAND_CASES, { rows: true });
const PB = project(BLANK_JOB);
{
  const nMoney = compareJob(deskBlank, PB, 'blank floors: ', BAND_CASES, { boxRows: false });
  const nBands = compareBands(deskBlank, PB, 'blank floors: ', BAND_CASES);
  ok('blank floors: every case was compared (the blank floor and the blank trade chosen among them)',
    nMoney === BAND_CASES.length && nBands === BAND_CASES.filter(c => c.key !== 'rollup').length,
    `${nMoney} / ${nBands} of ${BAND_CASES.length}`);
  ok('blank floors: the floors and trades to choose from == the desktop\'s',
    J(R.distinct(PB, 'floor_level')) === J(deskBlank.floors) && J(R.distinct(PB, 'category')) === J(deskBlank.trades),
    `${J(R.distinct(PB, 'floor_level'))} ${J(R.distinct(PB, 'category'))} vs ${J(deskBlank.floors)} ${J(deskBlank.trades)}`);
  // the job is the case: the desktop prints the blank bands and totals
  const all = Object.values(deskBlank.html).filter(Boolean).map(strip).join(' ');
  for (const re of [/Total \(No Floor Level\): /, /Subtotal \(Uncategorized\): /, /Total \(Uncategorized\): /,
    /Subtotal \(No Floor Level\): /]) {
    ok(`blank floors: the desktop's reports print ${re}`, re.test(all));
  }
  const ml = deskListLines(deskBlank.html[BAND_CASES.find(c => c.key === 'matlist' && c.floor === null && c.trade === null).id]);
  ok('blank floors: the desktop\'s Material List bands a floorless and an untraded line',
    ml.some(l => l[0] === '(No Floor Level)') && ml.some(l => l[1] === '(Uncategorized)'), J(ml));
}
// the workbook's GRAND TOTAL on that job (its Floor cells are each row's own
// floor; it has no band rows to print a blank floor in)
await grandChecks(BLANK_JOB, deskBlank.html.b0, 'blank floors: ');

// and the other jobs' groups, every case: the same groups, Subtotal and
// Total rows, word for word
console.log('-- 11. every job\'s groups, Subtotal and Total rows == the desktop\'s --');
ok('the first job: every grouped report and Material List compared',
  compareBands(desk, P, '', CASES) === CASES.filter(c => c.key !== 'rollup').length);
compareBands(desk310, P310, '3.10 job: ', CASES);

console.log('-- 12. a cost type is LABOR when it says labor, in any capitals; anything else is MATERIAL --');
// 'Labor', ' LABOR ' and 'labor ' are LABOR; 'Material', 'sub', '' and none
// at all are MATERIAL -- on items and on lines, a counted nail line among
// them. KNOWN: the desktop 3.10 reads 'labor' alone and leaves every other
// text out of both sections, so this job cannot be compared with it as it
// is. It is compared with the desktop's Report Center on the same job with
// each cost type written as the rule reads it -- every report, floor, trade,
// tick and grouping, and the workbook. The desktop 3.11 follows the rule:
// when the desktop source read here is one that does (its _is_labor), the
// job is ALSO compared as it is, every case and the workbook, and this says
// so (PTT_DESKTOP_SRC at a 3.11 build's pdf_fast_viewer.py).
const ruleCt = v => (typeof v === 'string' && v.trim().toLowerCase() === 'labor' ? 'labor' : 'material');
const ODD_JOB = structuredClone(JOB);
{
  const [fa, fb, deck, old] = ODD_JOB[0];
  fa.associated_items[3].cost_type = 'Labor';          // Framing labor line
  deck.cost_type = ' LABOR ';                          // a LABOR item
  deck.associated_items[0].cost_type = 'Labor';        // a counted nail line costed labor
  deck.associated_items[1].cost_type = 'labor ';
  fb.associated_items[1].cost_type = 'Material';
  fb.associated_items[3].cost_type = '';               // blank
  old.cost_type = 'sub';                               // anything else
  delete old.associated_items[1].cost_type;            // none at all
  // one 8d nail at one box price under two names, one line 'sub': by the
  // rule both are MATERIAL and share one box (the job's boxes keep lines
  // apart by cost type, so read as its own cost type 'sub' bought two)
  old.associated_items.push(nails('Gun nail 8d', 1000, 5000, 49.99, 'sub', { framing_key: K8 }));
  fb.associated_items.push(nails('8D YARD', 1500, 5000, 49.99, 'material', { framing_key: K8 }));
}
const ruled = job => {
  const out = structuredClone(job);
  for (const items of Object.values(out)) {
    for (const m of items) {
      if ('cost_type' in m) m.cost_type = ruleCt(m.cost_type);
      for (const ai of m.associated_items || []) if ('cost_type' in ai) ai.cost_type = ruleCt(ai.cost_type);
    }
  }
  return out;
};
const deskRuled = await deskRun(ruled(ODD_JOB), CASES);
const deskOddAsIs = await deskRun(ODD_JOB, CASES);
{
  const PO = project(ODD_JOB);
  const n = compareJob(deskRuled, PO, 'odd cost types: ');
  ok('odd cost types: every case compared', n === CASES.length, `${n}`);
  compareBands(deskRuled, PO, 'odd cost types: ', CASES);
  await grandChecks(ODD_JOB, deskRuled.html.c0, 'odd cost types: ');
  // the CSV's ItemCostType, row by row, is the rule's
  const csvCt = job => R.collectRows(project(job), label, {}).map(r => `${r.ItemName}=${r.ItemCostType}`);
  ok('odd cost types: the CSV\'s ItemCostType, row by row, is the rule\'s',
    J(csvCt(ODD_JOB)) === J(csvCt(ruled(ODD_JOB))) && csvCt(ODD_JOB).includes('Framing labor=Labor')
    && csvCt(ODD_JOB).includes('Deck labor=Labor') && csvCt(ODD_JOB).includes('Old floor=Material'),
    `${J(csvCt(ODD_JOB))}\n         vs ${J(csvCt(ruled(ODD_JOB)))}`);
  // the job is the case: the rule puts 'Labor' in LABOR, where a plain
  // === 'labor' put it in MATERIAL
  const est = webHtml(CASES[0], true, PO);
  const laborSect = est.slice(est.indexOf('&nbsp;&nbsp;LABOR&nbsp;&nbsp;'), est.indexOf('&nbsp;&nbsp;MATERIAL&nbsp;&nbsp;'));
  const laborEst = strip(webHtml({ ...CASES[0], key: 'labor' }, true, PO));
  ok('odd cost types: the Estimate\'s LABOR section holds the \' LABOR \' item; the Labor Estimate its \'Labor\' lines',
    /Deck labor/.test(laborSect) && /Framing labor \(material of Floor A\)768sq ft/.test(laborEst) && /16d Common nails \(material of Deck labor\)400EA/.test(laborEst),
    `${strip(laborSect)}\n         ${laborEst}`);
  const secTotals = html => [...html.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)].map(m => `${m[1]} ${strip(m[2])}`);
  if (deskOddAsIs.rule) {
    // a desktop that says it reads the rule (3.11's _is_labor) is held to
    // it: the job as it is, every case and the workbook, == the web's
    console.log('    (the desktop source here reads cost types by the rule: the job compared as it is too, every case)');
    ok('odd cost types: the desktop that reads the rule prints the same section totals on the job as it is as on the job ruled',
      J(secTotals(deskOddAsIs.html.c0)) === J(secTotals(deskRuled.html.c0)),
      `${J(secTotals(deskOddAsIs.html.c0))}\n         vs ${J(secTotals(deskRuled.html.c0))}`);
    const nAsIs = compareJob(deskOddAsIs, PO, 'odd cost types, as they are: ');
    ok('odd cost types, as they are: every case compared', nAsIs === CASES.length, `${nAsIs}`);
    compareBands(deskOddAsIs, PO, 'odd cost types, as they are: ', CASES);
    await grandChecks(ODD_JOB, deskOddAsIs.html.c0, 'odd cost types, as they are: ');
  } else if (J(secTotals(deskOddAsIs.html.c0)) === J(secTotals(deskRuled.html.c0))) {
    ok('odd cost types: a desktop source without the rule (_is_labor) still prints the ruled job\'s totals -- which is it?',
      false, DESKTOP_SRC);
  } else {
    console.log('    KNOWN: the desktop source here (3.10) leaves \'Labor\', \'sub\' and blank cost types out of both '
      + 'sections; compared with the rule instead. Set PTT_DESKTOP_SRC to a 3.11 build to compare it as it is.');
  }
}

console.log('-- 12b. every way a cost type is written, on items, lines and counted nails and screws --');
// 'Labor', 'LABOR', ' labor ', ' LABOR<tab>' are LABOR; '', null, none at
// all, 'material', 'Material' and 'x' are MATERIAL -- on items and on lines,
// and on counted lines whose boxes are shared by name: SDS A ('LABOR') and
// SDS C ('Labor') are one screw at one box price, both LABOR, one set of
// boxes; 8d nails (null and 'material'), 8D YARD ('' and none) and Gun nail
// 8d ('Material') one nail, all MATERIAL, one set of boxes; 16d Common nails
// is LABOR (' labor ', 'labor') on two items and MATERIAL (null) on one, so
// it buys its own boxes, apart from 16D YARD ('Labor'). Compared with the
// desktop's Report Center on the job written as the rule reads it (any
// source), and as it is when the source reads the rule (3.11).
const noCt = o => { delete o.cost_type; return o; };
const CT_JOB = { 0: [
  item('Crew A', 'Level 1', 'Framing', [
    line('Crew hours', 10, 'hr', 50.0, 'LABOR'),
    nails('16d Common nails', 1841, 2500, 45.0, ' labor ', { framing_key: K16 }),
    nails('16D YARD', 700, 2500, 45.0, 'Labor', { framing_key: K16 }),
    nails('SDS C', 45, 100, 30.0, 'Labor', { framing_key: KSDS, category: 'Hardware' }),
  ], 'Labor', 1.0),
  item('Floor M', 'Level 1', 'Framing', [
    line('2x10 joist', 100, 'LF', 2.0, 'material'),
    nails('8d nails', 600, 5000, 49.99, null, { framing_key: K8 }),
    nails('8D YARD', 615, 5000, 49.99, '', { framing_key: K8 }),
    nails('Gun nail 8d', 900, 5000, 49.99, 'Material', { framing_key: K8 }),
    noCt(line('Plywood', 10, 'EA', 30.0)),
    nails('16d Common nails', 1200, 2500, 45.0, null, { framing_key: K16 }),
  ], null, 0.5),
  item('Floor N', 'Level 2', 'Framing', [
    nails('8d nails', 300, 5000, 49.99, 'material', { framing_key: K8 }),
    noCt(nails('8D YARD', 450, 5000, 49.99, 'material', { framing_key: K8 })),
    nails('SDS A', 130, 100, 30.0, 'LABOR', { framing_key: KSDS, category: 'Hardware' }),
    nails('SDS B', 70, 100, 30.0, 'x', { framing_key: KSDS, category: 'Hardware' }),
    line('Strap labor', 12, 'hr', 40.0, ' labor ', { category: 'Hardware' }),
  ], 'Material', 0.75),
  noCt(item('Helper', 'Level 2', 'Decking', [line('Deck labor', 200, 'sq ft', 3.0, ' labor ')])),
  item('Lead', 'Level 2', 'Decking', [nails('16d Common nails', 300, 2500, 45.0, 'labor', { framing_key: K16 })], '', 2.0),
  item('Boss', 'Level 1', 'Decking', [], ' LABOR\t', 3.0),
] };
// the rule's reading, written out: 'labor' or 'material' on every item and
// line, none left without one
const ruledAll = job => {
  const out = structuredClone(job);
  for (const items of Object.values(out)) {
    for (const m of items) {
      m.cost_type = ruleCt(m.cost_type);
      for (const ai of m.associated_items || []) ai.cost_type = ruleCt(ai.cost_type);
    }
  }
  return out;
};
{
  const deskCt = await deskRun(ruledAll(CT_JOB), CASES);
  const PC = project(CT_JOB);
  const n = compareJob(deskCt, PC, 'every way written: ');
  ok('every way written: every case compared', n === CASES.length, `${n}`);
  compareBands(deskCt, PC, 'every way written: ', CASES);
  await grandChecks(CT_JOB, deskCt.html.c0, 'every way written: ');
  // the job is the case: the desktop's Quantity Summary on it, section by
  // section, is what the rule says (and the web's == it, above)
  const rc = CASES.find(c => c.key === 'rollup' && c.floor === null && c.trade === null);
  const rows = rollupRows(deskCt.html[rc.id]);
  const at = rows.findIndex(r => r[0] === 'total');
  const lab = rows.slice(0, at).map(r => r[0]);
  const mat = rows.slice(at + 1).filter(r => r[0] !== 'total').map(r => r[0]);
  ok('every way written: LABOR holds the \'Labor\', \' LABOR<tab>\' items and the \'LABOR\', \' labor \' lines',
    J(lab) === J(['16d Common nails', 'Boss', 'Crew A', 'Crew hours', 'Deck labor', 'SDS C', 'Strap labor']), J(lab));
  ok('every way written: MATERIAL holds the null, blank, none, \'Material\' items and lines',
    J(mat) === J(['16d Common nails', '2x10 joist', '8d nails', 'Floor M', 'Floor N', 'Helper', 'Lead', 'Plywood', 'SDS B']), J(mat));
  const said = rows.map(r => r[1]).join(' ');
  ok('every way written: SDS A (\'LABOR\') and SDS C (\'Labor\') share their boxes; 8d under 3 names (null, blank, none, \'Material\') share theirs',
    /one nail under 2 names at one box price, boxed together \(“SDS C” and “SDS A”\)/.test(said)
    && /one nail under 3 names at one box price, boxed together \(“8d nails”, “8D YARD” and “Gun nail 8d”\)/.test(said)
    && /the lines of “16d Common nails” are both labor and material on the job, so each buys its own boxes/.test(said), said);
  const csvCt = R.collectRows(PC, label, {}).map(r => `${r.ItemName}=${r.ItemCostType}`);
  ok('every way written: the CSV\'s ItemCostType, row by row, is the rule\'s',
    J(csvCt) === J(R.collectRows(project(ruledAll(CT_JOB)), label, {}).map(r => `${r.ItemName}=${r.ItemCostType}`))
    && ['Boss=Labor', 'Crew A=Labor', 'Helper=Material', 'Lead=Material', 'Floor M=Material'].every(s => csvCt.includes(s)), J(csvCt));
  if (deskOddAsIs.rule) {
    const deskCtAsIs = await deskRun(CT_JOB, CASES);
    const nAsIs = compareJob(deskCtAsIs, PC, 'every way written, as it is: ');
    ok('every way written, as it is: every case compared', nAsIs === CASES.length, `${nAsIs}`);
    compareBands(deskCtAsIs, PC, 'every way written, as it is: ', CASES);
    await grandChecks(CT_JOB, deskCtAsIs.html.c0, 'every way written, as it is: ');
    ok('every way written, as it is: the desktop prints every report as it does on the job ruled',
      CASES.every(c => deskCtAsIs.html[c.id] === deskCt.html[c.id]));
  }
}

console.log('-- 13. rows in the desktop\'s order: by name in small letters, as Python sorts text --');
// Python orders text by each letter's number: '#8 screw', 'a-b', 'ab',
// 'Floor', 'Zinc strap', 'écrou' -- a browser's language order puts 'écrou'
// after 'ab', and the file's order is none of them. Names with letters
// outside plain English, so the job must reach the desktop as it is
// (UTF-8 on its way in).
const ORDER_JOB = { 0: [
  item('Zinc strap', 'Level 1', 'Framing', [], 'material', 1),
  item('écrou', 'Level 1', 'Framing', [], 'material', 1),
  item('ab', 'Level 1', 'Framing', [line('Ünder line', 2, 'EA', 1.0)], 'material', 1),
  item('a-b', 'Level 1', 'Framing', [line('under line', 3, 'EA', 1.0)], 'material', 1),
  item('Floor', 'Level 1', 'Framing', [], 'material', 1),
  item('#8 screw', 'Level 1', 'Framing', [], 'material', 1),
  item('2×4 plate — 16″', 'Level 1', 'Framing', [], 'material', 1),
  // a letter past U+FFFF and one just under it: Python puts '𝔸' after 'ｚ',
  // the browser's own < (by UTF-16 unit) before it
  item('𝔸 bolt', 'Level 1', 'Framing', [], 'material', 1),
  item('ｚ tie', 'Level 1', 'Framing', [], 'material', 1),
] };
const ORDER_CASES = [];
for (const key of ['estimate', 'mto', 'rollup', 'matlist']) {
  for (const materials of [true, false]) {
    ORDER_CASES.push({ id: `o${ORDER_CASES.length}`, key, floor: null, trade: null, materials, groupBy: 0, costs: true, subtotals: true });
  }
}
const deskOrder = await deskRun(ORDER_JOB, ORDER_CASES);
{
  const PO = project(ORDER_JOB);
  const n = compareJob(deskOrder, PO, 'names: ', ORDER_CASES, { boxRows: false });
  const nb = compareBands(deskOrder, PO, 'names: ', ORDER_CASES);
  ok('names: every case compared', n === ORDER_CASES.length && nb === 6, `${n} / ${nb}`);
  // the job is the case: the desktop got the names as they are, and prints
  // them in Python's order (which a language order and the file's are not)
  const all = Object.values(deskOrder.html).join(' ');
  ok('names: the desktop received every name unchanged (UTF-8 on its way in)',
    /écrou/.test(all) && /2×4 plate — 16″/.test(all) && /Ünder line/.test(all) && !/Ã/.test(all));
  const est = deskGroups(deskOrder.html.o0).filter(r => r[0] === 'row').map(r => r[1]);
  ok('names: the desktop\'s Estimate prints them in Python\'s order',
    J(est) === J(['#8 screw', '2×4 plate — 16″', 'a-b', 'ab', 'Floor', 'Zinc strap', 'écrou', 'ｚ tie', '𝔸 bolt']), J(est));
  const roll = rollupNames(deskOrder.html.o4);
  ok('names: and so does its Quantity Summary (the lines\' names among them)',
    J(roll) === J(['#8 screw', '2×4 plate — 16″', 'a-b', 'ab', 'Floor', 'under line', 'Zinc strap', 'écrou', 'Ünder line', 'ｚ tie', '𝔸 bolt']), J(roll));
}

console.log('-- 14. a row with no name is named as the desktop names it, and sorted by that name --');
// The desktop's _collect names a nameless item '(unnamed)' and a nameless
// line '(material)' -- under its item, on a row of its own (a trade filter
// the line matches and its item does not), on the Material List -- and
// every report sorts and adds up the rows by that name. Names are trimmed
// (' stud ' is 'stud', one row with 'Stud' on the Quantity Summary).
const NAMELESS_JOB = { 0: [
  item('#8 screw', 'Level 1', 'Framing', [], 'material', 1),
  item('', 'Level 1', 'Framing', [], 'material', 2),
  item('Stud', 'Level 1', 'Framing', [], 'material', 1),
  item(' stud ', 'Level 1', 'Framing', [], 'material', 1),
  item('apex', 'Level 1', 'Framing', [
    line('', 2, 'EA', 1.0),
    line('!bang', 2, 'EA', 1.0),
    line('', 3, 'EA', 1.5, 'material', { category: 'Hardware' }),
    line('', 4, 'hr', 50.0, 'labor'),
  ], 'material', 1),
  item('', 'Level 2', 'Framing', [line('', 5, 'hr', 40.0, 'labor', { category: 'Hardware' })], 'labor', 3),
] };
const NAMELESS_CASES = [];
for (const key of ['estimate', 'mto', 'labor', 'rollup', 'matlist']) {
  for (const trade of [null, 'Hardware']) {
    for (const materials of [true, false]) {
      for (const groupBy of (['rollup', 'matlist'].includes(key) ? [0] : [0, 1])) {
        NAMELESS_CASES.push({ id: `u${NAMELESS_CASES.length}`, key, floor: null, trade, materials, groupBy, costs: true, subtotals: true });
      }
    }
  }
}
// each item's lines listed under it (Materials on), as printed: "↳ name"
// rows (either program's: one markup since v37)
const deskMatRows = html => [...html.matchAll(/&nbsp;&nbsp;&nbsp;↳ <font color="[^"]*">([^<]*)<\/font>/g)].map(m => strip(m[1]));
const webMatRows = html => deskMatRows(html);
const deskNameless = await deskRun(NAMELESS_JOB, NAMELESS_CASES);
{
  const PU = project(NAMELESS_JOB);
  const n = compareJob(deskNameless, PU, 'no names: ', NAMELESS_CASES, { boxRows: false });
  const nb = compareBands(deskNameless, PU, 'no names: ', NAMELESS_CASES);
  ok('no names: every case compared', n === NAMELESS_CASES.length
    && nb === NAMELESS_CASES.filter(c => c.key !== 'rollup').length, `${n} / ${nb}`);
  let nMat = 0;
  for (const c of NAMELESS_CASES) {
    if (!c.materials || !['estimate', 'mto', 'labor'].includes(c.key)) continue;
    const d = deskNameless.html[c.id];
    if (d === null || d === undefined) continue;
    const w = webHtml(c, true, PU);
    nMat += deskMatRows(d).length;
    ok(`no names: ${c.key} trade=${J(c.trade)} group=${c.groupBy}: each item's lines under it, named as the desktop names them`,
      J(webMatRows(w)) === J(deskMatRows(d)), `${J(webMatRows(w))}\n         vs ${J(deskMatRows(d))}`);
  }
  ok('no names: the job is the case (lines listed under their items were compared)', nMat > 0, `${nMat}`);
  // the job is the case: the desktop names them so, and orders them so
  const all = Object.values(deskNameless.html).filter(Boolean).map(strip).join(' ');
  ok('no names: the desktop prints a nameless item "(unnamed)" and a nameless line "(material)"',
    /\(unnamed\)/.test(all) && /\(material\)/.test(all));
  const roll = rollupNames(deskNameless.html[NAMELESS_CASES.find(c => c.key === 'rollup' && c.trade === null).id]);
  ok('no names: the desktop\'s Quantity Summary sorts them by those names, \' stud \' added to \'Stud\'',
    J(roll) === J(['(material)', '(unnamed)', '!bang', '#8 screw', '(material)', '(unnamed)', 'apex', 'Stud']), J(roll));
  const est = deskGroups(deskNameless.html[NAMELESS_CASES.find(c => c.key === 'mto' && c.trade === 'Hardware').id])
    .filter(r => r[0] === 'row').map(r => r[1]);
  ok('no names: under the Hardware trade a nameless line stands on a row of its own, "(material)"',
    est.includes('(material)'), J(est));
}

console.log('-- 16. a negative or zero price: an item\'s is no money, a line\'s a credit, as the desktop prices them --');
// His decision of 2026-12-05: an ITEM priced negative (or zero) is priced as
// no money -- the desktop's rate_for_report gives it no rate, so its Rate and
// Total cells are blank and it adds nothing. A LINE keeps its own price: the
// desktop's _collect multiplies a line's Unit Cost as it is, so a line
// priced negative is a credit ($-40.00), taken off every subtotal and total
// it is in -- and a total it takes below nothing prints the credit (16b). A
// counted nail line priced negative has no box price (desktop
// _counted_box_price: none unless above nothing), so its Rate is its price
// per nail, its share a credit, and its nails are boxed as unpriced. The
// CSV (desktop TakeoffReportDialog._collect_items) the same: the item's
// ItemUnitCost and ItemTotalCost empty, the line's negative.
const STANDALONE = -1000;   // the page key of the items on no sheet (takeoff-file.js)
const NEG_JOB = { 0: [
  item('Credit floor', 'Level 1', 'Framing', [
    line('2x10 joist', 100, 'LF', 2.0),
    line('Returned joists', 20, 'LF', -2.0),
    line('Zero line', 5, 'EA', 0),
    nails('16d Common nails', 3841, 2500, 45.0, 'material', { framing_key: K16 }),
    nails('16d Common nails', 600, 2500, -45.0, 'material', { framing_key: K16 }),
    line('Labor credit', 10, 'hr', -25.0, 'labor'),
  ], 'material', -0.5),
  item('Zero floor', 'Level 2', 'Framing', [line('Plywood', 10, 'EA', 30.0)], 'material', 0),
  item('Crew', 'Level 1', 'Framing', [line('Crew hours', 8, 'hr', 50.0, 'labor')], 'labor', -3.0),
  { type: 'count', name: 'Posts', label: 'Posts', floor_level: 'Level 2', category: 'Decking', cost_type: 'material',
    points: [[1, 1], [2, 2], [3, 3]], value: 3, unit_cost: -4.0, visible: true,
    associated_items: [line('Post credit', 3, 'EA', -10.0, 'material', { category: 'Hardware' }), line('Post base', 3, 'EA', 12.0)] },
], [STANDALONE]: [
  { type: 'standalone', name: 'Dumpster', label: 'Dumpster', qty: 2, unit: 'each', floor_level: 'Level 1', category: 'Framing',
    cost_type: 'material', unit_cost: -150.0, value: 0, visible: true, associated_items: [line('Haul fee', 1, 'EA', 80.0)] },
] };
// ...and a job priced at nothing or less everywhere: a credit only. The
// desktop 3.11 shows its Rate and Total columns and the credit in every
// total ("show the credit everywhere"); 3.10 showed neither (KNOWN)
const NEG_ONLY_JOB = { 0: [
  item('Credit floor', 'Level 1', 'Framing', [line('Returned joists', 20, 'LF', -2.0), line('Zero line', 5, 'EA', 0)], 'material', -0.5),
  item('Crew', 'Level 1', 'Framing', [line('Labor credit', 10, 'hr', -25.0, 'labor')], 'labor', -3.0),
  item('Zero floor', 'Level 2', 'Decking', [], 'material', 0),
] };
const deskNeg = await deskRun(NEG_JOB, CASES, { rows: true });
const deskNegOnly = await deskRun(NEG_ONLY_JOB, CASES, { rows: true });
{
  const PN = project(NEG_JOB);
  const n = compareJob(deskNeg, PN, 'negative prices: ', CASES, { boxRows: false });
  const nb = compareBands(deskNeg, PN, 'negative prices: ', CASES);
  ok('negative prices: every case its floors and trades allow was compared',
    n >= CASES.length - 20 && nb === CASES.filter(c => c.key !== 'rollup' && deskNeg.html[c.id] !== null).length, `${n} / ${nb}`);
  await grandChecks(NEG_JOB, deskNeg.html.c0, 'negative prices: ');
  const PO = project(NEG_ONLY_JOB);
  const n2 = compareJob(deskNegOnly, PO, 'priced at nothing or less: ', CASES, { boxRows: false });
  compareBands(deskNegOnly, PO, 'priced at nothing or less: ', CASES);
  ok('priced at nothing or less: cases compared', n2 > 0, `${n2}`);
  // the CSV's rows (and the workbook's All Items) == the desktop's
  // _collect_items', every column
  const COLS = ['ItemName', 'ParentItemName', 'ItemDescription', 'ItemFloorLevel', 'ItemLocation', 'ItemCategory',
    'ItemSubCategory', 'ItemCostType', 'ItemType', 'ItemArea', 'ItemDistance', 'ItemCount', 'ItemUnitCost', 'ItemTotalCost'];
  const pick = r => COLS.map(k => (r[k] === undefined ? null : r[k]));
  for (const [tag, job, dk] of [['negative prices', NEG_JOB, deskNeg], ['priced at nothing or less', NEG_ONLY_JOB, deskNegOnly],
    ['the first job', JOB, desk], ['blank floors', BLANK_JOB, deskBlank]]) {
    const web = R.collectRows(project(job), label, {}).map(pick);
    const dsk = (dk.rows || []).map(pick);
    ok(`${tag}: the CSV's rows, every column, == the desktop's`, dsk.length > 0 && J(web) === J(dsk),
      `${J(web)}\n         vs ${J(dsk)}`);
    // ...and the text the CSV writes of them (the desktop's csv.writer)
    const webCsv = R.buildCsv(R.collectRows(project(job), label, {})).replace(/^﻿/, '').split('\r\n').slice(1, -1);
    ok(`${tag}: the CSV's text, line by line`, (dk.csv || []).length > 0 && J(webCsv) === J(dk.csv),
      `${J(webCsv)}\n         vs ${J(dk.csv)}`);
  }
  // the job is the case: the desktop prints the negative item with no Rate
  // or Total and the negative line as a credit, and its CSV says the same
  const est = deskCells(deskNeg.html.c0);
  const row = nm => est.find(r => r[1] === nm) || [];
  ok('negative prices: the desktop prints a negative item with blank Rate and Total cells',
    J(row('Credit floor').slice(4)) === J(['', '']) && J(row('Posts').slice(4)) === J(['', ''])
    && J(row('Dumpster').slice(4)) === J(['', '']) && J(row('Crew').slice(4)) === J(['', '']), J(est));
  ok('negative prices: ...and a negative line as a credit, $-40.00, and its counted nails at -$0.02 a nail',
    J(row('Returned joists').slice(4)) === J(['$-2.00', '$-40.00'])
    && est.some(r => r[1] === '16d Common nails' && r[4] === '$-0.02' && r[5] === '$-10.80'), J(est));
  const dr = deskNeg.rows || [];
  const dRow = nm => dr.find(r => r.ItemName === nm) || {};
  ok('negative prices: the desktop\'s CSV leaves the item\'s money empty and the line\'s negative',
    dRow('Credit floor').ItemUnitCost === null && dRow('Credit floor').ItemTotalCost === null
    && dRow('Returned joists').ItemTotalCost === -40 && dRow('Dumpster').ItemTotalCost === null, J(dr));
  if (CREDITS) {
    ok('priced at nothing or less: the desktop shows its Rate and Total columns, and the credit in its totals',
      deskCells(deskNegOnly.html.c0).every(r => r.length === 6) && deskCells(deskNegOnly.html.c0).length > 0
      && /LABOR TOTAL: &nbsp;[^<]*\$-250\.00</.test(deskNegOnly.html.c0)
      && /MATERIAL TOTAL: &nbsp;[^<]*\$-40\.00</.test(deskNegOnly.html.c0), J(deskCells(deskNegOnly.html.c0)));
  } else {
    // KNOWN: 3.10 showed neither
    ok('priced at nothing or less: the desktop 3.10 shows no Rate or Total column, and no money in a total (KNOWN)',
      deskCells(deskNegOnly.html.c0).every(r => r.length === 4) && deskCells(deskNegOnly.html.c0).length > 0
      && !/\$/.test(strip(deskNegOnly.html.c0).replace(/Generated by[\s\S]*$/, '')), J(deskCells(deskNegOnly.html.c0)));
  }
  // the Items list's footer adds what the reports add (itemCost): the
  // negative items add nothing
  const { itemCost } = await import('../js/core/measure.js');
  ok('negative prices: an item\'s own money (the reports\' and the Items list\'s) is none, never a credit',
    [...NEG_JOB[0], ...NEG_JOB[STANDALONE]].every(m => itemCost(m) === 0));
}

console.log('-- 16b. show the credit everywhere: a total prints its money whenever it is not zero --');
// The estimator's decision of 2026-12-05 (desktop 3.11's _money_shows and
// _carries_money): a section TOTAL a credit takes below nothing prints it,
// "LABOR TOTAL: 768 sq ft   ·   $-250.00", and the GRAND TOTAL is the
// section totals printed above it added up -- MATERIAL $500.00 + LABOR
// $-250.00 = GRAND TOTAL $250.00 -- with nothing said under it. A job of
// credits only has its Rate and Total columns, a credit in every total, the
// workbook's GRAND TOTAL and Materials TOTAL the credit, no Notes. A total
// of exactly zero -- prices that cancel to the cent, or to a float's last
// bit (0.3 - 0.1 - 0.2 is -2.8e-17) -- prints no money: no "$0.00" in a
// grouped total, never "$-0.00" (the Quantity Summary, which always prints
// its section's money, says $0.00). Every report, floor, trade and tick
// against the desktop's (3.10: KNOWN, webFor).
const LAB_NEG_JOB = { 0: [
  item('Mat floor', 'Level 1', 'Framing', [line('Joists', 10, 'EA', 50.0)]),
  item('Crew', 'Level 1', 'Framing', [line('Labor credit', 10, 'hr', -25.0, 'labor')], 'labor'),
] };
const LAB_NEG_BELOW_JOB = { 0: [
  item('Mat floor', 'Level 1', 'Framing', [line('Joists', 10, 'EA', 50.0)]),
  item('Crew', 'Level 1', 'Framing', [line('Labor credit', 10, 'hr', -60.0, 'labor')], 'labor'),
] };
const MAT_NEG_JOB = { 0: [
  item('Crew', 'Level 1', 'Framing', [], 'labor', 1.0),
  item('Floor', 'Level 1', 'Framing', [line('Joist', 10, 'LF', 2.0), line('Return', 100, 'LF', -5.0)]),
] };
// prices that cancel: to the cent on Level 1 (MATERIAL), to a float's last
// bit on Level 2 (LABOR: 0.3 - 0.1 - 0.2, Python's sum() and the web's)
const CANCEL_JOB = { 0: [
  item('Floor', 'Level 1', 'Framing', [line('Joist', 20, 'LF', 2.0), line('Return', 20, 'LF', -2.0)]),
  item('Crew', 'Level 2', 'Decking', [line('Hours A', 1, 'hr', 0.3, 'labor'), line('Hours B', 1, 'hr', -0.1, 'labor'),
    line('Hours C', 1, 'hr', -0.2, 'labor')], 'labor'),
] };
{
  const one = [CASES[0]];
  const [dLab, dBelow, dMat, dCancel] = [await deskRun(LAB_NEG_JOB, CASES), await deskRun(LAB_NEG_BELOW_JOB, one),
    await deskRun(MAT_NEG_JOB, one), await deskRun(CANCEL_JOB, CASES)];
  // every report, floor, trade and tick == the desktop's
  for (const [t, job, dk] of [['a LABOR credit: ', LAB_NEG_JOB, dLab], ['prices that cancel: ', CANCEL_JOB, dCancel]]) {
    const pj = project(job);
    const n = compareJob(dk, pj, t, CASES, { boxRows: false });
    const nb = compareBands(dk, pj, t, CASES);
    ok(`${t}every case its floors and trades allow was compared`, n > 40 && nb > 30, `${n} / ${nb}`);
  }
  const r1 = await grandChecks(LAB_NEG_JOB, dLab.html.c0, 'a LABOR credit: ', { boxes: false });
  ok('a LABOR credit: the web prints LABOR $-250.00 and MATERIAL $500.00, GRAND TOTAL $250.00 -- the page adds up',
    J(r1.webSects) === J([['LABOR', -250], ['MATERIAL', 500]]) && r1.estGrand === '$250.00'
    && /LABOR TOTAL: &nbsp;768 sq ft {3}· {3}\$-250\.00<\/font>/.test(r1.est), J(r1.webSects));
  ok(`a LABOR credit: the desktop prints ${CREDITS ? 'the same, "$-250.00"' : 'LABOR with no money (3.10, KNOWN)'} and MATERIAL $500.00`,
    J(r1.deskSects) === J(CREDITS ? [['LABOR', -250], ['MATERIAL', 500]] : [['LABOR', null], ['MATERIAL', 500]]),
    J(r1.deskSects));
  const r2 = await grandChecks(LAB_NEG_BELOW_JOB, dBelow.html.c0, 'a LABOR credit past the MATERIAL: ', { boxes: false });
  const tkG = r2.tk.filter(Boolean).find(r => r[0] && r[0].v === 'GRAND TOTAL');
  const msG = r2.ms.filter(Boolean).find(r => r[0] && r[0].v === 'TOTAL');
  ok('a LABOR credit past the MATERIAL: GRAND TOTAL $-100.00, the workbook\'s GRAND TOTAL and Materials TOTAL -100, no Notes',
    r2.estGrand === '$-100.00' && J(r2.webSects) === J([['LABOR', -600], ['MATERIAL', 500]])
    && !!tkG && (tkG[10] || {}).v === -100 && !(tkG[8] || {}).v && !!msG && (msG[11] || {}).v === -100 && !(msG[9] || {}).v,
    `${r2.estGrand} ${J(tkG)} ${J(msG)}`);
  const r3 = await grandChecks(MAT_NEG_JOB, dMat.html.c0, 'a MATERIAL credit: ', { boxes: false });
  ok('a MATERIAL credit: LABOR $768.00 + MATERIAL $-480.00 = GRAND TOTAL $288.00',
    J(r3.webSects) === J([['LABOR', 768], ['MATERIAL', -480]]) && r3.estGrand === '$288.00', `${J(r3.webSects)} ${r3.estGrand}`);
  const r4 = await grandChecks(NEG_ONLY_JOB, deskNegOnly.html.c0, 'priced at nothing or less: ', { boxes: false });
  const cells4 = webCells(r4.est);
  ok('priced at nothing or less: the Estimate has its Rate and Total columns, the credit in each total, GRAND TOTAL $-290.00',
    cells4.length > 0 && cells4.every(r => r.length === 6) && J(r4.webSects) === J([['LABOR', -250], ['MATERIAL', -40]])
    && r4.estGrand === '$-290.00', `${J(cells4)} ${J(r4.webSects)} ${r4.estGrand}`);
  const { tk } = await workbook(NEG_ONLY_JOB);
  const g = tk.filter(Boolean).find(r => r[0] && r[0].v === 'GRAND TOTAL');
  ok('priced at nothing or less: the workbook\'s GRAND TOTAL is the credit, -290, and no Notes',
    !!g && g[10] && g[10].v === -290 && !((g[8] || {}).v), J(g));
  const rq = await import('../js/ui/report-html.js');
  const roll4 = R.buildReportHtml(project(NEG_ONLY_JOB), label, 'rollup', {}, { groupBy: 'ft', notes: false, sheets: false,
    materials: true, subtotals: true, costs: true, totalsOnly: false });
  ok('priced at nothing or less: the Quantity Summary has its Total column and the credit in each total',
    J(rollupTotals(roll4)) === J(['LABOR TOTAL: $-250.00', 'MATERIAL TOTAL: $-40.00']), J(rollupTotals(roll4)));
  // prices that cancel: no money in any total, the money columns still there
  const r5 = await grandChecks(CANCEL_JOB, dCancel.html.c0, 'prices that cancel: ', { boxes: false });
  ok('prices that cancel: no total prints money, the GRAND TOTAL none, the lines\' cells their money',
    J(r5.webSects) === J([['LABOR', null], ['MATERIAL', null]]) && r5.estGrand === undefined
    && webCells(r5.est).every(r => r.length === 6) && /\$-0\.20/.test(strip(r5.est)), `${J(r5.webSects)} ${r5.estGrand}`);
  const roll5 = R.buildReportHtml(project(CANCEL_JOB), label, 'rollup', {}, { groupBy: 'ft', notes: false, sheets: false,
    materials: true, subtotals: true, costs: true, totalsOnly: false });
  ok('prices that cancel: the Quantity Summary says $0.00 for each section, never "$-0.00"',
    J(rollupTotals(roll5)) === J(['LABOR TOTAL: $0.00', 'MATERIAL TOTAL: $0.00']), J(rollupTotals(roll5)));
  ok('prices that cancel: the job is the case -- the LABOR lines add up to a hair below nothing, as Python adds them',
    rq.totalMoney([{ cost: 0.3 }, { cost: -0.1 }, { cost: -0.2 }], { materials: false }) < 0);
  // the Items list's own footer, lifted from items-panel.js by text: the
  // credit printed whenever the Estimate's GRAND TOTAL prints it
  const ITEMS_SRC = (await readFile(path.join(here, '..', 'js/ui/items-panel.js'), 'utf-8')).replace(/\r\n/g, '\n');
  const a = ITEMS_SRC.indexOf('  _updateFoot(pairs, wholeJob = false) {');
  const e = ITEMS_SRC.indexOf('\n  }\n', a);
  const m0 = ITEMS_SRC.indexOf('\nfunction money(v) {');
  const m1 = ITEMS_SRC.indexOf('\n}\n', m0);
  const { reportQty } = await import('../js/core/measure.js');
  const { pyFixed } = await import('../js/core/pyformat.js');
  // eslint-disable-next-line no-new-func
  const updateFoot = new Function('reportQty', 'unitTotals', 'footMoney', 'pyFixed', 'moneyShows',
    `${ITEMS_SRC.slice(m0 + 1, m1 + 2)}\nreturn function ${ITEMS_SRC.slice(a + 2, e + 4)};`)(
    reportQty, rq.unitTotals, R.footMoney, pyFixed, rq.moneyShows);
  // ...and the plan it keeps (_footPlanNow), lifted the same way
  const fp0 = ITEMS_SRC.indexOf('  _footPlanNow() {');
  const fp1 = ITEMS_SRC.indexOf('\n  }\n', fp0);
  // eslint-disable-next-line no-new-func
  const footPlanNow = new Function('poolPlanOf', `return function ${ITEMS_SRC.slice(fp0 + 2, fp1 + 4)};`)(R.poolPlanOf);
  // (v37 R6b) _footProject, lifted the same way: outside a work area, the
  // project itself -- the panels here are in none
  const FOOT_AREA = { _workAreaScope: () => '', _waInfo: new Map(),
    // eslint-disable-next-line no-new-func
    _footProject: new Function('workAreaReport', `return function ${ITEMS_SRC.slice(ITEMS_SRC.indexOf('  _footProject() {') + 2,
      ITEMS_SRC.indexOf('\n  }\n', ITEMS_SRC.indexOf('  _footProject() {')) + 4)};`)(R.workAreaReport) };
  ok('the Items footer prints its money by moneyShows, the GRAND TOTAL\'s rule',
    /import \{ unitTotals, moneyShows(, \w+)* \} from '\.\/report-html\.js';\n/.test(ITEMS_SRC)
    && /this\.footEl\.textContent = lead \+ \(!pairs\.length \? `0 items {3}· {3}\$\{money\(cost\)\}`\n {6}: moneyShows\(cost\)\n/.test(ITEMS_SRC)
    // (nothing listed reaches its "0 items" words only with money to say)
    && ITEMS_SRC.includes('    if (!pairs.length && !moneyShows(cost)) { clear(); return; }\n'));
  for (const [job, want] of [[LAB_NEG_JOB, '$250'], [LAB_NEG_BELOW_JOB, '$-100'], [NEG_ONLY_JOB, '$-290'],
    [CANCEL_JOB, null], [MAT_NEG_JOB, '$288']]) {
    const pj = project(job);
    const foot = { footEl: { textContent: '', title: '' }, _counts: new Map(), _counted: (pg, m) => m,
      _filtering: () => false, project: pj, _model: R.countingOf(pj), _footPlanNow: footPlanNow, ...FOOT_AREA };
    const all = Object.entries(pj.measurements).flatMap(([k, l]) => l.filter(m => !PANEL_EXCLUDED.has(m.type))
      .map(m => [Number(k), m]));
    updateFoot.call(foot, all, false);
    const said = (foot.footEl.textContent.match(/\$-?[\d,]+/g) || []);
    ok(`the Items footer: ${want === null ? 'no money where the prices cancel' : `${want}, as the GRAND TOTAL`}`,
      J(said) === J(want === null ? [] : [want]), foot.footEl.textContent);
  }
  // (3.11 review) an amount under half a dollar either way read "$-0" or
  // "$0" in whole dollars: its cents are said; a dollar or more, whole
  // dollars as before
  const FOOT_CENTS = amt => ({ 0: [
    item('Mat', 'Level 1', 'Framing', [line('Joist', 1, 'EA', 1.0)]),
    item('Crew', 'Level 1', 'Framing', [line('Back charge', 1, 'hr', amt, 'labor')], 'labor'),
  ] });
  for (const [amt, want] of [[-1.4, '$-0.40'], [-1.5, '$-0.50'], [-0.7, '$0.30'], [-2.6, '$-2'], [-1.004, null]]) {
    const pj = project(FOOT_CENTS(amt));
    const foot = { footEl: { textContent: '', title: '' }, _counts: new Map(), _counted: (pg, m) => m,
      _filtering: () => false, project: pj, _model: R.countingOf(pj), _footPlanNow: footPlanNow, ...FOOT_AREA };
    const all = Object.entries(pj.measurements).flatMap(([k, l]) => l.filter(m => !PANEL_EXCLUDED.has(m.type))
      .map(m => [Number(k), m]));
    updateFoot.call(foot, all, false);
    const said = (foot.footEl.textContent.match(/\$-?[\d,]+(?:\.\d\d)?/g) || []);
    ok(`the Items footer of a job of ${1 + amt >= 0 ? '' : '-'}$${Math.abs(1 + amt).toFixed(3)}: ${want === null ? 'no money (zero to the cent)' : want}, never "$-0"`,
      J(said) === J(want === null ? [] : [want]) && !/\$-?0(?![.\d])/.test(foot.footEl.textContent),
      foot.footEl.textContent);
  }
}

console.log('-- 16c. the credit change, reviewed: counted lines below zero, the GRAND TOTAL as printed, no "$-0.00" --');
// A counted nail line priced below zero has no box price (the nail rule,
// unchanged): the section total buys its boxes at no price, so its own
// money is in no total -- while the subtotals above, which show a credit
// now, carry it. The sentence under the total says so; on a labor item the
// LABOR total says it is that much more than its items. The workbook's rest
// of the whole boxes takes the money back out ($0 of boxes less the lines'
// $-2.40 is +$2.40), so its GRAND TOTAL is the Estimate's.
const NAIL_CREDIT_ONLY_JOB = { 0: [
  item('Floor', 'Level 1', 'Framing', [nails('8d nails', 400, 5000, -30.0)]),
] };
const NAIL_CREDIT_PRICED_JOB = { 0: [
  item('Floor', 'Level 1', 'Framing', [nails('8d nails', 400, 5000, -30.0)], 'material', 1.0),
] };
const NAIL_CREDIT_LABOR_JOB = { 0: [
  item('Lumber', 'Level 1', 'Framing', [line('Joist', 10, 'EA', 50.0)]),
  item('Crew', 'Level 2', 'Decking', [nails('16d nails', 1000, 5000, -45.0)], 'labor', 1.0),
] };
// The GRAND TOTAL is its sections as printed, added up: lines of a part of
// a cent ($10.006 and $-5.004 print $10.01 and $-5.00; the raw lines make
// $5.002, $5.00 rounded once), and two positive sections a cent apart the
// same way ($10.01 + $5.01 = $15.02, the raw $15.012 rounded once $15.01).
const CENTS_JOB = amt => ({ 0: [
  item('Mat', 'Level 1', 'Framing', [line('Joist', 1, 'EA', 10.006)]),
  item('Crew', 'Level 1', 'Framing', [line('Back charge', 1, 'hr', amt, 'labor')], 'labor'),
] });
// Money that rounds to nothing: rows that cancel to a hair below zero
// (0.3 - 0.1 - 0.2), and a report whose only money is -$0.004
const ADJ_JOB = { 0: [
  item('Lumber', 'Level 1', 'Framing', [], 'material', 1.0),
  item('Wall', 'Level 1', 'Framing', [line('Adj', 1, 'EA', 0.3), line('Adj', 1, 'EA', -0.1), line('Adj', 1, 'EA', -0.2)]),
] };
const HAIR_JOB = { 0: [item('Wall', 'Level 1', 'Framing', [line('Rounding adj', 1, 'EA', -0.004)])] };
{
  const sentence = v => `Nails and screws: the counted nails and screws on this report are priced below zero, ${v} on `
    + 'their own lines. A box of nails or screws has no price below zero, so this total buys their boxes at no '
    + `price and leaves that ${v} out.`;
  const one = [CASES[0]];
  for (const [t, job] of [['a counted line below zero: ', NAIL_CREDIT_ONLY_JOB],
    ['a counted line below zero, priced item: ', NAIL_CREDIT_PRICED_JOB],
    ['a counted line below zero on a labor item: ', NAIL_CREDIT_LABOR_JOB],
    ['money that rounds away: ', ADJ_JOB], ['money that rounds away, alone: ', HAIR_JOB]]) {
    const dk = await deskRun(job, CASES);
    const pj = project(job);
    // a desktop from before the review prints the 'Adj' row "$-0.00": its
    // Quantity Summary is not compared on that job (said)
    const cases = job === ADJ_JOB && !dk.cells ? CASES.filter(c => c.key !== 'rollup') : CASES;
    if (cases !== CASES) {
      console.log('    KNOWN: the desktop source here prints a Quantity Summary row that cancels to a hair below zero '
        + '"$-0.00" (before the 3.11 review): the Quantity Summary of that job is not compared with it');
    }
    const n = compareJob(dk, pj, t, cases, { boxRows: false });
    const nb = compareBands(dk, pj, t, cases);
    ok(`${t}every case its floors and trades allow was compared`, n > 20 && nb > 10, `${n} / ${nb}`);
    if (job === NAIL_CREDIT_ONLY_JOB || job === NAIL_CREDIT_PRICED_JOB) {
      const r = await grandChecks(job, dk.html.c0, t, { boxes: false });
      const sub = (r.est.match(/Subtotal [^:]*: &nbsp;([^<]*)<\/i>/) || ['', ''])[1];
      ok(`${t}the subtotal carries the line's $-2.40, the MATERIAL TOTAL charges nothing for the boxes, and says why`,
        moneyOf(strip(sub)) === (job === NAIL_CREDIT_ONLY_JOB ? -2.4 : 765.6)
        && J(r.webSects) === J([['MATERIAL', job === NAIL_CREDIT_ONLY_JOB ? null : 768]])
        && strip(r.est).includes(sentence('$-2.40')), `${strip(sub)} ${J(r.webSects)}`);
      const rest = r.tkBody.find(x => x[3] && /rest of the whole boxes/.test(x[3].v));
      const said = saidRows(r.est)[0] || '';
      ok(`${t}the workbook's rest of the whole boxes takes the $-2.40 back out (+2.40), its Notes the Estimate's sentence`,
        !!rest && Math.abs(num(rest[10]) - 2.4) < 1e-9 && strip((rest[8] || {}).v || '') === strip(said)
        && r.ms.some(x => x && x[6] && /rest of the whole boxes/.test(x[6].v)), J(rest));
      const g = r.tk.filter(Boolean).find(x => x[0] && x[0].v === 'GRAND TOTAL');
      ok(`${t}the workbook's GRAND TOTAL, the Estimate's and the footer's: ${job === NAIL_CREDIT_ONLY_JOB ? 'no money in all three' : '768 / $768.00'}`,
        job === NAIL_CREDIT_ONLY_JOB ? !(g[10] && typeof g[10].v === 'number') && r.estGrand === undefined && r.foot === 0
          : (g[10] || {}).v === 768 && r.estGrand === '$768.00' && r.foot === 768, `${J(g)} ${r.estGrand} ${r.foot}`);
    }
    if (job === NAIL_CREDIT_LABOR_JOB) {
      const est = R.buildReportHtml(pj, label, 'estimate', {}, { groupBy: 'ft', notes: false, sheets: false,
        materials: true, subtotals: true, costs: true, totalsOnly: false });
      ok(`${t}the LABOR total says it is $9.00 more than its items, the MATERIAL total that the $-9.00 is left out`,
        strip(est).includes('The $-9.00 that the counted nails and screws of these items carry goes to the MATERIAL total, '
          + 'with the boxes, so this total is $9.00 more than its items add up to.')
        && strip(est).includes(sentence('$-9.00')), strip(est).slice(-700));
    }
    if (job === HAIR_JOB) {
      for (const key of ['estimate', 'mto', 'rollup']) {
        const h = R.buildReportHtml(pj, label, key, {}, { groupBy: 'ft', notes: false, sheets: false,
          materials: true, subtotals: true, costs: true, totalsOnly: false });
        ok(`${t}${key}: a credit that rounds to nothing brings no money columns and no money`,
          !/<font color="white">(?:Rate|Total \$)<\/font>/.test(h) && !/\$-?0\.00/.test(strip(h)), strip(h).slice(0, 300));
      }
    }
    if (job === ADJ_JOB) {
      const roll = R.buildReportHtml(pj, label, 'rollup', {}, { groupBy: 'ft', notes: false, sheets: false,
        materials: true, subtotals: true, costs: true, totalsOnly: false });
      const adj = rollupRows(roll).find(x => x[0] === 'Adj');
      ok(`${t}the Quantity Summary's 'Adj' row (0.3 - 0.1 - 0.2) reads $0.00, never "$-0.00"`,
        !!adj && adj[4] === '$0.00' && !/\$-0\.00/.test(strip(roll)), J(adj));
    }
  }
  // the GRAND TOTAL as printed
  for (const [amt, sects, grand] of [[-5.004, [['LABOR', -5], ['MATERIAL', 10.01]], '$5.01'],
    [5.006, [['LABOR', 5.01], ['MATERIAL', 10.01]], '$15.02']]) {
    const job = CENTS_JOB(amt);
    const t = `lines of a part of a cent (${amt}): `;
    const dk = await deskRun(job, one);
    const est = R.buildReportHtml(project(job), label, 'estimate', {}, { groupBy: 'ft', notes: false, sheets: false,
      materials: true, subtotals: true, costs: true, totalsOnly: false });
    const webSects = [...est.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/td>/g)].map(m => [m[1], moneyOf(strip(m[2]))]);
    const deskSects = [...dk.html.c0.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)].map(m => [m[1], moneyOf(strip(m[2]))]);
    const estGrand = (strip((est.match(/GRAND TOTAL: &nbsp;(.*?)<\/td>/) || ['', ''])[1]).match(/\$-?[\d,]+\.\d\d(?!\d)/g) || [])[0];
    ok(`${t}each section's TOTAL == the desktop's`, J(webSects) === J(sects)
      && (CREDITS ? J(deskSects) === J(sects) : deskSects[1][1] === sects[1][1]), `${J(webSects)} vs ${J(deskSects)}`);
    ok(`${t}GRAND TOTAL ${grand}: the sections as printed, added up`, estGrand === grand, `${estGrand}`);
    const pj = project(job);
    const listed = Object.values(pj.measurements).flat().filter(m => m && !PANEL_EXCLUDED.has(m.type));
    ok(`${t}the Items footer's money is the same ${grand}`, money(R.footMoney(pj, listed)) === grand,
      `${R.footMoney(pj, listed)}`);
    // The workbook's GRAND TOTAL is the Estimate's own figure, to the cent
    // (his decision 2026-12-06): the raw cells above it add up to
    // 10.006 + amt, a cent off on a job of parts of a cent ($15.63 in
    // Excel where the Estimate printed $15.62)
    const { tk } = await workbook(job);
    const g = tk.filter(Boolean).find(x => x[0] && x[0].v === 'GRAND TOTAL');
    const want = Number(grand.replace(/[$,]/g, ''));
    ok(`${t}the workbook's GRAND TOTAL is the Estimate's ${grand}, not the raw ${10.006 + amt} of its cells`,
      !!g && (g[10] || {}).v === want, J(g));
  }
}

// (second pass) A counted line priced below zero BESIDE counted lines priced
// above it -- another nail, the same nail, under a labor item -- is said
// apart: netted in, a $-9.00 8d line beside a $9.00 16d share read "the
// items' own lines carry $0.00 of it" and "the other $45.00 is the part of
// the last box no item uses" (the 16d line carries $9.00; $36.00 is the
// rest; the $-9.00 is left out), and a labor item carrying both said
// nothing of either. Every report x floor x trade against the desktop's
// (word for word), and the workbook's rest-of-the-boxes Notes the same.
{
  const CARRY9 = '1 box for the counted nails and screws on this report, $45.00 at the box price. The items\' '
    + 'own lines carry $9.00 of it, each its own count\'s share of a box; the other $36.00 is the part of the '
    + 'last box no item on this report uses';
  const LEFT9 = 'The counted nails and screws priced below zero carry $-9.00 on their own lines. A box of nails or '
    + 'screws has no price below zero, so this total leaves that $-9.00 out.';
  const MIX_JOBS = [
    ['a counted line below zero beside another nail: ', { 0: [
      item('Wall', 'Level 1', 'Framing', [nails('16d nails', 1000, 5000, 45.0), nails('8d nails', 1000, 5000, -45.0)]),
    ] }],
    ['a counted line below zero beside the same nail: ', { 0: [
      item('Wall', 'Level 1', 'Framing', [nails('16d nails', 1000, 5000, 45.0), nails('16d nails', 1000, 5000, -45.0)]),
    ] }],
    ['a counted line below zero under a labor item: ', { 0: [
      item('Wall', 'Level 1', 'Framing', [nails('16d nails', 1000, 5000, 45.0)]),
      item('Crew', 'Level 2', 'Decking', [nails('8d nails', 1000, 5000, -45.0)], 'labor', 1.0),
    ] }],
    ['a counted line below zero and one above on a labor item: ', { 0: [
      item('Lumber', 'Level 1', 'Framing', [line('Joist', 10, 'EA', 50.0)]),
      item('Crew', 'Level 2', 'Decking', [nails('16d nails', 1000, 5000, 45.0), nails('8d nails', 1000, 5000, -45.0)],
        'labor', 1.0),
    ] }],
  ];
  for (const [t, job] of MIX_JOBS) {
    const dk = await deskRun(job, CASES);
    const pj = project(job);
    const n = compareJob(dk, pj, t, CASES, { boxRows: false });
    ok(`${t}every case its floors and trades allow was compared`, n > 20, `${n}`);
    const est = R.buildReportHtml(pj, label, 'estimate', {}, { groupBy: 'ft', notes: false, sheets: false,
      materials: true, subtotals: true, costs: true, totalsOnly: false });
    const said = saidRows(est);
    const both = t.includes('one above');
    ok(`${t}the lines carry ${both ? '' : '$9.00 of the $45.00 box, its rest $36.00, and '}the $-9.00 is said to be left out`,
      said.some(x => x.includes(LEFT9) && (both || x.includes(CARRY9)))
      && !said.some(x => /carry \$0\.00 of it|the other \$45\.00/.test(x)), J(said));
    if (t.includes('labor')) {
      ok(`${t}the LABOR total says the $-9.00 goes to the MATERIAL total${both ? ', and the $9.00 is charged there' : ''}`,
        said.some(x => x.includes('The $-9.00 that the counted nails and screws of these items carry goes to the '
          + 'MATERIAL total, with the boxes, so this total is $9.00 more than its items add up to.')
          && (!both || x.includes('The $9.00 that the counted nails and screws of these items carry is charged in '
            + 'the MATERIAL total'))), J(said));
    }
    if (both) {
      ok(`${t}the MATERIAL total says the $9.00 under LABOR items, not netted to $0.00`,
        said.some(x => x.includes('carry $9.00 of it ($9.00 of it under LABOR items, charged here and not in the LABOR total)')),
        J(said));
    }
    const r = await grandChecks(job, dk.html.c0, t, { boxes: false });
    const rest = r.tkBody.find(x => x[3] && /rest of the whole boxes/.test(x[3].v));
    // (the workbook has no LABOR total for the "under LABOR items" clause to
    // name: left out there, as in 16b; and its last sentence names the row)
    const rowWords = 'This row is the two together, $45.00: $36.00, and $9.00 that takes the $-9.00 on the lines '
      + 'priced below zero back out.';
    ok(`${t}the workbook's rest of the whole boxes ($45.00): its Notes the Estimate's sentences, and what the row is`,
      !!rest && Math.abs(num(rest[10]) - 45) < 1e-9 && strip((rest[8] || {}).v || '') === [...said
        .filter(x => x.startsWith('Nails and screws:'))
        .map(x => x.replace(/ \(\$[\d,]+\.\d\d of it under LABOR items, charged here and not in the LABOR total\)/, '')),
      rowWords].join(' '), `${J(rest && rest.slice(8))} vs ${J(said)}`);
  }
}

console.log('-- 17. a price per something the item is not measured in is no money, as the desktop prices it --');
// desktop rate_for_report, whole: an item's Unit Cost is a rate per what the
// item measures only when what it is per agrees -- its `rate_unit` when it
// has one at all (written empty: nobody said, a price he typed), else
// (an item from before rate_unit, 2.95) its `catalog_unit`. A price per a
// sheet on an area, per a square on a roof, per a foot on a count: no
// money, Rate and Total blank, nothing added, and the row's Notes say so
// ('not priced: $30.00 is per SHT and this is measured in sq ft'). Every
// report, the workbook and the CSV, against the desktop's own.
const shape = (type, name, uc, more = {}) => ({ type, name, label: name, floor_level: 'Level 1', category: 'Framing',
  cost_type: 'material', value: 768, ppf: 10, visible: true, unit_cost: uc,
  points: [[0, 0], [320, 0], [320, 240], [0, 240]], associated_items: [], ...more });
const UNIT_JOB = { 0: [
  shape('area', 'Sheathing', 30, { rate_unit: 'SHT', notes: 'his note', associated_items: [line('Nails', 2, 'BOX', 40.0)] }),
  shape('area', 'Floor', 2, { catalog_unit: 'EA' }),
  shape('area', 'Deck', 3, { rate_unit: '', catalog_unit: 'SHT' }),
  shape('area', 'Roof', 4, { catalog_unit: 'sf ' }),
  shape('area', 'Null unit', 7, { rate_unit: null, catalog_unit: 'SHT' }),
  shape('slope_area', 'Roofing', 0.125, { rate_unit: 'SQ', pitch: 6 }),
  shape('grid', 'Grid', 1.5, { rate_unit: 'LF', category: 'Decking' }),
  shape('polyline', 'Rail', 6, { rate_unit: 'SQ', value: 40, points: [[0, 0], [400, 0]] }),
  shape('polyline', 'Fascia', 6, { rate_unit: 'lf' }),
  shape('count', 'Posts', 5, { rate_unit: 'PC', points: [[1, 1], [2, 2]], value: 2 }),
  shape('count', 'Blocks', 5, { catalog_unit: 'LF', points: [[1, 1], [2, 2], [3, 3]], value: 3, floor_level: 'Level 2' }),
  shape('area', 'Credit', -5, { rate_unit: 'SHT' }),
  shape('area', 'Text price', '2.5', { rate_unit: 'SHT' }),
  shape('area', 'Labor area', 1.25, { cost_type: 'labor', rate_unit: 'HR' }),
  shape('area', 'Labor sf', 1.25, { cost_type: 'labor', rate_unit: 'SF' }),
  shape('window', 'W1', 300, { catalog_unit: 'SHT', win_width: '3', win_height: '4' }),
], [STANDALONE]: [
  { type: 'standalone', name: 'Dumpster', label: 'Dumpster', qty: 2, unit: 'each', floor_level: 'Level 1', category: 'Framing',
    cost_type: 'material', unit_cost: 100, catalog_unit: 'SHT', value: 0, visible: true, associated_items: [] },
] };
const NOTE_CASES = ['estimate', 'mto', 'labor', 'matlist'].map((key, i) =>
  ({ id: `n${i}`, key, floor: null, trade: null, materials: true, groupBy: 0, costs: true, subtotals: true, notes: true }));
const deskUnit = await deskRun(UNIT_JOB, [...CASES, ...NOTE_CASES], { rows: true });
{
  const PU = project(UNIT_JOB);
  const n = compareJob(deskUnit, PU, 'per another unit: ', CASES, { boxRows: false });
  const nb = compareBands(deskUnit, PU, 'per another unit: ', CASES);
  ok('per another unit: every case its floors and trades allow was compared', n >= CASES.length - 30 && nb > 0, `${n} / ${nb}`);
  await grandChecks(UNIT_JOB, deskUnit.html.c0, 'per another unit: ', { boxes: false });
  // the CSV's rows and text == the desktop's _collect_items and csv.writer
  const COLS = ['ItemName', 'ParentItemName', 'ItemDescription', 'ItemFloorLevel', 'ItemLocation', 'ItemCategory',
    'ItemSubCategory', 'ItemCostType', 'ItemType', 'ItemArea', 'ItemDistance', 'ItemCount', 'ItemUnitCost', 'ItemTotalCost'];
  const pick = r => COLS.map(k => (r[k] === undefined ? null : r[k]));
  const web = R.collectRows(PU, label, {});
  ok('per another unit: the CSV\'s rows, every column, == the desktop\'s', J(web.map(pick)) === J((deskUnit.rows || []).map(pick)),
    `${J(web.map(pick))}\n         vs ${J((deskUnit.rows || []).map(pick))}`);
  const webCsv = R.buildCsv(web).replace(/^﻿/, '').split('\r\n').slice(1, -1);
  ok('per another unit: the CSV\'s text, line by line', J(webCsv) === J(deskUnit.csv), `${J(webCsv)}\n         vs ${J(deskUnit.csv)}`);
  // with Notes ticked: each row the desktop refuses says why, in its Notes,
  // word for word ([row name, the words], in print order)
  const refused = (html, desk) => html.split(/<tr\b/).filter(t => /not priced: /.test(t))
    .map(t => [strip((t.match(desk ? /<td>(?:&nbsp;)*([^<]*)/ : /<td>([^<]*)/) || ['', ''])[1]),
      strip((t.match(/not priced: [^<;]*/) || [''])[0])]);
  // (the desktop's Material List has no Notes and no money: nothing said
  // there, on either)
  for (const c of NOTE_CASES) {
    const d = deskUnit.html[c.id];
    const w = R.buildReportHtml(PU, label, c.key, {}, { groupBy: 'ft', notes: true, sheets: false, materials: true,
      subtotals: true, costs: true, totalsOnly: false });
    ok(`per another unit: ${c.key} with Notes: each refused row says why, word for word`,
      J(refused(w, false)) === J(refused(d, true)), `${J(refused(w, false))}\n         vs ${J(refused(d, true))}`);
  }
  // the job is the case: the desktop refuses what it should, and prices the rest
  const est = refused(deskUnit.html.n0, true);
  ok('per another unit: the desktop refuses a price per SHT, EA, SQ, LF and HR on what does not measure in it',
    J(est.map(r => r[0]).sort()) === J(['Blocks', 'Floor', 'Grid', 'Labor area', 'Rail', 'Roofing', 'Sheathing', 'Text price']), J(est));
  ok('per another unit: ...in its words ($0.12 a square: Python\'s rounding of 0.125)',
    est.some(r => r[1] === 'not priced: $0.12 is per SQ and this is measured in sq ft')
    && est.some(r => r[1] === 'not priced: $5.00 is per LF and this is measured in each')
    && est.some(r => r[1] === 'not priced: $6.00 is per SQ and this is measured in LF'), J(est));
  const dr = deskUnit.rows || [];
  const dRow = nm => dr.find(r => r.ItemName === nm) || {};
  ok('per another unit: ...and prices a price with nobody saying what it is per, a PC on a count, a lower-case unit, an item on no sheet and a pin',
    ['Deck', 'Null unit', 'Roof', 'Posts', 'Fascia', 'Labor sf', 'Dumpster', 'W1'].every(nm => dRow(nm).ItemUnitCost > 0)
    && ['Sheathing', 'Floor', 'Credit'].every(nm => dRow(nm).ItemTotalCost === null), J(dr.map(r => [r.ItemName, r.ItemUnitCost])));
  const { itemCost, itemRate } = await import('../js/core/measure.js');
  ok('per another unit: an item\'s own money (the reports\', the Items list\'s) is none for a refused price',
    ['Sheathing', 'Floor', 'Roofing', 'Rail', 'Blocks', 'Text price'].every(nm => {
      const m = Object.values(UNIT_JOB).flat().find(x => x.name === nm);
      return itemRate(m) === 0 && itemCost(m) === 0;
    }));
}

console.log('-- 18. the Items footer under the list\'s floor and group filters == the Estimate filtered the same way --');
// The estimator's decision of 2026-12-07 (v37, round R4): with a floor or
// group filter on (and ALL), the money under the Items list is the Estimate
// Summary's filtered to that floor and trade, to the cent -- it also counts
// the lines filed there under items the list does not show (desktop
// _collect's standalone_mat rows). The scout's job (FJOB): the list under
// L1 shows "A on L1" alone ($135.00 of its own), while the Estimate under L1
// is $187.00 in both programs -- "B on L2" files a line and its counted
// nails on L1. Over every floor and group the Items list offers, and both
// together, on FJOB, on a job whose floor and group can list nothing while
// lines are filed there (and one where nothing is at all), on a job whose
// floors carry characters only Python's strip() takes (or only JS's trim()
// does), and on the first two jobs:
//   footMoney(listed, filters) == the web Estimate's GRAND TOTAL == the
//   desktop Estimate's LABOR and MATERIAL TOTALs added up (the REAL
//   ReportCenterDialog, its Floor and Trade combos set);
// what the list shows is worked out HERE, by the harness's own Python strip
// (not the web's filterPasses), as the Items list lists it; the footer's
// own _updateFoot (lifted from items-panel.js by text) says that money, the
// empty case too ("0 items · $..."), and its hover text says what it is.
// Under LAB or MAT no report is filtered that way: the money stays the
// listed items' (and their note says so).
{
  const PY_WS = '\\t\\n\\x0b\\x0c\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
  const pyStripT = v => String(v || '').replace(new RegExp(`^[${PY_WS}]+|[${PY_WS}]+$`, 'g'), '');
  const a17 = (name, floor, cat, uc, mats, ct = 'material') => ({ type: 'area', name, label: name, floor_level: floor,
    category: cat, cost_type: ct, value: 100, ppf: 10, visible: true, unit_cost: uc,
    points: [[0, 0], [100, 0], [100, 100], [0, 100]], associated_items: mats });
  // the scout's job (scout/lows-m1/probe2.mjs section 3), word for word
  const FJOB = { 0: [
    a17('A on L1', 'L1', 'Framing', 1.0, [line('joist A', 10, 'LF', 2.0), line('A line on L2', 5, 'LF', 3.0, 'material', { floor_level: 'L2' })]),
    a17('B on L2', 'L2', 'Framing', 1.0, [line('B line on L1', 7, 'LF', 1.0, 'material', { floor_level: 'L1' }),
      nails('16d', 1000, 2500, 45.0, 'material', { floor_level: 'L1' })]),
  ] };
  // L1 + Hardware lists nothing (no item is both) and has lines filed
  // there: a hanger of A's, a counted nail line of B's (its boxes pooled with
  // C's), a LABOR line of D's. '﻿L1' + Hardware has nothing at all.
  const FJOB2 = { 0: [
    a17('A on L1', 'L1', 'Framing', 1.0, [line('joist A', 10, 'LF', 2.0), line('Hanger', 4, 'EA', 5.0, 'material', { category: 'Hardware' })]),
    a17('B on L2', 'L2', 'Framing', 1.0, [line('B line on L1', 7, 'LF', 1.0, 'material', { floor_level: 'L1' }),
      nails('16d', 1000, 2500, 45.0, 'material', { floor_level: 'L1', category: 'Hardware' }),
      line('Straps', 3, 'EA', 4.0, 'material', { category: 'Hardware' })]),
    a17('C on L2', 'L2', 'Hardware', 0.5, [nails('16d', 1700, 2500, 45.0)]),
    a17('D crew', 'L1', 'Framing', 2.0, [line('Crew hardware', 1, 'EA', 10.0, 'labor', { category: 'Hardware' })], 'labor'),
    a17('F bom', '﻿L1', 'Framing', 3.0, []),
  ] };
  // a floor with an end character only Python strips (U+001C) is L1 in both
  // programs' lists and reports; one only JS's trim() takes (U+FEFF) is a
  // floor of its own; a trade of spaces is the blank trade
  const ODD_JOB = { 0: [
    a17('Plain', 'L1', 'Framing', 1.0, [line('Joist', 10, 'LF', 2.0)]),
    a17('Sep', 'L1\x1c', 'Framing\x85', 1.5, [line('Sep line', 2, 'EA', 7.0, 'material', { floor_level: 'L2\x1c' })]),
    a17('Bom', '﻿L1', 'Framing', 2.5, [line('Bom line', 3, 'EA', 1.0, 'material', { floor_level: 'L1' })]),
    a17('Blank', 'L2', '   ', 1.25, [line('Blank line', 4, 'EA', 3.0, 'material', { floor_level: ' L1 ', category: 'Framing' })]),
  ] };

  // the Items list's own footer, lifted from items-panel.js by text
  const ITEMS_SRC = (await readFile(path.join(here, '..', 'js/ui/items-panel.js'), 'utf-8')).replace(/\r\n/g, '\n');
  const span17 = head => {
    const a = ITEMS_SRC.indexOf(head);
    const b = ITEMS_SRC.indexOf('\n  }\n', a);
    if (a < 0 || b < 0) throw new Error(`items-panel.js: ${head.trim()} moved`);
    return ITEMS_SRC.slice(a + 2, b + 4);
  };
  const mm0 = ITEMS_SRC.indexOf('\nfunction money(v) {');
  const mm1 = ITEMS_SRC.indexOf('\n}\n', mm0);
  const rq17 = await import('../js/ui/report-html.js');
  const { reportQty } = await import('../js/core/measure.js');
  const { pyFixed } = await import('../js/core/pyformat.js');
  // eslint-disable-next-line no-new-func
  const updateFoot = new Function('reportQty', 'unitTotals', 'footMoney', 'pyFixed', 'moneyShows',
    `${ITEMS_SRC.slice(mm0 + 1, mm1 + 2)}\nreturn [function ${span17('  _updateFoot(pairs, wholeJob = false) {')}, money];`)(
    reportQty, rq17.unitTotals, R.footMoney, pyFixed, rq17.moneyShows);
  const [footFn, panelMoney] = updateFoot;
  // eslint-disable-next-line no-new-func
  const footPlanNow = new Function('poolPlanOf', `return function ${span17('  _footPlanNow() {')};`)(R.poolPlanOf);
  // (v37 R6b) _footProject, lifted the same way: outside a work area, the
  // project itself -- the panels here are in none
  const FOOT_AREA = { _workAreaScope: () => '', _waInfo: new Map(),
    // eslint-disable-next-line no-new-func
    _footProject: new Function('workAreaReport', `return function ${ITEMS_SRC.slice(ITEMS_SRC.indexOf('  _footProject() {') + 2,
      ITEMS_SRC.indexOf('\n  }\n', ITEMS_SRC.indexOf('  _footProject() {')) + 4)};`)(R.workAreaReport) };
  ok('the Items list filters by the reports\' own test (filterPasses), its rows and its Group boxes',
    ITEMS_SRC.includes("import { footMoney, poolPlanOf, filterPasses, workAreaReport } from './reports.js';\n")
    && (ITEMS_SRC.match(/if \(!filterPasses\(m, filtersNow\)\) continue;/g) || []).length === 2
    && ITEMS_SRC.includes('const filtersNow = { floor: this.floorFilter, category: this.groupFilter, costType: this.costFilter };')
    && !/this\.(floor|group|cost)Filter !== (null|'all') &&/.test(ITEMS_SRC));
  const NOTE_PLACE = 'With a floor or group filter on, this is the money of the Estimate Summary filtered '
    + 'to the same floor and trade: it also counts the lines filed on this floor or group under items that are not listed.';
  const NOTE_LAB = 'With LAB on, this is the money of the labor items listed and everything they carry, '
    + 'their material lines too. No report is filtered this way: the Labor Estimate counts every labor line, '
    + 'whatever item it is under, and no material lines.';

  /** What the Items list shows under the filters (the harness's own rule:
   *  the kinds it lists, stripped as Python strips): [page, item] pairs. */
  const listedBy = (pj, floor, group, cost = 'all') => Object.entries(pj.measurements)
    .flatMap(([k, l]) => l.filter(m => !PANEL_EXCLUDED.has(m.type) && !m.group_child
      && (floor === null || pyStripT(m.floor_level) === floor) && (group === null || pyStripT(m.category) === group)
      && (cost === 'all' || (/^labor$/i.test(pyStripT(m.cost_type)) ? 'labor' : 'material') === cost))
      .map(m => [Number(k), m]));
  /** The panel's Floor and Group choices: every listed kind's own, stripped. */
  const choices = (pj, field) => [...new Set(Object.values(pj.measurements).flat()
    .filter(m => !PANEL_EXCLUDED.has(m.type) && !m.group_child).map(m => pyStripT(m[field])))];
  const estOpts = { groupBy: 'ft', notes: false, sheets: false, materials: true, subtotals: true, costs: true, totalsOnly: false };
  const grandOf = html => (strip((html.match(/GRAND TOTAL: &nbsp;(.*?)<\/td>/) || ['', ''])[1])
    .match(/\$-?[\d,]+\.\d\d(?!\d)/g) || [])[0];
  const deskMoneyOf = html => {
    const sects = [...html.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)].map(m => moneyOf(strip(m[2])) || 0);
    if (!sects.length) return undefined;
    const sum = sects.reduce((n, v) => n + v, 0);
    return shows(sum) ? money(sum) : undefined;
  };
  const said = {};
  for (const [tag, job] of [['FJOB', FJOB], ['FJOB2', FJOB2], ['odd floors', ODD_JOB], ['JOB', JOB], ['NAIL_310_JOB', NAIL_310_JOB]]) {
    const pj = project(job);
    const floors = [null, ...choices(pj, 'floor_level')];
    const groups = [null, ...choices(pj, 'category')];
    const combos = floors.flatMap(f => groups.map(g => [f, g]));
    const cases = combos.map(([f, g], i) => ({ id: `f${i}`, key: 'estimate', floor: f, trade: g, materials: true,
      groupBy: 0, costs: true, subtotals: true }));
    const dk = await deskRun(job, cases);
    // The Report Center's Floor and Trade choices, and the Estimate's floor
    // and trade headings, rows and lines under every one of these filters ==
    // the desktop's: the floors and trades are stripped as Python strips
    // them (collectItems, lineEntries, distinct -- not JS trim, which keeps
    // U+001C: the 'odd floors' job then offered 'L1' twice and printed two
    // L1 headings, while every money check still passed).
    ok(`${tag}: the Report Center's Floor choices == the desktop's`, J(R.distinct(pj, 'floor_level')) === J(dk.floors),
      `${J(R.distinct(pj, 'floor_level'))} vs ${J(dk.floors)}`);
    ok(`${tag}: ...and its Trade choices`, J(R.distinct(pj, 'category')) === J(dk.trades),
      `${J(R.distinct(pj, 'category'))} vs ${J(dk.trades)}`);
    const banded = compareBands(dk, pj, `${tag}, filtered: `, cases);
    ok(`${tag}: the Estimate's groups were compared under every filter the desktop offers`,
      banded === cases.filter(c => typeof dk.html[c.id] === 'string').length && banded > 0, banded);
    combos.forEach(([f, g], i) => {
      const what = `${tag}, floor ${J(f)} group ${J(g)}`;
      const pairs = listedBy(pj, f, g);
      const listed = pairs.map(([, m]) => m);
      const filters = { costFilter: 'all', floorFilter: f, groupFilter: g };
      const foot = R.footMoney(pj, listed, { filters });
      const model = R.countingOf(pj);
      const footHanded = R.footMoney(pj, listed, { model, plan: R.poolPlanOf(pj, model), filters });
      const est = R.buildReportHtml(pj, label, 'estimate', { floor: f, category: g }, estOpts);
      const estGrand = grandOf(est);
      const d = dk.html[cases[i].id];
      ok(`${what}: the desktop's Report Center offers it`, typeof d === 'string', d);
      const deskSays = typeof d === 'string' ? deskMoneyOf(d) : null;
      const footSays = shows(foot) ? money(foot) : undefined;
      ok(`${what}: the Items footer's money == the web Estimate's GRAND TOTAL (filtered the same way)`,
        footSays === estGrand, `${foot} vs ${estGrand}`);
      ok(`${what}: ...== the desktop Estimate's LABOR and MATERIAL TOTALs added up`,
        footSays === deskSays, `${footSays} vs ${deskSays}`);
      ok(`${what}: ...the same with the panel's model and kept plan handed in`, footHanded === foot, `${footHanded} vs ${foot}`);
      // the footer itself, as the panel says it
      const panel = { footEl: { textContent: '', title: '' }, _counts: new Map(), _counted: (pg, m) => m,
        _filtering() { return this.costFilter !== 'all' || this.floorFilter !== null || this.groupFilter !== null; },
        project: pj, _model: model, _footPlanNow: footPlanNow, ...FOOT_AREA, costFilter: 'all', floorFilter: f, groupFilter: g };
      footFn.call(panel, pairs, false);
      const text = panel.footEl.textContent;
      const placed = f !== null || g !== null;
      if (!pairs.length && footSays === undefined) {
        ok(`${what}: nothing listed and nothing filed there: the footer says nothing`, text === '', text);
      } else {
        ok(`${what}: the footer says ${footSays === undefined ? 'no money' : panelMoney(foot)} for ${pairs.length} items`,
          text.startsWith(`${pairs.length} items   ·   `)
          && (footSays === undefined ? !text.includes('$') : text.includes(`   ·   ${panelMoney(foot)}`)), text);
        ok(`${what}: its hover text ${placed ? 'says the money is the filtered Estimate\'s' : 'has no filter note'}`,
          placed ? panel.footEl.title === NOTE_PLACE : !panel.footEl.title.includes('With '), panel.footEl.title);
      }
      said[`${tag}|${f}|${g}`] = [foot, pairs.length, text, deskSays];
    });
  }
  // the cases are the case
  const fj = said['FJOB|L1|null'];
  const pf = project(FJOB);
  const ownOnly = R.footMoney(pf, listedBy(pf, 'L1', null).map(([, m]) => m));
  ok('FJOB under L1: $187.00 in both programs, where the listed item alone is $135.00 (the scout\'s numbers)',
    fj[0] === 187 && fj[3] === '$187.00' && ownOnly === 135 && fj[2] === '1 items   ·   100 sq ft   ·   $187', J([fj, ownOnly]));
  const fe = said['FJOB2|L1|Hardware'];
  ok('FJOB2 under L1 + Hardware: nothing listed, lines filed there -- "0 items   ·   $..." with the desktop\'s money',
    fe[1] === 0 && fe[0] > 0 && fe[2] === `0 items   ·   ${panelMoney(fe[0])}` && fe[3] === money(fe[0]), J(fe));
  const fz = said['FJOB2|﻿L1|Hardware'];
  ok('FJOB2 under \\ufeffL1 + Hardware: nothing anywhere -- no money, no footer, the desktop prints no total',
    fz[0] === 0 && fz[1] === 0 && fz[2] === '' && fz[3] === undefined, J(fz));
  const odd = said['odd floors|L1|null'];
  ok('odd floors under L1: the floor with U+001C is L1 (both programs), the U+FEFF one is not',
    odd[1] === 2 && said['odd floors|﻿L1|null'][1] === 1 && odd[3] === money(odd[0]), J([odd, said['odd floors|﻿L1|null']]));
  {
    // ...and said so in the words: one 'L1' among the choices (and the
    // U+FEFF floor apart), 'Sep' and its line on L1 and L2 as rows
    const po = project(ODD_JOB);
    const rows = R.collectItems(po, label, { includeDims: false });
    const sep = rows.find(r => r.name === 'Sep');
    ok('odd floors: one L1 among the Report Center\'s floors, the U+FEFF floor its own',
      J(R.distinct(po, 'floor_level')) === J(['L1', 'L2', '﻿L1']), J(R.distinct(po, 'floor_level')));
    ok('odd floors: "Sep" is a row on L1 and its line on L2 (Python\'s strip, not trim)',
      !!sep && sep.floor === 'L1' && sep.category === 'Framing' && J(sep.materials.map(x => x.floor)) === J(['L2']),
      J(sep && [sep.floor, sep.category, sep.materials.map(x => x.floor)]));
  }
  // LAB and MAT: no report is filtered that way -- the money is the listed
  // items' and everything they carry, and the hover text says so
  for (const [tag, job] of [['FJOB2', FJOB2], ['JOB', JOB]]) {
    const pj = project(job);
    for (const f of [null, 'L1', 'Level 1']) {
      const pairs = listedBy(pj, f, null, 'labor');
      const listed = pairs.map(([, m]) => m);
      const foot = R.footMoney(pj, listed, { filters: { costFilter: 'labor', floorFilter: f, groupFilter: null } });
      ok(`${tag} LAB, floor ${J(f)}: the money is the listed labor items' and what they carry`,
        foot === R.footMoney(pj, listed), `${foot} vs ${R.footMoney(pj, listed)}`);
      if (!pairs.length) continue;
      const panel = { footEl: { textContent: '', title: '' }, _counts: new Map(), _counted: (pg, m) => m,
        _filtering: () => true, project: pj, _model: R.countingOf(pj), _footPlanNow: footPlanNow, ...FOOT_AREA,
        costFilter: 'labor', floorFilter: f, groupFilter: null };
      footFn.call(panel, pairs, false);
      ok(`${tag} LAB, floor ${J(f)}: the hover text says no report is filtered that way`, panel.footEl.title === NOTE_LAB,
        panel.footEl.title);
    }
  }

  console.log('-- 18b. ...on jobs whose other items carry lines a filter would count, or must not --');
  // The footer's own walk over the items the list does NOT show
  // (reports.js filedHereRows) keeps their lines out exactly as the
  // Estimate does: an item that does not count (a revision not booked),
  // another takeoff's item, a child shape (its master is the row), a Group
  // container, a Measure ruler (the list never shows one, nor does the
  // Report Center by default) -- and it reads a multi-sheet item by its
  // COUNTED quantity (own + counted shapes), not the master's stored
  // value. (A count with no points yet is a row of 0 EA: its lines count,
  // in both programs.) The R4 review took each of
  // those guards out in turn and every suite still passed: none of the
  // jobs above has such an item. Here, on jobs that do, every Floor and
  // Group the Items list offers, and both: the footer, as the panel says
  // it (its _updateFoot and _counted lifted from items-panel.js by text,
  // over what the list lists and counts), == the web Estimate filtered the
  // same way == the desktop's Report Center over the store the desktop
  // hands it. That store is the job as the desktop holds it: Main's items
  // alone (its takeoff_store, decision 3 of 3.08), what counts alone (its
  // counted_filter: a revision item not booked is not), and a master's
  // value the shapes' total (its _recompute_group, D:44669: own + the
  // counted shapes) -- each written out by hand below, beside the job.
  const counted17 = new Function(`return function ${span17('  _counted(pageIdx, m) {')};`)();
  const PAGES2 = { page_labels: ['X1.0', 'X2.0'] };
  const sq = (x, y) => [[x, y], [x + 100, y], [x + 100, y + 100], [x, y + 100]];
  const plain = () => a17('A on L1', 'L1', 'Framing', 1.0, [line('joist A', 10, 'LF', 2.0)]);
  const perUnit = (name, q, uc, more = {}) => ({ name, qty: q, qty_mode: 'per_unit', unit: 'EA', unit_cost: uc,
    cost_type: 'material', ...more });
  const multiLines = () => [line('Multi line on L1', 4, 'EA', 5.0, 'material', { floor_level: 'L1' }),
    nails('16d', 1000, 2500, 45.0, 'material', { floor_level: 'L1' }),
    line('Multi hanger', 2, 'EA', 6.0, 'material', { floor_level: 'L1', category: 'Hardware' })];
  const J18 = [];
  // a multi-sheet item on L2 whose lines are filed on L1: its child shape
  // carries the same lines (an older file's copy), never a row of its own
  {
    const master = { ...a17('Multi', 'L2', 'Framing', 1.0, multiLines()), group_id: 'gm', group_count: 2, own_value: 100, value: 200 };
    const child = { ...a17('Multi', 'L2', 'Framing', 1.0, multiLines()), group_id: 'gm', group_child: true, value: 100, points: sq(200, 200) };
    const m = { 0: [plain(), master, a17('H on L2', 'L2', 'Hardware', 1.0, [])], 1: [child] };
    J18.push(['group shapes', { metadata: PAGES2, measurements: m, pageCount: 2 }, m]);
  }
  // ...and one whose stored value is stale (999) while its shapes add up to
  // 200: a line PER SQ FT filed on L1 is 100 of them, not 499.5
  {
    const lines = () => [perUnit('per sq ft on L1', 0.5, 2.0, { floor_level: 'L1' }),
      perUnit('per sq ft hardware', 0.1, 3.0, { floor_level: 'L1', category: 'Hardware' })];
    const master = { ...a17('Multi', 'L2', 'Framing', 1.0, lines()), group_id: 'gm', group_count: 2, own_value: 100, value: 999 };
    const child = { ...a17('Multi', 'L2', 'Framing', 1.0, lines()), group_id: 'gm', group_child: true, value: 100, points: sq(200, 200) };
    const m = { 0: [plain(), master, a17('H on L2', 'L2', 'Hardware', 1.0, [])], 1: [child] };
    const desk18 = structuredClone(m);
    desk18[0][1].value = 200;               // the desktop's master: own + its counted shapes
    J18.push(['stale group master', { metadata: PAGES2, measurements: m, pageCount: 2 }, desk18]);
  }
  // an item traced on a revision of X1.0 the sheet is not counted from yet:
  // listed NOT COUNTED, in no total -- its lines on L1 neither
  {
    const rev = { ...a17('Wall C (REV 1)', 'L2', 'Framing', 1.0, [line('rev line on L1', 6, 'EA', 7.0, 'material', { floor_level: 'L1' }),
      line('rev hanger', 3, 'EA', 4.0, 'material', { floor_level: 'L1', category: 'Hardware' })]), rev_id: 'r2', rev_page: 0 };
    const m = { 0: [plain(), rev, a17('H on L2', 'L2', 'Hardware', 1.0, [])], 1: [] };
    const meta = { ...PAGES2, revisions: [{ id: 'r2', date: '03/01/2026', description: '', page_labels: ['X1.0', 'X2.0'],
      match: { 0: 0, 1: 1 }, extra: {} }] };
    J18.push(['a revision not booked', { metadata: meta, measurements: m, pageCount: 2, revisionCounts: [2] },
      { 0: [plain(), a17('H on L2', 'L2', 'Hardware', 1.0, [])], 1: [] }]);
  }
  // an item of another takeoff (Deck) whose lines are filed on L1 and under
  // Hardware: the list and every report are Main's
  {
    const deck = { ...a17('Deck thing', 'L2', 'Framing', 1.0, [line('deck line on L1', 2, 'EA', 13.0, 'material', { floor_level: 'L1' }),
      line('deck hanger', 5, 'EA', 3.0, 'material', { category: 'Hardware' })]), takeoff_list: 'tl-deck' };
    const m = { 0: [plain(), deck, a17('H on L2', 'L2', 'Hardware', 1.0, [])] };
    J18.push(['another takeoff\'s item', { metadata: { page_labels: ['X1.0'], takeoff_lists: [{ list_id: 'tl-deck', label: 'Deck' }] },
      measurements: m, pageCount: 1 }, { 0: [plain(), a17('H on L2', 'L2', 'Hardware', 1.0, [])] }]);
  }
  // a Measure ruler and a Group container, each carrying lines filed on L1
  // and under Hardware: neither is a row, nor are its lines
  {
    const ruler = { type: 'distance', name: 'Ruler', label: 'Ruler', floor_level: 'L2', category: 'Framing', cost_type: 'material',
      value: 30, ppf: 10, visible: true, unit_cost: 0, points: [[0, 0], [300, 0]],
      associated_items: [line('ruler line on L1', 3, 'EA', 11.0, 'material', { floor_level: 'L1' }),
        line('ruler hanger', 1, 'EA', 9.0, 'material', { category: 'Hardware' })] };
    const box = { type: 'group', name: 'Box', label: 'Box', floor_level: 'L2', category: 'Framing', group_item_id: 'g1',
      cost_type: 'material', value: 0, visible: true, unit_cost: 0,
      associated_items: [line('box line on L1', 1, 'EA', 17.0, 'material', { floor_level: 'L1' }),
        line('box hanger', 2, 'EA', 8.0, 'material', { category: 'Hardware' })] };
    const m = { 0: [plain(), ruler, box, a17('H on L2', 'L2', 'Hardware', 1.0, [])] };
    J18.push(['a ruler and a Group with lines', { metadata: { page_labels: ['X1.0'] }, measurements: m, pageCount: 1 }, m]);
  }
  // a count with no points yet: a row of 0 EA, and its lines filed on L1
  // counted there, as the desktop counts them
  {
    const empty = { type: 'count', name: 'Empty count', label: 'Empty count', floor_level: 'L2', category: 'Framing',
      cost_type: 'material', value: 0, visible: true, unit_cost: 3.0, points: [],
      associated_items: [line('empty line on L1', 5, 'EA', 19.0, 'material', { floor_level: 'L1' })] };
    const m = { 0: [plain(), empty, a17('H on L2', 'L2', 'Hardware', 1.0, [])] };
    J18.push(['a count with no points', { metadata: { page_labels: ['X1.0'] }, measurements: m, pageCount: 1 }, m]);
  }
  const caught = {};
  for (const [tag, data, deskJob] of J18) {
    const pj = new Project();
    pj.loadFrom({ annotations: {}, revisionCounts: [], ...structuredClone(data),
      metadata: { project_name: 'Job', dpi: 150, ...structuredClone(data.metadata) } });
    const model = R.countingOf(pj);
    // what the Items list lists: the kinds it lists, Main's, stripped as
    // Python strips (the harness's rule) -- and what of it counts (the
    // panel's own question, its _counts)
    const listedHere = (floor, group) => Object.entries(pj.measurements)
      .flatMap(([k, l]) => l.filter(m => !PANEL_EXCLUDED.has(m.type) && !m.group_child && !m.takeoff_list
        && (floor === null || pyStripT(m.floor_level) === floor) && (group === null || pyStripT(m.category) === group))
        .map(m => [Number(k), m]));
    const offered = field => [...new Set(listedHere(null, null).map(([, m]) => pyStripT(m[field])))];
    const combos = [null, ...offered('floor_level')].flatMap(f => [null, ...offered('category')].map(g => [f, g]));
    const cases = combos.map(([f, g], i) => ({ id: `b${i}`, key: 'estimate', floor: f, trade: g, materials: true,
      groupBy: 0, costs: true, subtotals: true }));
    const dk = await deskRun(deskJob, cases);
    combos.forEach(([f, g], i) => {
      const what = `${tag}, floor ${J(f)} group ${J(g)}`;
      const pairs = listedHere(f, g);
      const panel = { footEl: { textContent: '', title: '' }, _model: model, project: pj, _footPlanNow: footPlanNow, ...FOOT_AREA,
        _counts: new Map(pairs.map(([pg, m]) => [m, model.itemCountsTowards(pg, m)])), _counted: counted17,
        _filtering() { return this.costFilter !== 'all' || this.floorFilter !== null || this.groupFilter !== null; },
        costFilter: 'all', floorFilter: f, groupFilter: g };
      const items = pairs.filter(([, m]) => panel._counts.get(m) !== false).map(([pg, m]) => panel._counted(pg, m));
      const foot = R.footMoney(pj, items, { model, plan: R.poolPlanOf(pj, model),
        filters: { costFilter: 'all', floorFilter: f, groupFilter: g } });
      footFn.call(panel, pairs, false);
      const footSays = shows(foot) ? money(foot) : undefined;
      // (the Report Center's default, and the desktop's: no Measure rulers)
      const est = grandOf(R.buildReportHtml(pj, label, 'estimate', { floor: f, category: g, includeDims: false }, estOpts));
      const d = dk.html[cases[i].id];
      ok(`${what}: the desktop's Report Center offers it`, typeof d === 'string', d);
      const deskSays = typeof d === 'string' ? deskMoneyOf(d) : null;
      ok(`${what}: the Items footer's money == the web Estimate's GRAND TOTAL (filtered the same way)`,
        footSays === est, `${foot} vs ${est}`);
      ok(`${what}: ...== the desktop's, over the store it hands its Report Center`,
        footSays === deskSays, `${footSays} vs ${deskSays}`);
      ok(`${what}: ...and the footer says it`, footSays === undefined
        ? !panel.footEl.textContent.includes('$') : panel.footEl.textContent.endsWith(`   ·   ${panelMoney(foot)}`)
          || panel.footEl.textContent.includes(`   ·   ${panelMoney(foot)}   ·   `), panel.footEl.textContent);
      caught[`${tag}|${f}|${g}`] = [footSays, pairs.length, items.length];
    });
  }
  // the cases are the case: each job has a filter under which an item not
  // listed files money there, so a guard taken out shows in the money
  ok('the jobs are the case: under L1 each job\'s footer is A\'s $120.00 and the lines the Estimate counts there',
    J(J18.map(([tag]) => caught[`${tag}|L1|null`][0])) === J(['$197.00', '$380.00', '$120.00', '$120.00', '$120.00', '$215.00']),
    J(J18.map(([tag]) => [tag, caught[`${tag}|L1|null`]])));
  ok('...and a Hardware filter is offered and compared on every job with lines filed under it',
    J18.every(([tag]) => caught[`${tag}|null|Hardware`] !== undefined), J(Object.keys(caught)));
}

// ── 19. (v37) every printed report, word for word, == the desktop's page ──
//
// The estimator's decisions of 2026-12-05 (the words match) and 2026-12-07
// (the money stays where it helps): the web prints the desktop's own page --
// _doc_header, _grouped_html, _rollup_html, _schedule_html, _matlist_html --
// so each report the desktop's real _build_html makes is compared with the
// web's WHOLE, markup and words: the letterhead and its filter line, each
// section's badge and head row (Item, Qty, Unit, [Rate, Total $], [Sheet],
// [Notes]), the bands as bare values, "Total Level 1:", every Notes cell
// (scale, "total of N shapes", '@ 16" spacing', "pitch 6:12", the tile
// blurb, a pin's size, purpose — notes; why not priced), "↳ " lines with a
// blank Sheet, "(material of X)", the Quantity Summary's heads and order,
// the schedules' Floor column, "—" and "TOTAL: n windows", the Material
// List's letterhead, "Takeoff Name:" band, floor and room bands, L#, Qty.,
// Item, Purpose and the nail band's words, every empty state -- over every
// report x floor x trade x the Notes, Sheet and Totals-only ticks x the
// grouping x Materials x costs. What may differ, and only that:
//   - the page's wrapper (the web's <div> carries the desktop <body>'s
//     style, checked equal but for the font's fallback: 'Segoe UI', then
//     system-ui, sans-serif -- an iPad has no Segoe UI, and a page naming
//     only that printed in Times) and its print rule;
//   - the web's GRAND TOTAL, on the Estimate Summary alone (the decision of
//     2026-12-07: the desktop prints none), taken out once and counted;
//   - "Generated by Professional Takeoff Tools iPad v37" where the desktop
//     says its own version (MY DEFAULTS 11);
//   - a quote the web writes &quot; or &#39; (it escapes them; the desktop
//     does not), read back as the character;
//   - an '&' the desktop leaves bare where it is not an entity (its totals'
//     "nails & screws counted", a floor's name in the filter line): the web
//     escapes it &amp;, so the desktop's is read as &amp; too.
// And the Report Center's ticks: the desktop's words, order and defaults,
// the dimensions tick's count and hover; the report list's names and hover
// words; the Group box's choices.
console.log('-- 19. (v37) every printed report, word for word, == the desktop\'s page --');
{
  const H = await import('../js/ui/report-html.js');
  const eq = (l, got, want) => ok(l, J(got) === J(want), `${J(got)}\n         vs ${J(want)}`);
  const PIN =(type, name, floor, cat, pre, seq, num, w, h, more = {}) => ({
    type, name, label: name, floor_level: floor, category: cat, cost_type: 'material', visible: true,
    points: [[10 * seq, 10]], [`${pre}seq`]: seq, [`${pre}number`]: num, [`${pre}width`]: w, [`${pre}height`]: h, ...more,
  });
  const WORDS_JOB = {
    [STANDALONE]: [
      { type: 'standalone', name: 'Permit', label: 'Permit', qty: 1, unit: 'each', unit_cost: 150, floor_level: '',
        category: 'Admin', cost_type: 'material', notes: 'city', associated_items: [] },
      // units only a hand-edited or foreign file holds (the web's forms trim
      // them): spaces alone print a blank Unit cell, as the desktop's
      // _collect strips them; and a unit Python strips otherwise than
      // JavaScript's trim() (U+001F is Python whitespace, U+FEFF is not)
      { type: 'standalone', name: 'Survey', label: 'Survey', qty: 2.5, unit: '  ', unit_cost: 10, floor_level: '',
        category: 'Admin', cost_type: 'material', associated_items: [] },
      { type: 'standalone', name: 'Skip bin', label: 'Skip bin', qty: 2, unit: '\u001f BIN\ufeff ',
        unit_cost: 5, floor_level: 'Level 1', category: 'Admin', cost_type: 'material', associated_items: [] },
    ],
    0: [
      { ...item('Floor A', 'Level 1', 'Framing', [
        line('2x10 joist', 100, 'LF', 2.0, 'material', { purpose: 'joists', notes: 'line note' }),
        line('Framing labor', 768, 'sq ft', 1.25, 'labor'),
        nails('16d Common nails', 1841, 2500, 45.0),
        // filed on another floor: a row of its own under that floor's filter
        line('Rim board', 40, 'LF', 3.0, 'material', { floor_level: 'Level 2', purpose: 'rim' }),
        // (v37 leftovers) units only a hand-edited or foreign file holds: a
        // blank unit prints blank (never 'each'), a null one None (the
        // Material List blank), and a line with no unit at all 'each'
        // (desktop _collect: ai.get("unit", "each")); and a purpose and
        // notes Python strips otherwise than JavaScript's trim() (U+001F is
        // Python whitespace, U+FEFF is not)
        line('Shim pack', 4, '', 1.5, 'material', { purpose: '\u001f shims\ufeff ', notes: ' \ufeffloose\u001e' }),
        line('Strap', 6, null, 2.0, 'material'),
        { name: 'Clip', qty: 3, qty_mode: 'total', unit_cost: 1.0, cost_type: 'material' },
      ], 'material', 0.5), sub_category: 'Joists', notes: 'own note', purpose: 'main floor', scale: '1/4" = 1\'',
      group_count: 3 },
      { type: 'linear_count', name: 'Blocking', label: 'Blocking', floor_level: 'Level 1', category: 'Framing',
        cost_type: 'Labor', value: 12, spacing_in: 16, ppf: 10, visible: true, unit_cost: 3, notes: 'mid-span',
        points: [[0, 0], [100, 0]] },
      { ...item('Deck', '', '', [], 'material', 0), value: 200 },
      // priced per sheet, measured in square feet: no money, and the row says why
      { ...item('Sheathing', 'Level 1', 'Framing', [], 'material', 30), rate_unit: 'SHT', value: 320 },
      { type: 'tile', name: 'Bath tile', label: 'Bath tile', floor_level: 'Level 2', category: 'Finish',
        cost_type: 'material', value: 100, tiles_needed: 1234, tile_w_in: 12, tile_h_in: 24, pattern: 'grid',
        waste_pct: 10, boxes: 8, ppf: 10, visible: true, unit_cost: 4.25, purpose: 'floor',
        points: [[0, 0], [100, 0], [100, 100], [0, 100]] },
      { type: 'slope_area', name: 'Roof', label: 'Roof', floor_level: 'Level 2', category: 'Roofing',
        cost_type: 'material', value: 1200, pitch: 6, ppf: 10, visible: true, unit_cost: 1.1,
        points: [[0, 0], [300, 0], [300, 200], [0, 200]] },
      PIN('window', 'W1', 'Level 1', 'Openings', 'win_', 1, 'A', '3-0', '4-0', { notes: 'egress', purpose: 'bedroom' }),
      PIN('window', 'W2', 'Level 2', 'Openings', 'win_', 2, '', '', ''),
      PIN('door', 'D1', 'Level 2', 'Openings', 'door_', 1, 'D-1', '2-8', ''),
      PIN('partition', 'P1', 'Level 1', 'Openings', 'part_', 1, '', '3-6', ''),
      PIN('header', 'H1', 'Level 1', 'Openings', 'hdr_', 1, '', '6-0', ''),
      { type: 'count', name: 'Hold-downs', label: 'Hold-downs', floor_level: 'Level 1', category: 'Hardware',
        cost_type: 'material', unit_cost: 25, visible: true, points: [[1, 1], [2, 2], [3, 3]] },
      { type: 'polyline', name: 'Plate', label: 'Plate', floor_level: 'Level 1', category: 'Framing',
        cost_type: 'material', value: 54.25, ppf: 10, visible: true, points: [[0, 0], [10, 0], [10, 10]] },
      { type: 'grid', name: 'Grid A', label: 'Grid A', floor_level: 'Level 1', category: 'Framing',
        cost_type: 'material', value: 64, cols: 4, rows: 3, ppf: 10, visible: true,
        points: [[0, 0], [80, 0], [80, 80], [0, 80]] },
      // a name, a note and a purpose with quotes, an ampersand and a bracket
      { ...item('Owner\'s "A&B" wall', 'Level 1', 'Framing', [], 'material', 2), notes: 'say "hi" & <bye>',
        purpose: 'it\'s <the> one', value: 40 },
      // a trade of labor alone: its Material List has nothing on it
      { ...item('Cleanup', 'Level 1', 'Cleanup', [], 'Labor', 0.5), value: 100 },
      // two Measure rulers, one carrying a rate (the dimensions tick's count
      // and hover)
      { type: 'distance', value: 18, ppf: 10, visible: true, points: [[0, 0], [180, 0]] },
      { type: 'distance', value: 7, ppf: 10, visible: true, unit_cost: 2, points: [[0, 0], [70, 0]] },
      // drawn after W1 and W2 but Pin # 0: the schedule is in Pin # order,
      // not drawing order
      PIN('window', 'W0', 'Level 1', 'Openings', 'win_', 0, 'Z', '1-0', '1-0'),
      // a height and no width: "5-0", never "× 5-0"
      PIN('window', 'W4', 'Level 1', 'Openings', 'win_', 5, '', '', '5-0'),
      // a width stored as null: the desktop's str(None), "None"
      PIN('door', 'D2', 'Level 1', 'Openings', 'door_', 2, 'D-2', null, '6-8'),
      // a roof with no pitch stored (the desktop's "pitch 0:12") and a
      // scale with spaces round it
      { type: 'slope_area', name: 'Roof2', label: 'Roof2', floor_level: 'Level 1', category: 'Roofing',
        cost_type: 'material', value: 300, ppf: 10, visible: true, unit_cost: 1.1, scale: '  1/8" = 1\'  ',
        points: [[0, 0], [30, 0], [30, 20], [0, 20]] },
    ],
  };
  const MD = { project_name: 'Job & Sons', internal_id_number: '42', client_name: 'C', project_address: '1 St' };
  const COMPANY = { company_name: 'DCR Co', company_address: '9 Rd', company_phone: '555', company_email: 'a@b.c',
    company_license: 'L1' };
  // ticks: [notes, sheets, totals] (Subtotals then the opposite of Totals
  // only) or [notes, sheets, totals, subtotals]
  const wordCases = (keys, filters, ticks) => {
    const out = [];
    for (const key of keys) {
      for (const [floor, trade] of filters) {
        for (const [notes, sheets, totals, subs] of ticks) {
          for (const groupBy of [0, 1]) {
            for (const materials of [true, false]) {
              for (const costs of [true, false]) {
                out.push({ id: `w${out.length}`, key, floor, trade, materials, groupBy, costs,
                  subtotals: subs ?? !totals, notes, sheets, totals });
              }
            }
          }
        }
      }
    }
    return out;
  };
  const KEYS = ['estimate', 'mto', 'matlist', 'labor', 'rollup', 'windows', 'doors'];
  // every filter with three sets of ticks; then three filters with every
  // set of ticks the dialog allows: Notes, Sheet, Totals only and
  // Subtotals each on or off (Subtotals stays ticked when Totals only is
  // ticked; Notes and Sheet apart while item rows print) -- the Material
  // List left out of the second, which no tick but Materials changes
  const ALL_TICKS = [true, false].flatMap(n => [true, false].flatMap(s => [true, false].flatMap(t =>
    [true, false].map(u => [n, s, t, u]))));
  const caseKey = c => J([c.key, c.floor, c.trade, c.notes, c.sheets, c.totals, c.subtotals, c.groupBy, c.materials,
    c.costs]);
  const W_FIRST = wordCases(KEYS, [[null, null], ['Level 1', null], [null, 'Framing'], ['Level 2', 'Openings'],
    ['', ''], [null, 'Admin'], [null, 'Cleanup']], [[true, true, false], [false, false, false], [true, false, true]]);
  const firstKeys = new Set(W_FIRST.map(caseKey));
  const W_CASES = [...W_FIRST, ...wordCases(KEYS.filter(k => k !== 'matlist'), [[null, null], ['Level 1', null],
    ['', '']], ALL_TICKS).filter(c => !firstKeys.has(caseKey(c)))].map((c, i) => ({ ...c, id: `w${i}` }));
  ok('words: the ticks are the case -- Totals only with Subtotals on and off, Notes and Sheet each on alone, '
    + 'with item rows printed',
  ['estimate', 'mto', 'labor', 'rollup', 'windows', 'doors'].every(k => [[true, true], [true, false]]
    .every(([t, u]) => W_CASES.some(c => c.key === k && c.totals === t && c.subtotals === u)
      && [[true, false], [false, true]].every(([n, s]) => W_CASES.some(c => c.key === k && !c.totals && c.notes === n
        && c.sheets === s && c.materials)))), W_CASES.length);
  const pageOf = (html, web) => {
    const m = web
      ? /^<style>[\s\S]*?<\/style><div class="ptt-report" style="([^"]*)">([\s\S]*)<\/div>$/.exec(html)
      : /^<html><body style="([^"]*)">([\s\S]*)<\/body><\/html>$/.exec(html);
    return m ? { style: m[1], body: m[2] } : { style: null, body: html };
  };
  const GEN_WEB = 'Generated by Professional Takeoff Tools iPad v37 — Smart Takeoff. Better Estimates.';
  // the desktop's page font (its _build_html <body>) and the web's: the same
  // font, then the device's own sans-serif; and the last body style the
  // desktop printed
  const DESK_FONT = "font-family:'Segoe UI';";
  const WEB_FONT = "font-family:'Segoe UI', system-ui, sans-serif;";
  let deskBodyStyle = null;
  // (v37 fix-r2 FC-1) the ONE named difference of words: the closing "Not
  // counted" bands tell him where to change it, and the desktop's sentences
  // name controls the iPad does not have (a waiting row in the Pages list;
  // a version bar at the top of the Pages panel). The iPad says what is true
  // on the iPad, as its Revisions panel does ("pair them in the desktop
  // app"); every other word, cell and the markup stay the desktop's. Each
  // iPad sentence is put back to the desktop's before the page is compared,
  // and counted, and the desktop's sentence must never be printed by the web.
  const IPAD_SAYS = [
    ['Count this version, on the version bar, is where that changes.',
      'The version bar at the top of the Pages panel is where that changes.'],
    ['pair each page again in the desktop app — its takeoff goes with it.',
      'click the waiting row in the Pages list and say what each page is — its takeoff goes with it.'],
  ];
  const ipadSaid = IPAD_SAYS.map(() => 0);
  // one job's every case: the web's page == the desktop's
  // (v37 R6b) `area` {id, label}: the report of that work area alone, as
  // the desktop's _open_report(area_id) hands it (deskMore: its work_area);
  // `areaNames`: the job's areas, for a case grouped by area (groupBy 2)
  // (R6b review) `revisionCounts`: the pages of each of the job's revisions
  // (its metadata's `revisions`), for a job whose takeoff is traced on them
  const wordsJob = async (tag, job, cases, { md = { project_name: 'Job' }, company = null, takeoffName = null,
    webJob = job, webMd = md, area = null, areaNames = null, deskMore = {}, revisionCounts = undefined,
    pageCount = 1 } = {}) => {
    const d = await deskRun(job, cases, { metadata: md, settings: company, takeoffName, more: deskMore });
    const p0 = new Project();
    p0.loadFrom({ metadata: { ...webMd, page_labels: Array(pageCount).fill('X1.0'), dpi: 150 }, measurements: structuredClone(webJob),
      annotations: {}, pageCount, ...(revisionCounts ? { revisionCounts } : {}) });
    const p = area ? R.workAreaReport(p0, area.id, area.label) : p0;
    const seen = { compared: 0, grand: 0, empty: 0, footers: 0, bareAmp: 0 };
    for (const c of cases) {
      const dh = d.html[c.id];
      if (dh === null || dh === undefined) continue;
      const wh = R.buildReportHtml(p, label, c.key, { floor: c.floor, category: c.trade, includeDims: false },
        { groupBy: ['ft', 'tf', 'wa'][c.groupBy], areaNames: c.groupBy === 2 ? areaNames : null,
          notes: c.notes, sheets: c.sheets, materials: c.materials,
          subtotals: c.subtotals, costs: c.costs, totalsOnly: c.totals }, company);
      const t = `${tag}${c.key} floor=${J(c.floor)} trade=${J(c.trade)} notes=${c.notes} sheets=${c.sheets} `
        + `totals=${c.totals} group=${c.groupBy} materials=${c.materials} costs=${c.costs}`;
      const dp = pageOf(dh, c.key === 'matlist');
      const wp = pageOf(wh, true);
      // the desktop's <body> style, its font given the one fallback the web
      // adds (a device without Segoe UI printed every report in Times); the
      // Material List, which the desktop prints without a <body>, wears the
      // same page as the others
      if (c.key !== 'matlist') deskBodyStyle = dp.style;
      ok(`${t}: the page's font is the desktop's, then the device's sans-serif (never the browser's serif default)`,
        wp.style !== null && deskBodyStyle !== null && deskBodyStyle.includes(DESK_FONT)
        && wp.style === deskBodyStyle.replace(DESK_FONT, WEB_FONT),
        `${wp.style} vs ${deskBodyStyle}`);
      let wb = wp.body;
      const grands = wb.match(/<table class="grand"[\s\S]*?<\/table>/g) || [];
      const sections = (dp.body.match(/&nbsp;&nbsp;(?:LABOR|MATERIAL)&nbsp;&nbsp;/g) || []).length;
      ok(`${t}: a GRAND TOTAL on the Estimate Summary with anything on it, nowhere else`,
        grands.length === (c.key === 'estimate' && sections ? 1 : 0) && !/GRAND TOTAL/.test(wb.replace(grands[0] || '', '')),
        `${grands.length} on a report with ${sections} sections`);
      seen.grand += grands.length;
      wb = wb.replace(grands[0] || '\u0000', '').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      // (FC-1) never the desktop's sentence; the iPad's, put back and counted
      if (/waiting row in the Pages list|top of the Pages panel/.test(wb)) {
        const at = wb.indexOf('Not counted');
        ok(`${t}: the closing bands say what the iPad can do, never "the waiting row in the Pages list" or "the version bar `
          + 'at the top of the Pages panel" (the iPad has neither)', false, wb.slice(at, at + 900));
      }
      IPAD_SAYS.forEach(([ipad, desk], k) => {
        if (wb.includes(ipad)) { ipadSaid[k] += 1; wb = wb.split(ipad).join(desk); }
      });
      // the foot: the desktop's version where the web says iPad v37
      const dFoot = dp.body.match(/Generated by Professional Takeoff Tools v[\d.]+ — Smart Takeoff\. Better Estimates\./g) || [];
      ok(`${t}: the foot says "${GEN_WEB}" where the desktop's says its version`,
        dFoot.length === (c.key === 'matlist' ? 0 : 1)
        && (wb.match(/Generated by [^<]*/g) || []).join() === (c.key === 'matlist' ? '' : GEN_WEB), J(dFoot));
      seen.footers += dFoot.length;
      const bare = dp.body.match(/&(?!(?:[a-zA-Z]+|#\d+);)/g) || [];
      seen.bareAmp += bare.length;
      const db = dp.body.replace(/Generated by Professional Takeoff Tools v[\d.]+ — /, 'Generated by Professional Takeoff Tools iPad v37 — ')
        .replace(/&(?!(?:[a-zA-Z]+|#\d+);)/g, '&amp;');
      if (/No matching items\.|No (?:window|door) pins found\.|No material items in this selection\./.test(db)) seen.empty += 1;
      if (wb !== db) {
        let i = 0;
        while (i < wb.length && wb[i] === db[i]) i += 1;
        ok(`${t}: the page, word for word and in the desktop's markup`, false,
          `web:     ...${wb.slice(Math.max(0, i - 160), i + 240)}\n         desktop: ...${db.slice(Math.max(0, i - 160), i + 240)}`);
      } else ok(`${t}: the page`, true);
      seen.compared += 1;
    }
    return { d, seen, p };
  };

  // the job with every type, its letterhead and the company's
  const { d: dW, seen: sW } = await wordsJob('words: ', WORDS_JOB, W_CASES, { md: MD, company: COMPANY });
  ok('words: every case was compared (each filter is one of the desktop\'s choices)', sW.compared === W_CASES.length, J(sW));
  ok('words: the job is the case -- GRAND TOTALs, empty reports and feet were there to compare',
    sW.grand > 0 && sW.empty > 0 && sW.footers > 0, J(sW));
  {
    // the job is the case: the desktop's page says each of the words this
    // check is for, so a web that left one out would differ here
    const all = Object.values(dW.html).filter(Boolean).map(h => strip(h.replace(/</g, ' <'))).join(' ');
    for (const re of [/1\/4" = 1' scale · total of 3 shapes · main floor — own note/, /@ 16" spacing · mid-span/,
      /pitch 6:12/, /1,234 tiles \(12″×24″ /, /3-0 × 4-0 · bedroom — egress/, /\b3-6\b/, /\b6-0\b/,
      /↳ 2x10 joist/, /Rim board \(material of Floor A\)/, /not priced/, /Item Qty Unit Rate Total \$ Sheet Notes/,
      /Item Total Qty Unit Total \$ Line Items/, /Pin # Window No\. Width Height Sheet Floor Notes/,
      /TOTAL: 4 windows \(1 without size yet\)/, /L#: Qty\.: Item: Purpose:/, /Takeoff Name: #42 - Job & Sons/,
      /Project: #42 - Job & Sons/, /DCR Co 9 Rd · 555 · a@b\.c · Lic\. L1/, /Floor: Level 2 · Trade: Openings/,
      /All floors · all trades/, /Floor: \(No Floor Level\) · Trade: \(Uncategorized\)/, /No matching items\./,
      /No door pins found\./, /No material items in this selection\./, /Total Level 1: /, /Subtotal Framing: /,
      /Nails and screws - whole job/, /Owner's "A&B" wall/, /say "hi" & <bye>/, /42 · C · 1 St/,
      /pitch 0:12/, /None × 6-8/, /↳ Strap 6 None/, /↳ Clip 3 each/, /↳ Shim pack 4 \$1\.50/]) {
      ok(`words: the desktop's reports say ${re}`, re.test(all));
    }
    // (v37 leftovers) the purpose and notes as Python strips them, read in
    // the page itself (the strip above takes U+FEFF as a space)
    ok('words: the desktop\'s reports print the shims\' purpose and notes as Python strips them',
      Object.values(dW.html).some(h => h && h.includes('shims\ufeff — \ufeffloose')));
    // a height-only pin's size is "5-0" (no "×" before it), and Pin # 0,
    // drawn after Pin # 1 and 2, leads the window schedule
    ok('words: the desktop\'s reports print a height-only pin\'s size as "5-0", never "× 5-0"',
      /\b5-0\b/.test(all) && !/× 5-0/.test(all));
    const winSched = Object.entries(dW.html).filter(([id, h]) => h && W_CASES.find(c => c.id === id).key === 'windows'
      && W_CASES.find(c => c.id === id).floor === null
      && W_CASES.find(c => c.id === id).trade === null).map(([, h]) => strip(h.replace(/</g, ' <')));
    ok('words: the desktop\'s window schedule is in Pin # order (W0, drawn last, first)',
      winSched.length > 0 && winSched.every(s => /\b0 Z 1-0 1-0\b[\s\S]*\b1 A 3-0 4-0\b/.test(s)),
      winSched[0] && winSched[0].slice(0, 400));
    // a Survey of unit '  ' prints a blank Unit cell, and its unit in the
    // totals is nothing: the desktop strips it
    ok('words: the desktop\'s reports print an item not on a sheet with a unit of spaces as a blank Unit cell',
      Object.values(dW.html).some(h => h && /<td>Survey<\/td><td align="right">2\.5<\/td><td><\/td>/.test(h))
      && !Object.values(dW.html).some(h => h && /<td>  <\/td>/.test(h)));
  }
  // the Report Center's ticks: the desktop's words, order, defaults; the
  // dimensions tick's count and hover (two rulers, one priced)
  eq('the Report Center\'s ticks: the desktop\'s words, in its order, ticked as it ticks them',
    R.REPORT_OPTIONS.map(([k, l, on]) => [R.optionLabel(k, l, 2), on]), dW.options);
  eq('...the dimensions tick\'s hover, one ruler priced', R.dimsTip(1), dW.dims_tip);
  {
    const d0 = await deskRun({ 0: [item('Floor A', 'Level 1', 'Framing', [])] }, []);
    eq('...with no ruler: "Include dimensions" and the hover with no rate sentence',
      [R.REPORT_OPTIONS.map(([k, l, on]) => [R.optionLabel(k, l, 0), on]), R.dimsTip(0)], [d0.options, d0.dims_tip]);
  }
  eq('the report list: the desktop\'s keys, names and hover words', R.REPORTS, dW.reports);
  eq('the Group box: the desktop\'s choices (a job with no work area)', ['Group: Floor → Trade', 'Group: Trade → Floor'],
    dW.groupby);

  // a job with no name, number, client or address, and no company saved:
  // "(Untitled project)", no line under it, no company lines
  const { seen: sU } = await wordsJob('untitled: ', WORDS_JOB,
    wordCases(KEYS, [[null, null]], [[true, true, false]]), { md: {} });
  ok('untitled: every report compared', sU.compared === KEYS.length * 8, J(sU));
  // a job of several takeoffs: the one the reports are of leads the filter
  // line ("Takeoff: House & Co   ·   ...") and names the Material List's
  // band; the desktop is handed that takeoff's store, as its _open_report
  // hands it
  const TL_MD = { ...MD, takeoff_main_label: 'House & Co', takeoff_lists: [{ list_id: 'tl-deck0001', label: 'Deck & Rail' }] };
  const tlJob = structuredClone(WORDS_JOB);
  tlJob[0].push({ ...item('Deck boards', 'Level 1', 'Decking', [], 'material', 9), takeoff_list: 'tl-deck0001' });
  const { seen: sT } = await wordsJob('two takeoffs: ', WORDS_JOB,
    wordCases(KEYS, [[null, null], ['Level 1', null]], [[true, true, false]]),
    { md: MD, company: COMPANY, takeoffName: 'House & Co', webJob: tlJob, webMd: TL_MD });
  ok('two takeoffs: every report compared', sT.compared === KEYS.length * 2 * 8, J(sT));

  // ── (v37 R6b) work areas: the Group box's third choice, and an area's own
  // report, == the desktop's ReportCenterDialog as _open_report hands it ──
  console.log('-- 19b. (v37 R6b) work areas: "Group: Work Area → Trade" and an area\'s own report == the desktop\'s --');
  {
    const WA = await import('../js/core/work-areas.js');
    const tag = (m, aid) => ({ ...m, work_area: aid });
    // Kitchen: 16d at $45 a box twice (its boxes pooled over the area);
    // Stairs: the same 16d at $50; the rest: 16d at $45, an item filed in
    // an area the job no longer has (no area of its own: "Not in a work
    // area" when grouped, in no area's report), a ruler in Kitchen and one
    // in none, a window in Kitchen and one in none
    const AREA_JOB = { 0: [
      tag(item('Floor A', 'Level 1', 'Framing', [
        line('2x10 joist', 100, 'LF', 2.0, 'material', { purpose: 'joists' }),
        nails('16d Common nails', 1841, 2500, 45.0, 'material', { framing_key: K16 }),
        line('Framing labor', 768, 'sq ft', 1.25, 'labor'),
      ], 'material', 0.5), 'wa-kitchen'),
      tag({ type: 'linear_count', name: 'Blocking', label: 'Blocking', floor_level: 'Level 1', category: 'Framing',
        cost_type: 'Labor', value: 12, spacing_in: 16, ppf: 10, visible: true, unit_cost: 3,
        points: [[0, 0], [100, 0]], associated_items: [nails('Gun nail 16d', 700, 2500, 45.0, 'material', { framing_key: K16 })] },
      'wa-kitchen'),
      tag(item('Stair stringers', 'Level 1', 'Stairs', [
        line('2x12 stringer', 3, 'EA', 22.0),
        nails('16d Common nails', 400, 2500, 50.0, 'material', { framing_key: K16 }),
      ], 'material', 0), 'wa-stairs'),
      item('Deck', 'Level 2', 'Decking', [
        line('5/4 decking', 300, 'LF', 2.5),
        nails('16d Common nails', 900, 2500, 45.0, 'material', { framing_key: K16 }),
      ], 'material', 0),
      tag(item('Porch', 'Level 2', '', [line('Post', 4, 'EA', 30.0)], 'material', 0), 'wa-gone'),
      tag({ type: 'distance', value: 18, ppf: 10, visible: true, points: [[0, 0], [180, 0]] }, 'wa-kitchen'),
      { type: 'distance', value: 7, ppf: 10, visible: true, unit_cost: 2, points: [[0, 0], [70, 0]] },
      tag(PIN('window', 'W1', 'Level 1', 'Openings', 'win_', 1, 'A', '3-0', '4-0'), 'wa-kitchen'),
      PIN('window', 'W2', 'Level 2', 'Openings', 'win_', 2, 'B', '2-0', '2-0'),
    ] };
    const NAMES = { 'wa-kitchen': 'Kitchen', 'wa-stairs': 'Stairs & Landing' };
    const AREA_MD = { ...MD, work_areas: [
      { area_id: 'wa-kitchen', label: 'Kitchen', page: 0, list_id: '', color: [0.2, 0.6, 0.9], rect: [0, 0, 10, 10] },
      { area_id: 'wa-stairs', label: 'Stairs & Landing', page: 0, list_id: '', color: [0.9, 0.3, 0.1], rect: [0, 0, 10, 10] }] };
    const withArea = cs => cs.flatMap(c => c.groupBy === 0 ? [c, { ...c, groupBy: 2 }] : [c]).map((c, i) => ({ ...c, id: `a${i}` }));
    // the whole takeoff, grouped every way (Group: Work Area → Trade among them)
    const A_CASES = withArea(wordCases(KEYS, [[null, null], ['Level 1', null], [null, 'Framing'], ['Level 2', null]],
      [[true, true, false], [false, false, false], [true, false, true]]));
    const { d: dA, seen: sA, p: pA } = await wordsJob('areas grouped: ', AREA_JOB, A_CASES,
      { md: MD, webMd: AREA_MD, company: COMPANY, areaNames: NAMES, deskMore: { work_area_names: NAMES } });
    ok('areas grouped: every case compared, the Work Area grouping among them',
      sA.compared === A_CASES.length && A_CASES.filter(c => c.groupBy === 2).length > 0, J(sA));
    eq('the Group box with work areas whose work is in the takeoff: the desktop\'s three choices',
      ['Group: Floor → Trade', 'Group: Trade → Floor', ...(R.offersAreaGroupBy(pA, NAMES) ? ['Group: Work Area → Trade'] : [])],
      dA.groupby);
    {
      // the job is the case: the desktop's grouped page bands by area, its
      // rest (an untagged item, one filed in an area the job no longer has)
      // under "Not in a work area", a blank trade "(Uncategorized)"
      const grouped = A_CASES.filter(c => c.groupBy === 2 && c.key === 'estimate' && c.floor === null && c.trade === null)
        .map(c => strip(dA.html[c.id].replace(/</g, ' <'))).join(' ');
      for (const re of [/Work area Kitchen/, /Work area Stairs & Landing/, /Not in a work area/, /\(Uncategorized\)/]) {
        ok(`areas grouped: the desktop's page says ${re}`, re.test(grouped));
      }
    }
    // names of areas none of whose work is in the takeoff (only a tag the
    // job does not name): two choices, on both
    {
      const NONE_JOB = { 0: AREA_JOB[0].filter(m => !['wa-kitchen', 'wa-stairs'].includes(m.work_area)) };
      const dN = await deskRun(NONE_JOB, [], { metadata: MD, more: { work_area_names: NAMES } });
      const pN = new Project();
      pN.loadFrom({ metadata: { ...AREA_MD, page_labels: ['X1.0'], dpi: 150 }, measurements: structuredClone(NONE_JOB),
        annotations: {}, pageCount: 1 });
      eq('the Group box with areas but no work in one: the desktop\'s two choices',
        ['Group: Floor → Trade', 'Group: Trade → Floor', ...(R.offersAreaGroupBy(pN, NAMES) ? ['Group: Work Area → Trade'] : [])],
        dN.groupby);
      eq('...and with no area at all: two choices', R.offersAreaGroupBy(pN, null), false);
    }
    // an area's own report: its store, its counted test, its name -- and its
    // nails boxed over its own lines
    for (const [aid, lbl] of [['wa-kitchen', 'Kitchen'], ['wa-stairs', 'Stairs & Landing']]) {
      const cases = wordCases(KEYS, [[null, null], ['Level 1', null], [null, 'Framing']],
        [[true, true, false], [false, false, false], [true, false, true]]).map((c, i) => ({ ...c, id: `k${i}` }));
      const name = WA.areaReportName(lbl);
      const { d: dK, seen: sK, p: pK } = await wordsJob(`${name}: `, AREA_JOB, cases,
        { md: MD, webMd: AREA_MD, company: COMPANY, takeoffName: 'Work area ' + lbl, area: { id: aid, label: lbl },
          deskMore: { work_area: { area_id: aid, label: lbl, list_id: '' } } });
      ok(`${name}: every report compared`, sK.compared === cases.filter(c => dK.html[c.id] != null).length && sK.compared > 0, J(sK));
      eq(`${name}: its report is named as the desktop's _open_report names it ("Work area %s")`, name, 'Work area ' + lbl);
      eq(`${name}: no "Group: Work Area → Trade" in an area's own report (the desktop hands it no names)`,
        ['Group: Floor → Trade', 'Group: Trade → Floor', ...(R.offersAreaGroupBy(pK, NAMES) ? ['Group: Work Area → Trade'] : [])],
        dK.groupby);
      const all = Object.values(dK.html).filter(Boolean).map(h => strip(h.replace(/</g, ' <'))).join(' ');
      ok(`${name}: the desktop's pages name the area and list none of the rest`,
        all.includes('Work area ' + lbl) && !/\bDeck\b|Porch/.test(all), all.slice(0, 300));
    }
    // the nails: Kitchen's 16d (one box price) are boxed together over the
    // area; over the whole takeoff the same nail has two prices
    {
      const p0 = new Project();
      p0.loadFrom({ metadata: { ...AREA_MD, page_labels: ['X1.0'], dpi: 150 }, measurements: structuredClone(AREA_JOB),
        annotations: {}, pageCount: 1 });
      const kPlan = R.poolPlanOf(R.workAreaReport(p0, 'wa-kitchen', 'Kitchen'));
      // (a plan is a Map: each of Kitchen's nails, as the area decides it
      // and as the whole takeoff does -- where Stairs prices the 16d at $50)
      const whole = R.poolPlanOf(p0);
      const kw = [...kPlan.keys()].map(k => [k, whole.get(k)]);
      ok('the job is the case: Kitchen\'s nails pool otherwise over the area than over the whole takeoff',
        kPlan.size > 0 && J([...kPlan]) !== J(kw), `${J([...kPlan])}\n         vs ${J(kw)}`);
    }
    // a job of several takeoffs: "<takeoff> · Work area X" (the desktop's
    // _open_report), and the area's report is of its takeoff's store alone
    {
      const TL_AREA_MD = { ...AREA_MD, takeoff_main_label: 'House', takeoff_lists: [{ list_id: 'tl-deck0001', label: 'Deck' }] };
      const tl = structuredClone(AREA_JOB);
      tl[0].push({ ...item('Deck rail', 'Level 1', 'Framing', [], 'material', 9), takeoff_list: 'tl-deck0001', work_area: 'wa-kitchen' });
      const cases = wordCases(['estimate', 'matlist'], [[null, null]], [[true, true, false]]).map((c, i) => ({ ...c, id: `t${i}` }));
      const { seen: sT2, p: pT } = await wordsJob('two takeoffs, Kitchen: ', tl, cases,
        { md: MD, webMd: TL_AREA_MD, company: COMPANY, takeoffName: 'House · Work area Kitchen',
          area: { id: 'wa-kitchen', label: 'Kitchen' }, deskMore: { work_area: { area_id: 'wa-kitchen', label: 'Kitchen', list_id: '' } } });
      ok('two takeoffs, Kitchen: every report compared', sT2.compared === cases.length, J(sT2));
      eq('two takeoffs: the area\'s report is named "<takeoff> · Work area X", as the desktop names it',
        R.reportTakeoff(pT).label, 'House · Work area Kitchen');
    }
    // the desktop's _open_report names an area's report so (read in its source)
    {
      const src = await readFile(DESKTOP_SRC, "utf8");
      const body = src.slice(src.indexOf('    def _open_report(self, area_id=None):'));
      const fn = body.slice(0, body.indexOf('\n    def ', 10));
      ok('the desktop\'s _open_report names an area\'s report "Work area %s", "%s · %s" after its takeoff in a job of several',
        fn.includes('_nm = "Work area %s" % _rec["label"]') && fn.includes('_nm = "%s · %s" % (self.takeoff_list_label(_lid), _nm)')
        && fn.includes('counted=self._work_area_keep(_keep, _rec["area_id"])')
        && fn.includes('lambda a=_rec["area_id"]: self.work_area_store(a)'), fn.slice(0, 200));
    }
  }

  // ── (R6b review) an area's report and the job's revisions: the closing
  // band and what counts are the desktop's, its counted test the window's
  // own counted_filter (the whole job's) composed with the takeoff and the
  // area, as _open_report composes it -- never "everything counts" ──
  console.log('-- 19c. (v37 R6b review) an area\'s report on a job traced on a revision: what counts and the closing band == the desktop\'s --');
  {
    // One sheet, X1.0, reissued as REV 1 (r2). Kitchen: its floor on the
    // sheet's own drawing, its nook traced on REV 1. Outside every area:
    // the hall floor on the own drawing, the hall wall on REV 1. Not booked,
    // the sheet counts its own drawing: Kitchen's nook and the hall wall
    // are takeoff on another version -- Kitchen's report names its nook in
    // its closing band and NEVER the hall wall (work outside the area).
    // Booked to REV 1, the other way round. The counting model is the whole
    // job's: which drawing the sheet counts from is every area's.
    const REV_MD = { ...MD, revisions: [{ id: 'r2', date: '03/01/2026', description: '', page_labels: ['X1.0'],
      match: { 0: 0 }, extra: {} }] };
    const AREA_REC = { area_id: 'wa-kitchen', label: 'Kitchen', page: 0, list_id: '', color: [0.2, 0.6, 0.9], rect: [0, 0, 10, 10] };
    const onRev = m => ({ ...m, rev_id: 'r2', rev_page: 0 });
    const REV_JOB = { 0: [
      { ...item('Kitchen floor', 'Level 1', 'Framing', [line('2x10 joist', 100, 'LF', 2.0, 'material')], 'material', 0.5),
        work_area: 'wa-kitchen' },
      { ...onRev(item('Kitchen nook (REV 1)', 'Level 1', 'Framing', [line('Nook blocking', 6, 'EA', 4.0, 'material')],
        'material', 0.75)), work_area: 'wa-kitchen' },
      item('Hall floor', 'Level 1', 'Framing', [line('Hall joist', 40, 'LF', 2.0, 'material')], 'material', 0.5),
      onRev(item('Hall wall (REV 1)', 'Level 1', 'Framing', [line('Hall stud', 30, 'EA', 3.0, 'material')], 'material', 1.0)),
      // (leftovers) traced on a revision since removed: WAITING, counted
      // nowhere, in the whole takeoff's closing band (never Kitchen's)
      { ...item('Porch post (removed rev)', 'Level 1', 'Framing', [line('Post base', 2, 'EA', 9.0, 'material')],
        'material', 1.0), rev_id: 'r9', rev_page: 0 },
    ] };
    const cases = wordCases(KEYS, [[null, null], ['Level 1', null]], [[true, true, false], [false, false, false]])
      .map((c, i) => ({ ...c, id: `v${i}` }));
    // (v37 leftovers) the line over the totals and the closing "Not counted"
    // bands are the desktop's own markup and words (_versions_line,
    // _other_versions_html, _waiting_html), compared as printed but for the
    // ONE named difference (IPAD_SAYS, fix-r2 FC-1): where the desktop says
    // "The version bar at the top of the Pages panel" and "click the waiting
    // row in the Pages list", the iPad says what it can do. Counted on the
    // desktop's pages: the job is the case only when they are there.
    let bandSeen = 0;
    let waitSeen = 0;
    let lineSeen = 0;
    const DESK_LINE = '<p style="font-size:8pt; color:#8a5a12; background:#fdf3e0; padding:4px 6px; margin-top:2px;">';
    const countBands = d => {
      for (const h of Object.values(d.html)) {
        if (!h) continue;
        if (h.includes(DESK_LINE)) lineSeen += 1;
        if (h.includes('The version bar at the top of the Pages panel is where that changes.')) bandSeen += 1;
        if (h.includes('click the waiting row in the Pages list')) waitSeen += 1;
      }
    };
    for (const [booked, bookMd] of [['not booked', {}], ['booked to REV 1', { sheet_version: { 0: 'r2' } }]]) {
      const md = { ...REV_MD, ...bookMd };
      const webMd = { ...md, work_areas: [AREA_REC] };
      // the area's own report
      const { d: dK, seen: sK } = await wordsJob(`revisions ${booked}, Kitchen: `, REV_JOB, cases,
        { md, webMd, company: COMPANY, takeoffName: 'Work area Kitchen', area: { id: 'wa-kitchen', label: 'Kitchen' },
          deskMore: { work_area: { area_id: 'wa-kitchen', label: 'Kitchen', list_id: '' }, pages: 1 }, revisionCounts: [1] });
      countBands(dK);
      ok(`revisions ${booked}, Kitchen: every report compared`, sK.compared === cases.length, J(sK));
      const kAll = Object.values(dK.html).filter(Boolean).map(h => strip(h.replace(/</g, ' <'))).join(' ');
      const left = booked === 'not booked' ? 'Kitchen nook' : 'Kitchen floor';
      ok(`revisions ${booked}, Kitchen: the job is the case -- the desktop's area report names ${left} as takeoff on `
        + 'another version, and never the hall\'s work', kAll.includes(left) && /not in the totals/.test(kAll)
        && !/Hall wall|Hall floor|Porch post/.test(kAll), kAll.slice(0, 400));
      // the whole takeoff, by the window's own counted_filter
      const { d: dW, seen: sW } = await wordsJob(`revisions ${booked}, whole takeoff: `, REV_JOB, cases,
        { md, webMd, company: COMPANY, deskMore: { counting: true, pages: 1 }, revisionCounts: [1] });
      countBands(dW);
      ok(`revisions ${booked}, whole takeoff: every report compared`, sW.compared === cases.length, J(sW));
      const wAll = Object.values(dW.html).filter(Boolean).map(h => strip(h.replace(/</g, ' <'))).join(' ');
      const both = booked === 'not booked' ? ['Kitchen nook', 'Hall wall'] : ['Kitchen floor', 'Hall floor'];
      ok(`revisions ${booked}, whole takeoff: the job is the case -- the desktop's closing band names ${both.join(' and ')}`,
        both.every(x => wAll.includes(x)) && /not in the totals/.test(wAll), wAll.slice(0, 400));
      ok(`revisions ${booked}, whole takeoff: the job is the case -- the desktop's waiting band names the post on a removed revision`,
        /Not counted — waiting/.test(wAll) && wAll.includes('Porch post (removed rev)') && wAll.includes('a revision since removed'),
        wAll.slice(0, 400));
    }
    ok('revisions: the job is the case -- the line over the totals and the closing band were on every desktop page '
      + 'compared, the waiting band on every whole-takeoff page', lineSeen === cases.length * 4 && bandSeen === cases.length * 4
      && waitSeen === cases.length * 2, `${lineSeen} lines, ${bandSeen} bands, ${waitSeen} waiting bands`);
    // (FC-1) and on every one of those pages the web said the iPad's
    // sentence -- the one named difference -- where the desktop says its own
    ok('revisions: every closing band the web printed says "Count this version, on the version bar" and every waiting band '
      + '"pair each page again in the desktop app" (the iPad has no waiting row and no version bar in its Pages panel)',
    ipadSaid[0] === bandSeen && ipadSaid[1] === waitSeen, `${ipadSaid} said, of ${bandSeen} bands and ${waitSeen} waiting bands`);
    // The counting model of an area's report is the WHOLE job's (reports.js
    // countingOf: wholeOf), as the desktop's counted test is its window's:
    // a two-sheet item's total is re-added from every run that counts,
    // filed in the area or not. On a job the desktop has healed (rule 5:
    // every run takes its main shape's area; rule 6: an area's items stay
    // on its sheet) the area's store holds all of an item's runs, so this
    // one job is the case: Multi's master in Kitchen on X1.0, its run on
    // the second sheet not yet tagged (a file not opened on the desktop
    // since). Both programs print its 300 sq ft; a model of the area's store
    // alone would re-add 100.
    {
      const shape = { type: 'area', name: 'Multi', label: 'Multi', floor_level: 'Level 1', category: 'Framing',
        cost_type: 'material', ppf: 10, visible: true, unit_cost: 2, points: [[0, 0], [100, 0], [100, 100], [0, 100]],
        associated_items: [] };
      const RUN_JOB = { 0: [{ ...shape, group_id: 'gm', group_count: 2, own_value: 100, value: 300, work_area: 'wa-kitchen' }],
        1: [{ ...shape, group_id: 'gm', group_child: true, value: 200 }] };
      const rcases = wordCases(['estimate', 'mto', 'rollup'], [[null, null]], [[true, true, false], [false, false, false]])
        .map((c, i) => ({ ...c, id: `g${i}` }));
      const { d: dG, seen: sG } = await wordsJob('a run outside the area\'s store, Kitchen: ', RUN_JOB, rcases,
        { md: MD, webMd: { ...MD, work_areas: [AREA_REC] }, company: COMPANY, takeoffName: 'Work area Kitchen',
          area: { id: 'wa-kitchen', label: 'Kitchen' }, pageCount: 2,
          deskMore: { work_area: { area_id: 'wa-kitchen', label: 'Kitchen', list_id: '' }, pages: 2 } });
      ok('a run outside the area\'s store, Kitchen: every report compared', sG.compared === rcases.length, J(sG));
      const gAll = Object.values(dG.html).filter(Boolean).map(h => strip(h.replace(/</g, ' <'))).join(' ');
      ok('...the job is the case: the desktop prints Multi\'s whole 300 sq ft in Kitchen\'s report', /Multi 300 sq ft/.test(gAll),
        gAll.slice(0, 300));
    }
    console.log(`    ${bandSeen} closing bands, ${waitSeen} waiting bands and ${lineSeen} lines over the totals compared `
      + 'word for word in the desktop\'s markup; KNOWN: the two "where that changes" sentences say what the iPad can do '
      + `(${ipadSaid.join(' and ')} put back to the desktop's)`);
  }

  // the date: the desktop's strftime("%B %d, %Y")
  eq('the letterhead\'s date as the desktop writes it', [H.reportDate(new Date(2026, 11, 7)), H.reportDate(new Date(2027, 0, 31))],
    ['December 07, 2026', 'January 31, 2027']);
}

// the KNOWN 3.10 difference, said, and held to the jobs with a credit
if (!CREDITS) {
  console.log(`    KNOWN: the desktop source here (3.10) prints no money in a total of zero or less, and no money columns `
    + `on a report whose only money is a credit; ${knownCredit.size} comparisons were held to what that rule makes of `
    + 'the web\'s own report. Set PTT_DESKTOP_SRC to a 3.11 build to compare every credit as it is.');
  console.log('    NOT CHECKED against 3.10: the AMOUNT of a credit in any Subtotal or floor / trade Total row (3.10 prints '
    + 'none there, so the web\'s is taken off unread), and the sentences under a total about counted lines priced below '
    + 'zero (3.10 has none). A pass here is no evidence for them: the gates must run this suite against the 3.11 source.');
}
ok(CREDITS ? 'a desktop that shows the credit: no comparison needed the KNOWN 3.10 difference'
  : 'the desktop 3.10: the KNOWN difference was needed (the jobs are the case) -- and only on jobs with a credit',
CREDITS ? knownCredit.size === 0
  : knownCredit.size > 0 && [...knownCredit].every(t => /^(negative prices|priced at nothing or less|a LABOR credit|a MATERIAL credit|prices that cancel|per another unit|a counted line below zero|lines of a part of a cent)/.test(t)),
J([...knownCredit].slice(0, 12)));

console.log(fails ? `\n${fails} of ${checks} checks FAILED` : `\nAll ${checks} checks pass -- the reports' money == the desktop ${desk.rule ? `(3.11, the cost type rule${CREDITS ? ', every credit shown' : ''})` : `3.10 (${knownCredit.size} KNOWN credit comparisons; credit amounts in Subtotal and Total rows NOT checked -- run against 3.11 for them)`} Report Center's (${DESKTOP_SRC})`);
process.exit(fails ? 1 : 0);
