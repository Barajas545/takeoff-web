// nail-pool-scale.mjs -- many names of one nail: the job's nail boxes and
// their words are fast now (v37, round R3), and still v36's, byte for byte.
//
// A job with 400 differently priced names of one nail took the web 98 s to
// say why they are boxed apart (and the desktop 24 s): every pair of records
// was looked for in every record's list of the others, n^4. v37 indexes each
// nail's records once (framing-lines.js poolBoxes, whyPhrases, apartWords,
// apartSentences). Nothing it says may change:
//
//   1. the v36 functions, carried as TEXT (tests/data/v36-speed-functions.txt,
//      put back by tests/speed-v36.mjs), against the new on 2,000 random jobs
//      (nails blank and none, four box sizes, part cents, unpriced and below
//      zero, a name priced two ways, labor, Python-only spaces in names, a
//      part of the job pooled with the whole job's plan, a line the plan has
//      not seen) -- the records, the plan, and every word: apartWords,
//      pooledNamesWords, apartSentences (its SHORT and LONG sentence both
//      met), jobBoxSaid. And the v36 records through the new words;
//   2. big jobs (60 and 150 names, four kinds) the same way;
//   3. the time: 400 names said in under a second;
//   4. the desktop 3.11's own words (tests/nail-pool-scale-python-truth.py:
//      framing.py imported, the viewer's _apart_sentences and friends lifted
//      by text, closure-checked) at 12 and 60 names, byte for byte (skipped
//      without PTT_DESKTOP_SRC).
//
// Exit 0 when every check passes; 1 otherwise.
import { execFile, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as FL from '../js/core/framing-lines.js';
import { DESKTOP_SRC, haveDesktopSource } from './config.mjs';
import { buildV36 } from './speed-v36.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
let checks = 0;
let fails = 0;
const shown = new Map();
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  const n = (shown.get(label) || 0) + 1;
  shown.set(label, n);
  if (n <= 2) console.log(`    FAIL ${label}${detail ? `\n         ${String(detail).slice(0, 700)}` : ''}`);
  return false;
}
const J = v => JSON.stringify(v, (k, x) => (x instanceof Map ? [...x] : x instanceof Set ? [...x] : x));
const log = s => console.log(s);

const V36 = await buildV36();
const F36 = V36.FL;

// ── 0. the carried text is v36's ──────────────────────────────────────────
log('-- 0. the carried v36 text --');
ok('the carried text holds the seven functions the round rewrote',
  J(V36.secs.map(s => `${path.basename(s.file)}:${s.name}`)) === J(['framing-lines.js:pyStrip',
    'framing-lines.js:pyFloat', 'framing-lines.js:poolBoxes', 'framing-lines.js:whyPhrases',
    'framing-lines.js:apartWords', 'framing-lines.js:apartSentences', 'pyformat.js:pyRound']),
  J(V36.secs.map(s => s.name)));
ok('...and the v36 copies are not the new files (the old code is really there)',
  V36.texts['js/core/framing-lines.js'].includes('for (const o of out) {\n      if (o === r || o.nail !== r.nail')
  && V36.texts['js/core/pyformat.js'].includes('  const r = Number(pyFixed(x, nd));'));
let gitSaid = 'no git history here: the carried text is taken as written';
try {
  const v36 = {};
  for (const f of ['js/core/framing-lines.js', 'js/core/pyformat.js']) {
    v36[f] = execFileSync('git', ['-C', path.join(here, '..'), 'show', `e7304b4:${f}`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n');
  }
  for (const s of V36.secs) {
    const body = s.text.split('\n').filter(l => !l.startsWith('const WS_EDGE')).join('\n');
    ok(`the carried ${s.name} is word for word v36's (git e7304b4:${s.file})`, v36[s.file].includes(body));
  }
  gitSaid = 'each carried function is word for word git e7304b4\'s';
} catch {
  // a copy with no .git (or no e7304b4): said, not failed
}
log(`   ${gitSaid}`);

// ── 1. random jobs: v36 against the new ─────────────────────────────────
log('\n-- 1. 2,000 random jobs: the v36 functions against the new --');
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = a => a[Math.floor(rnd() * a.length)];
const NAMES = ['16d gun nail', '16D Gun  Nail', 'Yard 16d', 'GN16D sku', '8d gun nail', 'Sinker 16d',
  'SDS 1/4x2-1/2', 'Deck screw 3', 'Joist hanger nail', 'N10', 'x', '',
  // Python's own spaces at the ends and inside (and U+FEFF, which is not one)
  '　Yard 16d\x85', ' \x1c16d gun nail ', '﻿16d gun nail', '16d gun nail\t'];
const NAILS = ['code:GN16D', 'code:GN8D', 'code:SDS25212', 'name:16d gun nail', '', null];
const PRICES = [0, 45, 45.001, 60, 14.9625, 45.0049, 30, 0, 99.99, -5];
const JOBS = 2000;
const branch = { short: 0, long: 0 };
const cmp = (label, a, b) => ok(label, J(a) === J(b), `v36 ${J(a).slice(0, 300)}\n         new ${J(b).slice(0, 300)}`);
for (let j = 0; j < JOBS; j++) {
  const n = 1 + Math.floor(rnd() * (j % 50 === 0 ? 60 : 14));
  const ents = [];
  for (let i = 0; i < n; i++) {
    const name = rnd() < 0.7 ? pick(NAMES) : `${pick(NAMES)} ${Math.floor(rnd() * 30)}`;
    const per = pick([2500, 2500, 5000, 100]);
    const bp = pick(PRICES) + (rnd() < 0.1 ? Math.floor(rnd() * 40) : 0);
    const c = Math.floor(rnd() * 3000);
    ents.push([name, per, c, bp, c * bp / per, pick(NAILS),
      rnd() < 0.25 ? pick(['labor', 'Labor', ' LABOR ', 'material', null]) : 'material']);
  }
  const usePlan = rnd() < 0.8;
  const planA = usePlan ? F36.jobPoolPlan(ents) : null;
  const planB = usePlan ? FL.jobPoolPlan(ents) : null;
  cmp('the job\'s pool plan', planA, planB);
  // a part of the job (one floor / one section), pooled with the job's plan
  const part = rnd() < 0.5 ? ents.filter(() => rnd() < 0.6) : ents;
  const extra = rnd() < 0.1 ? [['Unseen nail', 2500, 10, 45, 0.18, 'code:GN16D', 'material']] : [];
  const lines = [...part, ...extra];
  const ra = F36.jobBoxMoney(lines, planA);
  const rb = FL.jobBoxMoney(lines, planB);
  cmp('the records (jobBoxMoney)', ra, rb);
  cmp('apartWords', ra.map(F36.apartWords), rb.map(FL.apartWords));
  cmp('pooledNamesWords', ra.map(F36.pooledNamesWords), rb.map(FL.pooledNamesWords));
  const sa = F36.apartSentences(ra);
  cmp('apartSentences', sa, FL.apartSentences(rb));
  if (sa.includes('are one nail priced differently')) branch.short += 1;
  if (sa.includes('are one nail, but')) branch.long += 1;
  cmp('jobBoxSaid', F36.jobBoxSaid(ra, 1.5, 'LABOR', { 'code:GN16D': 2 }, -3),
    FL.jobBoxSaid(rb, 1.5, 'LABOR', { 'code:GN16D': 2 }, -3));
  cmp('jobBoxSaid, no arguments', F36.jobBoxSaid(ra), FL.jobBoxSaid(rb));
  // ...and the words over records as v36 made them (the word functions alone)
  cmp('apartSentences over the v36 records', sa, FL.apartSentences(ra));
  cmp('apartWords over the v36 records', ra.map(F36.apartWords), ra.map(FL.apartWords));
}
ok(`both sentences were met: the SHORT one (${branch.short} jobs) and the LONG one (${branch.long})`,
  branch.short > 20 && branch.long > 20, J(branch));
log(`   ${JOBS} jobs; SHORT sentence in ${branch.short}, LONG in ${branch.long}`);

// ── 2. big jobs ─────────────────────────────────────────────────────────
log('\n-- 2. big jobs: 60 and 150 names of one nail --');
function bigEnts(n, mode) {
  const out = [];
  for (let i = 0; i < n; i++) {
    let bp = 45 + i;
    let ct = 'material';
    let nail = 'code:GN16D';
    const name = `16d gun nail ${i}`;
    if (mode === 'cents') bp += 0.0001;
    if (mode === 'ctype' && i % 2) ct = 'labor';
    if (mode === 'mixed') {
      if (i % 5 === 0) bp = 0;
      if (i % 7 === 0) ct = 'labor';
      if (i % 11 === 0) bp += 0.0003;
      if (i % 13 === 0) nail = '';
      if (i % 3 === 0) bp = 45;
    }
    out.push([name, 2500, 300 + i, bp, (300 + i) * bp / 2500, nail, ct]);
    if (mode === 'mixed' && i % 17 === 0) out.push([name, 2500, 5, bp + 3, 0.1, nail, ct]);
  }
  return out;
}
const bigBranch = new Set();
for (const mode of ['price', 'ctype', 'cents', 'mixed']) {
  for (const n of [60, 150]) {
    const e = bigEnts(n, mode);
    const ra = F36.jobBoxMoney(e, F36.jobPoolPlan(e));
    const rb = FL.jobBoxMoney(e, FL.jobPoolPlan(e));
    const sa = F36.apartSentences(ra);
    const sb = FL.apartSentences(rb);
    bigBranch.add(sa.includes('are one nail priced differently') ? 'SHORT' : 'LONG');
    ok(`${mode} x ${n}: the same records, apartWords, apartSentences and jobBoxSaid as v36`,
      J(ra) === J(rb) && sa === sb && J(ra.map(F36.apartWords)) === J(rb.map(FL.apartWords))
      && F36.jobBoxSaid(ra) === FL.jobBoxSaid(rb), `${sa.slice(0, 200)}\n         ${sb.slice(0, 200)}`);
  }
}
ok('the big jobs meet the SHORT and the LONG sentence', bigBranch.size === 2, J([...bigBranch]));

// ── 3. the time ─────────────────────────────────────────────────────────
log('\n-- 3. 400 names of one nail, said in under a second --');
for (const mode of ['price', 'ctype']) {
  const e = bigEnts(400, mode);
  const t0 = performance.now();
  const recs = FL.jobBoxMoney(e, FL.jobPoolPlan(e));
  const t1 = performance.now();
  const words = recs.map(FL.apartWords);
  const t2 = performance.now();
  const sent = FL.apartSentences(recs);
  const t3 = performance.now();
  const said = FL.jobBoxSaid(recs);
  const t4 = performance.now();
  const ms = [t1 - t0, t2 - t1, t3 - t2, t4 - t3].map(x => Math.round(x));
  log(`   ${mode}: jobBoxMoney ${ms[0]} ms, apartWords x400 ${ms[1]} ms, apartSentences ${ms[2]} ms, `
    + `jobBoxSaid ${ms[3]} ms (${sent.length} chars)`);
  ok(`${mode} x 400: the records, the words, the sentence and the total's sentence each in under a second`,
    ms.every(x => x < 1000) && words.length === 400 && sent.length > 0 && said.length > 0, J(ms));
}

// ── 4. the desktop's own words ──────────────────────────────────────────
log('\n-- 4. the desktop 3.11\'s own words, byte for byte --');
if (!(await haveDesktopSource())) {
  log('   SKIPPED: no PTT_DESKTOP_SRC');
} else {
  const T = await new Promise((resolve, reject) => {
    const p = execFile('python', ['-B', path.join(here, 'nail-pool-scale-python-truth.py'), DESKTOP_SRC],
      { maxBuffer: 1 << 28, windowsHide: true }, (err, out, errText) => {
        if (err && !out) reject(new Error(errText || String(err)));
        else resolve(JSON.parse(out));
      });
    p.stdin.end();
  });
  if (T.error) {
    ok('the desktop\'s functions could be lifted and run', false, T.error);
  } else {
    const kinds = new Set();
    for (const c of T.cases) {
      const recs = FL.jobBoxMoney(c.ents, FL.jobPoolPlan(c.plan_of));
      const tag = `${c.mode} x ${c.n}${c.part ? ', a part pooled with the job\'s plan' : ''}`;
      ok(`${tag}: apartSentences == the desktop's _apart_sentences`, FL.apartSentences(recs) === c.sentences,
        `web  ${FL.apartSentences(recs).slice(0, 300)}\n         desk ${c.sentences.slice(0, 300)}`);
      ok(`${tag}: apartWords == the desktop's _apart_words, record by record`,
        J(recs.map(FL.apartWords)) === J(c.words));
      ok(`${tag}: jobBoxSaid == the desktop's _job_box_said`, FL.jobBoxSaid(recs) === c.said,
        `web  ${FL.jobBoxSaid(recs).slice(0, 300)}\n         desk ${c.said.slice(0, 300)}`);
      if (c.sentences.includes('are one nail priced differently')) kinds.add('SHORT');
      if (c.sentences.includes('are one nail, but')) kinds.add('LONG');
    }
    ok('the desktop cases meet the SHORT and the LONG sentence', kinds.size === 2, J([...kinds]));
    log(`   ${T.cases.length} desktop cases (${[...kinds].join(' and ')} sentences)`);
  }
}

await V36.done();
if (fails) {
  console.log(`\n${fails} of ${checks} checks FAILED`);
  process.exit(1);
}
console.log(`\nAll ${checks} checks pass -- many names of one nail are boxed and said fast, and byte for byte as v36 `
  + `and the desktop 3.11 say them${await haveDesktopSource() ? '' : ' (desktop part skipped: no PTT_DESKTOP_SRC)'}`);
