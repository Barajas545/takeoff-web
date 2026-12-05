// The job's nail and screw boxes, as the web pools them == the desktop
// 3.10's own functions, over the desktop's own random jobs.
//
// Desktop 3.10 (his answers 2026-12-03): lines of one NAME share their boxes
// as in 3.09; lines of different names only when they are one nail, in one
// box size, at one box price to the cent (or with no price at all), and --
// decided ONCE over the whole job -- one cost type. His promise: against
// 3.09, an old job's boxes and their money never go UP.
//
// tests/nail-pool-python-truth.py imports framing.py, lifts the viewer's
// _job_box_money and its words by text (closure-checked), and lifts the
// desktop test's own random-job generator out of its
// tests/test_framing_nails_310_price_match.py with its own seeds -- the
// same 6,000 jobs (seed 310) and 3,000 jobs over floors and cost types (seed
// 3101) that test proves the promise on. This file runs js/core/
// framing-lines.js over the same lines and compares, field by field:
//
//   A. each job's entries (box size, count, box price, own money, nail),
//      every record (name, names, key, nail, older_key, boxes, money,
//      share, atoms, why, apart...) and every word (_apart_words,
//      _pooled_names_words, _box_price_said, _apart_sentences,
//      _job_box_said) -- and the never-up promise against 3.09's pooling,
//      lifted from the desktop's own 3.09 source: step 1 is 3.09 to the
//      cent, no product, nail or job goes up, many go down, and a control
//      (by nail, whatever the price) is caught raising money;
//   B. the job's plan (pool_plan) and every part a report reads (every
//      line, material, labor, each floor, each floor's material) pooled
//      with it, records and words; never up; a part never shares what the
//      job does not; every line == by cost type; a control (each part
//      deciding alone) is caught disagreeing;
//   C. the desktop test's hand-checked jobs;
//   D. box_price_cents, _box_money_said, nail_identity.
//
// Needs the desktop source (PTT_DESKTOP_SRC) and its git history (3.09):
// SKIPS without the source.
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';
import * as FL from '../js/core/framing-lines.js';
import { pyRound } from '../js/core/pyformat.js';

const here = path.dirname(fileURLToPath(import.meta.url));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

let fails = 0;
let checks = 0;
const shown = new Map();
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  const n = (shown.get(label) || 0) + 1;
  shown.set(label, n);
  if (n <= 2) console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 900)}` : ''}`);
  return false;
}
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map(kk => [kk, x[kk]])) : x));
/** The first place two values differ, for a readable failure. */
function firstDiff(a, b, at = '') {
  if (canon(a) === canon(b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstDiff(a[k], b[k], `${at}.${k}`);
      if (d) return d;
    }
  }
  return `${at}: web ${canon(a)?.slice(0, 300)} vs desktop ${canon(b)?.slice(0, 300)}`;
}

const T = await new Promise((resolve, reject) => {
  const p = execFile('python', ['-B', path.join(here, 'nail-pool-python-truth.py'), DESKTOP_SRC],
    { maxBuffer: 1 << 29, windowsHide: true }, (err, out, errText) => {
      if (err && !out) reject(new Error(errText || String(err)));
      else resolve(JSON.parse(out));
    });
  p.stdin.end();
});
if (T.error) {
  console.log(`    FAIL the desktop's pooling could not be lifted and run:\n    ${T.error}`);
  console.log('\n1 check FAILED');
  process.exit(1);
}

const low = s => String(s || '').split(/\s+/).filter(Boolean).join(' ').toLowerCase();

/** What every reader hands the pool for one counted line (desktop test's entry()). */
function entry(ai) {
  const per = FL.countedBoxOf(ai);
  const q = Number(ai.qty);
  return [String(ai.name || '').trim() || '(material)', per, q, FL.countedBoxPrice(ai),
    q * Number(ai.unit_cost || 0), FL.nailIdentity(ai)];
}

function words(recs, kw) {
  return {
    apart: recs.map(FL.apartWords),
    pooled: recs.map(FL.pooledNamesWords),
    price: recs.map(FL.boxPriceSaid),
    sentences: FL.apartSentences(recs),
    said: kw ? FL.jobBoxSaid(recs, kw.away, kw.away_name, kw.older) : FL.jobBoxSaid(recs),
  };
}

const atomsOf = recs => recs.flatMap(r => r.atoms.map(a => canon([low(a.name), a.per_box, a.boxes,
  pyRound(a.money, 2), a.count]))).sort();
const oldAtoms = old => old.map(([n, per, b, m, c]) => canon([low(n), per, b, pyRound(m, 2), c])).sort();
const sumBoxes = recs => recs.reduce((n, r) => n + r.boxes, 0);
const sumMoney = recs => pyRound(recs.reduce((n, r) => n + r.money, 0), 2);
const oldBoxes = old => old.reduce((n, x) => n + x[2], 0);
const oldMoney = old => pyRound(old.reduce((n, x) => n + x[3], 0), 2);

console.log('-- D. box_price_cents, _box_money_said, nail_identity --');
T.centsIn.forEach((x, i) => ok('box_price_cents == boxPriceCents', FL.boxPriceCents(x) === T.cents[i],
  `${canon(x)}: ${FL.boxPriceCents(x)} vs ${T.cents[i]}`));
T.moneyIn.forEach((x, i) => ok('_box_money_said == boxMoneySaid', FL.boxMoneySaid(x) === T.moneySaid[i],
  `${x}: ${FL.boxMoneySaid(x)} vs ${T.moneySaid[i]}`));
T.nailIn.forEach((x, i) => ok('nail_identity == nailIdentity', FL.nailIdentity(x) === T.nails[i],
  `${canon(x)}: ${FL.nailIdentity(x)} vs ${T.nails[i]}`));

console.log(`-- A. ${T.A.length} random jobs (the desktop test's seed 310): records, words, never up --`);
let downBoxes = 0;
let downMoney = 0;
let controlUp = 0;
let shared = 0;
const worst = [];
T.A.forEach((job, j) => {
  const ents = job.lines.map(entry);
  ok('a job\'s entries == the desktop\'s (box size, count, box price, own money, nail)',
    canon(ents) === canon(job.ents), `job ${j}: ${firstDiff(ents, job.ents)}`);
  const recs = FL.jobBoxMoney(ents);
  ok('_job_box_money == jobBoxMoney, field by field', canon(recs) === canon(job.recs),
    `job ${j}: ${firstDiff(recs, job.recs)}`);
  const w = words(recs, job.kw);
  for (const k of Object.keys(job.words)) {
    ok(`the words (${k}) == the desktop's`, canon(w[k]) === canon(job.words[k]),
      `job ${j}: ${firstDiff(w[k], job.words[k])}`);
  }
  // never up, against 3.09's own pooling (lifted from its source)
  const old = job.old;
  if (canon(atomsOf(recs)) !== canon(oldAtoms(old))) worst.push(['atoms', j]);
  for (const r of recs) {
    if (r.boxes > r.atoms.reduce((n, a) => n + a.boxes, 0)) worst.push(['product boxes', j]);
    if (r.money > pyRound(r.atoms.reduce((n, a) => n + a.money, 0), 2) + 1e-9) worst.push(['product money', j]);
    if (r.atoms.length > 1) {
      shared += 1;
      const one = r.nail && new Set(r.atoms.map(a => a.per_box)).size === 1
        && new Set(r.atoms.map(a => canon(a.prices.map(p => pyRound(p, 2))))).size === 1;
      if (!one) worst.push(['shared unlike lines', j]);
    }
  }
  for (const nl of new Set(ents.map(e => e[5]))) {
    // a name shared by two nails is one 3.09 product: those nails are one
    const tied = new Set([nl]);
    for (let grow = true; grow;) {
      grow = false;
      for (const e of ents) {
        if (!tied.has(e[5]) && ents.some(x => low(x[0]) === low(e[0]) && tied.has(x[5]))) {
          tied.add(e[5]);
          grow = true;
        }
      }
    }
    const lows = new Set(ents.filter(e => tied.has(e[5])).map(e => low(e[0])));
    const ob = old.filter(x => lows.has(low(x[0]))).reduce((n, x) => n + x[2], 0);
    const om = pyRound(old.filter(x => lows.has(low(x[0]))).reduce((n, x) => n + x[3], 0), 2);
    const mine = recs.filter(r => r.atoms.some(a => lows.has(low(a.name))));
    if (sumBoxes(mine) > ob || sumMoney(mine) > om + 1e-9) worst.push(['nail', j, nl]);
  }
  const ob = oldBoxes(old);
  const om = oldMoney(old);
  const nb = sumBoxes(recs);
  const nm = sumMoney(recs);
  if (nb > ob || nm > om + 1e-9) worst.push(['job', j, ob, nb, om, nm]);
  downBoxes += nb < ob;
  downMoney += nm < om - 0.004;
  // CONTROL: pooled by nail whatever the price -- the check must catch it
  const ctl = new Map();
  for (const e of ents) {
    if (e[1] <= 0) continue;
    const k = canon([e[5], e[1]]);
    if (!ctl.has(k)) ctl.set(k, []);
    ctl.get(k).push(e);
  }
  let cm = 0;
  for (const es of ctl.values()) {
    const per = es[0][1];
    const cnt = es.reduce((n, x) => n + x[2], 0);
    const bx = cnt > 0 ? FL.ceilInt(cnt / per) : 0;
    const pr = es.filter(x => x[3] > 0).map(x => x[3]);
    const prs = [];
    for (const p of pr) if (prs.every(y => Math.abs(p - y) > 0.005)) prs.push(p);
    const price = prs.length === 1 ? pr[0] : prs.length
      ? pyRound(es.filter(x => x[3] > 0).reduce((n, x) => n + x[3] * x[2], 0)
        / Math.max(1e-9, es.filter(x => x[3] > 0).reduce((n, x) => n + x[2], 0)), 2) : 0;
    cm += pyRound(bx * price, 2);
  }
  if (pyRound(cm, 2) > om + 1e-9) controlUp += 1;
});
console.log(`   boxes down on ${downBoxes} jobs, money down on ${downMoney}, ${shared} shared products; `
  + `the control (by nail, any price) raised money on ${controlUp}`);
ok('never up against 3.09, and step 1 is 3.09 to the cent (every 3.09 product is one atom)', !worst.length,
  canon(worst.slice(0, 5)));
ok('the comparison can see something: many jobs share boxes and spend less',
  downBoxes > T.A.length / 40 && downMoney > T.A.length / 100, `${downBoxes} ${downMoney}`);
ok('the control is caught: pooling whatever the price raises money', controlUp > 0);

console.log(`-- B. ${T.B.length} random jobs (seed 3101) over floors and cost types: one decision --`);
const merged = recs => recs.filter(r => r.atoms.length > 1)
  .map(r => new Set(r.atoms.map(a => low(a.name))));
const within = (s, sets) => sets.some(w => [...s].every(x => w.has(x)));
let downParts = 0;
let ctlViol = 0;
const viol = [];
T.B.forEach((job, j) => {
  const lines = job.lines.map(([x]) => x);
  const ents = lines.map((x, i) => [...entry(x), job.lines[i][1]]);
  ok('a job\'s entries (with the cost type) == the desktop\'s', canon(ents) === canon(job.ents),
    `job ${j}: ${firstDiff(ents, job.ents)}`);
  const plan = FL.jobPoolPlan(ents);
  const planList = [...plan.entries()].map(([k, r]) => {
    const at = k.lastIndexOf('\x00');
    return [k.slice(0, at), Number(k.slice(at + 1)), r];
  });
  ok('_job_pool_plan == jobPoolPlan (which names may share, decided over the job)',
    canon(planList) === canon(job.plan), `job ${j}: ${firstDiff(planList, job.plan)}`);
  const wholeSets = merged(FL.jobBoxMoney(ents, plan));
  let partsDisagree = false;
  for (const [nm, t] of Object.entries(job.parts)) {
    const part = t.ix.map(i => ents[i]);
    const recs = FL.jobBoxMoney(part, plan);
    ok('a part pooled with the job\'s plan == the desktop\'s, field by field', canon(recs) === canon(t.recs),
      `job ${j} ${nm}: ${firstDiff(recs, t.recs)}`);
    const w = words(recs);
    for (const k of Object.keys(t.words)) {
      ok(`a part's words (${k}) == the desktop's`, canon(w[k]) === canon(t.words[k]),
        `job ${j} ${nm}: ${firstDiff(w[k], t.words[k])}`);
    }
    const alone = FL.jobBoxMoney(part).map(r => [r.atoms.map(a => low(a.name)).sort(), r.boxes]);
    ok('a part deciding alone (no plan) == the desktop\'s', canon(alone) === canon(t.alone),
      `job ${j} ${nm}: ${firstDiff(alone, t.alone)}`);
    if (sumBoxes(recs) > oldBoxes(t.old) || sumMoney(recs) > oldMoney(t.old) + 1e-9) viol.push(['up', j, nm]);
    downParts += sumBoxes(recs) < oldBoxes(t.old);
    for (const s of merged(recs)) if (!within(s, wholeSets)) viol.push(['shared here, not on the job', j, nm]);
    for (const r of recs) {
      if (FL.apartWords(r).includes('priced differently')
        && r.apart.some(o => o.pair === 'price' && canon(o.prices.map(p => pyRound(p, 6)))
          === canon(r.prices.map(p => pyRound(p, 6))))) viol.push(['equal prices called different', j, nm]);
    }
    const aloneSets = merged(FL.jobBoxMoney(part));
    const wholeAlone = merged(FL.jobBoxMoney(ents));
    if (aloneSets.some(s => !within(s, wholeAlone))) partsDisagree = true;
  }
  ctlViol += partsDisagree;
  // every line (Estimate) against by cost type (Quantity Summary): the same shared products
  const sig = recs => recs.filter(r => r.atoms.length > 1)
    .map(r => canon([r.atoms.map(a => low(a.name)).sort(), r.boxes, pyRound(r.money, 2)])).sort();
  const every = FL.jobBoxMoney(ents, plan);
  const byCt = FL.jobBoxMoney(ents.filter(e => e[6] === 'material'), plan)
    .concat(FL.jobBoxMoney(ents.filter(e => e[6] === 'labor'), plan));
  if (canon(sig(every)) !== canon(sig(byCt))) viol.push(['every line vs by cost type', j]);
});
console.log(`   ${viol.length} violations, ${downParts} parts with fewer boxes, the control (each part `
  + `deciding alone) disagrees with the job on ${ctlViol} jobs`);
ok('one decision, never up, on every part: no part shares what the job does not, none goes up',
  !viol.length, canon(viol.slice(0, 5)));
ok('the parts can see something: many share boxes and buy fewer', downParts > 50, downParts);
ok('the control is caught: each part deciding alone disagrees with the job', ctlViol > 0);

console.log('-- C. the desktop test\'s hand-checked jobs --');
T.hand.forEach((h, j) => {
  const ents = h.lines ? h.lines.map(([x, ct]) => [...entry(x), ct]) : h.ents;
  ok('a hand job\'s entries == the desktop\'s', canon(ents) === canon(h.ents), `hand ${j}: ${firstDiff(ents, h.ents)}`);
  const plan = h.lines ? FL.jobPoolPlan(ents) : null;
  const recs = FL.jobBoxMoney(ents, plan);
  ok('a hand job\'s records == the desktop\'s', canon(recs) === canon(h.recs), `hand ${j}: ${firstDiff(recs, h.recs)}`);
  const w = words(recs);
  for (const k of Object.keys(h.words)) {
    ok(`a hand job's words (${k}) == the desktop's`, canon(w[k]) === canon(h.words[k]),
      `hand ${j}: ${firstDiff(w[k], h.words[k])}`);
  }
  if (h.lines) {
    const mats = ents.filter(e => e[6] === 'material');
    ok('a hand job\'s material lines with the job\'s plan == the desktop\'s',
      canon(mats.length ? FL.jobBoxMoney(mats, plan) : []) === canon(h.mat), `hand ${j}`);
    ok('a hand job deciding alone == the desktop\'s', canon(FL.jobBoxMoney(ents)) === canon(h.alone), `hand ${j}`);
  }
});
{
  const [diff, same, mixed, unpriced, labor, twoWays, floors, cents] = T.hand.map(h => {
    const ents = h.lines ? h.lines.map(([x, ct]) => [...entry(x), ct]) : h.ents;
    return FL.jobBoxMoney(ents, h.lines ? FL.jobPoolPlan(ents) : null);
  });
  ok('$45.00 and $60.00 under two names: apart, 2 boxes, $105.00, "priced differently"',
    diff.length === 2 && sumBoxes(diff) === 2 && sumMoney(diff) === 105
    && /priced differently/.test(FL.apartWords(diff[0])) && /\$60\.00 a box/.test(FL.apartWords(diff[0])),
    FL.apartWords(diff[0]));
  ok('two $45.00 names: one box, $45.00, "boxed together"', same.length === 1 && same[0].boxes === 1
    && same[0].money === 45 && /one nail under 2 names at one box price, boxed together/
      .test(FL.pooledNamesWords(same[0])), FL.pooledNamesWords(same[0]));
  const m16 = mixed.find(r => r.name.startsWith('16d gun'));
  ok('a name priced two ways keeps its own boxes and says so', m16 && m16.atoms.length === 1
    && /more than one box price/.test(FL.apartWords(m16)) && !/priced differently/.test(FL.apartWords(m16)),
    m16 && FL.apartWords(m16));
  ok('a wholly unpriced name is not charged at another\'s price',
    unpriced.some(r => r.names.includes('16d NO PRICE') && r.money === 0 && r.atoms.length === 1));
  ok('labor and material at one price stay apart, said as labor and material',
    labor.length === 2 && /labor/.test(FL.apartSentences(labor)) && !/priced differently/.test(FL.apartSentences(labor)),
    FL.apartSentences(labor));
  ok('a name priced two ways on the job: "more than one box price on the job"',
    twoWays.some(r => /more than one box price on the job|more than one box price/.test(FL.apartWords(r))),
    canon(twoWays.map(FL.apartWords)));
  ok('two floors, one price on one of them: as 3.09', sumBoxes(floors) === oldBoxes(T.hand[6].old));
  ok('box prices not a whole number of cents: kept apart, said so, never "priced differently"',
    cents.length === 2 && /not a whole number of cents/.test(FL.jobBoxSaid(cents))
    && /\$14\.9625/.test(FL.jobBoxSaid(cents)) && !/priced differently/.test(FL.jobBoxSaid(cents)),
    FL.jobBoxSaid(cents));
}

console.log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- the web boxes the job's nails as the desktop 3.10 does, never up against 3.09`);
process.exit(fails ? 1 : 0);
