// footer-cache.mjs -- the Items list's footer asks the job's nail plan once
// per state of the job (v37, round R3), and its money is the same as when
// it asked every time.
//
// The footer's money (reports.js footMoney) is the Estimate's GRAND TOTAL,
// nails as the whole boxes the JOB buys -- which takes the job's nail plan
// (poolPlanOf: every counted line of the job, read again). The list rebuilds
// on every filter, fold, tap and page turn; v36 asked the plan every time.
// items-panel.js _footPlanNow keeps the one it asked, against the project's
// change count AND the objects the plan read (store, metadata, sheet count):
// an open replaces those while the count may not move ('reset' fires inside
// loadFrom while the store is still empty).
//
// The Items panel's own _updateFoot, money() and _footPlanNow are lifted
// from items-panel.js by text, over a real Project and CountingModel, with
// poolPlanOf counted:
//   1. idle refreshes and a filter: asked once;
//   2. an edit (transact), markDirty, undo, redo, a booking (a sheet set to
//      count from a revision): asked again each time;
//   3. an open: a plan asked at 'reset' (the store still empty) is not the
//      opened job's; the footer after the open is the opened job's;
//   4. at every step the footer -- its words and its money -- is the one a
//      panel that asks every time shows, and footMoney with the plan handed
//      in == footMoney asking it;
//   5. (section 4) footMoney handed a plan that is NOT the job's (another job's, or
//      null: boxes decided over the items alone) says THAT plan's money, and
//      so does a panel keeping one -- the checks above hand it the plan the
//      job would give anyway, which a footMoney ignoring the plan (asking
//      the whole job again on every refresh) would pass.
//   6. (section 5, v37 round R4) a floor or group filter: the footer adds
//      the lines filed there under items it does not list, boxed by the
//      job's plan -- asked no more for a filter, the footer the one a panel
//      asking every time shows, and the money the filtered Estimate's.
//
// The nail lines carry a catalog code (GN16D), so two names of the nail at
// one box price are one nail and pool, as the job's comments below say.
//
// Exit 0 when every check passes; 1 otherwise.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project } from '../js/core/project.js';
import { CountingModel, applyBooking } from '../js/core/counting.js';
import { reportQty } from '../js/core/measure.js';
import { pyFixed } from '../js/core/pyformat.js';
import * as R from '../js/ui/reports.js';
import { unitTotals, moneyShows } from '../js/ui/report-html.js';

const here = path.dirname(fileURLToPath(import.meta.url));
let checks = 0;
let fails = 0;
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 600)}` : ''}`);
  return false;
}
const log = s => console.log(s);

// ── the panel's own code, lifted ─────────────────────────────────────────
const ITEMS = (await readFile(path.join(here, '..', 'js/ui/items-panel.js'), 'utf-8')).replace(/\r\n/g, '\n');
const span = head => {
  const a = ITEMS.indexOf(head);
  const b = ITEMS.indexOf('\n  }\n', a);
  if (a < 0 || b < 0) throw new Error(`items-panel.js: ${head.trim()} moved`);
  return ITEMS.slice(a + 2, b + 4);
};
const m0 = ITEMS.indexOf('\nfunction money(v) {');
const m1 = ITEMS.indexOf('\n}\n', m0);
let asked = 0;
const countedPlanOf = (p, model) => { asked += 1; return R.poolPlanOf(p, model); };
// eslint-disable-next-line no-new-func
const updateFoot = new Function('reportQty', 'unitTotals', 'footMoney', 'pyFixed', 'moneyShows',
  `${ITEMS.slice(m0 + 1, m1 + 2)}\nreturn function ${span('  _updateFoot(pairs, wholeJob = false) {')};`)(
  reportQty, unitTotals, R.footMoney, pyFixed, moneyShows);
// eslint-disable-next-line no-new-func
const footPlanNow = new Function('poolPlanOf', `return function ${span('  _footPlanNow() {')};`)(countedPlanOf);
// (v37 R6b) _footProject, lifted the same way: outside a work area, the
// project itself -- the panels here are in none
const FOOT_AREA = { _workAreaScope: () => '', _waInfo: new Map(),
  // eslint-disable-next-line no-new-func
  _footProject: new Function('workAreaReport', `return function ${ITEMS.slice(ITEMS.indexOf('  _footProject() {') + 2,
    ITEMS.indexOf('\n  }\n', ITEMS.indexOf('  _footProject() {')) + 4)};`)(R.workAreaReport) };
const exLine = ITEMS.split('\n').find(l => l.startsWith('const EXCLUDED = new Set(['));
// eslint-disable-next-line no-new-func
const EXCLUDED = new Function(`return ${exLine.slice(exLine.indexOf('new Set'), exLine.lastIndexOf(';'))};`)();
ok('the footer hands footMoney the plan it keeps (items-panel.js)',
  ITEMS.includes('    const cost = footMoney(this._footProject(), items, { model: this._model, plan: this._footPlanNow(),\n')
  && ITEMS.includes("import { footMoney, poolPlanOf, filterPasses, workAreaReport } from './reports.js';\n"));

/** A panel as the Items panel is, over `project`: refresh() makes the
 *  rebuild's model and totals what it lists (every item; no filter takes
 *  any out here). `cached` false: a panel that asks the plan every time
 *  (v36), for the money to be compared with. */
function panel(project, cached = true) {
  return {
    project, footEl: { textContent: '', title: '' }, _tl: null, costFilter: 'all', floorFilter: null,
    groupFilter: null, _counts: new Map(), _counted: (pg, m) => m, _filtering() { return this.costFilter !== 'all'; },
    _footPlanNow: cached ? footPlanNow : () => undefined,
    ...FOOT_AREA,
    refresh() {
      const p = this.project;
      this._model = new CountingModel({ metadata: p.metadata, measurements: p.measurements, pageCount: p.pageCount });
      const pairs = [];
      for (const key of Object.keys(p.measurements)) {
        for (const m of p.measurements[key]) {
          if (EXCLUDED.has(m.type) || m.group_child) continue;
          pairs.push([Number(key), m]);
        }
      }
      this._counts = new Map(pairs.map(([pg, m]) => [m, this._model.itemCountsTowards(pg, m)]));
      updateFoot.call(this, pairs, false);
      this.pairs = pairs;
    },
  };
}

// ── the job (made up): one nail under two names at one box price -- the
// plan pools them (1,000 + 1,000 + 400 nails: one box of 2,500, not two) --
// and an item traced on a revision of S1 that counts once S1 is booked to it.
// The whole job's money turns on the plan: pooled, one box ($45) + the
// joists' $20 = $65; boxed apart (a plan that has not seen the lines, as the
// empty store's asked at 'reset'), $90 + $20 = $110 -- so a footer keeping
// a plan that is not the job's says other money than a panel asking it.
const nails = (name, qty, boxPrice, more = {}) => ({ name, catalog_code: 'GN16D', qty, qty_mode: 'total', unit: 'EA',
  box_of: 2500, cost_type: 'material', framing_gen: true, unit_cost: boxPrice / 2500, ...more });
const item = (name, mats, more = {}) => ({ type: 'area', name, label: name, floor_level: 'Level 1',
  category: 'Framing', cost_type: 'material', value: 768, ppf: 10, visible: true, unit_cost: 0,
  points: [[0, 0], [320, 0], [320, 240], [0, 240]], associated_items: mats, ...more });
const JOB = {
  0: [item('Wall A', [nails('16d gun nail', 1000, 45)]),
    item('Wall B', [nails('Yard 16d', 1000, 45)]),
    item('Wall C (REV 1)', [nails('16d sinker', 3000, 60)], { rev_id: 'r2', rev_page: 0 })],
  1: [item('Deck', [nails('16d gun nail', 400, 45), { name: 'Joist', qty: 10, qty_mode: 'total', unit: 'LF',
    unit_cost: 2, cost_type: 'material' }])],
};
const META = {
  project_name: 'Footer job', page_labels: ['S1', 'S2'], dpi: 150,
  revisions: [{ id: 'r2', date: '03/01/2026', description: '', page_labels: ['S1', 'S2'],
    match: { 0: 0, 1: 1 }, extra: {} }],
};
const open = p => p.loadFrom({ metadata: structuredClone(META), measurements: structuredClone(JOB),
  annotations: {}, pageCount: 2, revisionCounts: [2] });

const P = new Project();
open(P);
const A = panel(P);
const B = panel(P, false);
/** Both panels refreshed: the same footer, and its money == footMoney
 *  asking the plan and footMoney handed it. */
function same(tag) {
  A.refresh();
  B.refresh();
  ok(`${tag}: the footer reads as a panel that asks every time`, A.footEl.textContent === B.footEl.textContent
    && A.footEl.title === B.footEl.title, `"${A.footEl.textContent}" vs "${B.footEl.textContent}"`);
  const items = A.pairs.filter(([, m]) => A._counts.get(m) !== false).map(([, m]) => m);
  const model = new CountingModel({ metadata: P.metadata, measurements: P.measurements, pageCount: P.pageCount });
  const want = R.footMoney(P, items, { model });
  const was = asked;
  const kept = A._footPlanNow();
  asked = was;
  ok(`${tag}: footMoney with the kept plan == footMoney asking it`,
    R.footMoney(P, items, { model, plan: kept }) === want, `${R.footMoney(P, items, { model, plan: kept })} vs ${want}`);
  return want;
}

// ── 1. idle ──────────────────────────────────────────────────────────────
log('-- 1. idle refreshes and a filter: the plan asked once --');
asked = 0;
const firstMoney = same('opened');
ok('the job\'s money pools the two names of one nail: one box ($45) + the deck\'s joists ($20) = $65',
  firstMoney === 65 && A.footEl.textContent.includes('$65'), `${firstMoney} / ${A.footEl.textContent}`);
const counted = A.pairs.filter(([, m]) => A._counts.get(m) !== false).map(([, m]) => m);
const apart = R.footMoney(P, counted, { plan: R.poolPlanOf(new Project()) });
ok('...and boxed apart (the plan of a job with no takeoff) it is $110: the job tells plans apart',
  apart === 110, apart);
for (let i = 0; i < 5; i++) A.refresh();
A.costFilter = 'material';
A.refresh();
A.costFilter = 'all';
A.refresh();
ok('seven idle refreshes (a filter on and off among them): the plan asked once', asked === 1, `${asked} times`);
log(`   asked ${asked} time(s) over 8 refreshes`);

// ── 2. every change asks again ───────────────────────────────────────────
log('\n-- 2. an edit, markDirty, undo, redo, a booking: asked again each time --');
const step = (tag, fn) => {
  const before = asked;
  const moneyBefore = A.footEl.textContent;
  fn();
  const m = same(tag);
  ok(`${tag}: the plan asked again (once)`, asked === before + 1, `${asked - before} times`);
  A.refresh();
  ok(`${tag}: ...and not again on the next idle refresh`, asked === before + 1, `${asked - before} times`);
  return [moneyBefore, A.footEl.textContent, m];
};
const [e0, e1] = step('an edit: Wall B\'s nails priced $60 a box', () => {
  P.transact('Edit', () => { P.measurements[0][1].associated_items[0].unit_cost = 60 / 2500; });
});
ok('...the edit moved the footer (the two names no longer share a box)', e0 !== e1, `${e0} / ${e1}`);
step('markDirty alone', () => P.markDirty());
const [u0, u1] = step('undo', () => P.undo());
ok('...undo put the money back', u1 === e0 && u0 !== u1, `${u0} / ${u1} (want ${e0})`);
step('redo', () => P.redo());
P.undo();
same('undo again');
const [b0, b1] = step('a booking: S1 counts from REV 1', () => {
  const model = new CountingModel({ metadata: P.metadata, measurements: P.measurements, pageCount: P.pageCount });
  const ch = model.workingVersionChange(0, 'r2');
  applyBooking(P.metadata, ch);
  P.markDirty();
});
ok('...the booking moved the footer (Wall C counts, Walls A and B do not)', b0 !== b1, `${b0} / ${b1}`);
step('the booking taken back', () => {
  const model = new CountingModel({ metadata: P.metadata, measurements: P.measurements, pageCount: P.pageCount });
  applyBooking(P.metadata, model.workingVersionChange(0, ''));
  P.markDirty();
});

// ── 3. an open ───────────────────────────────────────────────────────────
log('\n-- 3. an open: the plan asked at \'reset\' is not the opened job\'s --');
const Q = new Project();
const C = panel(Q);
let atReset = null;
Q.addEventListener('reset', () => {
  // whatever reads the plan while the store is still empty (the panel's
  // refresh on 'reset' lists nothing and asks nothing; this asks anyway)
  C._model = new CountingModel({ metadata: Q.metadata, measurements: Q.measurements, pageCount: Q.pageCount });
  atReset = C._footPlanNow();
  C.refresh();
});
const ccBefore = Q.changeCount;
open(Q);
ok('loadFrom moved the change count only at its reset (before the store came in)',
  Q.changeCount === ccBefore + 1, `${ccBefore} -> ${Q.changeCount}`);
ok('a plan was asked at reset, of the empty store', atReset instanceof Map && atReset.size === 0,
  atReset && atReset.size);
const before = asked;
C.refresh();
ok('after the open the plan is asked again (the store it read is gone)', asked === before + 1, `${asked - before}`);
const D = panel(Q, false);
D.refresh();
ok('...and the footer after the open is the opened job\'s ($65, not the empty store\'s plan\'s $110)',
  C.footEl.textContent === D.footEl.textContent && C.footEl.textContent.includes('$65'), `"${C.footEl.textContent}" vs "${D.footEl.textContent}"`);
ok('...which is the first job\'s too (the same file)', C.footEl.textContent === (() => {
  const E = panel((() => { const x = new Project(); open(x); return x; })(), false);
  E.refresh();
  return E.footEl.textContent;
})());

// ── 4. footMoney's money is the plan's it is handed ──────────────────────
// The checks above hand footMoney the plan the job would give anyway, so a
// footMoney that ignored opts.plan and asked poolPlanOf itself (the footer
// back to reading the whole job on every refresh) would pass them all. Here
// it is handed plans that are NOT the job's, and its money must follow them.
log('\n-- 4. footMoney uses the plan it is handed, and null is a plan --');
// a job where "Yard 16d" is priced two ways ($45 on Wall B, $50 on Wall D):
// its plan keeps "Yard 16d" in boxes of its own, so Walls A and B buy two
// boxes ($90); boxes decided over Walls A and B alone (plan null) pool the
// two names of one nail at one price into one box ($45)
const MIXED = {
  0: [item('Wall A', [nails('16d gun nail', 1000, 45)]), item('Wall B', [nails('Yard 16d', 1000, 45)])],
  1: [item('Wall D', [nails('Yard 16d', 1000, 50)])],
};
const M = new Project();
M.loadFrom({ metadata: { project_name: 'Mixed job', page_labels: ['S1', 'S2'], dpi: 150 },
  measurements: structuredClone(MIXED), annotations: {}, pageCount: 2 });
const ab = M.measurements[0].slice();
const own = R.footMoney(M, ab);
const handedJobs = R.footMoney(M, ab, { plan: R.poolPlanOf(M) });
const handedNull = R.footMoney(M, ab, { plan: null });
ok('the job\'s own plan: "Yard 16d" boxed alone -- two boxes, $90', own === 90, own);
ok('...handed the same plan: $90', handedJobs === 90, handedJobs);
ok('handed null: boxes decided over Walls A and B alone -- one box, $45 (null is a plan, not "ask the job")',
  handedNull === 45, handedNull);
// the first job's Walls A and B pool (one box, $45); handed the plan of a
// job with no takeoff, every line is one that plan has not seen: kept alone
const AB = P.measurements[0].slice(0, 2);
const emptyJob = new Project();
const emptyPlan = R.poolPlanOf(emptyJob);
ok('the first job\'s plan pools Walls A and B: one box, $45', R.footMoney(P, AB) === 45, R.footMoney(P, AB));
ok('handed the plan of a job with no takeoff: every line unseen, kept alone -- $90',
  emptyPlan instanceof Map && R.footMoney(P, AB, { plan: emptyPlan }) === 90,
  R.footMoney(P, AB, { plan: emptyPlan }));
// ...and the panel's footer says the money of the plan the panel keeps
// (a job of Walls A and B alone: its own plan pools them, $45; the plan of
// a job with no takeoff keeps them apart, $90)
const W = new Project();
W.loadFrom({ metadata: { project_name: 'Two walls', page_labels: ['S1'], dpi: 150 },
  measurements: { 0: structuredClone(JOB[0].slice(0, 2)) }, annotations: {}, pageCount: 1 });
const F = panel(W);
F._footPlanNow = () => emptyPlan;
F.refresh();
const G = panel(W, false);
G.refresh();
ok('a panel keeping another plan: its footer says that plan\'s money ($90), not the job\'s ($45)',
  F.footEl.textContent.includes('$90') && G.footEl.textContent.includes('$45'),
  `"${F.footEl.textContent}" vs "${G.footEl.textContent}"`);

// ── 5. the list's filters are not part of the plan (v37, round R4) ──────
// Under a floor or group filter the footer adds the lines filed there under
// items it does not list (the Estimate filtered the same way, the
// estimator's decision of 2026-12-07) -- boxed by the JOB's plan, as every
// report boxes them, whatever the list shows. So a filter on or off asks
// the plan no more than an idle refresh does, and the footer under it is
// the one a panel asking every time shows. The job: Wall X on Level 1 files
// its nails on Level 2, where Wall Y is -- one nail at one price, pooled by
// the job's plan: 2,000 + 1,000 nails, two boxes ($90) under Level 2, where
// the listed Wall Y alone would buy one ($45).
log('\n-- 5. a floor or group filter: the plan is still the job\'s, asked once --');
const FL = new Project();
FL.loadFrom({ metadata: { project_name: 'Two floors', page_labels: ['S1'], dpi: 150 },
  measurements: { 0: [item('Wall X', [nails('16d gun nail', 2000, 45, { floor_level: 'Level 2' })]),
    item('Wall Y', [nails('Yard 16d', 1000, 45)], { floor_level: 'Level 2' })] }, annotations: {}, pageCount: 1 });
const FA = panel(FL);
const FB = panel(FL, false);
asked = 0;
const filtered = (fl, gr) => {
  for (const x of [FA, FB]) { x.floorFilter = fl; x.groupFilter = gr; }
  // (the stand-in panel lists what the filters let through, by the
  // harness's own rule: this job's floors and groups are plain words)
  for (const x of [FA, FB]) {
    x.refresh = function refresh() {
      const p = this.project;
      this._model = new CountingModel({ metadata: p.metadata, measurements: p.measurements, pageCount: p.pageCount });
      const pairs = p.measurements[0].map(m => [0, m])
        .filter(([, m]) => (this.floorFilter === null || m.floor_level === this.floorFilter)
          && (this.groupFilter === null || m.category === this.groupFilter));
      this._counts = new Map(pairs.map(([pg, m]) => [m, this._model.itemCountsTowards(pg, m)]));
      updateFoot.call(this, pairs, false);
    };
    x.refresh();
  }
  ok(`floor ${JSON.stringify(fl)} group ${JSON.stringify(gr)}: the footer reads as a panel that asks every time`,
    FA.footEl.textContent === FB.footEl.textContent && FA.footEl.title === FB.footEl.title,
    `"${FA.footEl.textContent}" vs "${FB.footEl.textContent}"`);
  return FA.footEl.textContent;
};
const f0 = filtered(null, null);
const f2 = filtered('Level 2', null);
const f1 = filtered('Level 1', null);
filtered('Level 2', 'Framing');
filtered(null, 'Framing');
filtered(null, null);
ok('six refreshes through floor and group filters: the plan asked once', asked === 1, `${asked} times`);
ok('...whole job $90 (3,000 nails, two boxes); under Level 2: Wall Y and the 2,000 nails Wall X files there, '
  + 'two boxes -- $90, not Wall Y\'s one box ($45); under Level 1: Wall X and all it carries -- $45',
f0.endsWith('$90') && f2.startsWith('1 items') && f2.endsWith('$90') && f1.startsWith('1 items') && f1.endsWith('$45'),
JSON.stringify([f0, f2, f1]));

if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- the Items footer asks the job's nail plan once per state of the job, `
  + 'and its money is the same as asking every time');
