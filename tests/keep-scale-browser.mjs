// A NEW SHEET SCALE IN A REAL BROWSER, by real taps: his rule of 2026-11-30,
// for both programs -- "Every item keeps its scale, even if the sheet scale
// is changed." The desktop's own two-takeoff job (tests/data/two-takeoffs.takeoff,
// synthetic: sheets X1.0-X3.0, 1/4" = 10 px/ft) opened by a real tap on
// "Open a .takeoff project", Edit Mode by a real tap, at a desktop's width
// (mouse, the standard layout) and a phone's held upright (touch, the foot bar).
//
//   1. The scale box moved one step by a real key press: nothing is asked;
//      the sheet is at the new scale; every item on every sheet (another
//      takeoff's too) keeps its value, ppf and scale, and the save writes
//      every stamp as the file had it; one step in the history; the status
//      line says the items keep the scale they were drawn at.
//   2. Real taps on Undo and Redo: the scale goes and comes back, and the
//      scale box and its readout follow it.
//   3. A line drawn with the Measure tool by real taps: measured at the new
//      scale (its own ppf is the sheet's new one).
//   4. A corner of the old Slab dragged by a real drag: re-measured at ITS
//      OWN 10 px/ft (desktop _recalc_value), not at the sheet's new scale.
//   5. Three real Undos: the job as it was opened, the scale box too.
//
// Every layout in a Chrome of its own on a fresh profile, its service workers
// and caches cleared and the HTTP cache off, with proof the code came from
// this checkout over the network. Chrome or Edge is found at its usual place
// or at $CHROME; without one this SKIPS (exit 2).
// PTT_SHOTS=<folder> keeps a screenshot of each layout's moments there.
// Run: node tests/keep-scale-browser.mjs [WxH ...]
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pyFixed } from '../js/core/pyformat.js';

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

// ── the job: the desktop's own file ─────────
const jobDir = mkdtempSync(path.join(tmpdir(), 'ksb-job-'));
const JOB_PATH = path.join(jobDir, 'Two Takeoffs.takeoff');
copyFileSync(path.join(here, 'data', 'two-takeoffs.takeoff'), JOB_PATH);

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

// ── headless Chrome, a throw-away profile per layout, the DevTools protocol ──
// (one profile per layout: what one layout's edits leave on the device -- a
// draft of the job -- must not be offered to the next one's open)
let chrome = null;
let profile = null;
const profiles = [];
let ws = null;
const waiting = new Map();
const handlers = new Set();
let seq = 0;
// Every call answers within a minute or fails, naming itself: a protocol
// call that never returns must be a FAIL, never a run that never ends.
function send(method, params = {}, sessionId) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((res, rej) => {
    const t = setTimeout(() => { waiting.delete(id); rej(new Error(`${method}: no answer in 60 s`)); }, 60000);
    waiting.set(id, { res: v => { clearTimeout(t); res(v); }, rej: e => { clearTimeout(t); rej(e); } });
  });
}
/** A fresh Chrome on a fresh profile, connected; false when it did not start. */
async function startChrome() {
  profile = mkdtempSync(path.join(tmpdir(), 'tlb-'));
  profiles.push(profile);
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
async function stopChrome() {
  try { if (ws) await Promise.race([send('Browser.close'), sleep(2000)]); } catch { /* gone */ }
  try { ws?.close(); } catch { /* gone */ }
  ws = null;
  try { chrome?.kill(); } catch { /* gone */ }
  chrome = null;
  await sleep(300);
}
async function finish(code) {
  await stopChrome();
  server.close();
  await sleep(300);
  for (const d of [...profiles, jobDir]) {
    try { rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* locked */ }
  }
  process.exit(code);
}

const LAYOUTS = [
  { name: 'desktop', w: 1280, h: 800, touch: false, mobile: false, standard: true, zoom: 1.5 },
  // A phone held upright: the foot bar, the toolbars slid away.
  { name: 'phone', w: 375, h: 812, touch: true, mobile: true, zoom: 1.5 },
];

async function layout(L) {
  log(`\n-- ${L.name} ${L.w}x${L.h} (${L.touch ? 'touch' : 'mouse, the standard layout'}) --`);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, prm) => send(m, prm, sessionId);
  await call('Page.enable');
  await call('Network.enable');
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  await call('Emulation.setDeviceMetricsOverride', { width: L.w, height: L.h, deviceScaleFactor: 1, mobile: L.mobile });
  await call('Emulation.setTouchEmulationEnabled', L.touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await call('Page.addScriptToEvaluateOnNewDocument', {
    source: `try { localStorage.setItem('ptt.settings.v1', JSON.stringify(${JSON.stringify(L.standard ? { ui_mode: 'standard' } : {})})); } catch (e) {}`,
  });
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
    writeFileSync(path.join(SHOTS, `ks-${L.w}x${L.h}-${what}.png`), Buffer.from(r.data, 'base64'));
  };
  const mouse = (type, x, y, button = 'left', buttons = 0) => call('Input.dispatchMouseEvent',
    { type, x, y, button, buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const tap = async (x, y) => {
    if (L.touch) {
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await sleep(40);
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await mouse('mouseMoved', x, y, 'none');
      await mouse('mousePressed', x, y, 'left', 1);
      await sleep(30);
      await mouse('mouseReleased', x, y, 'left', 0);
    }
    await sleep(200);
  };
  /** A finger held still past the long press; a mouse's right-click (the desktop's). */
  const hold = async (x, y) => {
    if (L.touch) {
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      await sleep(800);
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await mouse('mouseMoved', x, y, 'none');
      await mouse('mousePressed', x, y, 'right', 2);
      await sleep(30);
      await mouse('mouseReleased', x, y, 'right', 0);
    }
    await sleep(300);
  };
  const drag = async (x0, y0, x1, y1, steps = 10) => {
    if (L.touch) {
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
      for (let i = 1; i <= steps; i++) {
        await sleep(25);
        await call('Input.dispatchTouchEvent', { type: 'touchMove',
          touchPoints: [{ x: x0 + (x1 - x0) * i / steps, y: y0 + (y1 - y0) * i / steps, id: 1 }] });
      }
      await sleep(150);
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await mouse('mouseMoved', x0, y0, 'none');
      await mouse('mousePressed', x0, y0, 'left', 1);
      for (let i = 1; i <= steps; i++) {
        await sleep(20);
        await mouse('mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, 'left', 1);
      }
      await mouse('mouseReleased', x1, y1, 'left', 0);
    }
    await sleep(300);
  };
  const key = async (k, code, vk) => {
    await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk });
    await sleep(100);
  };
  /** The centre of what `expr` finds, if it is on screen and nothing covers it: [x, y] or null. */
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
  /** A point of the element by id that nothing covers, along its middle row (a scrim under a drawer). */
  const tapFree = async (id, label) => {
    const c = await evaluate(`(() => { const e = document.getElementById(${JSON.stringify(id)});
      const r = e.getBoundingClientRect(); const y = r.top + r.height / 2;
      for (let x = r.left + 4; x < r.right; x += 8) if (document.elementFromPoint(x, y) === e) return [x, y];
      return null; })()`);
    if (!ok(`${L.name}: ${label} is on screen to tap`, !!c)) return false;
    await tap(c[0], c[1]);
    return true;
  };
  /** The toolbars, slid away, brought down as a mouse brings them (to the top edge). */
  const pullDown = async () => {
    const away = await evaluate(`(() => { const a = document.getElementById('app');
      return a.classList.contains('chrome-float') && !a.classList.contains('chrome-open'); })()`);
    if (!away) return;
    if (L.touch) {
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: L.w / 2, y: 2, id: 1 }] });
      for (let i = 1; i <= 8; i++) {
        await sleep(25);
        await call('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: L.w / 2, y: 2 + 20 * i, id: 1 }] });
      }
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await mouse('mouseMoved', L.w / 2, 1, 'none');
    }
    await sleep(500);
  };

  // ── a clean slate: no worker, no cache, no storage, the page loaded fresh ──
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
  ok(`${L.name}: the page and main.js came over the network from this checkout, no worker in front of them`,
    fresh.nav && fresh.js, fresh);
  eq(`${L.name}: ...and the main.js served is the one on disk`, fresh.served,
    readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8').length);

  // ── the job opened by a real tap on "Open a .takeoff project" ──
  await call('Page.setInterceptFileChooserDialog', { enabled: true });
  const chooser = once('Page.fileChooserOpened');
  const openAt = await at(`document.querySelector('.es-btn.primary')`);
  if (!ok(`${L.name}: "Open a .takeoff project" is on screen to tap`, !!openAt)) return;
  const tapping = tap(openAt[0], openAt[1]);
  const fc = await Promise.race([chooser, sleep(8000).then(() => null)]);
  if (!ok(`${L.name}: the tap opened the file chooser`, !!fc)) return;
  await call('DOM.setFileInputFiles', { files: [JOB_PATH], backendNodeId: fc.backendNodeId });
  await tapping;
  for (let i = 0; i < 60; i++) {
    if (await evaluate('!!(window.TakeoffApp && TakeoffApp.app.project.pageCount === 3 && document.getElementById("progress").hidden)')) break;
    await sleep(200);
  }
  await sleep(600);
  await call('Page.setInterceptFileChooserDialog', { enabled: false });
  // Edit Mode, by a real tap on its button (a scale is set only there)
  await pullDown();
  await tapOn(L.mobile ? `document.getElementById('mbarMode')` : `document.getElementById('modeBtn')`, 'Edit Mode');
  for (let i = 0; i < 20 && !(await evaluate('TakeoffApp.app.editing')); i++) await sleep(150);
  if (!ok(`${L.name}: Edit Mode is on`, await evaluate('TakeoffApp.app.editing'))) return;


  // What the job holds: every item on every sheet, with what a scale could move.
  const read = () => evaluate(`(() => { const p = TakeoffApp.app.project;
    const on = k => (p.measurements[k] || []).map(m => [m.name || m.type, m.type, m.value ?? null, m.own_value ?? null,
      m.ppf ?? null, m.scale ?? null, m.scale_label ?? null]);
    const saved = p.buildSaveMetadata().measurements;
    return { page: TakeoffApp.app.currentPage, x1: on(0), x2: on(1), x3: on(2), sheet: p.pagePpf(0), doc: p.documentPpf,
      dirty: p.dirty, changes: p.changeCount, undo: p._undo.length, top: (p._undo[p._undo.length - 1] || {}).label || '',
      stamps: Object.keys(saved).sort().map(k => [k, saved[k].map(m => [m.name || m.type, m.value ?? null, m.ppf ?? null,
        m.scale ?? null])]),
      status: document.getElementById('statusText').textContent,
      sel: document.getElementById('scaleSelect').value,
      ro: document.getElementById('scaleReadout').textContent,
      dialog: [...document.querySelectorAll('#modal .modal-layer')].length }; })()`);
  const s0 = await read();
  ok(`${L.name}: the job is open on X1.0, nothing unsaved`, s0.page === 0 && s0.dirty === false && s0.dialog === 0, s0);
  const slab0 = s0.x1.find(r => r[0] === 'Slab');
  eq(`${L.name}: Slab on X1.0 is 12 sq ft at the job's 1/4" (10 px/ft)`, slab0 && [slab0[2], slab0[4]], [12, 10]);
  ok(`${L.name}: ...and the file's own stamps go back out as they came (10 px/ft on every scaled item)`,
    JSON.stringify(s0.stamps).includes('["Slab",12,10,"1/4\\""]'), s0.stamps);

  // ── 1. the scale box: one real key press picks the next scale. Nothing is asked. ──
  await pullDown();
  const where = L.mobile || await at(`document.getElementById('scaleSelect')`);
  ok(`${L.name}: the scale box is on screen, nothing over it`, !!where);
  // a headless page has no window focus of its own: given one, as a window
  // he is working in has, so the box can hold the keyboard
  await call('Emulation.setFocusEmulationEnabled', { enabled: true });
  await evaluate(`document.getElementById('scaleSelect').focus(); true`);
  await key('ArrowDown', 'ArrowDown', 40);
  await sleep(600);
  const s1 = await read();
  const NEW = Number(s1.sel);
  ok(`${L.name}: a scale picked with a real key asks nothing`, s1.dialog === 0, s1);
  ok(`${L.name}: ...the sheet is at the new scale for new measurements`, s1.sheet === NEW && NEW !== 10 && NEW > 0,
    { sheet: s1.sheet, sel: s1.sel });
  eq(`${L.name}: ...every item on every sheet keeps its value, ppf and scale (another takeoff's too)`,
    [s1.x1, s1.x2, s1.x3], [s0.x1, s0.x2, s0.x3]);
  eq(`${L.name}: ...and the save writes every stamp as the file had it`, s1.stamps, s0.stamps);
  eq(`${L.name}: ...one step in the history, unsaved`, [s1.undo - s0.undo, s1.top, s1.dirty], [1, 'Set sheet scale', true]);
  ok(`${L.name}: ...the status line says the items keep the scale they were drawn at`,
    /for new measurements\. Items already on this sheet keep the scale they were drawn at\./.test(s1.status), s1.status);
  ok(`${L.name}: ...the scale readout shows the new scale`, s1.ro !== s0.ro && s1.ro.includes(pyFixed(NEW, 2)), s1.ro);
  await shot('scale-set');

  /** An element of the toolbars where a finger can tap it: the toolbars pulled down, its row scrolled. */
  const reachEl = async btn => {
    for (let i = 0; i < 8; i++) {
      const r = await evaluate(`(() => { const r = ${btn}.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; })()`);
      if (r[3] <= 2) { await pullDown(); continue; }
      if (r[0] >= 4 && r[1] <= L.w - 4) return true;
      const y = (r[2] + r[3]) / 2;
      const dx = Math.max(-L.w * 0.6, Math.min(L.w * 0.6, (r[0] + r[1]) / 2 - L.w / 2));
      await drag(L.w / 2 + dx / 2, y, L.w / 2 - dx / 2, y);
      // ...and still before the tap: a row still gliding takes it on another button
      let last = '';
      for (let k = 0; k < 20; k++) {
        const now = String(await evaluate(`${btn}.getBoundingClientRect().left`));
        if (now === last) break;
        last = now;
        await sleep(100);
      }
    }
    return false;
  };
  /** A toolbar button (Undo, Redo) brought where a finger can tap it, and tapped. */
  const tapBar = async (id, label) => {
    await reachEl(`document.getElementById('${id}')`);
    return tapOn(`document.getElementById('${id}')`, label);
  };

  // ── 2. Undo and Redo by real taps: the scale box and the readout follow ──
  await tapBar('undoBtn', 'Undo');
  await sleep(400);
  const s2 = await read();
  eq(`${L.name}: one Undo puts the sheet's scale back, every item as it was`,
    [s2.sheet, s2.x1, s2.x2, s2.undo], [s0.sheet, s0.x1, s0.x2, s0.undo]);
  eq(`${L.name}: ...the scale box and the scale readout show the sheet's own scale again`, [s2.sel, s2.ro], [s0.sel, s0.ro]);
  ok(`${L.name}: ...and the status line no longer says the sheet is set to the scale just undone`,
    !/Sheet scale set to/.test(s2.status), s2.status);
  await tapBar('redoBtn', 'Redo');
  await sleep(400);
  const s3 = await read();
  eq(`${L.name}: one Redo: the new scale again, every item still as it was`,
    [s3.sheet, s3.x1, s3.x2, s3.undo], [NEW, s0.x1, s0.x2, s1.undo]);
  eq(`${L.name}: ...and the scale box and the readout show it`, [s3.sel, s3.ro], [s1.sel, s1.ro]);
  ok(`${L.name}: ...and the status line names no scale but the one the sheet has`,
    !/Sheet scale set to/.test(s3.status) || s3.status === s1.status, s3.status);

  // ── 3. a new line drawn after it, by real taps: measured at the new scale ──
  const place = () => evaluate(`(() => { TakeoffApp.viewport.setZoomAt(0, 0, ${L.zoom});
    TakeoffApp.viewport.centerOn(${L.mobile ? 60 : 120}, ${L.mobile ? 60 : 120}); TakeoffApp.requestDraw(); return true; })()`);
  /** A point of X1.0 (page pixels) on screen, and whether the canvas is what is under it. */
  const onSheet = (px, py) => evaluate(`(() => { const c = document.getElementById('canvas');
    const b = c.getBoundingClientRect(); const [sx, sy] = TakeoffApp.viewport.toScreen(${px}, ${py});
    const x = b.left + sx, y = b.top + sy;
    const hit = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null;
    return { x, y, canvas: hit === c }; })()`);
  const reach = mode => reachEl(`document.querySelector('#toolButtons [data-mode="${mode}"]')`);
  if (ok(`${L.name}: the Measure button can be brought on screen`, await reach('distance'))) {
    await tapOn(`document.querySelector('#toolButtons [data-mode="distance"]')`, 'the Measure button');
    await sleep(400);
  }
  ok(`${L.name}: ...the Measure tool is on`, await evaluate(`TakeoffApp.controller.mode`) === 'distance');
  await place();
  await sleep(300);
  const n0 = (await read()).x1.length;
  const a = await onSheet(20, 120);
  const b = await onSheet(80, 120);
  if (ok(`${L.name}: the two ends of the new line are on screen, the canvas under them`, a.canvas && b.canvas, { a, b })) {
    await tap(a.x, a.y);
    await tap(b.x, b.y);
    await sleep(400);
    // the form it asks (a name): answered with Enter
    if (await evaluate(`!!document.querySelector('.modal-layer:not(.behind) .dlg')`)) {
      await key('Enter', 'Enter', 13);
      await sleep(400);
    }
  }
  const line = await evaluate(`(() => { const l = TakeoffApp.app.project.measurements[0] || [];
    const m = l[l.length - 1]; return { n: l.length, type: m.type, value: m.value, ppf: m.ppf, scale_label: m.scale_label,
      len: Math.hypot(m.points[1][0] - m.points[0][0], m.points[1][1] - m.points[0][1]) }; })()`);
  ok(`${L.name}: a new line is on X1.0`, line.n === n0 + 1 && line.type === 'distance', line);
  ok(`${L.name}: ...measured at the new scale: its own ppf is the sheet's new one, its length its pixels over it`,
    line.ppf === NEW && Math.abs(line.value - line.len / NEW) < 1e-9, { line, NEW });
  const s4 = await read();
  eq(`${L.name}: ...and every old item still as it was`, [s4.x1.slice(0, n0), s4.x2], [s0.x1, s0.x2]);
  await shot('new-line');

  // ── 4. a corner of the old Slab dragged, by a real drag: re-measured at ITS OWN 10 px/ft ──
  if (await evaluate(`TakeoffApp.controller.mode`) !== 'pan') await key('Escape', 'Escape', 27);
  if (await evaluate(`TakeoffApp.controller.mode`) !== 'pan') {
    await evaluate(`TakeoffApp.controller.setMode('pan'); true`);
  }
  await place();
  await sleep(300);
  const c = await onSheet(10, 10);
  if (ok(`${L.name}: Slab's corner is on screen, the canvas under it`, c.canvas, c)) {
    await drag(c.x, c.y, c.x - 30, c.y - 24);
  }
  const slab = await evaluate(`(() => { const m = TakeoffApp.app.project.measurements[0].find(x => x.name === 'Slab');
    let a = 0; const p = m.points; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
      a += x0 * y1 - x1 * y0; } return { pts: JSON.stringify(p), area: Math.abs(a) / 2, value: m.value, ppf: m.ppf,
      scale: m.scale, label: m.scale_label }; })()`);
  ok(`${L.name}: the drag moved Slab's corner`, slab.pts !== JSON.stringify([[10, 10], [50, 10], [50, 40], [10, 40]]), slab);
  ok(`${L.name}: ...and re-measured it at its own 10 px/ft, not the sheet's ${pyFixed(NEW, 2)}`,
    slab.ppf === 10 && slab.scale === '1/4"' && Math.abs(slab.value - slab.area / 100) < 1e-9
      && Math.abs(slab.value - slab.area / (NEW * NEW)) > 1, { slab, NEW });
  await shot('slab-dragged');

  // ── 5. Undo, by real taps, back to before the scale: the box follows ──
  for (let i = 0; i < 3; i++) {
    await tapBar('undoBtn', `Undo ${i + 1}`);
    await sleep(400);
  }
  const s5 = await read();
  eq(`${L.name}: three Undos (the drag, the line, the scale): the job as it was opened`,
    [s5.sheet, s5.x1, s5.x2, s5.x3, s5.stamps, s5.undo], [s0.sheet, s0.x1, s0.x2, s0.x3, s0.stamps, s0.undo]);
  eq(`${L.name}: ...the scale box and the readout show the sheet's own scale`, [s5.sel, s5.ro], [s0.sel, s0.ro]);
  await send('Target.closeTarget', { targetId });
}

try {
  const only = process.argv.slice(2);
  for (const L of LAYOUTS) {
    if (only.length && !only.includes(`${L.w}x${L.h}`)) continue;
    if (!(await startChrome())) {
      console.log('SKIPPED: Chrome did not start');
      await finish(2);
    }
    try {
      await layout(L);
    } catch (err) {
      ok(`${L.name}: ran to the end`, false, err.stack || String(err));
    }
    await stopChrome();
  }
} catch (err) {
  fails += 1;
  log(`FAIL the browser run: ${err.stack || err}`);
}

log(fails
  ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- by real taps on a desktop and a phone: a new sheet scale asks nothing and changes `
    + 'no item, a new line is measured at it, an old shape dragged keeps its own, and Undo puts the scale box back');
await finish(fails ? 1 : 0);
