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
//   5. The Excel export: GRAND TOTAL == the Estimate's (== the desktop's
//      sections added up), a counted line's price per nail to its places and
//      its box price in words, each total its column's sum; the rest-of-the-
//      boxes row's Notes == the Estimate's sentence word for word. GRAND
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
// Needs the desktop source (PTT_DESKTOP_SRC) and PyQt5: SKIPS without the
// source.
import { execFile } from 'node:child_process';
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

async function deskRun(job, cases) {
  const out = await new Promise((resolve, reject) => {
    const p = execFile('python', ['-B', path.join(here, 'report-center-python-truth.py'), DESKTOP_SRC],
      { maxBuffer: 1 << 28, windowsHide: true }, (err, o, errText) => {
        if (!String(o || '').trim()) { reject(new Error(errText || (err && err.message) || 'no output')); return; }
        resolve(JSON.parse(o));
      });
    p.stdin.end(JSON.stringify({ job, cases }));
  });
  if (out.error) {
    console.log(`    FAIL the desktop's Report Center could not be run:\n    ${out.error}`);
    console.log('\n1 check FAILED');
    process.exit(1);
  }
  return out;
}
const desk = await deskRun(JOB, CASES);
const deskLaborNails = await deskRun(LABOR_NAILS_JOB, [CASES[0]]);
const desk310 = await deskRun(NAIL_310_JOB, CASES);
const deskPenny = await deskRun(PENNY_JOB, [CASES[0]]);
const deskApart = await deskRun(APART_JOB, [CASES[0]]);
const deskSplit = await deskRun(SPLIT_JOB, [CASES[0]]);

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
function webBand(html) {
  const at = html.search(/Nails and screws - /);
  if (at < 0) return null;
  return [...html.slice(at).matchAll(/<tr><td>(.*?)<\/td><td>(.*?)<\/td><td class="n">(.*?)<\/td><td>(.*?)<\/td>/g)]
    .map(m => [strip(m[3]), strip(m[4]), strip(m[1]), strip(m[2])]);
}
const head = html => ((html.match(/Nails and screws - [^<]*/) || [''])[0]).trim();

function compareJob(deskOut, pj, jobTag) {
let compared = 0;
for (const c of CASES) {
  const d = deskOut.html[c.id];
  if (d === null) continue;
  compared += 1;
  const w = webHtml(c, c.materials, pj);
  const tag = `${jobTag}${c.key} floor=${c.floor} trade=${c.trade} materials=${c.materials} group=${c.groupBy}`;
  if (c.key === 'matlist') {
    ok(`${tag}: the nail band's heading`, head(w) === head(d), `${head(w)} vs ${head(d)}`);
    ok(`${tag}: the nail band's boxes`, J(webBand(w)) === J(deskBand(d)), `${J(webBand(w))}\n         vs ${J(deskBand(d))}`);
  } else if (c.key === 'rollup') {
    const wt = [...w.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/td>/g)].map(m => [m[1], dollars(strip(m[2]))]);
    const dt = [...d.matchAll(/(LABOR|MATERIAL) TOTAL: (\$[^<]*)</g)].map(m => [m[1], dollars(strip(m[2]))]);
    ok(`${tag}: each section's money`, J(wt) === J(dt), `${J(wt)}\n         vs ${J(dt)}`);
    const ws = [...w.matchAll(/<tr><td>([^<]*)<span class="dim">\((.*?)\)<\/span><\/td><td class="n">(.*?)<\/td><td>BOX<\/td><td class="n">\d+<\/td>(?:<td class="n">(.*?)<\/td>)?/g)]
      .map(m => [strip(m[1]), strip(m[2]), m[3], m[4] || '']);
    const ds = [...d.matchAll(/<td>([^<]*) <font[^>]*>\((.*?)\)<\/font><\/td><td align="right">(.*?)<\/td><td>BOX<\/td>(?:<td align="right"><b>(.*?)<\/b><\/td>)?/g)]
      .map(m => [strip(m[1]), strip(m[2]), m[3], m[4] || '']);
    ok(`${tag}: each box row (boxes, money, the words)`, J(ws) === J(ds), `${J(ws)}\n         vs ${J(ds)}`);
    ok(`${tag}: ...a job with counted nails has box rows here`, c.trade === 'Decking' || ws.length > 0, J(ws));
  } else {
    const wt = [...w.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/td>/g)].map(m => [m[1], strip(m[2])]);
    const dt = [...d.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)].map(m => [m[1], strip(m[2])]);
    ok(`${tag}: each section's TOTAL`, J(wt) === J(dt), `${J(wt)}\n         vs ${J(dt)}`);
    const ws = [...w.matchAll(/<tr class="boxsaid"><td[^>]*>(.*?)<\/td>/g)].map(m => strip(m[1]));
    const ds = [...d.matchAll(/style="font-size:8pt;"><i><font color="[^"]*">(.*?)<\/font><\/i>/g)].map(m => strip(m[1]));
    ok(`${tag}: the sentence under each total, word for word`, J(ws) === J(ds), `${J(ws)}\n         vs ${J(ds)}`);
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

// One job's GRAND TOTAL: the workbook's == the Estimate Summary's == the
// desktop Estimate's sections added up; the rest-of-the-boxes row on both
// sheets, each sheet's total still the sum of its column.
async function grandChecks(job, deskEstimateHtml, tag) {
  const { tk, ms } = await workbook(job);
  const est = R.buildReportHtml(project(job), label, 'estimate', {}, { groupBy: 'ft', notes: false, sheets: false,
    materials: true, subtotals: true, costs: true, totalsOnly: false });
  const estGrand = (dollars(strip((est.match(/GRAND TOTAL: &nbsp;(.*?)<\/td>/) || ['', ''])[1])))[0];
  const deskSum = [...deskEstimateHtml.matchAll(/(?:LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)]
    .reduce((n, m) => n + Number(dollars(strip(m[1]))[0].replace(/[$,]/g, '')), 0);
  const grandRow = tk.filter(Boolean).find(r => r[0] && r[0].v === 'GRAND TOTAL');
  ok(`${tag}Takeoff: GRAND TOTAL == the Estimate Summary's GRAND TOTAL (whole boxes at the box price)`,
    grandRow && money(num(grandRow[8])) === estGrand, `${grandRow && num(grandRow[8])} vs ${estGrand}`);
  ok(`${tag}...== the desktop Estimate's LABOR and MATERIAL totals added up`, estGrand === money(deskSum),
    `${estGrand} vs ${money(deskSum)}`);
  const tkBody = between(tk, 4, tk.indexOf(grandRow));
  ok(`${tag}...and still the sum of the Total cells above it (=SUM of the column)`,
    Math.abs(tkBody.reduce((n, r) => n + num(r[8]), 0) - num(grandRow[8])) < 1e-9);
  const restRow = tkBody.find(r => r[0] && /rest of the whole boxes/.test(r[0].v));
  ok(`${tag}...one row charges the rest of the whole boxes, and says why`,
    !!restRow && /Nails and screws: \d+ boxes/.test((restRow[9] || {}).v || ''), J(restRow));
  // the money the row's Notes name for the whole row: the last sentence's
  // total when two sections each name their other part, else the one other
  // part -- and the cell, rounded as Python rounds it, says the same
  const restNote = restRow ? strip((restRow[9] || {}).v || '') : '';
  const parts = [...restNote.matchAll(/the other (\$[\d,]+\.\d\d) is the part/g)].map(m => m[1]);
  const together = (restNote.match(/This row is the two together, (\$[\d,]+\.\d\d)/) || [])[1];
  const rowSaid = parts.length > 1 ? together : parts[0];
  ok(`${tag}...its money, rounded as Python rounds it, is the money its Notes name for the row`,
    !!restRow && !!rowSaid && money(pyRound(num(restRow[8]), 2)) === rowSaid
    && (parts.length > 1) === !!together,
    `${restRow && num(restRow[8])} vs ${J(parts)} / ${together}`);
  const msTotal = ms.filter(Boolean).find(r => r[0] && r[0].v === 'TOTAL');
  const msBody = between(ms, 1, ms.indexOf(msTotal));
  ok(`${tag}Materials: TOTAL is the sum of the Total cells above it, the rest of the whole boxes among them`,
    !!msTotal && Math.abs(msBody.reduce((n, r) => n + num(r[8]), 0) - num(msTotal[8])) < 1e-9
    && msBody.some(r => r[1] && /rest of the whole boxes/.test(r[1].v)));
  return { tkBody, msBody, restRow, est };
}

const { tkBody, msBody, restRow, est } = await grandChecks(JOB, desk.html.c0, '');
// The row's Notes are the Estimate's own sentence, word for word -- apart from
// the clause on money under LABOR items, which only the Estimate (where the
// LABOR total is beside it) says.
const estSaid = [...est.matchAll(/<tr class="boxsaid"><td[^>]*>(.*?)<\/td>/g)].map(m => strip(m[1]))
  .find(s => /^Nails and screws: /.test(s)) || '';
const estSaidNoLabor = estSaid.replace(/ \([^()]*under LABOR items[^()]*\)/, '');
ok('...the row\'s Notes are the Estimate\'s sentence word for word (older items\' own box lines among it)',
  !!restRow && strip((restRow[9] || {}).v || '') === estSaidNoLabor
  && /buy 2 more boxes of these on their own box lines/.test(estSaidNoLabor)
  && estSaidNoLabor !== estSaid,
  `${J(restRow && restRow[9])}\n         vs ${J(estSaidNoLabor)}`);
const counted = tkBody.filter(r => r[0] && /16d Common nails/.test(r[0].v) && r[6] && r[6].v === 'EA');
ok('Takeoff: a counted line\'s Unit Cost is its price per nail, shown to its places ($0.018, not $0.02)',
  counted.length === 4 && counted.every(r => r[7].fmt === '"$"#,##0.00####'), J(counted.map(r => r[7])));
ok('...and its Notes say the box price', counted.every(r => /priced \$(45|50)\.00 per box of 2,500/.test((r[9] || {}).v || '')),
  J(counted.map(r => r[9])));
const msCounted = msBody.filter(r => r[1] && /16d Common nails/.test(r[1].v) && r[6] && r[6].v === 'EA');
ok('Materials: a counted line\'s Unit Cost to its places, its box price in its Notes',
  msCounted.length === 4 && msCounted.every(r => r[7].fmt === '"$"#,##0.00####'
    && /per box of 2,500/.test((r[9] || {}).v || '')), J(msCounted.map(r => [r[7], r[9]])));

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
const webSaidOf = html => [...html.matchAll(/<tr class="boxsaid"><td[^>]*>(.*?)<\/td>/g)].map(m => strip(m[1]));
ok('...and so are the desktop Estimate\'s own sentences, as the workbook takes them',
  !!restRow && strip((restRow[9] || {}).v || '') === deskRestWords(desk.html.c0, num(restRow[8])),
  `${J(restRow && restRow[9])}\n         vs ${J(deskRestWords(desk.html.c0, num(restRow && restRow[8])))}`);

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
    && strip((pennyRest[9] || {}).v || '') === deskRestWords(deskPenny.html.c0, num(pennyRest[8])),
  `${J(pennyRest && pennyRest[9])}\n         vs ${J(deskRestWords(deskPenny.html.c0, num(pennyRest && pennyRest[8])))}`);
  // the case bites only if the row's money is on the half cent the sum of
  // its shares decides (Python's sum() of them is 113.36500000000001, a
  // running + 113.365 -- $113.36 as Python rounds it)
  ok('one sum: the rest row\'s money is the $113.37 its Notes name, not $113.36',
    !!pennyRest && money(pyRound(num(pennyRest[8]), 2)) === '$113.37'
    && /the other \$113\.37 is the part/.test(strip((pennyRest[9] || {}).v || '')),
    `${pennyRest && num(pennyRest[8])}`);
}

console.log('-- 7. the rest row\'s Notes with a LABOR section: the Estimate\'s sentences, one per section --');
{
  const est = webHtml(CASES[0], true, project(APART_JOB));
  ok('the sentences under the Estimate\'s totals, word for word', J(webSaidOf(est)) === J(deskSaidOf(deskApart.html.c0)),
    `${J(webSaidOf(est))}\n         vs ${J(deskSaidOf(deskApart.html.c0))}`);
  const { restRow: apartRest } = await grandChecks(APART_JOB, deskApart.html.c0, 'with a LABOR section: ');
  const note = strip((apartRest && apartRest[9] || {}).v || '');
  ok('with a LABOR section: the rest row\'s Notes are the desktop Estimate\'s sentence word for word',
    note === deskRestWords(deskApart.html.c0, num(apartRest && apartRest[8])),
    `${J(note)}\n         vs ${J(deskRestWords(deskApart.html.c0, num(apartRest && apartRest[8])))}`);
  ok('...which names each product once (the case: "SDS A" is on both sections\' lines)',
    (note.match(/“SDS A” \(/g) || []).length === 1 && /not a whole number of cents;/.test(note), note);
}

// A counted line costed LABOR: its boxes are the LABOR section's, bought apart
// from the MATERIAL section's (pooled, the two would share a last box).
const { restRow: laborRest } = await grandChecks(LABOR_NAILS_JOB, deskLaborNails.html.c0, 'a counted line costed labor: ');
// both sections charge boxes here: one sentence each, as the Estimate prints them
const laborWords = deskRestWords(deskLaborNails.html.c0, num(laborRest && laborRest[8]));
ok('...its rest row\'s Notes are the desktop Estimate\'s two sentences, LABOR then MATERIAL',
  !!laborRest && strip((laborRest[9] || {}).v || '') === laborWords
  && (laborWords.match(/Nails and screws: /g) || []).length === 2,
  `${J(laborRest && laborRest[9])}\n         vs ${J(laborWords)}`);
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
  const note = strip((splitRest && splitRest[9] || {}).v || '');
  const cellV = num(splitRest && splitRest[8]);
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
  const lineCells = splitBody.filter(r => r[0] && /^\s+N\d /.test(r[0].v)).map(r => num(r[8]));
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

console.log(fails ? `\n${fails} of ${checks} checks FAILED` : `\nAll ${checks} checks pass -- the reports' money == the desktop 3.10 Report Center's`);
process.exit(fails ? 1 : 0);
