// TAKEOFF LISTS (desktop 3.08): what the web REPORTS of a job of several
// takeoffs -- Main's, and it says so.
//
// The web is in Main, always, this round. Every report, table and export is
// of that takeoff (the desktop's report seam, decision 3): only its rows,
// its floors and trades, its work left out on other versions -- and each
// says which takeoff it is of: "Takeoff: House" leading the header, the
// Material List's title, the Report Center's title and its note, the file
// names ("<job> - House.csv"), the workbook's own title and every sheet's
// printed header. The counting model stays the whole job's (which drawing a
// sheet counts from is every takeoff's), and a job with only Main reports,
// names and writes as v31 did: the same CSV text -- prints the same seven
// reports as round R5a did and writes the same workbook BYTES as round R5b
// did (T12c).
//
// Every check goes through the real producers: the desktop-made
// tests/data/two-takeoffs.takeoff (Main renamed House, Deck) opened with
// openProject -> Project.loadFrom, then reports.js's own collectRows /
// collectItems / buildReportHtml / exportCsv / exportWorkbook (the download
// caught where the browser would hand it over) and openReportCenter on the
// real dialogs (stand-in elements); and, with the desktop source here, the
// desktop's own re-add of every multi-sheet total on opening what the web
// saved (tests/counting-python-truth.py --reopen).
//
//   T12a only Main's: every report, the CSV and the workbook of the job are
//        those of the same job with Deck's items taken out (its registry
//        kept) -- rows, bands, closing tables, cells, bytes; the Report
//        Center's floors and trades are Main's.
//   T12b the names: the header's "Takeoff: House", the Material List's
//        "<project> - House", the files "<job> - House.csv / .xlsx", the
//        workbook's docProps title and every sheet's oddHeader, the Report
//        Center's title and note, the print window's title; a name with '&'
//        and '<' in it, escaped where it is markup and doubled where Excel
//        reads '&' as a code; an empty Main said as Main's.
//   T12c a job with only Main is v31's: the CSV text, the file names, the
//        Report Center's title and the print title (v31's own modules, read
//        out of this repository's history). Its workbook was v31's byte for
//        byte (no docProps part) until round R5b wrote the desktop 3.11's own
//        three sheets with the money kept (the estimator's decision of
//        2026-12-07, Q2), which tests/workbook-truth.mjs holds to the
//        desktop's _export_excel cell for cell; REBASED ONCE there,
//        deliberately: it is now R5b's (R5B, read out of history the same
//        way), part for part and byte for byte, still with no docProps part
//        -- but for ONE named change made since, put into R5b's styles and
//        counted: every band and data cell set to the left, as the
//        desktop's (v37 leftovers). Its 7 printed reports were v31's too (apart from the
//        decision of 2026-12-05 and the two v36 rounds) until round R5a
//        printed them in the desktop 3.11's own words and markup; REBASED
//        ONCE there, deliberately: they are now R5a's (R5A, read out of
//        history the same way), character for character with nothing
//        taken out or put in order -- but for the changes made since, put
//        into R5a's page and counted: the page's font names system-ui,
//        sans-serif after Segoe UI (every page); and the line over the
//        totals and the closing "Not counted" tables of a revision job in
//        the desktop's own markup and words (v37 leftovers).
//   T12d the job-wide canary: after a Count this version on a sheet holding
//        a Deck run, a Delete sheet holding a Deck master (its run promoted),
//        a canvas delete of a Main run and the Undo of a booking, the desktop
//        reopening the web's save re-adds NO total -- Deck's included.
//   T12e the letterhead (round R5a's review): the company typed into the
//        real Settings form (Settings > Company, OK) is what savedCompany()
//        hands back -- blanks with nothing saved or a store that cannot be
//        read -- and the Material List the Report Center prints (its own
//        list button, then Print / PDF) is buildReportHtml's with that
//        company, not without it. Here because this suite carries the
//        Report Center's stand-in elements.
//   T13  (v37 R6b review) in a work area the Reports menu is the area's:
//        Report Center… (its title and print), Export CSV… and Export
//        Excel… (rows and file names "Job - Work area Kitchen") through the
//        hook main.js sets; the Report Center's own Export buttons export
//        the report it shows; an empty area's export says so in its words.
//
// Run: node tests/takeoff-lists-outputs.mjs
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource } from './config.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const V31 = 'df6739d';
// T12c's printed reports, rebased once in round R5a (the desktop 3.11's words)
const R5A = 'cdd47a21bc4b022eeda6ff0dc6b8727cfbb744f3';
// T12c's workbook, rebased once in round R5b (the desktop 3.11's sheets, money kept)
const R5B = 'bda4964dabd8af7bab1e122368d67e15db315daa';

let checks = 0;
let fails = 0;
const log = s => console.log(s);
function ok(label, cond, detail = '') {
  checks += 1;
  if (cond) return true;
  fails += 1;
  log(`FAIL ${label}${detail ? `\n  ${detail}` : ''}`);
  return false;
}
function eq(label, got, want) {
  checks += 1;
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) return true;
  fails += 1;
  log(`FAIL ${label}\n  got  ${a}\n  want ${b}`);
  return false;
}

// ── stand-in elements, and where the browser would hand a file over ──────

/** What download() handed over ([{name, blob}]) and print windows opened. */
const handed = [];
const printed = [];
let lastBlob = null;

class StubEl {
  constructor(tag, doc) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parentNode = null;
    this.className = '';
    this.style = {};
    this.dataset = {};
    this.attrs = {};
    this.title = '';
    this.value = '';
    this.checked = false;
    this.type = '';
    this.id = '';
    this.hidden = false;
    this._text = '';
    this._html = '';
    this._l = [];
    const cls = () => this.className.split(/\s+/).filter(Boolean);
    this.classList = {
      add: (...cs) => { for (const c of cs) if (!cls().includes(c)) this.className = [...cls(), c].join(' '); },
      remove: (...cs) => { this.className = cls().filter(x => !cs.includes(x)).join(' '); },
      contains: c => cls().includes(c),
      toggle: (c, on) => {
        const want = on === undefined ? !cls().includes(c) : !!on;
        if (want) this.classList.add(c); else this.classList.remove(c);
        return want;
      },
    };
  }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v); for (const c of this.children) c.parentNode = null; this.children = []; }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  appendChild(c) {
    if (c.tagName === '#FRAGMENT') { for (const k of [...c.children]) this.appendChild(k); return c; }
    c.remove();
    c.parentNode = this;
    this.children.push(c);
    return c;
  }
  append(...cs) { for (const c of cs) this.appendChild(typeof c === 'string' ? this.ownerDocument.createTextNode(c) : c); }
  remove() {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter(x => x !== this);
    this.parentNode = null;
  }
  get parentElement() { return this.parentNode; }
  addEventListener(t, fn) { this._l.push({ t, fn }); }
  removeEventListener(t, fn) { this._l = this._l.filter(l => !(l.t === t && l.fn === fn)); }
  /** A button's own click handlers, as a click on it runs them. */
  fire(t) { for (const l of [...this._l]) if (l.t === t) l.fn({ type: t, target: this, preventDefault() {}, stopPropagation() {} }); }
  /** download()'s anchor: what it was asked to save, and the blob behind it. */
  click() { if (this.tagName === 'A') handed.push({ name: this.download, blob: lastBlob }); }
  descendants() { return this.children.flatMap(c => [c, ...c.descendants()]); }
  matches(sel) {
    return sel.split(',').some(one => {
      const m = /^([a-z]*)((?:\.[\w-]+)*)$/i.exec(one.trim());
      if (!m) return false;
      if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
      return m[2].split('.').filter(Boolean).every(c => this.classList.contains(c));
    });
  }
  querySelector(sel) { return this.descendants().find(e => e.matches(sel)) || null; }
  querySelectorAll(sel) { return this.descendants().filter(e => e.matches(sel)); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  focus() {}
  select() {}
}
function stubDocument() {
  const doc = new StubEl('#document', null);
  doc.ownerDocument = doc;
  doc.createElement = tag => new StubEl(tag, doc);
  doc.createElementNS = (ns, tag) => new StubEl(tag, doc);
  doc.createDocumentFragment = () => new StubEl('#fragment', doc);
  doc.createTextNode = t => { const n = new StubEl('#text', doc); n._text = String(t); return n; };
  doc.documentElement = doc.appendChild(new StubEl('html', doc));
  doc.body = doc.documentElement.appendChild(new StubEl('body', doc));
  doc.getElementById = id => doc.descendants().find(e => e.id === id) || null;
  const modal = doc.body.appendChild(new StubEl('div', doc));
  modal.id = 'modal';
  return doc;
}
globalThis.document = stubDocument();
URL.createObjectURL = b => { lastBlob = b; return 'blob:caught'; };
URL.revokeObjectURL = () => {};
globalThis.window = {
  devicePixelRatio: 1, addEventListener() {}, removeEventListener() {},
  open: () => {
    const page = { html: '' };
    printed.push(page);
    return { document: { write: h => { page.html += h; }, close() {} }, addEventListener() {}, print() {} };
  },
};

// ── the app's modules (this tree's, or v31's read out of git) ────────────
async function modules(root) {
  const m = p => import(pathToFileURL(path.join(root, p)).href);
  return {
    ...(await m('js/core/takeoff-file.js')), ...(await m('js/core/project.js')),
    ...(await m('js/core/counting.js')), ...(await m('js/ui/reports.js')),
    ...(await m('js/tools/controller.js')), D: await m('js/ui/dialogs.js'),
  };
}
const M = await modules(ROOT);
const TL = await import(pathToFileURL(path.join(ROOT, 'js/core/takeoff-lists.js')).href);
const XL = await import(pathToFileURL(path.join(ROOT, 'js/core/xlsx.js')).href);
const PY = await import(pathToFileURL(path.join(ROOT, 'js/core/py-json.js')).href);
// the work-area words, sizes and judge main.js's deleteCurrentPage imports: the real ones
const WAM = await import(pathToFileURL(path.join(ROOT, 'js/core/work-areas.js')).href);
const REV = await import(pathToFileURL(path.join(ROOT, 'js/core/revisions.js')).href);
const MAIN = await readFile(path.join(ROOT, 'js/main.js'), 'utf-8');

// ── the job ──────────────────────────────────────────────────────────────
const BYTES = await readFile(path.join(here, 'data', 'two-takeoffs.takeoff'));
const TAG = 'takeoff_list';
const KEYS = ['takeoff_lists', 'takeoff_list_active', 'takeoff_main_label'];
/** The test's own reading of the tag (held to the desktop's by T1). */
const isDeck = m => TL.takeoffListOf(m) !== '';
const NON_TAKEOFF = new Set(['distance', 'textnote', 'page_ref', 'pitch', 'ref_distance', 'group']);

/** The fixture opened as the app opens it; `edit(opened)` before loadFrom. */
async function fresh({ mods = M, edit = null } = {}) {
  const o = await mods.openProject(new Blob([BYTES]));
  if (edit) edit(o);
  const p = new mods.Project();
  p.loadFrom({ metadata: o.metadata, annotations: o.annotations, measurements: o.measurements,
    pageCount: o.pageCount, revisionCounts: o.revisions.map(s => s.length) });
  return p;
}
/** The same job with only Main: no key, no tag. */
const mainOnly = o => {
  for (const k of KEYS) delete o.metadata[k];
  for (const m of Object.values(o.measurements).flat()) delete m[TAG];
};
/** The same job with Deck's items taken out -- its registry kept, so it is
 *  still a job of two takeoffs, named the same. */
const deckOut = o => {
  for (const k of Object.keys(o.measurements)) o.measurements[k] = o.measurements[k].filter(m => !isDeck(m));
};
const labelOf = p => i => p.pageLabel(i);

/** The dialog on top: its title, its body text, a note, its selects' values. */
function topDialog() {
  const modal = document.getElementById('modal');
  const layer = modal.children[modal.children.length - 1];
  if (!layer) return null;
  const btn = name => layer.querySelectorAll('button').find(b => b.textContent === name);
  return {
    title: layer.querySelector('.dlg-head')?.textContent ?? null,
    body: layer.querySelector('.dlg-body')?.textContent ?? '',
    note: layer.querySelector('.takeoff-note')?.textContent ?? null,
    selects: layer.querySelectorAll('select').map(s => s.children.map(o => o.value)),
    press: name => { const b = btn(name); if (b) b.fire('click'); return !!b; },
  };
}
/** An export's alert, read and answered OK. */
async function alertSaid(run) {
  const n = handed.length;
  const pr = run();
  await Promise.resolve();
  const d = topDialog();
  const said = d ? d.body : null;
  if (d) d.press('OK');
  await pr;
  return { said, handed: handed.length - n };
}
/** The Report Center opened, read, Print / PDF pressed, and closed. */
async function reportCenter(mods, p) {
  const n = printed.length;
  const pr = mods.openReportCenter(p, labelOf(p));
  await Promise.resolve();
  const d = topDialog();
  const got = { title: d.title, note: d.note, selects: d.selects };
  d.press('Print / PDF');
  const html = printed.length > n ? printed[printed.length - 1].html : '';
  got.print = (/<title>([\s\S]*?)<\/title>/.exec(html) || [])[1] ?? null;
  d.press('Close');
  await pr;
  return got;
}
async function exported(mods, p, kind, filters = {}) {
  const n = handed.length;
  if (kind === 'csv') mods.exportCsv(p, labelOf(p), filters);
  else await mods.exportWorkbook(p, labelOf(p), filters);
  const h = handed.slice(n);
  if (h.length !== 1) return { name: null, bytes: null };
  return { name: h[0].name, bytes: new Uint8Array(await h[0].blob.arrayBuffer()) };
}
const text = bytes => new TextDecoder().decode(bytes);
/** A stored (method 0) zip's parts, by name -- the workbook xlsx.js writes. */
function unzip(bytes) {
  const out = new Map();
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 0;
  while (at + 30 <= bytes.length && dv.getUint32(at, true) === 0x04034b50) {
    const size = dv.getUint32(at + 18, true);
    const nameLen = dv.getUint16(at + 26, true);
    const extra = dv.getUint16(at + 28, true);
    const name = text(bytes.subarray(at + 30, at + 30 + nameLen));
    const start = at + 30 + nameLen + extra;
    out.set(name, text(bytes.subarray(start, start + size)));
    at = start + size;
  }
  return out;
}
const KEYS7 = M.REPORTS.map(r => r[0]);
const OPTIONS = { groupBy: 'ft', notes: true, sheets: true, materials: true, subtotals: true, costs: true,
  totalsOnly: false };
const FILTERS = [{ floor: null, category: null, includeDims: false }, { floor: null, category: null, includeDims: true }];

// ═══ T12a: only Main's ═══════════════════════════════════════════════════
log('-- T12a: every report, table and export is of Main, the takeoff the web is in --');
{
  const p = await fresh();
  const q = await fresh({ edit: deckOut });
  ok('the fixture: Deck has items, House has items, and a revision of X2.0 holds one of each, not counted',
    [...p.allItems()].some(([, m]) => isDeck(m)) && [...q.allItems()].length > 5
    && [...p.allItems()].some(([, m]) => m.rev_id && isDeck(m)) && [...p.allItems()].some(([, m]) => m.rev_id && !isDeck(m)));
  const strip = items => items.map(e => ({ ...e, src: undefined }));
  eq('collectRows: the rows are the rows of the job with Deck\'s items taken out',
    M.collectRows(p, labelOf(p), {}), M.collectRows(q, labelOf(q), {}));
  eq('collectItems: the same', strip(M.collectItems(p, labelOf(p), {})), strip(M.collectItems(q, labelOf(q), {})));
  ok('...and nothing of Deck is in them', M.collectItems(p, labelOf(p), {}).every(e => !isDeck(e.src)));
  const posts = M.collectRows(p, labelOf(p), {}).filter(r => r.ItemName === 'Posts');
  eq('...one Posts row: House\'s (Deck\'s namesake is Deck\'s)', posts.length, 1);
  let same = 0;
  for (const filters of FILTERS) {
    for (const key of KEYS7) {
      if (eq(`${key}${filters.includeDims ? ', dimensions included' : ''}: the report of the job is the report `
        + 'of its House alone (rows, bands, closing tables)',
      M.buildReportHtml(p, labelOf(p), key, filters, OPTIONS), M.buildReportHtml(q, labelOf(q), key, filters, OPTIONS))) same += 1;
    }
  }
  log(`   (${same} of ${KEYS7.length * FILTERS.length} reports equal)`);
  const model = M.countingOf(p);
  const listsMain = m => !isDeck(m);
  eq('versionsLine: House\'s work on another version only (Deck\'s Rail on Rev B is not this report\'s)',
    M.versionsLine(model, labelOf(p), listsMain), M.versionsLine(M.countingOf(q), labelOf(q)));
  const tail = M.buildReportHtml(p, labelOf(p), 'estimate', FILTERS[0], OPTIONS);
  ok('...the closing table lists Siding (House) and not Rail (Deck)', /<td>Siding<\/td>/.test(tail) && !/<td>Rail<\/td>/.test(tail));
  const csv = await exported(M, p, 'csv');
  const csvQ = await exported(M, q, 'csv');
  eq('the CSV\'s text: the cells of House alone, and no title line', text(csv.bytes), text(csvQ.bytes));
  const wb = await exported(M, p, 'xlsx');
  const wbQ = await exported(M, q, 'xlsx');
  ok('the workbook: byte for byte the workbook of House alone', !!wb.bytes && !!wbQ.bytes
    && wb.bytes.length === wbQ.bytes.length && wb.bytes.every((b, i) => b === wbQ.bytes[i]));
  // The Report Center's floors and trades: House's, never Deck's.
  const pD = await fresh({ edit: o => {
    for (const m of Object.values(o.measurements).flat()) {
      if (m.name === 'Deck boards') Object.assign(m, { floor_level: 'Deck Level', category: 'Decking' });
    }
  } });
  const rc = await reportCenter(M, pD);
  ok('the Report Center\'s floors and trades are House\'s: no Deck Level, no Decking',
    rc.selects[0].includes('Level 1') && !rc.selects[0].includes('Deck Level') && !rc.selects[1].includes('Decking')
    && rc.selects[1].includes('Framing'), JSON.stringify(rc.selects.slice(0, 2)));
}

// ═══ T12b: the names ═════════════════════════════════════════════════════
log('\n-- T12b: every report says which takeoff it is of --');
/** Deck's items, by the test's own reading: what the notes count. */
const deckItems = p => [...p.allItems()].filter(([, m]) => isDeck(m) && !NON_TAKEOFF.has(m.type) && !m.group_child).length;
{
  const p = await fresh();
  const nDeck = deckItems(p);
  const est = M.buildReportHtml(p, labelOf(p), 'estimate', FILTERS[0], OPTIONS);
  // (v37: the desktop's letterhead -- the takeoff leads its filter line,
  // "Takeoff: House   ·   All floors · all trades", desktop _doc_header)
  const fline = html => (/margin-top:2px;">([^<]*)<\/p>/.exec(html) || [])[1];
  eq('the header: "Takeoff: House" leads the filter line', fline(est), 'Takeoff: House   ·   All floors · all trades');
  ok('...and the versions band still hangs after it, before the rule (the desktop\'s own markup)',
    /margin-top:2px;">[^<]*<\/p><p style="font-size:8pt; color:#8a5a12[^>]*>[^<]*<\/p><hr>/.test(est));
  for (const key of KEYS7.filter(k => k !== 'matlist')) {
    ok(`${key}: its header names House`, /^Takeoff: House {3}· {3}/.test(fline(M.buildReportHtml(p, labelOf(p), key, FILTERS[0], OPTIONS))));
  }
  const ml = M.buildReportHtml(p, labelOf(p), 'matlist', FILTERS[0], OPTIONS);
  // (v37: the desktop's "Takeoff Name:" band, "<project> - House")
  const band = html => (/Takeoff Name:<\/p><table[^>]*><tr><td bgcolor="#000000"[^>]*><span[^>]*>([^<]*)<\/span>/.exec(html) || [])[1];
  eq('the Material List\'s takeoff band: "<project> - House"', band(ml), 'Two Takeoffs - House');
  const csv = await exported(M, p, 'csv');
  const wb = await exported(M, p, 'xlsx');
  eq('the file names: "<job> - House"', [csv.name, wb.name], ['Two Takeoffs - House.csv', 'Two Takeoffs - House.xlsx']);
  const parts = unzip(wb.bytes);
  eq('the workbook\'s own title (docProps/core.xml)', (/<dc:title>([^<]*)<\/dc:title>/.exec(parts.get('docProps/core.xml') || '') || [])[1],
    'Takeoff: House');
  ok('...its part is declared and related', (parts.get('[Content_Types].xml') || '').includes('PartName="/docProps/core.xml"')
    && (parts.get('_rels/.rels') || '').includes('Target="docProps/core.xml"'));
  const sheets = [...parts.keys()].filter(k => k.startsWith('xl/worksheets/'));
  ok('every sheet\'s printed header, centred, after its merged cells and last in the sheet',
    sheets.length === 3 && sheets.every(k => /(<\/sheetData>\n|<\/mergeCells>)<headerFooter><oddHeader>&amp;CTakeoff: House<\/oddHeader><\/headerFooter>\n<\/worksheet>$/
      .test(parts.get(k))), sheets.map(k => parts.get(k).slice(-140)).join(' | '));
  const rc = await reportCenter(M, p);
  eq('the Report Center: its title and the note above the preview',
    [rc.title, rc.note], ['Report Center — House', `This is the takeoff House. This job also has Deck (${nDeck} items), `
      + 'worked on in the desktop app — it is in none of these reports.']);
  eq('...the print window\'s title, the name Save as PDF offers', rc.print, 'Two Takeoffs - House - Estimate Summary');
  // A name with '&' and '<' in it: escaped where it is markup, doubled where
  // Excel reads '&' as a header code, made safe in a file name.
  const pA = await fresh({ edit: o => { o.metadata.takeoff_main_label = 'R&D <1>'; } });
  const estA = M.buildReportHtml(pA, labelOf(pA), 'estimate', FILTERS[0], OPTIONS);
  ok('"R&D <1>": the header escapes it', estA.includes('margin-top:2px;">Takeoff: R&amp;D &lt;1&gt;   ·   '));
  const wbA = await exported(M, pA, 'xlsx');
  const partsA = unzip(wbA.bytes);
  eq('...the workbook: its name, its title, a sheet\'s header (& doubled for Excel, then escaped)',
    [wbA.name, (/<dc:title>([^<]*)<\/dc:title>/.exec(partsA.get('docProps/core.xml') || '') || [])[1],
      (/<oddHeader>([^<]*)<\/oddHeader>/.exec(partsA.get('xl/worksheets/sheet1.xml') || '') || [])[1]],
    ['Two Takeoffs - R&D _1_.xlsx', 'Takeoff: R&amp;D &lt;1&gt;', '&amp;CTakeoff: R&amp;&amp;D &lt;1&gt;']);
  const rcA = await reportCenter(M, pA);
  eq('...the print title escaped in the page', rcA.print, 'Two Takeoffs - R&amp;D _1_ - Estimate Summary');
  // Main with nothing in it.
  const pE = await fresh({ edit: o => {
    for (const k of Object.keys(o.measurements)) o.measurements[k] = o.measurements[k].filter(m => isDeck(m) || NON_TAKEOFF.has(m.type));
  } });
  const words = `No measurements found in House. This job's other takeoffs — Deck (${deckItems(pE)} items) — are worked on `
    + 'in the desktop app.';
  eq('House with nothing in it: the CSV says so, naming the others, and hands nothing over',
    await alertSaid(() => M.exportCsv(pE, labelOf(pE), { includeDims: false })), { said: words, handed: 0 });
  eq('...the workbook too', await alertSaid(() => M.exportWorkbook(pE, labelOf(pE), { includeDims: false })),
    { said: words, handed: 0 });
  // (v37: the desktop's words, under a letterhead that names House)
  const eE = M.buildReportHtml(pE, labelOf(pE), 'estimate', FILTERS[0], OPTIONS);
  const mE = M.buildReportHtml(pE, labelOf(pE), 'matlist', FILTERS[0], OPTIONS);
  ok('...an empty report says it under a letterhead of House', eE.includes('<i>No matching items.</i>')
    && fline(eE) === 'Takeoff: House   ·   All floors · all trades'
    && mE.includes('>No material items in this selection.</p>') && band(mE) === 'Two Takeoffs - House');
  // Deck as many takeoffs: "they are in none".
  const pP = await fresh({ edit: o => { o.metadata.takeoff_lists.push({ list_id: 'tl-patio001', label: 'Patio' }); } });
  eq('two other takeoffs: "they are in none"', (await reportCenter(M, pP)).note,
    `This is the takeoff House. This job also has Deck (${nDeck} items) and Patio (nothing in it yet), worked on in the `
    + 'desktop app — they are in none of these reports.');
}

// ═══ T12c: a job with only Main is v31's ═════════════════════════════════
log('\n-- T12c: a job with only Main reports, names and writes as v31 --');
let v31 = null;
let v31Dir = null;
try {
  v31Dir = await mkdtemp(path.join(os.tmpdir(), 'ptt-v31-outputs-'));
  const files = execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', V31, '--', 'js'],
    { encoding: 'utf-8', windowsHide: true }).split('\n').filter(Boolean);
  for (const f of files) {
    const buf = execFileSync('git', ['-C', ROOT, 'show', `${V31}:${f}`], { windowsHide: true, maxBuffer: 1 << 28 });
    await mkdir(path.dirname(path.join(v31Dir, f)), { recursive: true });
    await writeFile(path.join(v31Dir, f), buf);
  }
  v31 = await modules(v31Dir);
} catch (err) {
  ok(`v31's modules read out of this repository's history (${V31}) -- this check compares a Main-only job's `
    + 'reports and files with v31\'s; it needs the commit (git fetch --unshallow)', false, String(err.message || err).split('\n')[0]);
}
let r5a = null;
let r5aDir = null;
try {
  r5aDir = await mkdtemp(path.join(os.tmpdir(), 'ptt-r5a-outputs-'));
  const files = execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', R5A, '--', 'js'],
    { encoding: 'utf-8', windowsHide: true }).split('\n').filter(Boolean);
  for (const f of files) {
    const buf = execFileSync('git', ['-C', ROOT, 'show', `${R5A}:${f}`], { windowsHide: true, maxBuffer: 1 << 28 });
    await mkdir(path.dirname(path.join(r5aDir, f)), { recursive: true });
    await writeFile(path.join(r5aDir, f), buf);
  }
  r5a = await modules(r5aDir);
} catch (err) {
  ok(`R5a's modules read out of this repository's history (${R5A}) -- this check compares a Main-only job's `
    + 'printed reports with R5a\'s; it needs the commit', false, String(err.message || err).split('\n')[0]);
}
let r5b = null;
let r5bDir = null;
try {
  r5bDir = await mkdtemp(path.join(os.tmpdir(), 'ptt-r5b-outputs-'));
  const files = execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', R5B, '--', 'js'],
    { encoding: 'utf-8', windowsHide: true }).split('\n').filter(Boolean);
  for (const f of files) {
    const buf = execFileSync('git', ['-C', ROOT, 'show', `${R5B}:${f}`], { windowsHide: true, maxBuffer: 1 << 28 });
    await mkdir(path.dirname(path.join(r5bDir, f)), { recursive: true });
    await writeFile(path.join(r5bDir, f), buf);
  }
  r5b = await modules(r5bDir);
} catch (err) {
  ok(`R5b's modules read out of this repository's history (${R5B}) -- this check compares a Main-only job's `
    + 'workbook with R5b\'s; it needs the commit', false, String(err.message || err).split('\n')[0]);
}
if (v31) {
  // ...with one MATERIAL item and one of its lines priced (the fixture is
  // priced nowhere): without them no grouped report had a money column, and
  // a report that never showed its Unit Cost and Total columns still
  // matched v31's with the costs unticked
  const pricedMain = o => {
    mainOnly(o);
    const it = Object.values(o.measurements).flat().find(m => m && m.type === 'area' && !m.group_child
      && String(m.cost_type || 'material').trim().toLowerCase() !== 'labor'
      && !String(m.rate_unit || '').trim() && !m.catalog_unit);
    it.unit_cost = 2.5;
    (it.associated_items = it.associated_items || []).push({ name: 'Priced line', qty: 3, qty_mode: 'total',
      unit: 'EA', unit_cost: 4.0, cost_type: 'material' });
  };
  const p = await fresh({ edit: pricedMain });
  const pOld = await fresh({ mods: v31, edit: pricedMain });
  // The seven printed reports. Until round R5a they were v31's here,
  // character for character, apart from what the estimator's decision of
  // 2026-12-05 and the two v36 rounds changed (blank bands and totals, the
  // Material List's headings and Subtotal rows, Sub-group bands, row order,
  // money columns of a report with nothing priced) -- each taken out of the
  // two reports before they were compared. R5a (PLAN.md R5, the user's
  // decisions of 2026-12-07) prints every report in the desktop 3.11's own
  // words and markup, which tests/report-center.mjs holds to
  // ReportCenterDialog._build_html's byte for byte; no report is v31's any
  // more. REBASED ONCE, there, deliberately: a Main-only job now prints
  // R5a's reports (its own modules, read out of this repository's history),
  // character for character, with NOTHING taken out or put in order -- no
  // band, row, heading, column or table -- which holds more than the check
  // it replaces.
  const pR5 = r5a ? await fresh({ mods: r5a, edit: pricedMain }) : null;
  // The one change made to every page since R5a, put into R5a's page and
  // counted (once a page, never more): the page's font names the device's
  // sans-serif after Segoe UI, which an iPad does not have (R5a's review,
  // P1: a page naming only Segoe UI printed in Times there)
  const R5A_FONT = 'style="font-family:\'Segoe UI\'; font-size:9pt;';
  const NOW_FONT = 'style="font-family:\'Segoe UI\', system-ui, sans-serif; font-size:9pt;';
  // ...and the change made since to a revision job's page (v37 leftovers):
  // the line over the totals and the closing "Not counted" tables are the
  // desktop's own markup and words (_versions_line, _other_versions_html,
  // _waiting_html; tests/report-center.mjs 19c holds them to the desktop's
  // word for word), where R5a printed them in the web's own (a <style> and
  // .rpt classes) and named "Count this version, on the version bar". Put
  // into R5a's page, every word and cell R5a printed kept, and counted.
  const R5A_LINE = '<p style="font-size:11px;color:#8a5a12;background:#fdf3e0;padding:4px 6px;margin-top:2px">';
  const NOW_LINE = '<p style="font-size:8pt; color:#8a5a12; background:#fdf3e0; padding:4px 6px; margin-top:2px;">';
  const R5A_TAIL = /\n<style>\n \.rpt [^]*?<\/style><div class="rpt">([^]*?)<\/div>/;
  const tailNow = inner => inner
    .replace(/<h3 style="color:#8a6d2a;margin-top:16px">/g, '<h3 style="color:#7a5c14; margin-top:16px;">')
    .replace(/<p class="note">/g, '<p style="font-size:8pt; color:#6a7480;">')
    .replace('Count this version, on the version bar, is where that changes.',
      'The version bar at the top of the Pages panel is where that changes.')
    .replace('pair each page again in the desktop app — its takeoff goes with it.',
      'click the waiting row in the Pages list and say what each page is — its takeoff goes with it.')
    .replace(/<table style="margin-top:4px"><thead><tr>/g, '<table width="100%" cellpadding="3" cellspacing="0" border="1" '
      + 'style="border-collapse:collapse; font-size:8pt; border-color:#b3b3b3;"><tr style="background:#f2f5f9;">')
    .replace(/<th class="n">/g, '<th align="right">').replace(/<th>/g, '<th align="left">')
    .replace(/<\/tr><\/thead><tbody>/g, '</tr>').replace(/<\/tbody><\/table>/g, '</table>')
    .replace(/<td class="n">/g, '<td align="right">');
  let linesSince = 0;
  let tailsSince = 0;
  const sinceR5a = html => {
    if (html.split(R5A_FONT).length !== 2) return `(R5a's page font not found once) ${html}`;
    let out = html.replace(R5A_FONT, NOW_FONT);
    if (out.split(R5A_LINE).length === 2) { linesSince += 1; out = out.replace(R5A_LINE, NOW_LINE); }
    if (R5A_TAIL.test(out)) { tailsSince += 1; out = out.replace(R5A_TAIL, (all, inner) => tailNow(inner)); }
    return out;
  };
  let same = 0;
  let blank = 0;
  let priced = 0;
  for (const filters of r5a ? FILTERS : []) {
    for (const key of KEYS7) {
      const now = M.buildReportHtml(p, labelOf(p), key, filters, OPTIONS);
      const then = sinceR5a(r5a.buildReportHtml(pR5, labelOf(pR5), key, filters, OPTIONS));
      // what the job is a case of, read off R5a's report, never this one's
      if (/\((?:No Floor Level|Uncategorized)\)/.test(then)) blank += 1;
      if (['estimate', 'mto', 'labor'].includes(key)
        && /\$(?!0\.00(?!\d))[\d,]+\.\d\d/.test(then.replace(/<[^>]*>/g, ' '))) priced += 1;
      if (eq(`Main-only ${key}${filters.includeDims ? ', dimensions included' : ''}: R5a's report, character `
        + 'for character (rebased once from v31\'s in round R5a)', now, then)) same += 1;
    }
  }
  log(`   (${same} of ${KEYS7.length * FILTERS.length} reports equal R5a's, nothing taken out; ${blank} of them`
    + ` with a blank floor's or trade's band, ${priced} grouped reports with money in them)`);
  // the job is the case: it has items on no floor and no trade, and money
  ok('...this job prints the blank floor\'s and trade\'s bands', blank > 0, String(blank));
  ok('...and, a revision job, the line over the totals and the closing "Not counted" table on every page, '
    + 'changed since R5a to the desktop\'s markup and words', linesSince === KEYS7.length * FILTERS.length
    && tailsSince === KEYS7.length * FILTERS.length, `${linesSince} lines, ${tailsSince} tables`);
  ok('...and grouped reports with money in them, compared with R5a\'s money columns and cells', priced > 0,
    String(priced));
  // (v31's and R5b's exports listed every ruler when handed no filters;
  // since v37's review (MP-1) an export that does not say writes the Report
  // Center's default, "Include dimensions" off, as the desktop's Data Tables
  // do -- so the same file is asked for here with the rulers in)
  const DIMS = { includeDims: true };
  const csv = await exported(M, p, 'csv', DIMS);
  const csvOld = await exported(v31, pOld, 'csv');
  eq('Main-only: the CSV\'s name and text are v31\'s', [csv.name, text(csv.bytes)], [csvOld.name, text(csvOld.bytes)]);
  {
    const lineal = s => (s.match(/,Lineal,/g) || []).length;
    const menu = await exported(M, p, 'csv');
    const off = await exported(M, p, 'csv', { includeDims: false });
    const wbMenu = await exported(M, p, 'xlsx');
    const wbOff = await exported(M, p, 'xlsx', { includeDims: false });
    eq('Main-only: Reports > Export CSV… and Export Excel… (no filters) write the Report Center\'s default files, '
      + 'rulers left out (v37 MP-1)', [menu.name, text(menu.bytes), wbMenu.name, wbMenu.bytes && [...wbMenu.bytes].join()],
    [off.name, text(off.bytes), wbOff.name, wbOff.bytes && [...wbOff.bytes].join()]);
    ok('...the job is the case: it has a ruler, which ticking Include dimensions lists',
      lineal(text(csv.bytes)) > lineal(text(menu.bytes)), [lineal(text(csv.bytes)), lineal(text(menu.bytes))]);
  }
  // The workbook: v31's until round R5b wrote the desktop's own sheets with
  // the money kept; REBASED ONCE there, deliberately -- R5b's, byte for byte
  // (its name still v31's)
  const wb = await exported(M, p, 'xlsx', DIMS);
  const wbOld = await exported(v31, pOld, 'xlsx');
  const pR5b = r5b ? await fresh({ mods: r5b, edit: pricedMain }) : null;
  const wbR5b = r5b ? await exported(r5b, pR5b, 'xlsx') : { name: null, bytes: null };
  // ONE change since R5b, named and put into R5b's workbook (v37 leftovers):
  // every band and data cell of the desktop's three sheets is set to the
  // left, as the desktop's data_cell and section_row set them (R5b left
  // them to Excel's General, which put a number to the right). In
  // styles.xml that is the alignment of each style after the ones every
  // workbook carries -- the desktop's row and band styles and their money
  // formats; the head row's is centred already -- gaining horizontal="left".
  // tests/workbook-truth.mjs holds every cell's alignment to the desktop's.
  // Every other part is R5b's, byte for byte.
  const GENERAL_ALIGN = '<alignment vertical="center" wrapText="0"/>';
  const LEFT_ALIGN = '<alignment horizontal="left" vertical="center" wrapText="0"/>';
  const nAlways = Object.keys(XL.STYLES).indexOf('money6');
  let leftSince = 0;
  const sinceR5b = xml => xml.replace(/<cellXfs count="\d+">[\s\S]*?<\/cellXfs>/, all => {
    let i = -1;
    return all.replace(/<xf [^>]*>(<alignment[^>]*\/>)<\/xf>/g, (x, al) => {
      i += 1;
      if (i < nAlways || al !== GENERAL_ALIGN) return x;
      leftSince += 1;
      return x.replace(GENERAL_ALIGN, LEFT_ALIGN);
    });
  });
  const partsNow = wb.bytes ? unzip(wb.bytes) : new Map();
  const partsR5b = new Map([...(wbR5b.bytes ? unzip(wbR5b.bytes) : new Map())]
    .map(([k, v]) => [k, k === 'xl/styles.xml' ? sinceR5b(v) : v]));
  const differ = [...new Set([...partsNow.keys(), ...partsR5b.keys()])].filter(k => partsNow.get(k) !== partsR5b.get(k));
  ok('Main-only: the workbook is R5b\'s, part for part and byte for byte (rebased once from v31\'s in round R5b), but for '
    + 'the one named change since (every band and data cell set to the left, as the desktop\'s), its name v31\'s',
    !!wb.bytes && !!wbR5b.bytes && wb.name === wbR5b.name && wb.name === wbOld.name
    && JSON.stringify([...partsNow.keys()]) === JSON.stringify([...partsR5b.keys()]) && differ.length === 0,
    `${wb.name} vs ${wbR5b.name}; parts that differ: ${JSON.stringify(differ)}`);
  ok('...and the named change was there to make: R5b\'s row and band styles left to Excel\'s General, now to the left',
    leftSince > 0, String(leftSince));
  ok('...and it is the desktop\'s three sheets, no longer v31\'s (the rebase is the change it says it is)',
    !!wb.bytes && !!wbOld.bytes && JSON.stringify([...unzip(wb.bytes).keys()].filter(k => k.startsWith('xl/worksheets/')))
      === JSON.stringify(['xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml', 'xl/worksheets/sheet3.xml'])
    && unzip(wb.bytes).get('xl/worksheets/sheet1.xml').includes('Qty / Value')
    && !unzip(wbOld.bytes).get('xl/worksheets/sheet1.xml').includes('Qty / Value'));
  ok('...no docProps part, no printed header', !unzip(wb.bytes).has('docProps/core.xml')
    && ![...unzip(wb.bytes).values()].some(x => x.includes('headerFooter')));
  const rc = await reportCenter(M, p);
  const rcOld = await reportCenter(v31, pOld);
  eq('Main-only: the Report Center\'s title, note, floors and trades, and the print title are v31\'s', rc, rcOld);
  eq('...the title is "Report Center", no note, the print title "Takeoff Report"', [rc.title, rc.note, rc.print],
    ['Report Center', null, 'Takeoff Report']);
  // an empty job says what v31 says
  const empty = o => { mainOnly(o); for (const k of Object.keys(o.measurements)) o.measurements[k] = []; };
  const pE = await fresh({ edit: empty });
  const pEOld = await fresh({ mods: v31, edit: empty });
  eq('Main-only, nothing in it: the exports say what v31 says',
    [await alertSaid(() => M.exportCsv(pE, labelOf(pE), {})), await alertSaid(() => M.exportWorkbook(pE, labelOf(pE), {}))],
    [await alertSaid(() => v31.exportCsv(pEOld, labelOf(pEOld), {})),
      await alertSaid(() => v31.exportWorkbook(pEOld, labelOf(pEOld), {}))]);
}
if (v31Dir) await rm(v31Dir, { recursive: true, force: true });
if (r5aDir) await rm(r5aDir, { recursive: true, force: true });
if (r5bDir) await rm(r5bDir, { recursive: true, force: true });

// ═══ T12d: the job-wide canary ═══════════════════════════════════════════
//
// The counting rule is the whole job's: a total the web re-adds after a
// change of which drawing counts, a promotion or a delete must be the one the
// desktop re-adds on opening -- for Deck's items as much as for House's. The
// four steps run through main.js's own countThisVersion, askCountAfterTakeoff
// and deleteCurrentPage (lifted by text, the counting functions real) and a
// real ToolController's delete.
log('\n-- T12d: the desktop reopens every save re-adding no total, Deck\'s included --');
if (!(await haveDesktopSource())) {
  log('   SKIPPED (set PTT_DESKTOP_SRC): the desktop re-adds the totals itself');
} else {
  const NAMES = ['countThisVersion', 'askCountAfterTakeoff', 'stillOn', 'deleteCurrentPage'];
  const texts = NAMES.map(n => {
    const at = [`\nasync function ${n}(`, `\nfunction ${n}(`].map(h => MAIN.indexOf(h)).find(i => i >= 0);
    return at === undefined ? null : MAIN.slice(at + 1, MAIN.indexOf('\n}\n', at) + 2);
  });
  ok('main.js has countThisVersion, askCountAfterTakeoff, stillOn and deleteCurrentPage', texts.every(Boolean));
  const envOf = (p, page, revId) => ({
    app: { project: p, currentPage: page, editing: true,
      pages: { get pageCount() { return p.pageCount; }, removePage() {} } },
    versionView: { revId },
    countingModel: () => new M.CountingModel({ metadata: p.metadata, measurements: p.measurements, pageCount: p.pageCount }),
    D: { confirmDialog: async () => true, alertDialog: async () => {} }, countAsked: new Set(),
    setStatus() {}, sayPrice() {}, afterBookChange() {}, applyBooking: M.applyBooking, resyncGroups: M.resyncGroups,
    itemRevId: REV.itemRevId, takeoffFingerprint: M.takeoffFingerprint,
    isTakeoffItem: M.isTakeoffItem, takeoffQuantityWords: M.takeoffQuantityWords, takeoffMoveWords: M.takeoffMoveWords,
    hiddenTakeoffsWords: M.hiddenTakeoffsWords, takeoffNaming: M.takeoffNaming,
    workAreaPageWords: WAM.workAreaPageWords, sheetDeleteJudge: WAM.sheetDeleteJudge,
    workAreaDeleteSizes: WAM.workAreaDeleteSizes,
    pageFinalLabel: i => p.pageLabel(i), leftByChoice: () => false, calloutPreview: { clearCache() {} },
    thumbs: { refresh() {} }, pageImage: null, goToPage: async () => {},
    // (v37 R6: Delete Sheet notes the work area he is in; here he is in none)
    controller: { activeWorkAreaRecord: () => null, activeWorkArea: '' }, waDropped: null, waPageOp: false,
    // (R6a: a sheet op holds the area check and runs it once after its sentence)
    waLayoutHold: false, workAreaSheetCheck() {},
  });
  const run = async (p, page, revId, fn, ...args) => {
    const env = envOf(p, page, revId);
    // Each as an expression in the env's scope (stillOn is called by name).
    const body = NAMES.map((n, i) => `const ${n} = (${texts[i]});`).join('\n');
    // eslint-disable-next-line no-new-func
    const f = new Function('env', `with (env) { ${body}\nreturn ${fn}; }`)(env);
    M.setTakeoffNaming(() => TL.takeoffNamingOf(p.metadata, p.measurements, TL.WEB_TAKEOFF));
    try { return await f(...args); } finally { M.setTakeoffNaming(null); }
  };
  /** The job as the web saves it, as the desktop is handed it. */
  const jobOf = (p, name) => {
    const md = p.buildSaveMetadata();
    const measurements = md.measurements;
    delete md.measurements;
    delete md.annotations;
    md.revisions = (md.revisions || []).map((r, i) => ({ ...r, pages: (p.metadata.revisions[i] || {}).pageCount || 0 }));
    return { name, pageCount: p.pageCount, metadata: md, measurements };
  };
  const masters = p => [...p.allItems()].filter(([, m]) => m.group_id && !m.group_child).map(([, m]) => [m.name, isDeck(m)]);
  ok('the fixture: a multi-sheet item in each takeoff', JSON.stringify(masters(await fresh()).map(([, d]) => d).sort())
    === '[false,true]');
  const saves = [];
  {
    // Count this version: X2.0 (Wall M's and Deck boards' runs on its own
    // drawing) counts from Rev B from now on.
    const p = await fresh();
    const deck = [...p.allItems()].find(([, m]) => m.name === 'Deck boards' && !m.group_child)[1];
    const was = deck.value;
    await run(p, 1, 'r2', 'countThisVersion');
    ok('Count this version on X2.0: the sheet now counts from Rev B', M.countingOf(p).workingVersionOf(1) === 'r2');
    ok('...Deck boards\' stored total re-added without its X2.0 run: the resync is the whole job\'s',
      deck.value !== was && deck.value === M.countingOf(p).countedQty(0, deck)[0], `${was} -> ${deck.value}`);
    saves.push(jobOf(p, 'Count this version on X2.0'));
  }
  {
    // Delete X1.0, which holds the main shapes of Wall M (House) and Deck
    // boards (Deck): each run on another sheet takes its item over.
    const p = await fresh();
    await run(p, 0, '', 'deleteCurrentPage');
    const deckHeir = [...p.allItems()].find(([, m]) => m.name === 'Deck boards' && !m.group_child);
    ok('Delete X1.0: Deck boards lives on, a run promoted in its main shape\'s place, still Deck\'s',
      !!deckHeir && isDeck(deckHeir[1]) && p.pageCount === 2, JSON.stringify(masters(p)));
    saves.push(jobOf(p, 'Delete X1.0'));
  }
  {
    // A canvas delete of House's run of Wall M on X2.0.
    const p = await fresh();
    const canvas = { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, style: {} };
    const c = new M.ToolController({ canvas, viewport: { zoom: 1, toPage: pt => pt }, project: p, currentPage: () => 1, host: {} });
    const run1 = [...p.allItems()].find(([pg, m]) => pg === 1 && m.name === 'Wall M' && m.group_child)[1];
    c.select([run1._uid]);
    const n = c.deleteSelected();
    ok('a canvas delete of House\'s Wall M run on X2.0', n === 1 && !(p.measurements[1] || []).includes(run1));
    saves.push(jobOf(p, 'Delete a House run'));
  }
  {
    // The Undo of a booking: a takeoff on Rev B, "Count Rev B?" Yes (the
    // booking rides the takeoff's level), then Undo.
    const p = await fresh();
    const item = { type: 'area', name: 'Porch', label: 'Porch', points: [[2, 2], [8, 2], [8, 8]], value: 36,
      unit: 'SF', visible: true, rev_id: 'r2', rev_page: 0, floor_level: 'Level 1', category: 'Framing', sort_order: 9000 };
    const made = p.addItem(1, item, { label: 'Area' });
    await run(p, 1, 'r2', 'askCountAfterTakeoff', 1, made, p.undoTop, 'k');
    ok('a takeoff on Rev B, its question answered Yes: the booking rides its level',
      M.countingOf(p).workingVersionOf(1) === 'r2' && !!p.undoTop.booking);
    p.undo();
    ok('...Undo: the takeoff and the booking go back', M.countingOf(p).workingVersionOf(1) === ''
      && ![...p.allItems()].some(([, m]) => m.name === 'Porch'));
    saves.push(jobOf(p, 'Undo of a booking'));
  }
  const script = path.join(here, 'counting-python-truth.py');
  let back = null;
  try {
    back = PY.parsePyJson(execFileSync('python', ['-B', script, '--reopen'], {
      input: PY.stringifyPyJson({ jobs: saves, sums: [], promote: [] }),
      env: { ...process.env, PTT_DESKTOP_SRC: DESKTOP_SRC }, maxBuffer: 1 << 28, windowsHide: true, encoding: 'utf-8' }));
  } catch (err) {
    ok('the desktop could not reopen what this app saved (counting-python-truth.py --reopen)', false,
      String(err.stderr || err.message).trim().split('\n').join('\n  '));
  }
  if (back) {
    saves.forEach((s, k) => eq(`${s.name}: the desktop reopens the save re-adding no total (Deck's included)`,
      back.moved[k], []));
  }
}

// ═══ T12e: the letterhead, from Settings into the printed Material List ═══
log('\n-- T12e: the Material List the Report Center prints carries this device\'s Settings > Company --');
{
  const store = new Map();
  const hadStore = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const oldStore = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); },
  };
  // the Settings form paints its chrome on the page's root
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty = () => {};
  const S = await import(pathToFileURL(path.join(ROOT, 'js/ui/settings.js')).href);
  const BLANK = { company_name: '', company_address: '', company_phone: '', company_email: '', company_license: '' };
  eq('savedCompany: nothing saved on this device -> no company lines', S.savedCompany(), BLANK);
  for (const raw of ['{bad', 'null', '[]', '"text"']) {
    store.set('ptt.settings.v1', raw);
    eq(`savedCompany: a store reading ${raw} -> no company lines`, S.savedCompany(), BLANK);
  }
  store.clear();
  // typed into the real Settings form, and OK pressed
  const settings = new S.Settings();
  const opened = settings.open();
  await Promise.resolve();
  const modal = document.getElementById('modal');
  const layer = modal.children[modal.children.length - 1];
  const boxAfter = name => {
    const lab = layer.descendants().find(e => e.tagName === 'LABEL' && e.textContent === name);
    const kin = lab ? lab.parentNode.children : [];
    return lab ? kin[kin.indexOf(lab) + 1] : null;
  };
  const TYPED = { Company: '  DCR Test Co & Sons ', Address: '9 Mill Rd', Phone: '555-0100', Email: 'est@dcr.test',
    'Licence #': 'B-42' };
  const boxes = Object.keys(TYPED).map(boxAfter);
  ok('the Settings form has its five Company boxes', boxes.every(b => b && b.tagName === 'INPUT'),
    JSON.stringify(boxes.map(b => b && b.tagName)));
  Object.values(TYPED).forEach((v, i) => { if (boxes[i]) boxes[i].value = v; });
  ok('...and an OK button', topDialog().press('OK'));
  await opened;
  const SAVED = { company_name: 'DCR Test Co & Sons', company_address: '9 Mill Rd', company_phone: '555-0100',
    company_email: 'est@dcr.test', company_license: 'B-42' };
  eq('savedCompany: what the Settings form saved, trimmed', S.savedCompany(), SAVED);

  // the Report Center: the Material List's own button, then Print / PDF
  const p = await fresh({ edit: mainOnly });
  const n = printed.length;
  const pr = M.openReportCenter(p, labelOf(p));
  await Promise.resolve();
  const rc = modal.children[modal.children.length - 1];
  const mlName = M.REPORTS.find(r => r[0] === 'matlist')[1];
  const mlButton = rc.querySelectorAll('button').find(b => b.textContent === mlName);
  ok(`the Report Center lists "${mlName}"`, !!mlButton);
  if (mlButton) mlButton.fire('click');
  topDialog().press('Print / PDF');
  const html = printed.length > n ? printed[printed.length - 1].html : '';
  topDialog().press('Close');
  await pr;
  // the dialog's own ticks, as it ticks them
  const on = Object.fromEntries(M.REPORT_OPTIONS.map(([k, , v]) => [k, v]));
  const filters = { floor: null, category: null, includeDims: on.dims };
  const options = { groupBy: 'ft', notes: on.notes, sheets: on.sheets, materials: on.mats, subtotals: on.subs,
    costs: on.costs, totalsOnly: on.totalsOnly };
  const withCo = M.buildReportHtml(p, labelOf(p), 'matlist', filters, options, SAVED);
  const withoutCo = M.buildReportHtml(p, labelOf(p), 'matlist', filters, options);
  ok('the job is the case: the Material List with the company differs from the one without, and names it',
    withCo !== withoutCo && withCo.includes('DCR Test Co &amp; Sons') && withCo.includes('Lic. B-42'));
  ok('the printed Material List is the one with this device\'s company (its letterhead), whole',
    html.includes(withCo), html.slice(0, 600));
  ok('...and not the one without', !html.includes(withoutCo));

  if (hadStore) globalThis.localStorage = oldStore; else delete globalThis.localStorage;
  delete rootStyle.setProperty;
}

// ── T13 (v37 R6b review): in a work area, the Reports menu is the area's ──
// Desktop _open_report: the toolbar's Report reports what the Items list
// shows, and inside an area that is the area's; the desktop's CSV and Excel
// exports are that dialog's, so they are the area's too. On the iPad the
// Reports menu has Report Center…, Export CSV… and Export Excel… side by
// side (main.js runAction hands each app.project, as ever); all three ask
// the hook main.js sets (setReportScope: the area he is in) and report the
// area alone, named "Work area Kitchen" -- never two scopes from one menu.
// The Report Center's own Export buttons export the report it shows,
// whatever the hook: the area's, or the whole takeoff's when it was opened
// for the whole takeoff. An empty area's export says it in the area's words.
log('\n-- T13: in a work area, Reports > Report Center, Export CSV and Export Excel are the area\'s --');
{
  const area = (name, wa, floor = 'Level 1') => ({ type: 'area', name, label: name, floor_level: floor, category: 'Framing',
    cost_type: 'material', value: 100, ppf: 10, visible: true, unit_cost: 1.5,
    points: [[0, 0], [100, 0], [100, 100], [0, 100]], associated_items: [],
    ...(wa ? { work_area: wa } : {}) });
  const REC = { area_id: 'wa-k', label: 'Kitchen', page: 0, list_id: '', color: [0.2, 0.6, 0.9],
    points: [[0, 0], [400, 0], [400, 400], [0, 400]] };
  const EMPTY = { ...REC, area_id: 'wa-e', label: 'Empty' };
  const p = new M.Project();
  p.loadFrom({ metadata: { project_name: 'Job', page_labels: ['X1.0'], dpi: 150, work_areas: [REC, EMPTY] },
    measurements: { 0: [area('K floor', 'wa-k'), area('Out floor', null)] }, annotations: {}, pageCount: 1 });
  let active = REC;
  M.setReportScope(() => ({ active, names: { 'wa-k': 'Kitchen', 'wa-e': 'Empty' } }));
  const rows = bytes => text(bytes).split('\r\n').slice(1).filter(Boolean).map(l => l.split(',')[0]);
  try {
    // Reports > Report Center… (runAction: openReportCenter(app.project, pageFinalLabel))
    const rc = await reportCenter(M, p);
    eq('in Kitchen, Reports > Report Center… is Kitchen\'s: its title', rc.title, 'Report Center — Work area Kitchen');
    ok('...and what it prints lists Kitchen\'s item alone', printed.length > 0
      && printed[printed.length - 1].html.includes('K floor') && !printed[printed.length - 1].html.includes('Out floor'),
    rc.print);
    // Reports > Export CSV… / Export Excel… (runAction: exportCsv(app.project, pageFinalLabel))
    const csv = await exported(M, p, 'csv');
    eq('in Kitchen, Reports > Export CSV… writes Kitchen\'s rows alone, named for the area as the Report Center\'s',
      [csv.name, csv.bytes && rows(csv.bytes)], ['Job - Work area Kitchen.csv', ['K floor']]);
    const xl = await exported(M, p, 'xlsx');
    ok('in Kitchen, Reports > Export Excel… writes Kitchen\'s workbook, named for the area',
      xl.name === 'Job - Work area Kitchen.xlsx' && text(xl.bytes).includes('K floor') && !text(xl.bytes).includes('Out floor'),
      xl.name);
    // the Report Center's own Export buttons: the report it shows
    const ownExport = async (opts, button) => {
      const n = handed.length;
      const pr = M.openReportCenter(p, labelOf(p), opts);
      await Promise.resolve();
      const d = topDialog();
      d.press(button);
      await Promise.resolve();
      await new Promise(r => setTimeout(r, 0));
      d.press('Close');
      await pr;
      const h = handed.slice(n);
      return h.length === 1 ? { name: h[0].name, bytes: new Uint8Array(await h[0].blob.arrayBuffer()) } : { name: null };
    };
    const inside = await ownExport({}, 'Export CSV');
    eq('the Report Center opened in Kitchen: its own Export CSV is Kitchen\'s',
      [inside.name, inside.bytes && rows(inside.bytes)], ['Job - Work area Kitchen.csv', ['K floor']]);
    const whole = await ownExport({ area: null }, 'Export CSV');
    eq('...opened for the whole takeoff while he is in Kitchen: its own Export CSV is the whole takeoff\'s',
      [whole.name, whole.bytes && rows(whole.bytes).sort()], ['Job.csv', ['K floor', 'Out floor']]);
    // out of the area: the whole takeoff, as ever
    active = null;
    const out = await exported(M, p, 'csv');
    eq('out of every area: Export CSV… is the whole takeoff\'s, named as ever',
      [out.name, out.bytes && rows(out.bytes).sort()], ['Job.csv', ['K floor', 'Out floor']]);
    eq('...and the Report Center\'s title is the plain one', (await reportCenter(M, p)).title, 'Report Center');
    // an empty area: the export says so in the area's words
    active = EMPTY;
    eq('in an empty area, Export CSV… says there is nothing in it -- in its words, no other takeoff named',
      await alertSaid(() => M.exportCsv(p, labelOf(p), {})), { said: 'No measurements found in Work area Empty.', handed: 0 });
    eq('...and Export Excel… the same', await alertSaid(() => M.exportWorkbook(p, labelOf(p), {})),
      { said: 'No measurements found in Work area Empty.', handed: 0 });
  } finally {
    M.setReportScope(null);
  }
}


log(fails ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- every report, table and export is Main's and says so, and a job with only `
    + 'Main writes its CSV as v31, its workbook as R5b, and prints as R5a');
process.exit(fails ? 1 : 0);
