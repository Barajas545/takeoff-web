// WORK AREAS IN A REAL BROWSER, by real taps, at an iPad's size in landscape
// (1024 x 768, touch): a made-up job with three areas the desktop drew --
// Kitchen and, inside it, Stairs on A1; Garage on A2 -- opened by a real tap
// on "Open a .takeoff project" and the file chooser.
//
//   A. It opens OUTSIDE every area, says so in the desktop's words (with the
//      iPad's "double-tap"), and nothing is marked unsaved. A tap on the
//      ordinary count selects it.
//   B. A finger's double-tap inside Kitchen (clear of Stairs) goes in: the
//      bar says WORK AREA: Kitchen, the sentence is the desktop's, nothing
//      is marked unsaved. The ordinary count is hidden: a tap on its pixels
//      selects nothing.
//   C. Count and Measure, picked by taps, place a count and a dimension by
//      taps: both filed in Kitchen.
//      With each drawing tool in use in Kitchen (Count, Measure, Area,
//      Tile) and the toolbars away, the tool's options strip leaves the
//      area bar uncovered: its name, Faded, Report and Leave are what a
//      finger finds there (v37 review TOUCH-1).
//   D. Leave, by a tap on the bar: out, said in the desktop's words, the
//      ordinary count back.
//   E. Undo, by a tap: the step was Kitchen's, so he is taken back in and
//      told so; Redo the same.
//   F. A double-tap inside Stairs goes into Stairs -- the smaller area wins.
//      The next-sheet button leaves it, said.
//   H. On A2 the sheet is not washed; a double-tap on Garage's NAME TAG,
//      where the renderer painted it, goes in; the rest of the sheet is then
//      washed grey (read from the canvas's pixels) and inside the outline it
//      is not; Leave takes the wash away.
//   (Every double-tap here is the controller's own: Chrome's own dblclick
//   is swallowed before it reaches the canvas.)
//   I. (R6b) The Items panel's AREA row: shown, its choices the desktop's
//      words, Kitchen's row chip in Kitchen's colour. Picked by taps and
//      keys: Kitchen goes in, and the floor filter Kitchen has nothing under
//      falls back to All Floors, said in the desktop's words; Whole takeoff
//      leaves. A tap a fingertip off Floor's area square (drawn 8 px) says
//      its words and goes nowhere. A double-tap on Floor's row (outside) goes into Kitchen, then
//      its Properties. The bar's Report is Kitchen's report alone ("Report
//      Center — Work area Kitchen"), its GRAND TOTAL the footer's money and no
//      Work Area grouping; outside, Reports > Report Center offers "Group: Work
//      Area → Trade" and bands the work by area.
//   G. File > Save, by taps: the file it writes holds the new work filed in
//      Kitchen and no word of the area he was in; and the desktop 3.11's own
//      open-time proof and heal (tests/work-areas-python-truth.py, lifted by
//      text) say nothing on it and take no tag off. Without the desktop
//      source (PTT_DESKTOP_SRC) that last part is SKIPPED, said.
//   J. A second made-up job, opened by the same real tap, whose Kitchen
//      record says A2 (page 1) though its sheet A1 and its work are on
//      page 0: the open-time proof finds it on A1, says so in the desktop's
//      words ("Work area Kitchen: its sheet A1 had moved — found it."), and
//      the job opens UNSAVED, as the desktop's does (_work_areas_fixed ->
//      _unsaved): the stale page must not stay in the file without a word
//      (v37 review TD-1).
//
// Chrome on a fresh profile, its service workers and caches cleared and the
// HTTP cache off, with proof the code came from this checkout. Chrome or Edge
// is found at its usual place or at $CHROME; without one this SKIPS (exit 2).
// PTT_SHOTS=<folder> keeps a screenshot of each moment there.
// Run: node tests/work-areas-browser.mjs
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Project } from '../js/core/project.js';
import { PageStore } from '../js/core/page-store.js';
import { openProject, writeProject } from '../js/core/takeoff-file.js';
import * as WA from '../js/core/work-areas.js';
import { pyFixed } from '../js/core/pyformat.js';
import { DESKTOP_SRC, haveDesktopSource } from './config.mjs';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.normalize(path.join(here, '..'));
const SHOTS = process.env.PTT_SHOTS || '';

const CHROMES = [process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const EXE = CHROMES.find(p => existsSync(p));
if (!EXE || typeof WebSocket === 'undefined') {
  console.log('SKIPPED: no Chrome or Edge here (set CHROME), or no WebSocket in this node');
  process.exit(2);
}

let fails = 0;
let checks = 0;
const log = s => console.log(s);
function ok(label, cond, detail) {
  checks += 1;
  if (cond) return true;
  fails += 1;
  log(`FAIL ${label}${detail === undefined ? '' : `\n  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`);
  return false;
}
const eq = (label, got, want) => ok(label, JSON.stringify(got) === JSON.stringify(want),
  `got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── the sheets: real PNGs, white with a grey border ───────────────────────
function png(w, h) {
  const row = Buffer.alloc(1 + w * 3, 255);
  row[0] = 0;
  const grey = Buffer.alloc(1 + w * 3, 160);
  grey[0] = 0;
  const rows = [];
  for (let y = 0; y < h; y++) rows.push(y < 6 || y >= h - 6 ? grey : row);
  const raw = Buffer.concat(rows);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const W = 2592, H = 1728;
const SHEET = png(W, H);

// ── the job ────────────────────────────────────────────────────────────────
const sq = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
const it = o => ({ visible: true, floor_level: '', category: 'Framing', sub_category: '',
  cost_type: 'material', unit_cost: 1, notes: '', scale: '1/4" = 1\'', ...o });
const KITCHEN = 'wa-k0000001', STAIRS = 'wa-s0000002', GARAGE = 'wa-g0000003';
const metadata = {
  project_name: 'Made-up area job', dpi: 150, pixels_per_foot: 37.5,
  page_labels: ['A1', 'A2'], page_labels_custom: {}, page_names: {}, revisions: [],
  work_areas: [
    { area_id: KITCHEN, label: 'Kitchen', color: [0.9, 0.5, 0.1], list_id: '', page: 0,
      sheet_label: 'A1', sheet_size: [W, H], points: sq(300, 300, 1200) },
    { area_id: STAIRS, label: 'Stairs', color: [0.2, 0.6, 0.9], list_id: '', page: 0,
      sheet_label: 'A1', sheet_size: [W, H], points: sq(900, 900, 400) },
    { area_id: GARAGE, label: 'Garage', color: [0.2, 0.8, 0.2], list_id: '', page: 1,
      sheet_label: 'A2', sheet_size: [W, H], points: sq(200, 200, 800) },
  ],
};
const POSTS = [1600, 700];          // the ordinary count: outside every area
const measurements = {
  0: [it({ type: 'count', name: 'Posts', label: 'Posts', points: [POSTS], value: 1, floor_level: 'Level 2' }),
    it({ type: 'area', name: 'Floor', label: 'Floor', points: sq(400, 400, 200), value: 28.4, work_area: KITCHEN })],
};
const jobDir = mkdtempSync(path.join(tmpdir(), 'wab-job-'));
const saveDir = mkdtempSync(path.join(tmpdir(), 'wab-save-'));
const JOB_NAME = 'Area Job.takeoff';
const JOB_PATH = path.join(jobDir, JOB_NAME);
{
  const s = new PageStore();
  s.addPage({ kind: 'png', data: SHEET });
  s.addPage({ kind: 'png', data: SHEET });
  const p = new Project();
  p.loadFrom({ metadata, annotations: {}, measurements, pageCount: 2 });
  const bytes = new Uint8Array(await (await writeProject({ metadata: p.buildSaveMetadata(),
    pageSources: s.saveSources() })).arrayBuffer());
  writeFileSync(JOB_PATH, bytes);
}
const OPEN_WORDS = 'This job has 3 work areas (2 sheets). Double-tap an outline to work in one.';
// J: the same job, Kitchen's record left on page 1 though its sheet (A1) and
// its work are on page 0 -- what the open-time proof puts right
const MOVED_NAME = 'Moved Area Job.takeoff';
const MOVED_PATH = path.join(jobDir, MOVED_NAME);
{
  const md = JSON.parse(JSON.stringify(metadata));
  md.project_name = 'Made-up moved area job';
  md.work_areas = md.work_areas.filter(r => r.area_id !== STAIRS);
  md.work_areas[0].page = 1;
  const s = new PageStore();
  s.addPage({ kind: 'png', data: SHEET });
  s.addPage({ kind: 'png', data: SHEET });
  const p = new Project();
  p.loadFrom({ metadata: md, annotations: {}, measurements: JSON.parse(JSON.stringify(measurements)), pageCount: 2 });
  writeFileSync(MOVED_PATH, new Uint8Array(await (await writeProject({ metadata: p.buildSaveMetadata(),
    pageSources: s.saveSources() })).arrayBuffer()));
}
const MOVED_WORDS = 'Work area Kitchen: its sheet A1 had moved — found it.';

// ── a static server over this checkout, read-only, never cached ──────────
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(ROOT, p));
    if (!f.startsWith(ROOT) || f.includes(`${path.sep}tests${path.sep}`)) { res.writeHead(403); res.end(); return; }
    const b = await readFile(f);
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(b);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

// ── headless Chrome on a throw-away profile, the DevTools protocol ────────
let chrome = null;
let profile = null;
let ws = null;
const waiting = new Map();
const handlers = new Set();
let seq = 0;
function send(method, params = {}, sessionId) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((res, rej) => {
    const t = setTimeout(() => { waiting.delete(id); rej(new Error(`${method}: no answer in 60 s`)); }, 60000);
    waiting.set(id, { res: v => { clearTimeout(t); res(v); }, rej: e => { clearTimeout(t); rej(e); } });
  });
}
async function startChrome() {
  profile = mkdtempSync(path.join(tmpdir(), 'wab-'));
  chrome = spawn(EXE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-gpu', 'about:blank'],
  { stdio: 'ignore', windowsHide: true });
  let port = '';
  for (let i = 0; i < 150 && !port; i++) {
    try { port = readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8'); } catch { await sleep(100); }
  }
  if (!port) return false;
  const [p, wsPath] = port.trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${p}${wsPath}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = m => {
    const msg = JSON.parse(typeof m.data === 'string' ? m.data : m.data.toString());
    if (msg.id && waiting.has(msg.id)) {
      const w = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) w.rej(new Error(msg.error.message)); else w.res(msg.result);
    } else if (msg.method) for (const h of handlers) h(msg);
  };
  return true;
}
async function finish(code) {
  try { if (ws) await Promise.race([send('Browser.close'), sleep(2000)]); } catch { /* gone */ }
  try { ws?.close(); } catch { /* gone */ }
  try { chrome?.kill(); } catch { /* gone */ }
  server.close();
  await sleep(600);
  for (const d of [profile, jobDir, saveDir].filter(Boolean)) {
    try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* locked */ }
  }
  process.exit(code);
}

const L = { name: 'iPad landscape', w: 1024, h: 768 };

async function main() {
  log(`-- ${L.name} ${L.w}x${L.h} (touch) --`);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, prm) => send(m, prm, sessionId);
  await call('Page.enable');
  await call('Network.enable');
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  await call('Emulation.setDeviceMetricsOverride', { width: L.w, height: L.h, deviceScaleFactor: 1, mobile: false });
  await call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: 'try { localStorage.setItem(\'ptt.settings.v1\', JSON.stringify({})); } catch (e) {}',
  });
  // Chrome turns two quick taps into a dblclick of its own; an iPad's Safari
  // cannot be relied on to. Swallowed here before it reaches the canvas, so
  // every double-tap below is the controller's OWN (told by the finger's
  // lifts, _onPointerUp) -- with that code broken, no double-tap goes in.
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.addEventListener('dblclick', e => {
      if (e.target && e.target.id === 'canvas') {
        window.__nativeDblSwallowed = (window.__nativeDblSwallowed || 0) + 1;
        e.stopImmediatePropagation();
      }
    }, true);`,
  });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: saveDir, eventsEnabled: true });
  const evaluate = async expression => {
    const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const once = (method, pred = () => true) => new Promise(res => {
    const h = msg => {
      if (msg.sessionId === sessionId && msg.method === method && pred(msg.params)) { handlers.delete(h); res(msg.params); }
    };
    handlers.add(h);
  });
  const go = async url => {
    const loaded = once('Page.loadEventFired');
    await call('Page.navigate', { url });
    await Promise.race([loaded, sleep(20000)]);
  };
  const shot = async what => {
    if (!SHOTS) return;
    const r = await call('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(SHOTS, `wa-${what}.png`), Buffer.from(r.data, 'base64'));
  };
  const touch = async (x, y, ms = 40) => {
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await sleep(ms);
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const tap = async (x, y) => { await touch(x, y); await sleep(450); };
  /** Two taps of one finger, as he double-taps (120 ms apart). */
  const doubleTap = async (x, y) => {
    await touch(x, y);
    await sleep(120);
    await touch(x + 1, y + 1);
    await sleep(700);
  };
  const drag = async (x0, y0, x1, y1, steps = 8) => {
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
    for (let i = 1; i <= steps; i++) {
      await sleep(25);
      await call('Input.dispatchTouchEvent', { type: 'touchMove',
        touchPoints: [{ x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps, id: 1 }] });
    }
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(500);
  };
  const key = async (k, code, vk) => {
    await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
    await sleep(100);
  };
  const at = async expr => evaluate(`(() => { const e = ${expr}; if (!e) return null;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return null;
    const top = document.elementFromPoint(x, y);
    return top && (top === e || e.contains(top)) ? [x, y] : null; })()`);
  const tapOn = async (expr, label) => {
    const c = await at(expr);
    if (!ok(`${L.name}: ${label} is on screen to tap`, !!c)) return false;
    await tap(c[0], c[1]);
    return true;
  };
  const chromeAway = () => evaluate(`(() => { const a = document.getElementById('app');
    return a.classList.contains('chrome-float') && !a.classList.contains('chrome-open'); })()`);
  /** The toolbars, slid away, brought down by a finger from the top edge. */
  const pullDown = async () => {
    if (!(await chromeAway())) return;
    await drag(L.w / 2, 2, L.w / 2, 162);
  };
  /** A toolbar control: the toolbars brought down first, then a tap. */
  const tapBar = async (expr, label) => {
    await pullDown();
    return tapOn(expr, label);
  };
  /** A point of the sheet on screen (page pixels), and whether the canvas is what is under it. */
  const onSheet = (px, py) => evaluate(`(() => { const c = document.getElementById('canvas');
    const b = c.getBoundingClientRect(); const [sx, sy] = TakeoffApp.viewport.toScreen(${px}, ${py});
    const x = b.left + sx, y = b.top + sy;
    const hit = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null;
    return { x, y, canvas: hit === c }; })()`);
  /** Toolbars away (a free point of the sheet, tapped in Pan), so the sheet is clear. */
  const clearSheet = async () => {
    if (await chromeAway()) return;
    const free = await evaluate(`(() => { const c = document.getElementById('canvas'); const b = c.getBoundingClientRect();
      for (const [fx, fy] of [[0.97, 0.95], [0.5, 0.97], [0.97, 0.6]]) {
        const x = b.left + b.width * fx, y = b.top + b.height * fy;
        if (document.elementFromPoint(x, y) === c) return [x, y];
      }
      return null; })()`);
    if (free) await tap(free[0], free[1]);
    for (let i = 0; i < 20 && !(await chromeAway()); i++) await sleep(150);
    await sleep(300);
  };
  const tapSheet = async (px, py, label) => {
    const e = await onSheet(px, py);
    if (!ok(`${L.name}: ${label}: its point is on screen, the canvas under it`, e.canvas, e)) return false;
    await tap(e.x, e.y);
    return true;
  };
  const doubleTapSheet = async (px, py, label) => {
    const e = await onSheet(px, py);
    if (!ok(`${L.name}: ${label}: its point is on screen, the canvas under it`, e.canvas, e)) return false;
    await doubleTap(e.x, e.y);
    return true;
  };
  const state = () => evaluate(`(() => { const p = TakeoffApp.app.project; const c = TakeoffApp.controller;
    const bar = document.getElementById('workAreaBar');
    const t = document.getElementById('fingerToast');
    return { area: c.activeWorkArea, page: TakeoffApp.app.currentPage, mode: c.mode,
      bar: !bar.hidden && bar.getBoundingClientRect().width > 0 ? document.getElementById('waName').textContent : null,
      status: document.getElementById('statusText').textContent,
      toast: t && !t.hidden ? t.textContent : null,
      dirty: p.dirty, changes: p.changeCount, selected: [...c.selected],
      items: (p.measurements[0] || []).map(m => [m.type, m.name, m.work_area || '']),
      posts: (p.measurements[0] || []).find(m => m.name === 'Posts')?._uid };
  })()`);
  /** What was said: the status line or the finger's toast (watched, it is up 4 s). */
  const said = async (want, label) => {
    let s = null;
    for (let i = 0; i < 30; i++) {
      s = await state();
      if (s.status.includes(want) || (s.toast && s.toast.includes(want))) break;
      await sleep(100);
    }
    return ok(`${L.name}: ${label}`, s.status.includes(want) || (s.toast || '').includes(want),
      `want ${JSON.stringify(want)}\n  status ${JSON.stringify(s.status)}\n  toast ${JSON.stringify(s.toast)}`);
  };

  // ── a clean slate ──
  await go(`${ORIGIN}/index.html?nofsapi`);
  await sleep(1500);
  await evaluate(`(async () => {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
  })()`);
  await call('Network.clearBrowserCache');
  await go(`${ORIGIN}/index.html?nofsapi`);
  await sleep(800);
  const fresh = await evaluate(`(async () => {
    const nav = performance.getEntriesByType('navigation')[0];
    const js = performance.getEntriesByType('resource').find(e => /\\/js\\/main\\.js$/.test(e.name));
    const served = await (await fetch('js/main.js', { cache: 'no-store' })).text();
    return { nav: !!nav && nav.workerStart === 0 && nav.transferSize > 0,
      js: !!js && js.workerStart === 0 && js.transferSize > 0, served: served.length };
  })()`);
  ok(`${L.name}: the page and main.js came over the network from this checkout`, fresh.nav && fresh.js, fresh);
  eq(`${L.name}: ...and the main.js served is the one on disk`, fresh.served,
    readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8').length);

  // ── A. open by a real tap ──
  await call('Page.setInterceptFileChooserDialog', { enabled: true });
  const chooser = once('Page.fileChooserOpened');
  const openAt = await at(`document.querySelector('.es-btn.primary')`);
  if (!ok(`${L.name}: "Open a .takeoff project" is on screen to tap`, !!openAt)) return;
  const tapping = tap(openAt[0], openAt[1]);
  const fc = await Promise.race([chooser, sleep(8000).then(() => null)]);
  if (!ok(`${L.name}: the tap opened the file chooser`, !!fc)) return;
  await call('DOM.setFileInputFiles', { files: [JOB_PATH], backendNodeId: fc.backendNodeId });
  await tapping;
  await call('Page.setInterceptFileChooserDialog', { enabled: false });
  for (let i = 0; i < 80; i++) {
    if (await evaluate('!!(window.TakeoffApp && TakeoffApp.app.project.pageCount === 2 && document.getElementById("progress").hidden)')) break;
    await sleep(200);
  }
  await said(OPEN_WORDS, 'A. opening says the job\'s work areas, in the desktop\'s words with "double-tap"');
  let s = await state();
  await shot('1-opened');
  eq(`${L.name}: A. it opens outside every area: no bar, nothing unsaved`, [s.area, s.bar, s.dirty], ['', null, false]);

  // Edit Mode, by a tap; the toolbars put away
  await tapBar(`document.getElementById('modeBtn')`, 'Edit Mode');
  await sleep(300);
  await clearSheet();
  if (!ok(`${L.name}: Edit Mode is on`, await evaluate('TakeoffApp.app.editing'))) return;
  // the view: the whole of A1's areas on screen (only the view is set here)
  await evaluate(`(() => { TakeoffApp.viewport.setZoomAt(0, 0, 0.42);
    TakeoffApp.viewport.centerOn(1000, 950); TakeoffApp.requestDraw(); return true; })()`);
  await sleep(400);
  await tapSheet(POSTS[0], POSTS[1], 'A. a tap on the ordinary count');
  s = await state();
  eq(`${L.name}: A. outside every area, a tap on the ordinary count selects it`, s.selected, [s.posts]);
  await shot('2-normal');

  // ── B. a double-tap inside Kitchen, clear of Stairs and of Floor ──
  const changes0 = s.changes;
  await doubleTapSheet(700, 1350, 'B. a double-tap inside Kitchen');
  s = await state();
  await shot('3-in-kitchen');
  eq(`${L.name}: B. a finger's double-tap inside Kitchen goes in: the bar names it`, [s.area, s.bar && s.bar.includes('Kitchen')],
    [KITCHEN, true]);
  await said(WA.enterWords({ label: 'Kitchen', where: 'A1', n: 1 }), 'B. ...said in the desktop\'s words');
  eq(`${L.name}: B. ...nothing changed, nothing marked unsaved`, [s.changes, s.dirty], [changes0, false]);
  const leaveBtn = await at(`document.getElementById('waLeave')`);
  ok(`${L.name}: B. the bar's Leave is on screen, nothing over it`, !!leaveBtn);
  await clearSheet();
  const pe = await onSheet(POSTS[0], POSTS[1]);
  if (ok(`${L.name}: B. the ordinary count's pixels are on screen`, pe.canvas, pe)) {
    await tap(pe.x, pe.y);
    s = await state();
    eq(`${L.name}: B. in Kitchen the ordinary count is hidden: a tap on its pixels selects nothing`, s.selected, []);
  }

  // ── C. a count and a dimension, by taps: filed in Kitchen ──
  // (and with each tool, its options strip up and the toolbars away -- a
  // tap on the sheet puts them away -- the area bar is his finger's: hit-
  // tested at the centre of each of its parts)
  const BAR_PARTS = [['the bar\'s name', 'waName'], ['Faded', 'waFaded'], ['Report', 'waReport'], ['Leave', 'waLeave']];
  const barFree = async (tool, mode) => {
    const m = await evaluate('TakeoffApp.controller.mode');
    const strip = await evaluate(`!document.getElementById('toolOpts').hidden`);
    const away = await chromeAway();
    const covered = [];
    for (const [what, id] of BAR_PARTS) if (!(await at(`document.getElementById('${id}')`))) covered.push(what);
    await shot(`4b-${mode}-strip`);
    eq(`${L.name}: C. with ${tool} in use in Kitchen (its options strip up, the toolbars away), nothing lies over the area bar`,
      [m, strip, away, covered], [mode, true, true, []]);
  };
  await tapBar(`document.querySelector('#toolButtons [data-mode="count"]')`, 'C. the Count button');
  await sleep(400);
  const formUp = () => evaluate(`!!document.querySelector('.modal-layer:not(.behind) .dlg')`);
  if (await formUp()) {
    const box = `document.querySelector('.modal-layer .dlg input[type=text], .modal-layer .dlg input:not([type])')`;
    if (await at(box)) {
      await tapOn(box, 'C. the Count form\'s first box');
      await call('Input.insertText', { text: 'Treads' });
      await key('Enter', 'Enter', 13);
      await sleep(400);
    }
    if (await formUp()) { await key('Escape', 'Escape', 27); await sleep(300); }
  }
  eq(`${L.name}: C. Count is the tool`, await evaluate('TakeoffApp.controller.mode'), 'count');
  const n0 = (await state()).items.length;
  await tapSheet(1100, 1420, 'C. a count tap inside Kitchen');
  s = await state();
  await shot('4-counted');
  eq(`${L.name}: C. the count placed by a tap is filed in Kitchen`, s.items.slice(n0).map(x => [x[0], x[2]]), [['count', KITCHEN]]);
  await barFree('Count', 'count');
  await tapBar(`document.querySelector('#toolButtons [data-mode="distance"]')`, 'C. the Measure button');
  await sleep(300);
  if (await formUp()) { await key('Escape', 'Escape', 27); await sleep(300); }
  eq(`${L.name}: C. Measure is the tool`, await evaluate('TakeoffApp.controller.mode'), 'distance');
  const n1 = (await state()).items.length;
  await tapSheet(500, 1100, 'C. the dimension\'s first point');
  await tapSheet(800, 1100, 'C. the dimension\'s second point');
  s = await state();
  eq(`${L.name}: C. the dimension measured by two taps is filed in Kitchen`, s.items.slice(n1).map(x => [x[0], x[2]]),
    [['distance', KITCHEN]]);
  await barFree('Measure', 'distance');
  for (const [mode, tool] of [['area', 'Area'], ['tile', 'Tile']]) {
    await tapBar(`document.querySelector('#toolButtons [data-mode="${mode}"]')`, `C. the ${tool} button`);
    await sleep(300);
    if (await formUp()) { await key('Escape', 'Escape', 27); await sleep(300); }
    await clearSheet();
    await barFree(tool, mode);
  }
  await tapBar(`document.querySelector('#toolButtons [data-mode="pan"]')`, 'C. the Pan button');
  await sleep(300);
  eq(`${L.name}: C. back in Pan`, await evaluate('TakeoffApp.controller.mode'), 'pan');
  await clearSheet();

  // ── D. Leave, by a tap on the bar ──
  // the area's items as the desktop counts them (_work_area_items: takeoff
  // items, a ruler not among them)
  const inKitchen = WA.workAreaItems(JSON.parse(await evaluate('JSON.stringify(TakeoffApp.app.project.measurements)')),
    KITCHEN).length;
  await tapOn(`document.getElementById('waLeave')`, 'D. the bar\'s Leave');
  s = await state();
  await shot('5-left');
  eq(`${L.name}: D. Leave takes him out: no area, no bar`, [s.area, s.bar], ['', null]);
  await said(WA.leaveWords(null, { name: 'Kitchen', n: inKitchen }), 'D. ...said in the desktop\'s words');
  await clearSheet();
  await evaluate(`(() => { TakeoffApp.viewport.setZoomAt(0, 0, 0.42);
    TakeoffApp.viewport.centerOn(1000, 950); TakeoffApp.requestDraw(); return true; })()`);
  await sleep(300);
  await tapSheet(POSTS[0], POSTS[1], 'D. a tap on the ordinary count');
  s = await state();
  eq(`${L.name}: D. the ordinary count is back: a tap selects it`, s.selected, [s.posts]);

  // ── E. Undo and Redo follow the step into Kitchen ──
  await tapBar(`document.getElementById('undoBtn')`, 'E. Undo');
  s = await state();
  await shot('6-undo');
  eq(`${L.name}: E. Undo of Kitchen's dimension, from outside: he is taken into Kitchen`, s.area, KITCHEN);
  eq(`${L.name}: E. ...the dimension is gone`, s.items.filter(x => x[0] === 'distance').length, 0);
  await said(WA.undoAreaWords('undo', KITCHEN, { label: 'Kitchen', line: 'Undone.' }), 'E. ...and told so');
  await clearSheet();
  await tapOn(`document.getElementById('waLeave')`, 'E. the bar\'s Leave');
  await tapBar(`document.getElementById('redoBtn')`, 'E. Redo');
  s = await state();
  eq(`${L.name}: E. Redo, from outside: into Kitchen again, the dimension back`,
    [s.area, s.items.filter(x => x[0] === 'distance').map(x => x[2])], [KITCHEN, [KITCHEN]]);
  await said(WA.undoAreaWords('redo', KITCHEN, { label: 'Kitchen', line: 'Redone.' }), 'E. ...and told so');
  await clearSheet();
  await tapOn(`document.getElementById('waLeave')`, 'E. the bar\'s Leave, again');
  await clearSheet();

  // ── F. the smaller area wins; a page turn leaves ──
  await evaluate(`(() => { TakeoffApp.viewport.setZoomAt(0, 0, 0.42);
    TakeoffApp.viewport.centerOn(1000, 950); TakeoffApp.requestDraw(); return true; })()`);
  await sleep(300);
  await doubleTapSheet(1150, 1150, 'F. a double-tap inside Stairs (inside Kitchen too)');
  s = await state();
  await shot('7-stairs');
  eq(`${L.name}: F. the double-tap inside Stairs goes into Stairs, the smaller one`, [s.area, s.bar && s.bar.includes('Stairs')],
    [STAIRS, true]);
  await tapBar(`document.querySelector('[data-act="next-page"]')`, 'F. the next-sheet button');
  for (let i = 0; i < 20 && (await state()).page !== 1; i++) await sleep(150);
  s = await state();
  eq(`${L.name}: F. turning to A2 leaves Stairs`, [s.page, s.area, s.bar], [1, '', null]);
  await said('so you left work area Stairs', 'F. ...said');
  await clearSheet();

  // ── H. on A2: the wash is painted outside the outline only, and a double-
  // tap on the NAME TAG, where the renderer painted it, goes in ──
  await evaluate(`(() => { TakeoffApp.viewport.setZoomAt(0, 0, 0.42);
    TakeoffApp.viewport.centerOn(1000, 900); TakeoffApp.requestDraw(); return true; })()`);
  await sleep(400);
  /** The canvas's own pixel at sheet point (px, py): [r, g, b], as painted; null off the canvas. */
  const pixel = (px, py) => evaluate(`(() => { const r = TakeoffApp.renderer; const c = document.getElementById('canvas');
    const [sx, sy] = TakeoffApp.viewport.toScreen(${px}, ${py}); const k = c.width / c.getBoundingClientRect().width;
    if (!(sx >= 0 && sy >= 0 && sx * k < c.width && sy * k < c.height)) return null;   // off the canvas: no pixel
    return [...r.ctx.getImageData(Math.round(sx * k), Math.round(sy * k), 1, 1).data].slice(0, 3); })()`);
  // both on the canvas before and after going in frames Garage (the sheet
  // list and the Items panel take the sides): inside it, and just below it
  const INSIDE = [600, 650], OUTSIDE = [600, 1100];
  const grey = c => (c ? Math.round((c[0] + c[1] + c[2]) / 3) : NaN);
  await shot('8b-a2');
  const outBefore = grey(await pixel(...OUTSIDE)), inBefore = grey(await pixel(...INSIDE));
  ok(`${L.name}: H. outside every area the sheet is not washed (white inside and outside Garage)`,
    outBefore > 240 && inBefore > 240, [outBefore, inBefore]);
  const tag = await evaluate(`(() => { const b = TakeoffApp.controller.areaTagBoxes(); const t = b && b.get(${JSON.stringify(GARAGE)});
    if (!t) return null; const c = document.getElementById('canvas').getBoundingClientRect();
    const x = c.left + t[0] + t[2] / 2, y = c.top + t[1] + t[3] / 2;
    return { x, y, canvas: document.elementFromPoint(x, y) === document.getElementById('canvas'),
      inside: TakeoffApp.viewport.toPage(t[0] + t[2] / 2, t[1] + t[3] / 2) }; })()`);
  if (ok(`${L.name}: H. Garage's name tag is painted, on the canvas`, !!tag && tag.canvas, tag)) {
    // the tag sits outside the outline (above its top-left edge): it is the
    // TAG the double-tap hits, not the inside
    const [tx, ty] = tag.inside;
    ok(`${L.name}: H. ...outside Garage's outline (above its top edge)`, ty < 200 && tx >= 200 - 1, tag.inside);
    const dbl0 = await evaluate('window.__nativeDblSwallowed || 0');
    await doubleTap(tag.x, tag.y);
    s = await state();
    await shot('9-garage-tag');
    eq(`${L.name}: H. a finger's double-tap on Garage's name tag goes in`, [s.area, s.bar && s.bar.includes('Garage')],
      [GARAGE, true]);
    log(`   (the browser's own dblclick, swallowed before the canvas: ${(await evaluate('window.__nativeDblSwallowed || 0')) - dbl0})`);
    await clearSheet();
    await sleep(300);
    const outIn = grey(await pixel(...OUTSIDE)), inIn = grey(await pixel(...INSIDE));
    ok(`${L.name}: H. in Garage the rest of the sheet is washed grey, inside the outline it is not`,
      outIn < outBefore - 40 && inIn > 240, { outside: [outBefore, outIn], inside: [inBefore, inIn] });
    await tapOn(`document.getElementById('waLeave')`, 'H. the bar\'s Leave');
    await clearSheet();
    await sleep(300);
    ok(`${L.name}: H. ...and after Leave the wash is gone`, grey(await pixel(...OUTSIDE)) > 240);
  }

  // ── I. (R6b) the Items panel's AREA row, the list's double-tap, the
  // area's report ──
  {
    const vis = id => evaluate(`(() => { const e = document.getElementById(${JSON.stringify(id)});
      return !!e && !e.hidden && e.getBoundingClientRect().width > 0; })()`);
    const opts = id => evaluate(`[...document.getElementById(${JSON.stringify(id)}).options].map(o => [o.value, o.textContent])`);
    /** A <select> set as a finger and keys set it: a tap on it, the arrow
     *  keys to the option, Enter. */
    const pick = async (selExpr, value, label) => {
      const c = await at(selExpr);
      if (!ok(`${L.name}: ${label}: the box is on screen to tap`, !!c)) return false;
      await tap(c[0], c[1]);
      const [cur, want] = await evaluate(`(() => { const s = ${selExpr};
        return [s.selectedIndex, [...s.options].findIndex(o => o.value === ${JSON.stringify(value)})]; })()`);
      if (!ok(`${L.name}: ${label}: the choice is there`, want >= 0, value)) return false;
      for (let i = cur; i < want; i++) await key('ArrowDown', 'ArrowDown', 40);
      for (let i = cur; i > want; i--) await key('ArrowUp', 'ArrowUp', 38);
      await key('Enter', 'Enter', 13);
      await sleep(600);
      return ok(`${L.name}: ${label}: picked`, await evaluate(`${selExpr}.value === ${JSON.stringify(value)}`),
        await evaluate(`${selExpr}.value`));
    };
    await clearSheet();
    s = await state();
    eq(`${L.name}: I. outside every area to start`, s.area, '');
    ok(`${L.name}: I. the Items panel's AREA row is shown (the takeoff has areas)`, await vis('areaBar'));
    const pm = JSON.parse(await evaluate('JSON.stringify(TakeoffApp.app.project.measurements)'));
    const sheetOf = pg => ['A1', 'A2'][pg];
    const rows = WA.workAreaPanelRows(metadata.work_areas, '', pm, sheetOf);
    eq(`${L.name}: I. its choices: Whole takeoff, then each area as the desktop lists it (by sheet, then name)`,
      await opts('areaPick'), [['', '— Whole takeoff —'], ...rows.map(r => [r[0], WA.areaRowText(r[1], r[2], r[3])])]);
    eq(`${L.name}: I. ...Kitchen, Stairs, Garage`, rows.map(r => r[1]), ['Kitchen', 'Stairs', 'Garage']);
    // a floor filter Kitchen has nothing under, then Kitchen picked
    await pick(`document.getElementById('floorFilter')`, 'Level 2', 'I. the floor filter set to Level 2');
    await pick(`document.getElementById('areaPick')`, KITCHEN, 'I. Kitchen picked in the AREA row');
    s = await state();
    await shot('10-area-row');
    eq(`${L.name}: I. picking Kitchen goes in: the bar names it, on its sheet`, [s.area, s.page, s.bar && s.bar.includes('Kitchen')],
      [KITCHEN, 0, true]);
    await said('Work area Kitchen has nothing on the floor “Level 2”, so the list shows All Floors.',
      'I. ...the floor filter falls back to All Floors, said in the desktop\'s words');
    eq(`${L.name}: I. ...and the filter shows All Floors, the AREA row Kitchen`,
      await evaluate(`[document.getElementById('floorFilter').selectedIndex, document.getElementById('areaPick').value]`),
      [0, KITCHEN]);
    // ...and the list is Kitchen's work, filtered by All: never empty under
    // a box reading All Floors (filtered by the floor it fell from)
    eq(`${L.name}: I. ...and the list lists Kitchen's work (Floor, Treads), not "Nothing in work area Kitchen"`,
      await evaluate(`[...document.querySelectorAll('#itemList .row .nm')].map(e => e.textContent.replace(/^[LM]/, ''))`),
      ['Floor', 'Treads']);
    // the footer's money, inside Kitchen (whole dollars, as the footer
    // prints a dollar or more)
    const footMoneyNow = () => evaluate(`(document.getElementById('itemsFoot').textContent.match(/\\$-?[\\d,]+(?:\\.\\d\\d)?/g) || []).pop() || null`);
    const foot = await footMoneyNow();
    // the bar's Report: Kitchen's report alone
    await clearSheet();
    await tapOn(`document.getElementById('waReport')`, 'I. the bar\'s Report');
    await sleep(800);
    const rc = () => evaluate(`(() => { const d = document.querySelector('.modal-layer:not(.behind) .dlg'); if (!d) return null;
      const sels = [...d.querySelectorAll('select')];
      const g = d.querySelector('table.grand');
      return { text: d.textContent, title: (d.querySelector('.dlg-title, h2, header') || {}).textContent || '',
        groups: sels.length ? [...sels[sels.length - 1].options].map(o => o.textContent) : [],
        grand: g ? (g.textContent.match(/\\$-?[\\d,]+\\.\\d\\d/g) || []).pop() : null }; })()`);
    let r = await rc();
    await shot('11-area-report');
    ok(`${L.name}: I. the bar's Report opens "Report Center — Work area Kitchen"`,
      !!r && r.text.includes('Report Center — Work area Kitchen'), r && r.text.slice(0, 200));
    if (r) {
      // the footer prints the GRAND TOTAL in whole dollars (items-panel.js
      // money: pyFixed(v, 0, true))
      eq(`${L.name}: I. ...its GRAND TOTAL is the footer's money`,
        r.grand && `$${pyFixed(Number(r.grand.replace(/[$,]/g, '')), 0, true)}`, foot);
      ok(`${L.name}: I. ...the footer had money to compare`, !!foot, foot);
      eq(`${L.name}: I. ...and no Work Area grouping in an area's own report`, r.groups,
        ['Group: Floor → Trade', 'Group: Trade → Floor']);
      ok(`${L.name}: I. ...the rest of the takeoff is not on it`, !/Posts/.test(r.text));
    }
    await tapOn(`[...document.querySelectorAll('.modal-layer:not(.behind) .dlg button')].find(b => b.textContent === 'Close')`,
      'I. the Report Center\'s Close');
    await sleep(400);
    // Whole takeoff, picked in the AREA row: out
    await pick(`document.getElementById('areaPick')`, '', 'I. Whole takeoff picked in the AREA row');
    s = await state();
    eq(`${L.name}: I. Whole takeoff leaves: no area, no bar`, [s.area, s.bar], ['', null]);
    // outside, on A1: the whole takeoff's footer is not Kitchen's (the job
    // is the case: Posts is outside every area)
    const footOut = await footMoneyNow();
    ok(`${L.name}: I. the job is the case: outside, the footer's money (${footOut}) is not Kitchen's (${foot})`,
      !!footOut && footOut !== foot);
    // Floor's row, outside: a chip in Kitchen's colour, the desktop's words
    const floorRow = `[...document.querySelectorAll('#itemList .row')].find(e => /Floor$/.test(e.querySelector('.nm')?.textContent || ''))`;
    await evaluate(`(() => { const r = ${floorRow}; if (r) r.scrollIntoView({ block: 'center' }); return true; })()`);
    await sleep(300);
    const chip = await evaluate(`(() => { const r = ${floorRow}; const c = r && r.querySelector('.wa-chip');
      return c ? { bg: getComputedStyle(c).backgroundColor, tip: c.title }
        : { rows: [...document.querySelectorAll('#itemList .row .nm')].map(e => e.textContent), page: TakeoffApp.app.currentPage }; })()`);
    const kc = WA.areaChipRgb(WA.workAreaColour(metadata.work_areas[0].color));
    eq(`${L.name}: I. Floor's row, outside: a chip in Kitchen's colour, the desktop's words with "Double-tap"`,
      chip, { bg: `rgb(${kc.join(', ')})`, tip: WA.areaChipTip('Kitchen', 'A1') });
    // (R6b review) the square is what a finger taps to hear its words (an
    // iPad shows no hover): its drawn square stays 8 px, and a tap a
    // fingertip off it -- outside the drawn square -- still lands on it and
    // says them, selecting nothing and going nowhere
    const pad = await evaluate(`(() => { const r = ${floorRow}; const c = r && r.querySelector('.wa-chip'); if (!c) return null;
      const b = c.getBoundingClientRect(); const x = b.right + 8, y = b.top - 7;
      const top = document.elementFromPoint(x, y);
      return { w: Math.round(b.width), h: Math.round(b.height), x, y, onChip: top === c }; })()`);
    ok(`${L.name}: I. the square is drawn 8 px (its border in it, the desktop's size), and a point a fingertip off it is the square's`,
      !!pad && pad.w === 8 && pad.h === 8 && pad.onChip, JSON.stringify(pad));
    // (R6b second pass) ...but the pad is the row's own: a finger just
    // above or below the row, at the square's x, is on the heading or row
    // there, never on the square (positioned, it was drawn over them)
    const edge = await evaluate(`(() => { const r = ${floorRow}; const c = r && r.querySelector('.wa-chip'); if (!c) return null;
      const rb = r.getBoundingClientRect(); const b = c.getBoundingClientRect(); const x = (b.left + b.right) / 2;
      const who = y => { const e = document.elementFromPoint(x, y); return !e ? null : e === c ? 'square'
        : r.contains(e) ? 'row' : e.closest('#itemList') ? 'neighbour' : 'elsewhere'; };
      return { padReachesAbove: b.top - 13 < rb.top, above: [2, 4].map(d => who(rb.top - d)),
        below: [2, 4].map(d => who(rb.bottom + d)), inside: who(rb.top + 1) }; })()`);
    ok(`${L.name}: I. the job is the case: the square's pad reaches above Floor's row (it is near the row's top)`,
      !!edge && edge.padReachesAbove, JSON.stringify(edge));
    eq(`${L.name}: I. ...yet just above and below the row, at the square's x, a finger is on the neighbour there, not the square`,
      edge && [edge.above, edge.below], [['neighbour', 'neighbour'], ['neighbour', 'neighbour']]);
    if (pad) {
      const before = await state();
      await evaluate(`(() => { const t = document.getElementById('fingerToast'); if (t) t.textContent = '';
        document.getElementById('statusText').textContent = ''; return true; })()`);
      await tap(pad.x, pad.y);
      await said(WA.areaChipTip('Kitchen', 'A1').replace('\n', ' '), 'I. a tap beside the square says its words');
      const after = await state();
      eq(`${L.name}: I. ...and goes into no area and changes nothing`, [after.area, after.dirty], [before.area, before.dirty]);
    }
    // a double-tap on Floor's row, outside: into Kitchen, then its Properties
    const rowAt = await at(floorRow);
    if (ok(`${L.name}: I. Floor's row is on screen to double-tap`, !!rowAt, chip)) {
      await doubleTap(rowAt[0], rowAt[1]);
      await sleep(500);
      s = await state();
      await shot('12-row-doubletap');
      eq(`${L.name}: I. a double-tap on Floor's row goes into Kitchen`, s.area, KITCHEN);
      ok(`${L.name}: I. ...and opens its Properties`, await evaluate(`!!document.querySelector('.modal-layer:not(.behind) .dlg')`));
      await key('Escape', 'Escape', 27);
      await sleep(400);
      eq(`${L.name}: I. ...nothing changed by it`, (await state()).dirty, s.dirty);
    }
    await clearSheet();
    if (await vis('waLeave')) await tapOn(`document.getElementById('waLeave')`, 'I. the bar\'s Leave');
    await clearSheet();
    // outside: Report Center offers the Work Area grouping and bands by it
    await tapBar(`document.querySelector('.menu[data-menu="reports"] .menu-btn')`, 'I. the Reports menu');
    await sleep(300);
    await tapOn(`document.querySelector('.menu[data-menu="reports"] [data-act="report-center"]')`, 'I. Reports > Report Center');
    await sleep(800);
    r = await rc();
    ok(`${L.name}: I. outside, Report Center is the whole takeoff's`, !!r && !r.text.includes('Work area Kitchen —'),
      r && r.text.slice(0, 120));
    if (r) {
      eq(`${L.name}: I. ...and offers "Group: Work Area → Trade"`, r.groups,
        ['Group: Floor → Trade', 'Group: Trade → Floor', 'Group: Work Area → Trade']);
      if (await pick(`[...document.querySelectorAll('.modal-layer:not(.behind) .dlg select')].pop()`, 'wa',
        'I. Group: Work Area → Trade picked')) {
        r = await rc();
        await shot('13-grouped');
        ok(`${L.name}: I. ...the report bands the work by area: "Work area Kitchen", the rest "Not in a work area"`,
          r.text.includes('Work area Kitchen') && r.text.includes('Not in a work area'), r.text.slice(0, 400));
      }
    }
    await tapOn(`[...document.querySelectorAll('.modal-layer:not(.behind) .dlg button')].find(b => b.textContent === 'Close')`,
      'I. the Report Center\'s Close');
    await sleep(400);
    await clearSheet();
  }

  // ── G. save, by taps; the desktop's heal on the file says nothing ──
  await pullDown();
  await tapOn(`document.querySelector('.menu[data-menu="file"] .menu-btn')`, 'G. the File menu');
  await sleep(300);
  const before = new Set(readdirSync(saveDir));
  await tapOn(`document.querySelector('.menu[data-menu="file"] [data-act="save"]')`, 'G. File > Save');
  let file = null;
  for (let i = 0; i < 100 && !file; i++) {
    await sleep(200);
    // a dialog the save may ask first (where to keep it): its first button
    if (i === 10 && await evaluate(`!!document.querySelector('.modal-layer:not(.behind) .dlg')`)) {
      await shot('8-save-asked');
    }
    const now = readdirSync(saveDir).filter(f => !before.has(f) && f.endsWith('.takeoff'));
    if (now.length) file = path.join(saveDir, now[0]);
  }
  await shot('8-saved');
  if (!ok(`${L.name}: G. Save wrote the file`, !!file, readdirSync(saveDir))) return;
  await sleep(500);
  const bytes = new Uint8Array(readFileSync(file));
  const f = await openProject(new Blob([bytes]));
  const tags = (f.measurements[0] || []).map(m => [m.type, m.name || '', m.work_area || '']);
  eq(`${L.name}: G. the file holds the new work filed in Kitchen, the ordinary count in none`,
    tags.map(x => [x[0], x[2]]),
    [['count', ''], ['area', KITCHEN], ['count', KITCHEN], ['distance', KITCHEN]]);
  ok(`${L.name}: G. ...and no word of the area he was in`, !/active_work_area|work_area_active|activeWorkArea/.test(
    JSON.stringify(f.metadata)));
  eq(`${L.name}: G. ...its work areas as the desktop drew them`, f.metadata.work_areas, metadata.work_areas);
  if (await haveDesktopSource()) {
    const ps = new PageStore();
    ps.setFromProject(f);
    const sizes = [];
    for (let i = 0; i < f.pageCount; i++) sizes.push(await WA.sheetPxSize(ps, i));
    const inFile = path.join(saveDir, 'cases.json');
    writeFileSync(inFile, JSON.stringify([{ kind: 'state', name: 'saved', sizes, metadata: f.metadata,
      measurements: f.measurements, annotations: f.annotations }]));
    try {
      const { stdout } = await run('python', ['-B', path.join(here, 'work-areas-python-truth.py'), DESKTOP_SRC, 'cases', inFile],
        { maxBuffer: 1 << 26, windowsHide: true, timeout: 300000, env: { ...process.env } });
      const a = JSON.parse(stdout).answers.saved;
      eq(`${L.name}: G. on the saved file the desktop's own proof and heal say nothing`, [a.said, a.heal], [[], '']);
      eq(`${L.name}: G. ...and take no tag off`, a.tags_after, a.tags_before);
      ok(`${L.name}: G. ...and change no record by value`, a.value_changed === false);
    } catch (err) {
      ok(`${L.name}: G. the desktop's proof and heal ran`, false, `${err.stdout || ''}${err.stderr || ''}${err.message}`);
    }
  } else {
    log('-- G. the desktop\'s heal on the saved file SKIPPED (set PTT_DESKTOP_SRC) --');
  }

  // ── J. a job the open-time proof puts right opens unsaved ──
  await go(`${ORIGIN}/index.html?nofsapi`);
  await sleep(800);
  await call('Page.setInterceptFileChooserDialog', { enabled: true });
  const chooser2 = once('Page.fileChooserOpened');
  const openAt2 = await at(`document.querySelector('.es-btn.primary')`);
  if (!ok(`${L.name}: J. "Open a .takeoff project" is on screen to tap`, !!openAt2)) return;
  const tapping2 = tap(openAt2[0], openAt2[1]);
  const fc2 = await Promise.race([chooser2, sleep(8000).then(() => null)]);
  if (!ok(`${L.name}: J. the tap opened the file chooser`, !!fc2)) return;
  await call('DOM.setFileInputFiles', { files: [MOVED_PATH], backendNodeId: fc2.backendNodeId });
  await tapping2;
  await call('Page.setInterceptFileChooserDialog', { enabled: false });
  for (let i = 0; i < 80; i++) {
    if (await evaluate(`!!(window.TakeoffApp && TakeoffApp.app.project.filePath === ${JSON.stringify(MOVED_NAME)}
      && TakeoffApp.app.project.pageCount === 2 && document.getElementById("progress").hidden)`)) break;
    await sleep(200);
  }
  await said(MOVED_WORDS, 'J. opening says the area the proof found on another sheet, in the desktop\'s words');
  // the sentence and the mark come from the same proof; watched a while, as
  // the sizes it needs are read in the background
  let j = null;
  for (let i = 0; i < 30; i++) {
    j = await evaluate(`(() => { const p = TakeoffApp.app.project;
      return { dirty: p.dirty, pages: (p.metadata.work_areas || []).map(r => r.page) }; })()`);
    if (j.dirty) break;
    await sleep(200);
  }
  await shot('14-moved-opened');
  eq(`${L.name}: J. the proof wrote Kitchen onto its sheet A1, and the job opens UNSAVED (the desktop's _unsaved)`,
    [j.pages, j.dirty], [[0, 1], true]);
  await sleep(1500);
  eq(`${L.name}: J. ...and stays unsaved (nothing after the open marks it saved)`,
    await evaluate('TakeoffApp.app.project.dirty'), true);
  await send('Target.closeTarget', { targetId });
}

try {
  if (!(await startChrome())) {
    console.log('SKIPPED: Chrome did not start');
    await finish(2);
  }
  await main();
} catch (err) {
  fails += 1;
  log(`FAIL the browser run: ${err.stack || err}`);
}

log(fails
  ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- by real taps on an iPad: a job opens outside its work areas, a double-tap goes in `
    + '(the smaller one wins), new work is filed in it, Leave, Undo and a page turn are said, the AREA row and a double-tap on a row go in, an area\'s report is its own, and the desktop heals nothing; a job the proof puts right opens unsaved');
await finish(fails ? 1 : 0);
