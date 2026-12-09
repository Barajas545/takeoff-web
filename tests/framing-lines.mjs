// A framed item's lines, as the web reads and edits them == the desktop's own
// functions (its floor rounds 1-6).
//
// The desktop remembers what he did to a framed item's lines by IDENTITY:
// framing_suppressed (line keys removed in the Materials manager),
// framing_excluded and framing_line_adds (by what a line is FOR: "use:"
// roles, old "for:" ones migrated), framing_applied (a frozen list, an INT
// mark on each frozen line). And since round 4 a framed item COUNTS its nails
// and screws (box_of), boxed only on the job's totals.
//
// tests/framing-lines-python-truth.py imports framing.py and lifts the
// viewer's report and Materials-manager members by text; this runs
// js/core/framing-lines.js, js/ui/report-html.js and js/ui/assemblies.js on
// the same inputs:
//
//   1. every line the engine makes (every assembly, every choice, counted
//      and boxed nails) + edge cases: key, role, purpose stem, box
//   2. stored roles: migrate, words, lists; stored extras: what they mean
//   3. numbers in words; the job's boxes; '120 EA · 36 LF' with counted
//      nails as a count (subtotal) or as boxes (a job's total)
//   4. the Materials manager: an edit, a removal, OK -- the item after it,
//      and the desktop's own applied_changes / line_adds_of judging the
//      web's result
//   5. a floor of several rooms: the main shape's pieces and notes pinned
//   6. the reports' wiring, by text
//   8. the cost type rule (the decision of 2026-12-05): isLaborCost ==
//      Python's v.strip().lower() == 'labor', the job's boxes read it, and
//      every web reader of cost_type asks it (by text)
//
// Needs the desktop source (PTT_DESKTOP_SRC): it SKIPS without it.
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';
import * as FL from '../js/core/framing-lines.js';
import { unitTotals, rateText } from '../js/ui/report-html.js';
import {
  mergeEdit, noteRemoved, materialsResult, engineWords, framingNotes, priceShown, priceOut,
} from '../js/ui/assemblies.js';
import { readFileSync } from 'node:fs';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

let fails = 0;
let checks = 0;
const shown = new Set();
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return;
  fails += 1;
  if (shown.has(label) && fails > 40) return;
  shown.add(label);
  console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 600)}` : ''}`);
}
const countedBoxOf0 = ai => FL.countedBoxOf(ai);
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(kk => [kk, x[kk]])) : x));

async function python(args, input) {
  const p = execFile('python', ['-B', path.join(here, 'framing-lines-python-truth.py'), ...args],
    { maxBuffer: 1 << 28 });
  if (input !== undefined) { p.stdin.end(input); }
  let out = '';
  let err = '';
  p.stdout.on('data', d => { out += d; });
  p.stderr.on('data', d => { err += d; });
  await new Promise(res => p.on('close', res));
  if (!out.trim()) throw new Error(err || 'no output');
  return JSON.parse(out);
}

const T = await python([DESKTOP_SRC]);
if (T.error) {
  console.log(`    FAIL the desktop's framing-line members could not be lifted and run:\n    ${T.error}`);
  console.log('\n1 check FAILED');
  process.exit(1);
}

console.log('-- 1. every line the engine makes: its key, what it is for, its box --');
let nCounted = 0;
T.lines.forEach((m, i) => {
  const t = T.lineTruth[i];
  const got = { key: FL.lineKey(m), role: FL.lineRole(m), stem: FL.purposeStem(m.purpose),
    norm: FL.normalizeKey(m.framing_key), counted: FL.countedBoxOf(m) > 0, box: FL.countedBoxOf(m) };
  if (t.counted) nCounted += 1;
  for (const k of Object.keys(t)) {
    ok(`line ${k} == framing.py`, got[k] === t[k],
      `${JSON.stringify(m).slice(0, 200)}: web ${JSON.stringify(got[k])}, desktop ${JSON.stringify(t[k])}`);
  }
});
ok('the corpus has the engine\'s counted nail lines', nCounted > 50, nCounted);
ok('...and its roles', T.roles.length > 60, T.roles.length);
console.log(`   ${T.lines.length} lines, ${nCounted} of them counted nails or screws`);

console.log('-- 2. stored roles and extras --');
T.roles.forEach((r, i) => {
  ok('migrate_role == framing.py', FL.migrateRole(r) === T.roleTruth[i].migrated,
    `${r}: ${FL.migrateRole(r)} vs ${T.roleTruth[i].migrated}`);
  ok('role_words == framing.py', FL.roleWords(r) === T.roleTruth[i].words,
    `${r}: ${FL.roleWords(r)} vs ${T.roleTruth[i].words}`);
});
T.lists.forEach((l, i) => ok('roles_of == framing.py', canon(FL.rolesOf(l)) === canon(T.listsTruth[i]),
  `${canon(l)}: ${canon(FL.rolesOf(l))} vs ${canon(T.listsTruth[i])}`));
T.lists.forEach((l, i) => ok('is_plain_role == framing.py (the round-10 mark and a whole-line identity are not roles)',
  canon(l.map(FL.isPlainRole)) === canon(T.plainTruth[i]), `${canon(l)}: ${canon(l.map(FL.isPlainRole))} vs ${canon(T.plainTruth[i])}`));
{
  const marked = { framing_excluded: [FL.EXCLUDED_MARK, 'use:crawl access hatch', `${FL.LINE_OUT_PREFIX}use:crawl access hatch`] };
  const said = framingNotes(marked).join(' ');
  ok('a 3.09 list is said in plain words: no mark, no "line:" spelled out',
    said.includes('crawl access hatch') && !said.includes(FL.EXCLUDED_MARK) && !said.includes(FL.LINE_OUT_PREFIX)
    && /all of that line is left out/.test(said), said);
  const old = framingNotes({ framing_excluded: ['use:crawl access hatch'] }).join(' ');
  ok('...a list saved before 3.09 says the desktop decides on opening', /before 3\.09/.test(old), old);
  const now = framingNotes({ framing_excluded: [FL.EXCLUDED_MARK, 'use:crawl access hatch'] }).join(' ');
  ok('...a 3.09 list of plain roles says nothing more', !/before 3\.09|all of that line/.test(now), now);
}
T.adds.forEach((a, i) => {
  const got = [...FL.lineAddRoles({ framing_line_adds: a })].sort();
  ok('the extras an item holds == framing.line_adds_of', canon(got) === canon(T.addsTruth[i]),
    `${canon(a)}: ${canon(got)} vs ${canon(T.addsTruth[i])}`);
});

console.log('-- 3. numbers, boxes and unit totals --');
T.nums.forEach((x, i) => {
  const t = T.numTruth[i];
  ok('_num_words', FL.numWords(x) === t.num, `${x}: ${FL.numWords(x)} vs ${t.num}`);
  ok('_count_words', FL.countWords(x) === t.count, `${x}: ${FL.countWords(x)} vs ${t.count}`);
  if (t.ceil !== null) ok('ceil_int', FL.ceilInt(x) === t.ceil, `${x}: ${FL.ceilInt(x)} vs ${t.ceil}`);
  ok('extra_words (units)', FL.extraWords({ n: x }) === t.extra_u, `${x}: ${FL.extraWords({ n: x })} vs ${t.extra_u}`);
  ok('extra_words (pct)', FL.extraWords({ n: x, mode: 'pct' }) === t.extra_p);
});
T.pools.forEach((p, i) => {
  ok('pool_boxes == framing.py', canon(FL.poolBoxes(p)) === canon(T.poolTruth[i]),
    `${canon(FL.poolBoxes(p))}\n         vs ${canon(T.poolTruth[i])}`);
  ok('...and the viewer\'s _job_boxes', canon(FL.poolBoxes(p)) === canon(T.jobBoxTruth[i]));
});
T.totSets.forEach((s, i) => {
  const es = s.map(e => ({ name: e.name, unit: e.unit, qty: e.qty, boxOf: e.box_of }));
  ok('a subtotal == _unit_totals (counted nails said as a count)', unitTotals(es) === T.totalsTruth[i].open,
    `${unitTotals(es)}\n         vs ${T.totalsTruth[i].open}`);
  ok('a job\'s total == _unit_totals(boxed=True)', unitTotals(es, true) === T.totalsTruth[i].boxed,
    `${unitTotals(es, true)}\n         vs ${T.totalsTruth[i].boxed}`);
});
ok('an old job\'s totals read as before: no "counted", no BOX added',
  unitTotals([{ unit: 'EA', qty: 3 }, { unit: 'LF', qty: 10 }], true) === '10 LF   ·   3 EA');

console.log('-- 3c. the price of one box (desktop 3.09): the desktop\'s own helpers --');
for (const c of T.boxPriceCases) {
  ok('_counted_box_price == countedBoxPrice', FL.countedBoxPrice(c.ai) === c.bp,
    `${canon(c.ai)}: web ${FL.countedBoxPrice(c.ai)}, desktop ${c.bp}`);
}
T.words.forEach(([a, b], i) => ok('_box_price_words == boxPriceWords', FL.boxPriceWords(a, b) === T.wordsTruth[i],
  `${a}, ${b}: ${FL.boxPriceWords(a, b)} vs ${T.wordsTruth[i]}`));
{
  const cat = JSON.parse(readFileSync(new URL('../data/materials_catalog.json', import.meta.url), 'utf-8')).items;
  [...cat, ...T.catEdge].forEach((r, i) => ok('_catalog_box_size == catalogBoxSize (every catalog row + edges)',
    FL.catalogBoxSize(r) === T.catTruth[i], `${canon(r)}: ${FL.catalogBoxSize(r)} vs ${T.catTruth[i]}`));
  ok('the shelf of box sizes == framing.BOX', canon(FL.SHELF_BOX) === canon(T.shelf),
    `${canon(FL.SHELF_BOX)} vs ${canon(T.shelf)}`);
}
T.moneyCases.forEach((c, i) => ok('_job_box_money == jobBoxMoney (pooled by name and box size; mixed '
  + 'prices averaged by count; unpriced lines at the others\' price)',
canon(FL.jobBoxMoney(c)) === canon(T.moneyTruth[i]), `${canon(FL.jobBoxMoney(c))}\n         vs ${canon(T.moneyTruth[i])}`));
for (const t of T.saidTruth) {
  const kw = t.kw;
  const got = FL.jobBoxSaid(FL.jobBoxMoney(T.moneyCases[t.case]), kw.away ?? 0, kw.away_name ?? '', kw.older ?? null);
  ok('_job_box_said == jobBoxSaid', got === t.said, `${got}\n         vs ${t.said}`);
}

console.log(`-- 3d. the line form's price box (desktop _unit_cost_out; the box: ${T.spinKind === 'qt'
  ? 'a real QDoubleSpinBox, the price typed into it by real keys' : "Qt's rules by hand, no PyQt5 here"}) --`);
for (const c of T.formCases) {
  // the box as it opens, then what OK keeps (untouched: the box as shown)
  const shown = priceShown(c.ex);
  if (countedBoxOf0(c.ex)) {
    ok("a counted line's price box shows the price of one box, as the desktop's", Number(shown) === c.shown,
      `${canon(c.ex)}: ${shown} vs ${c.shown}`);
  }
  const out = priceOut(c.ex, c.typed === null ? shown : c.typed, c.unit);
  ok("...and OK keeps what the desktop's _unit_cost_out keeps (box / box size; untouched: the stored price exactly)",
    out === c.out, `${canon(c)}: web ${out}`);
}

console.log('-- 3b. the Quantity Summary and the Material List of a job with counted nails --');
const strip = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const PARENTS = new Set(['Floor 1', 'Floor 2', 'Old floor']);
function deskRollup(html) {
  const out = [];
  // a cell never runs into the next one: the web's page is one line, and a
  // lazy (.*?) let the header table's first <td> reach a summary row
  for (const m of html.matchAll(/<tr(?: bgcolor="[^"]*")?><td>((?:(?!<\/?t[dr][ >]).)*?)<\/td><td align="right">((?:(?!<\/?t[dr][ >]).)*?)<\/td><td>((?:(?!<\/?t[dr][ >]).)*?)<\/td>(?:<td align="right"><b>((?:(?!<\/?t[dr][ >]).)*?)<\/b><\/td>)?<td align="right">(\d+)<\/td><\/tr>/g)) {
    out.push([strip(m[1]), m[2], strip(m[3]), m[4] === undefined ? null : strip(m[4]), Number(m[5])]);
  }
  return out.filter(r => !PARENTS.has(r[0])).sort((a, b) => (a[0] + a[2] < b[0] + b[2] ? -1 : 1));
}
// v37: the web prints the desktop's own markup (report-html.js), so the
// desktop's reader reads the web's page too.
const webRollup = html => deskRollup(html);
function deskBand(html) {
  const at = html.indexOf('Nails and screws - whole job');
  if (at < 0) return { band: null, rows: (html.match(/font-size:11pt;color:[^;]*;font-weight:bold;">/g) || []).length };
  const tail = html.slice(at);
  const band = [...tail.matchAll(/font-weight:bold;">([^<]*)<\/span><\/td><td[^>]*><span[^>]*>&nbsp;([^<]*)<\/span><\/td><td[^>]*><span style="font-size:10pt;font-weight:bold;">([^<]*)<\/span><\/td><td[^>]*><span[^>]*>&nbsp;([^<]*)<\/span>/g)]
    .map(m => [strip(m[1]), strip(m[2]), strip(m[3]), strip(m[4])]);
  const rows = (html.slice(0, at).match(/font-size:11pt;color:[^;]*;font-weight:bold;">/g) || []).length;
  return { band, rows };
}
// v37: the web prints the desktop's own markup (report-html.js), so the
// desktop's reader reads the web's page too.
const webBand = html => deskBand(html);
const R = await import('../js/ui/reports.js');
const { Project } = await import('../js/core/project.js');
T.jobs.forEach((job, i) => {
  const items = job.map(([name, floor, it, ct], k) => ({
    ...structuredClone(it), type: 'area', name, label: name, floor_level: floor, category: `Framing ${floor}`,
    cost_type: ct || 'material', value: 768, ppf: 10, visible: true, sort_order: k + 1,
    points: [[0, 0], [320, 0], [320, 240], [0, 240]],
  }));
  const p = new Project();
  p.loadFrom({ metadata: { project_name: 'Job', page_labels: ['X1.0'], dpi: 150 },
    measurements: { 0: items }, annotations: {}, pageCount: 1 });
  for (const costs of ['yes', '']) {
    const opts = { groupBy: 'ft', notes: false, sheets: false, materials: true, subtotals: true,
      costs: !!costs, totalsOnly: false };
    const t = T.reportTruth[i][costs];
    const wr = webRollup(R.buildReportHtml(p, () => 'X1.0', 'rollup', {}, opts));
    const dr = deskRollup(t.rollup);
    ok(`job ${i}${costs ? ' (costs)' : ''}: the Quantity Summary's material lines == the desktop's `
      + '(counted nails as the job\'s boxes, beside an old item\'s, the count said)',
    canon(wr) === canon(dr), `${canon(wr.filter(r => !dr.some(x => canon(x) === canon(r))))}\n         vs ${canon(dr.filter(r => !wr.some(x => canon(x) === canon(r))))}`);
    const wb = webBand(R.buildReportHtml(p, () => 'X1.0', 'matlist', {}, opts));
    const db = deskBand(t.matlist);
    ok(`job ${i}: the Material List's last band "Nails and screws - whole job" == the desktop's`,
      canon(wb.band) === canon(db.band), `${canon(wb.band)}\n         vs ${canon(db.band)}`);
    ok(`job ${i}: ...and the rooms above it list the same number of lines (counted ones not among them)`,
      wb.rows === db.rows, `${wb.rows} vs ${db.rows}`);
    // desktop 3.09: the Estimate / Material Takeoff / Labor Estimate's
    // section totals charge the WHOLE boxes at the box price, the subtotals
    // keep the items' shares, the Rate cell says the box price, and one
    // sentence under the total says why
    for (const key of ['estimate', 'mto', 'labor']) {
      const w = R.buildReportHtml(p, () => 'X1.0', key, {}, opts);
      const d = t[key];
      const wt = [...w.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/td>/g)].map(m => [m[1], strip(m[2])]);
      const dt = [...d.matchAll(/(LABOR|MATERIAL) TOTAL: &nbsp;(.*?)<\/font>/g)].map(m => [m[1], strip(m[2])]);
      ok(`job ${i}${costs ? ' (costs)' : ''} ${key}: each section's TOTAL == the desktop's _grouped_html`
        + ' (whole boxes at the box price)', canon(wt) === canon(dt), `${canon(wt)}\n         vs ${canon(dt)}`);
      const said = html => [...html.matchAll(/style="font-size:8pt;"><i><font color="[^"]*">(.*?)<\/font><\/i>/g)].map(m => strip(m[1]));
      const ws = said(w);
      const ds = said(d);
      ok(`job ${i}${costs ? ' (costs)' : ''} ${key}: the sentence under each total == the desktop's`,
        canon(ws) === canon(ds), `${canon(ws)}\n         vs ${canon(ds)}`);
      const sub = (html, re) => [...html.matchAll(re)].map(m => strip(m[1])).sort();
      const wsub = sub(w, /<i>Subtotal [^<]*?: &nbsp;(.*?)<\/i>/g)
        .concat(sub(w, /<b><font color="[^"]*">Total [^<]*?: &nbsp;(.*?)<\/font>/g)).sort();
      const dsub = sub(d, /<i>Subtotal [^<]*?: &nbsp;(.*?)<\/i>/g)
        .concat(sub(d, /<b><font color="[^"]*">Total [^<]*?: &nbsp;(.*?)<\/font>/g)).sort();
      // (not the Labor Estimate: its labor lines keep one trade on every
      // floor, and the desktop's trade subtotal then runs on across floors)
      if (key !== 'labor') ok(`job ${i}${costs ? ' (costs)' : ''} ${key}: the subtotals == the desktop's (the items' shares, the count said)`,
        canon(wsub) === canon(dsub), `${canon(wsub)}\n         vs ${canon(dsub)}`);
      // the web's own GRAND TOTAL, on the Estimate Summary alone (the
      // estimator's decision of 2026-12-07; the desktop prints none): the
      // sections' boxes and money added up, each box charged once
      if (key === 'estimate') {
        const gt = strip((w.match(/GRAND TOTAL: &nbsp;(.*?)<\/font>/) || ['', ''])[1]);
        const part = (txt, re) => { const m = txt.match(re); return m ? Number(m[1].replace(/,/g, '')) : 0; };
        const sumOf = re => wt.reduce((n, x) => n + part(x[1], re), 0);
        ok(`job ${i}${costs ? ' (costs)' : ''} ${key}: the GRAND TOTAL's boxes and money == its sections' added up`,
          !!gt && Math.abs(part(gt, /([\d,]+) BOX/) - sumOf(/([\d,]+) BOX/)) < 1e-9
          && Math.abs(part(gt, /\$([\d,.]+)/) - sumOf(/\$([\d,.]+)/)) < 0.0051, `${gt} vs ${canon(wt)}`);
      } else {
        ok(`job ${i}${costs ? ' (costs)' : ''} ${key}: no GRAND TOTAL (the Estimate Summary's alone)`, !/GRAND TOTAL/.test(w));
      }
      const rates = html => (html.match(/\$[\d,.]+ per box of [\d,.]+/g) || []).sort();
      ok(`job ${i}${costs ? ' (costs)' : ''} ${key}: a counted line's Rate cell is the price of one box, as the desktop's`,
        canon(rates(w)) === canon(rates(d)), `${canon(rates(w))}\n         vs ${canon(rates(d))}`);
    }
    // a list of one floor boxes only that floor's nails, and says so
    const wl = R.buildReportHtml(p, () => 'X1.0', 'matlist', { floor: 'Level 1' }, opts);
    const dl = t.matlistL1;
    const head = html => (html.match(/Nails and screws - [^<]*/) || [null])[0];
    ok(`job ${i}: the Material List of one floor names its nail band as the desktop's (not the whole job)`,
      head(wl) === head(dl), `${head(wl)} vs ${head(dl)}`);
    const wlb = webBand(wl.replace(/Nails and screws - [^<]*/, 'Nails and screws - whole job'));
    const dlb = deskBand(dl.replace(/Nails and screws - [^<]*/, 'Nails and screws - whole job'));
    ok(`job ${i}: ...and its boxes are that floor's`, canon(wlb.band) === canon(dlb.band),
      `${canon(wlb.band)}\n         vs ${canon(dlb.band)}`);
  }
  {
    // the CSV / All Items rows: a counted line's price per nail to 6 places,
    // its total its share, and the words (desktop _collect_items)
    const wrows = R.collectRows(p, () => 'X1.0', {});
    const pick = r => [r.ItemName, r.ItemType, r.ItemDescription, r.ItemCount, r.ItemUnitCost, r.ItemTotalCost];
    const wm = wrows.map(pick);
    const dm = T.reportTruth[i].csv.map(pick);
    ok(`job ${i}: the CSV rows (name, type, description, count, unit cost, total) == the desktop's _collect_items`,
      canon(wm) === canon(dm), `${canon(wm.filter((r, k) => canon(r) !== canon(dm[k])).slice(0, 3))}`
      + `\n         vs ${canon(dm.filter((r, k) => canon(r) !== canon(wm[k])).slice(0, 3))}`);
  }
  const est = R.buildReportHtml(p, () => 'X1.0', 'mto', {}, { groupBy: 'ft', notes: false, sheets: false,
    materials: true, subtotals: true, costs: false, totalsOnly: false });
  const sect = (est.match(/MATERIAL TOTAL: &nbsp;([^<]*)</) || [])[1] || '';
  const counted = items.flatMap(it => it.associated_items).filter(a => FL.countedBoxOf(a));
  if (counted.length) {
    ok(`job ${i}: the Material Takeoff's MATERIAL TOTAL buys the boxes, its subtotals count`,
      /BOX/.test(sect) && !/counted/.test(sect) && /nails &amp;amp; screws counted|nails &amp; screws counted/.test(est),
      sect);
  } else {
    ok(`job ${i}: an old job's Material Takeoff says nothing of counting`, !/counted|whole job/.test(est));
  }
  const csv = R.buildCsv(R.collectRows(p, () => 'X1.0', {}));
  ok(`job ${i}: the CSV keeps every line's own count, no boxes`,
    counted.every(a => csv.includes(String(a.qty))) && !/whole job/.test(csv));
});

{
  // desktop 3.10: the jobs with the 16d under his yard's name -- the
  // comparisons above can see the pooling only if these words are there
  const all = T.jobs.slice(7).map(job => {
    const items = job.map(([name, floor, it, ct], k) => ({
      ...structuredClone(it), type: 'area', name, label: name, floor_level: floor, category: `Framing ${floor}`,
      cost_type: ct || 'material', value: 768, ppf: 10, visible: true, sort_order: k + 1,
      points: [[0, 0], [320, 0], [320, 240], [0, 240]],
    }));
    const p = new Project();
    p.loadFrom({ metadata: { project_name: 'Job', page_labels: ['X1.0'], dpi: 150 },
      measurements: { 0: items }, annotations: {}, pageCount: 1 });
    const opts = { groupBy: 'ft', notes: false, sheets: false, materials: true, subtotals: true,
      costs: true, totalsOnly: false };
    return ['rollup', 'matlist', 'estimate', 'mto'].map(k => strip(R.buildReportHtml(p, () => 'X1.0', k, {}, opts)))
      .join(' ');
  });
  const has = (i, re) => ok(`3.10 job ${i + 7}: the reports say ${re}`, re.test(all[i]), all[i].slice(0, 300));
  has(0, /one nail under 2 names at one box price, boxed together/);
  has(1, /the same nail, priced differently|are one nail priced differently/);
  has(2, /is labor and .* is material|is material and .* is labor/);
  has(3, /BOX bought by older items/);
  has(4, /carry more than one box price \(\$12\.00 and \$45\.00\)/);
}

console.log('-- 4. the Materials manager: edit, remove, OK --');
const webItems = [];
T.scen.forEach((sc, i) => {
  const t = T.scenTruth[i];
  const item = structuredClone(sc.item);
  let lines = (item.associated_items || []).map(l => ({ ...l }));
  const suppressed = Array.isArray(item.framing_suppressed) ? [...item.framing_suppressed] : [];
  for (const op of t.ops) {
    if (op[0] === 'edit') lines[op[1]] = mergeEdit(lines[op[1]], op[3]);
    else noteRemoved(suppressed, lines.splice(op[1], 1)[0]);
  }
  const res = materialsResult(item, lines, suppressed);
  // what Project.setMaterials writes
  item.associated_items = res.associated_items;
  for (const k of ['framing_suppressed', 'framing_line_adds']) {
    if (res[k] === undefined) delete item[k]; else item[k] = res[k];
  }
  webItems.push(item);
  ok(`${sc.name}: the lines == the desktop's`, canon(item.associated_items) === canon(t.after.associated_items),
    `${canon(item.associated_items)}\n         vs ${canon(t.after.associated_items)}`);
  ok(`${sc.name}: ...key for key, in its order`,
    JSON.stringify(item.associated_items.map(Object.keys)) === JSON.stringify(t.after.associated_items.map(Object.keys)));
  ok(`${sc.name}: framing_suppressed == the desktop's`,
    canon(item.framing_suppressed ?? null) === canon(t.after.framing_suppressed ?? null),
    `${canon(item.framing_suppressed)} vs ${canon(t.after.framing_suppressed)}`);
  ok(`${sc.name}: the extras left == the desktop's`, canon([...FL.lineAddRoles(item)].sort()) === canon(t.adds));
  ok(`${sc.name}: framing_line_adds kept or taken off as there`, ('framing_line_adds' in item) === t.hasAdds);
});
{
  // desktop 3.10: his count's boxes keep their record until he types over the line
  const want = {
    'a box quantity typed drops the record': false, 'Per chosen drops the record': false,
    'a price typed keeps the record': true, 'a name typed keeps the record': true,
    'OK untouched keeps the record': true, 'the same quantity typed again keeps the record': true,
  };
  let seen = 0;
  T.scen.forEach((sc, i) => {
    const m = /^his count's boxes: (.*)$/.exec(sc.name);
    if (!m) return;
    seen += 1;
    const had = T.scenTruth[i].fromCount.some(r => r !== null);
    ok(`${sc.name}: the desktop ${want[m[1]] ? 'keeps' : 'drops'} it (the scenario tests what it says)`, had === want[m[1]]);
    ok(`${sc.name}: the web ${want[m[1]] ? 'keeps' : 'drops'} it`,
      webItems[i].associated_items.some(ai => 'box_qty_from_count' in ai) === want[m[1]]);
  });
  ok('every count-record scenario was run', seen === Object.keys(want).length, `${seen}`);
}
const judged = await python([DESKTOP_SRC, '--judge'], JSON.stringify(webItems));
judged.forEach((j, i) => {
  const t = T.scenTruth[i];
  ok(`${T.scen[i].name}: the desktop reads the web's extras as its own`, canon(j.adds) === canon(t.adds),
    `${canon(j.adds)} vs ${canon(t.adds)}`);
  ok(`${T.scen[i].name}: the desktop's applied_changes of the web's list == of its own`,
    canon(j.changes) === canon(t.changes), `${canon(j.changes)} vs ${canon(t.changes)}`);
  ok(`${T.scen[i].name}: every frozen mark is still an int`, j.marksInt, canon(j));
});
const withx = T.scen.find(s => s.name.startsWith('a price on the line carrying'));
const xl = withx.item.associated_items.find(l => l.framing_add);
ok('the line carrying an extra says it as the desktop does',
  /^· engine \S+ \+ \S+ extra \(typing a quantity here replaces the extra\)$/.test(engineWords(xl))
  || /^· engine \S+ \+ \S+% \(typing/.test(engineWords(xl)), engineWords(xl));
ok('...an engine line says engine, his own line nothing',
  engineWords({ framing_gen: true }) === '· engine' && engineWords({}) === ''
  && engineWords({ framing_gen: true, qty_override: 3 }) === '· typed over');
const exItem = T.scen.find(s => s.name.startsWith('excluded')).item;
ok('the lines left out on the desktop are named, plainly',
  framingNotes(exItem).some(t => t.includes('Do not include') && t.includes('floor joist')),
  canon(framingNotes(exItem)));
const apItem = T.scen.find(s => s.name.startsWith('an applied')).item;
ok('an applied list says it is applied', framingNotes(apItem).some(t => t.startsWith('Applied on the desktop')));

console.log('-- 5. a floor of several rooms: the main shape\'s pieces stay with it --');
T.pins.forEach((p, i) => {
  const m = structuredClone(p);
  const before = structuredClone(p);
  const did = FL.pinFloorRoomEdits(m, m, () => 'r01234567');
  ok('_pin_floor_room_edits: whether it named anything', did === T.pinTruth[i].did, `${i}`);
  ok('_pin_floor_room_edits: the shape after it', canon(m) === canon(T.pinTruth[i].after),
    `${canon(m)}\n         vs ${canon(T.pinTruth[i].after)}`);
  if (did) {
    ok('...a NEW params object (an undo snapshot never shares the old one)',
      m.framing !== p.framing && m.framing.params !== p.framing.params && canon(p) === canon(before));
  }
});

console.log('-- 6. the wiring, by text --');
const desk = await readFile(DESKTOP_SRC, 'utf-8');
const rep = await readFile(new URL('../js/ui/report-html.js', import.meta.url), 'utf-8');
const reps = await readFile(new URL('../js/ui/reports.js', import.meta.url), 'utf-8');
ok('the desktop boxes the report section total, and only it', /tot_str\(sect, boxed=True, ctv=ctv\)/.test(desk)
  && (desk.match(/tot_str\([^)]*boxed=True/g) || []).length === 1);
ok('the web boxes MATERIAL TOTAL and GRAND TOTAL, never a subtotal',
  (rep.match(/totalString\([^)]*, true[,)]/g) || []).length === 2
  && /totalString\(sect, opts, true, boxOf\(ctv\)\)/.test(rep)
  // (the GRAND TOTAL's money: its sections as printed, added up -- 3.11 review)
  && /totalString\(sorted, opts, true, grandBox, sectionsAddedUp\(sectMoney\)\)/.test(rep)
  && /totalString\(acc2, opts\)/.test(rep) && /totalString\(acc1, opts\)/.test(rep));
ok('every material row carries its box (collectItems)', /boxOf: countedBoxOf\(line\)/.test(reps));
ok('the CSV never boxes: no boxOf in its writer',
  !/boxOf/.test(reps.slice(reps.indexOf('// ── CSV'), reps.indexOf('// ── Excel'))));
// The workbook keeps every line's own count too; it reads a line's box only
// to show its price per nail to its places, and its whole boxes' money is the
// Estimate's (wholeBoxRest, one row of its own -- tests/report-center.mjs).
// (Round R5b wrote the desktop's three sheets: the count is wbLineQty's and
// the Materials sheet's gNumber, the price format moneyCells' perNail --
// tests/workbook-truth.mjs holds every cell to the desktop's.)
{
  const wb = reps.slice(reps.indexOf('// ── Excel'), reps.indexOf('// ── the Report Center'));
  const boxLines = wb.split('\n').filter(l => /boxOf/.test(l));
  // every boxOf is a moneyCells perNail argument, !!(x && x.boxOf && x.boxPrice)
  const perNail = boxLines.map(l => /\.\.\.moneyCells\([^;]*, !!\((?:(\w+) && )?(\w+)\.boxOf && \2\.boxPrice\)\),\s*$/.exec(l));
  ok('the workbook keeps each line\'s count: boxOf only picks the price format, the boxes come from wholeBoxRest',
    wb.length > 0 && boxLines.length === 3 && (wb.match(/boxOf/g) || []).length === 3
    && perNail.every(m => m && (!m[1] || m[1] === m[2]))
    && /function moneyCells\(rate, cost, st, perNail = false\)/.test(wb)
    && /\$\{perNail \? 'money6' : 'money'\}/.test(wb)
    && /const plan = poolPlanOf\(project\);/.test(wb) && /H\.wholeBoxRest\(items, plan\)/.test(wb)
    && /if \(mode === 'total'\) return cell\(gNumber\(total\), st\);/.test(wb)
    && /wbLineQty\(ai, assemblyTotal\(ai, pv\), 'dLine'\)/.test(wb)
    && /cell\(gNumber\(e\.qty\), 'dLine'\)/.test(wb) && /cell\(gNumber\(total\), st\)/.test(wb)
    && !/Math\.ceil/.test(wb), JSON.stringify(boxLines.map(l => l.trim())));
}
const pv = await readFile(new URL('../js/core/project.js', import.meta.url), 'utf-8');
const promote = desk.match(/_PROMOTE_KEYS = \(([\s\S]*?)\)/);
const web = pv.match(/const PROMOTE_KEYS = \[([\s\S]*?)\]/);
const names = s => [...s.matchAll(/["']([a-z_]+)["']/g)].map(x => x[1]);
ok('PROMOTE_KEYS == the desktop\'s _PROMOTE_KEYS, in order',
  promote && web && canon(names(promote[1])) === canon(names(web[1])),
  `${promote && names(promote[1])} vs ${web && names(web[1])}`);

console.log('-- 7. a framed item changed here: what did not follow, said plainly --');
{
  const nouns = desk.match(/_APPLY_NOUN = \{([^}]*)\}/);
  const pairs = nouns ? [...nouns[1].matchAll(/"([a-z]+)": "([A-Za-z]+)"/g)].map(m => [m[1], m[2]]) : [];
  ok('the names an item is called by == the desktop\'s _APPLY_NOUN',
    pairs.length >= 5 && pairs.every(([a, w]) => FL.framedName({ framing: { assembly: a } }) === w
      && FL.framedName({ name: 'Kitchen', framing: { assembly: a } }) === `${w} Kitchen`
      && FL.framedName({ name: `${w.toLowerCase()} 2`, framing: { assembly: a } }) === `${w.toLowerCase()} 2`),
    canon(pairs));
  ok('...and an applied item\'s sentence is the desktop\'s own (_say_applied_once)',
    desk.includes('is applied — its materials were not changed.")')
    && FL.framedChangeWords(apItem) === 'Floor is applied — its materials were not changed.');
  ok('an item the engine never framed says nothing',
    FL.framedChangeWords({ name: 'Slab', associated_items: [{ name: 'x' }] }) === ''
    && FL.framedChangeWords({ framing: { assembly: 'floor' }, associated_items: [{ name: 'mine' }] }) === '');
  const three = structuredClone(T.scen[0].item);
  const shapes = [0, 1, 2].map(k => ({ ...structuredClone(k ? {} : three), type: 'area', name: 'Floor',
    group_id: 'g3', value: 100, points: [[0, 0], [10, 0], [10, 10]], ...(k ? { group_child: true } : {}) }));
  const p = new Project();
  p.loadFrom({ metadata: { page_labels: ['A', 'B'] }, measurements: { 0: [shapes[0]], 1: [shapes[1], shapes[2]] },
    annotations: {}, pageCount: 2 });
  const uid = p.measurements[0][0]._uid;
  const probe = p.framedProbe([uid]);
  p.dropShapes([uid]);
  ok('deleting a framed floor\'s main shape: the desktop works it out again on opening (two rooms left)',
    /not changed here .*works them out again when it opens the job/.test(p.framedSay(probe)), p.framedSay(probe));
  const probe2 = p.framedProbe([p.measurements[1][1]._uid]);
  p.dropShapes([p.measurements[1][1]._uid]);
  // the desktop re-frames on open every master with a group_id, whatever its
  // shape count (_resync_group_totals), and never clears one (since its round
  // 9 it notes the list before, to say when the list changed)
  const resync = (desk.match(/def _resync_group_totals\(self\):[\s\S]*?\n    def /) || [''])[0];
  ok('the desktop re-frames on open every master that has a group_id (_resync_group_totals -> _sync_group)',
    /if m\.get\("group_id"\) and not m\.get\("group_child"\):\s*\n\s*try:\s*\n(?:[^\n]*\n){1,4}?\s*gl\._sync_group\(m\)/.test(resync),
    resync.slice(0, 200));
  const left = p.framedSay(probe2);
  ok('...so one room left, still grouped: the desktop works it out again on opening, no trip to Framing',
    /works them out again when it opens the job/.test(left) && !/open its Framing/.test(left), left);
  const probe3 = p.framedProbe([p.measurements[1][0]._uid]);
  p.dropShapes([p.measurements[1][0]._uid]);
  ok('...the last shape gone: nothing is left to speak of', p.framedSay(probe3) === '');
  const lone = { ...structuredClone(three), type: 'area', name: 'Floor', value: 100,
    points: [[0, 0], [10, 0], [10, 10]] };
  delete lone.group_id; delete lone.group_child;
  const p1 = new Project();
  p1.loadFrom({ metadata: { page_labels: ['A'] }, measurements: { 0: [lone] }, annotations: {}, pageCount: 1 });
  const loneSay = p1.framedSay(p1.framedProbe([p1.measurements[0][0]._uid]));
  ok('a true single shape (never grouped): open its Framing on the desktop',
    /open its Framing on the desktop/.test(loneSay), loneSay);
  const ctl = await readFile(new URL('../js/tools/controller.js', import.meta.url), 'utf-8');
  const mjs = await readFile(new URL('../js/main.js', import.meta.url), 'utf-8');
  const asrc = await readFile(new URL('../js/ui/assemblies.js', import.meta.url), 'utf-8');
  const ipsrc = await readFile(new URL('../js/ui/items-panel.js', import.meta.url), 'utf-8');
  ok('the manager\'s ✎ and double-click MERGE the form over the line; ✕ remembers an engine line; OK writes the decisions',
    (asrc.match(/lines\[i\] = mergeEdit\(lines\[i\], patch\)/g) || []).length === 2
    && /noteRemoved\(suppressed, lines\.splice\(i, 1\)\[0\]\)/.test(asrc)
    && /close\(materialsResult\(item, lines, suppressed\)\)/.test(asrc)
    && !/lines\[i\] = patch;/.test(asrc));
  ok('...main.js opens it on the item\'s MAIN shape and writes it as one undo step (setMaterials -> transact -> markDirty)',
    /const owner = app\.project\.mainShapeOf\(item\);/.test(mjs)
    && /app\.project\.setMaterials\(owner\._uid, done, \{ label: 'Materials' \}\)/.test(mjs)
    && /setMaterials\([^)]*\)[\s\S]{0,400}this\.transact\(label/.test(pv));
  ok('the Items list says an applied list is applied, as the desktop\'s badge does',
    /applied \? ' {2}· {2}applied' : ''/.test(ipsrc) && /isApplied\(m\)/.test(ipsrc));
  ok('the canvas says it after a reshape and a Delete; the item menu\'s Delete too',
    (ctl.match(/framedSay\(/g) || []).length === 2 && /framedProbe\(\[press\.id\]\)/.test(ctl)
    && /framedProbe\(here\)/.test(ctl) && /framedProbe\(\[item\._uid\]\)/.test(mjs));
}

console.log('-- 8. the cost type rule (the decision of 2026-12-05): one predicate, every reader --');
{
  // 'labor' in any capitalization, spaces around it trimmed as Python's
  // str.strip() trims them, is LABOR; anything else is MATERIAL
  const vals = ['labor', 'Labor', 'LABOR', ' labor ', '\tLaBoR\n', '\x1clabor\x1f', '\u00a0labor\u3000',
    '\ufefflabor', 'labour', 'labor x', 'l abor', 'material', 'Material', 'sub', '', '   ', null, 0, 1, true, ['labor']];
  const py = await new Promise((resolve, reject) => {
    const p = execFile('python', ['-B', '-c', [
      'import json, sys',
      'vals = json.loads(sys.stdin.buffer.read().decode("utf-8"))',
      'print(json.dumps([isinstance(v, str) and v.strip().lower() == "labor" for v in vals]))',
    ].join('\n')], { windowsHide: true }, (err, o) => (err ? reject(err) : resolve(JSON.parse(o))));
    p.stdin.end(JSON.stringify(vals));
  });
  const web = vals.map(v => FL.isLaborCost(v));
  ok('isLaborCost == Python\'s v.strip().lower() == "labor" on a string, false on anything else',
    JSON.stringify(web) === JSON.stringify(py), `${JSON.stringify(web)}\n         vs ${JSON.stringify(py)}`);
  ok('...the cases are the cases (\'Labor\' and \' LABOR \' are labor; \'labour\', blank and none are not)',
    py[1] && py[3] && py[5] && !py[7] && !py[8] && !py[14] && !py[16]);
  // the job's boxes keep lines apart by the same rule: 'Labor' is labor,
  // 'sub' and blank are material
  const ent = ct => ['16d', 2500, 1000, 45.0, 18.0, 'n16', ct];
  const ctOf = ct => (FL.jobBoxMoney([ent(ct)], null)[0] || {}).ctype;
  ok('the job\'s boxes read a line\'s cost type by the same rule',
    ctOf('Labor') === 'labor' && ctOf(' LABOR ') === 'labor' && ctOf('sub') === 'material'
    && ctOf('') === 'material' && ctOf(undefined) === 'material',
    JSON.stringify(['Labor', ' LABOR ', 'sub', '', undefined].map(ctOf)));
  const two = FL.jobBoxMoney([ent('Material'), ent('sub')], null);
  ok('...so a \'Material\' line and a \'sub\' line of one nail at one price share their boxes',
    two.length === 1 && two[0].boxes === 1, JSON.stringify(two.map(r => [r.name, r.boxes, r.ctype])));

  // Every web reader of cost_type asks the one predicate (isLaborCost, or
  // costTypeOf / costRadios, which ask it). A line that reads .cost_type
  // any other way is listed here, or it fails: a reader that compares the
  // text itself put 'Labor' under MATERIAL on one screen and LABOR on the
  // next.
  const ALLOWED = [
    // writes, not reads: the form's own value and the last-used one carried on
    /cost_type: patch\.cost_type/,
    /if \(spec\.cost_type !== undefined\) this\._lastCostType = spec\.cost_type;/,
    // the raw text handed to the job's boxes, which read it by the rule (poolCtype)
    /poolCt: 'cost_type' in (?:line|ai) \? (?:line|ai)\.cost_type : 'material'/,
  ];
  const walk = async dir => {
    const { readdir } = await import('node:fs/promises');
    const out = [];
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) out.push(...await walk(p));
      else if (e.name.endsWith('.js')) out.push(p);
    }
    return out;
  };
  const jsDir = fileURLToPath(new URL('../js/', import.meta.url));
  const bad = [];
  let readers = 0;
  for (const f of await walk(jsDir)) {
    const lines = (await readFile(f, 'utf-8')).split('\n');
    lines.forEach((ln, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(ln)) return;
      if (!/[.[]['"]?cost_type\b/.test(ln)) return;
      readers += 1;
      if (/(?:isLaborCost|costTypeOf|costRadios)\([^)]*cost_type/.test(ln)) return;
      if (ALLOWED.some(re => re.test(ln))) return;
      bad.push(`${path.relative(jsDir, f)}:${i + 1}: ${ln.trim()}`);
    });
  }
  ok('every web reader of cost_type asks the one rule (isLaborCost)', bad.length === 0 && readers >= 15,
    `${readers} readers; not by the rule:\n         ${bad.join('\n         ')}`);
  const dsrc = await readFile(new URL('../js/ui/dialogs.js', import.meta.url), 'utf-8');
  ok('...the forms\' Material / Labor choice ticks Labor for \'Labor\' (costRadios reads by the rule)',
    /const ticked = isLaborCost\(current\) \? 'labor' : 'material';/.test(dsrc) && /r\.checked = ticked === v;/.test(dsrc));
}

console.log(fails ? `\n${fails} of ${checks} checks FAILED` : `\nAll ${checks} checks pass -- a framed item's lines read, edit and box as the desktop's own functions`);
process.exit(fails ? 1 : 0);
