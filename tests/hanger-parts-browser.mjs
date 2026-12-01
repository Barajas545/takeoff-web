// ONE HANGER LINE FOR TWO PURPOSES, IN A REAL BROWSER, by real taps (desktop
// round 9: framing_parts). The desktop's own job (tests/data/hanger-parts.takeoff,
// made by `desktop-round-trip.py make-parts`: synthetic, sheets X1.0-X2.0) of
// two-room floors with a crawl hatch and a typed opening. Its ONE hanger line
// serves the hatch and the tail joists on Floor H and Floor Q (it carries
// framing_parts, the hangers of each purpose); on Floor T the tails were
// left out alone, on Floor X they carry an extra alone, on Floor E the
// combined row was left out. Opened by a real tap on "Open a .takeoff
// project", Edit Mode by a real tap, at a desktop's width (mouse, the
// standard layout) and a phone's held upright (touch, the foot bar).
//
//   1. Every floor's Materials window, opened by a real tap on its row's
//      materials button: its rows are the file's lines, name, purpose and
//      number, in order; Floor E's says both purposes of its one line were
//      left out on the desktop.
//   2. Floor H's combined row removed by a real tap on its remove button, and
//      OK: the line goes, its ONE key is remembered (what the desktop's own
//      Materials manager writes: tests/desktop-round-trip.mjs section 10
//      proves the desktop reopens it the same), one undo step.
//   3. Floor Q's combined row edited by real taps, 13 typed: an override of
//      13, its framing_parts exactly as the desktop wrote them.
//   4. The save writes every other line, framing_parts too, as the file had
//      it; two real Undos give the job as it was opened.
//
// Every layout in a Chrome of its own on a fresh profile, its service workers
// and caches cleared and the HTTP cache off, with proof the code came from
// this checkout over the network. Chrome or Edge is found at its usual place
// or at $CHROME; without one this SKIPS (exit 2).
// PTT_SHOTS=<folder> keeps a screenshot of each layout's moments there.
// Run: node tests/hanger-parts-browser.mjs [WxH ...]
// Run: node tests/keep-scale-browser.mjs [WxH ...]
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pyG } from '../js/core/pyformat.js';
import { openProject } from '../js/core/takeoff-file.js';
import { lineKey } from '../js/core/framing-lines.js';
import { framingNotes } from '../js/ui/assemblies.js';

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
const jobDir = mkdtempSync(path.join(tmpdir(), 'hpb-job-'));
const JOB_PATH = path.join(jobDir, 'Hanger Parts.takeoff');
copyFileSync(path.join(here, 'data', 'hanger-parts.takeoff'), JOB_PATH);

// What the file holds, read by this app's own reader in node: each floor's
// lines [name, purpose, qty, qty_override, framing_parts] and the decisions
// beside them; the key Remove must remember; the words for Floor E.
const FX = await openProject(new Blob([readFileSync(JOB_PATH)]));
const FLOOR_ITEMS = {};
for (const lst of Object.values(FX.measurements)) {
  for (const m of lst || []) if (!m.group_child && /^Floor [HQTXE]$/.test(m.name || '')) FLOOR_ITEMS[m.name] = m;
}
const FILE = {};
for (const n of ['Floor H', 'Floor Q', 'Floor T', 'Floor X', 'Floor E']) {
  const m = FLOOR_ITEMS[n];
  FILE[n] = { lines: (m.associated_items || []).map(l => [l.name, l.purpose, l.qty, l.qty_override ?? null,
    l.framing_parts ?? null]), sup: m.framing_suppressed ?? null, adds: m.framing_line_adds ?? null,
  exc: m.framing_excluded ?? null };
}
const KEY_H = lineKey(FLOOR_ITEMS['Floor H'].associated_items.find(l => Array.isArray(l.framing_parts)));
const LEFT_OUT_E = framingNotes(FLOOR_ITEMS['Floor E']).find(t => /Do not include/.test(t));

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
  profile = mkdtempSync(path.join(tmpdir(), 'hpb-'));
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
    writeFileSync(path.join(SHOTS, `hp-${L.w}x${L.h}-${what}.png`), Buffer.from(r.data, 'base64'));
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
    if (await evaluate('!!(window.TakeoffApp && TakeoffApp.app.project.pageCount === 2 && document.getElementById("progress").hidden)')) break;
    await sleep(200);
  }
  await sleep(600);
  await call('Page.setInterceptFileChooserDialog', { enabled: false });
  // Edit Mode, by a real tap on its button (a scale is set only there)
  await pullDown();
  await tapOn(L.mobile ? `document.getElementById('mbarMode')` : `document.getElementById('modeBtn')`, 'Edit Mode');
  for (let i = 0; i < 20 && !(await evaluate('TakeoffApp.app.editing')); i++) await sleep(150);
  if (!ok(`${L.name}: Edit Mode is on`, await evaluate('TakeoffApp.app.editing'))) return;


  // ── the job: what the file holds, read here by this app's own reader ──
  const FLOORS = ['Floor H', 'Floor Q', 'Floor T', 'Floor X', 'Floor E'];
  const state = () => evaluate(`(() => { const p = TakeoffApp.app.project; const items = {};
    for (const [, m] of p.allItems()) if (!m.group_child && ${JSON.stringify(FLOORS)}.includes(m.name)) {
      items[m.name] = { lines: (m.associated_items || []).map(l => [l.name, l.purpose, l.qty, l.qty_override ?? null,
        l.framing_parts ?? null]), sup: m.framing_suppressed ?? null, adds: m.framing_line_adds ?? null,
        exc: m.framing_excluded ?? null }; }
    const saved = p.buildSaveMetadata();
    return { items, saved: saved.measurements, dirty: p.dirty, undo: p._undo.length,
      top: (p._undo[p._undo.length - 1] || {}).label || '', dialog: document.querySelectorAll('#modal .modal-layer').length,
      pages: p.pageCount }; })()`);
  const s0 = await state();
  ok(`${L.name}: the job is open, nothing unsaved, no window up`, s0.dirty === false && s0.dialog === 0 && s0.pages === 2, s0);
  eq(`${L.name}: ...its floors' lines are the file's, framing_parts too`, s0.items, FILE);
  const combinedOf = name => (s0.items[name].lines.findIndex(l => Array.isArray(l[4])));
  ok(`${L.name}: ...Floor H and Floor Q have ONE hanger line for the hatch and the tails`,
    combinedOf('Floor H') >= 0 && combinedOf('Floor Q') >= 0);

  // ── 1. each floor's Materials window, opened by a real tap ──
  const top = `document.querySelector('#modal .modal-layer:last-child .dlg')`;
  const itemsOpen = async () => {
    if (!L.mobile) return;
    const shown = await evaluate(`(() => { const l = document.getElementById('itemList');
      const r = l.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1
        && document.elementFromPoint(r.left + r.width / 2, r.top + 8) !== null
        && l.contains(document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2))); })()`);
    if (shown) return;
    await tapOn(`document.querySelector('.mbar-btn[data-act="toggle-items"]')`, 'the foot bar\'s Items');
    await sleep(450);
  };
  const openMats = async name => {
    await itemsOpen();
    // the mouse off the top edge (where it pulled the toolbars down for Edit
    // Mode), as his hand leaves it: the slid-down toolbars go back up
    if (!L.touch) await mouse('mouseMoved', L.w / 2, L.h / 2, 'none');
    const row = `(() => { const m = [...TakeoffApp.app.project.allItems()].map(x => x[1])
      .find(x => x.name === ${JSON.stringify(name)} && !x.group_child);
      return document.querySelector('#itemList .row[data-id="' + m._uid + '"] .acts .act'); })()`;
    // (the list is built again as the job settles: wait for the row to be
    // there, scrolled to, and nothing over its button)
    for (let i = 0; i < 30; i++) {
      await evaluate(`(() => { const b = ${row}; if (b) b.closest('.row').scrollIntoView({ block: 'center' }); return !!b; })()`);
      await sleep(150);
      if (await at(row)) break;
    }
    if (!(await at(row))) {
      // what is over it, said with the failure below
      log(`  ${L.name}: over ${name}'s button: ` + await evaluate(`(() => { const b = ${row}; if (!b) return 'no button';
        const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return JSON.stringify([r.left, r.top, r.width, r.height, innerWidth, innerHeight,
          t ? t.tagName + '#' + t.id + '.' + t.className : null]); })()`));
    }
    if (!(await tapOn(row, `${name}'s materials button`))) return false;
    for (let i = 0; i < 20 && !(await evaluate(`!!${top} && ${top}.querySelector('.dlg-head').textContent === 'Associated Materials'`)); i++) {
      await sleep(150);
    }
    return ok(`${L.name}: ${name}'s Materials window is up`,
      await evaluate(`!!${top} && ${top}.querySelector('.dlg-head').textContent === 'Associated Materials'`));
  };
  /** The window's rows as it shows them: [name, its purpose and notes line, the number column]. */
  const shownRows = () => evaluate(`[...${top}.querySelectorAll('tbody tr')].filter(tr => tr.children.length > 1)
    .map(tr => [tr.children[0].firstChild.textContent, tr.children[1].firstChild.textContent])`);
  const footButton = (label) => `[...${top}.querySelectorAll('.dlg-foot button')].find(b => b.textContent === ${JSON.stringify(label)})`;
  const tapFoot = async (label, what) => {
    await evaluate(`(() => { const b = ${footButton(label)}; if (b) b.scrollIntoView({ block: 'nearest' }); return true; })()`);
    return tapOn(footButton(label), what);
  };
  for (const name of FLOORS) {
    if (!(await openMats(name))) continue;
    const rows = await shownRows();
    eq(`${L.name}: ${name}: the window lists the file's lines, by name and number, in order`,
      rows.map(([n, q]) => [n, q]), FILE[name].lines.map(l => [l[0], pyG(l[2])]));
    if (name === 'Floor E') {
      const said = await evaluate(`[...${top}.querySelectorAll('.dlg-body > div > .hint, .dlg-body .hint')].map(e => e.textContent)`);
      ok(`${L.name}: ...Floor E's says both purposes of its one hanger line were left out on the desktop`,
        said.includes(LEFT_OUT_E), said);
    }
    await shot(`mats-${name.replace(' ', '')}`);
    await tapFoot('Cancel', `${name}'s Cancel`);
    await sleep(300);
  }
  eq(`${L.name}: ...looking wrote nothing`, [(await state()).dirty, (await state()).undo], [false, s0.undo]);

  // ── 2. Floor H's combined row removed by a real tap, and OK ──
  const rowButton = (i, glyph) => `${top}.querySelectorAll('tbody tr')[${i}].querySelector('td:last-child button[title="${glyph}"]')`;
  if (await openMats('Floor H')) {
    const i = combinedOf('Floor H');
    // (a phone's window is narrower than the table: the row swiped sideways to its buttons)
    await evaluate(`(() => { ${rowButton(i, 'Remove')}.scrollIntoView({ block: 'center', inline: 'center' }); return true; })()`);
    await sleep(200);
    await tapOn(rowButton(i, 'Remove'), 'the combined row\'s remove button');
    await sleep(250);
    eq(`${L.name}: the combined row is gone from the window`, (await shownRows()).length, FILE['Floor H'].lines.length - 1);
    await tapFoot('OK', 'OK');
    await sleep(400);
  }
  const s2 = await state();
  eq(`${L.name}: Floor H: the line is gone; its ONE key is remembered, as the desktop's Materials manager writes it`,
    [s2.items['Floor H'].lines, s2.items['Floor H'].sup],
    [FILE['Floor H'].lines.filter((_, k) => k !== combinedOf('Floor H')), [KEY_H]]);
  eq(`${L.name}: ...one undo step, unsaved; no window left up`, [s2.undo - s0.undo, s2.top, s2.dirty, s2.dialog],
    [1, 'Materials', true, 0]);
  await shot('removed');

  // ── 3. Floor Q's combined row: 13 typed over it by real taps ──
  if (await openMats('Floor Q')) {
    const i = combinedOf('Floor Q');
    // (a phone's window is narrower than the table: the row swiped sideways to its buttons)
    await evaluate(`(() => { ${rowButton(i, 'Edit')}.scrollIntoView({ block: 'center', inline: 'center' }); return true; })()`);
    await sleep(200);
    await tapOn(rowButton(i, 'Edit'), 'the combined row\'s edit button');
    for (let k = 0; k < 20 && !(await evaluate(`${top}.querySelector('.dlg-head').textContent === 'Edit Material'`)); k++) await sleep(150);
    const qty = `${top}.querySelector('input[type="number"][step="0.001"]')`;
    if (ok(`${L.name}: the line's form is up`, await evaluate(`!!${qty}`))) {
      await evaluate(`(() => { ${qty}.scrollIntoView({ block: 'center' }); return true; })()`);
      await tapOn(qty, 'the Quantity box');
      await evaluate(`(() => { ${qty}.select(); return true; })()`);
      await call('Input.insertText', { text: '13' });
      await sleep(150);
      await tapFoot('OK', 'the form\'s OK');
      await sleep(400);
      eq(`${L.name}: ...the window shows 13 on that row`, (await shownRows())[i], [FILE['Floor Q'].lines[i][0], '13']);
      await tapFoot('OK', 'OK');
      await sleep(400);
    }
  }
  const s3 = await state();
  const q3 = s3.items['Floor Q'].lines[combinedOf('Floor Q')];
  eq(`${L.name}: Floor Q: an override of 13 on its line, its framing_parts exactly as the desktop wrote them`,
    [q3[2], q3[3], q3[4]], [13, 13, FILE['Floor Q'].lines[combinedOf('Floor Q')][4]]);
  eq(`${L.name}: ...nothing else of it moved; the other floors as the file had them`,
    [s3.items['Floor Q'].lines.filter((_, k) => k !== combinedOf('Floor Q')), s3.items['Floor Q'].sup,
      s3.items['Floor T'], s3.items['Floor X'], s3.items['Floor E']],
    [FILE['Floor Q'].lines.filter((_, k) => k !== combinedOf('Floor Q')), null,
      FILE['Floor T'], FILE['Floor X'], FILE['Floor E']]);
  await shot('typed');

  // ── 4. the save, and two real Undos ──
  const linesOf = meas => JSON.stringify(Object.keys(meas).sort().map(k => meas[k]
    .filter(m => !m.group_child && FLOORS.includes(m.name) && !['Floor H', 'Floor Q'].includes(m.name))
    .map(m => [m.name, m.associated_items, m.framing_excluded ?? null, m.framing_line_adds ?? null])));
  eq(`${L.name}: the save writes the untouched floors' lines and decisions as the file had them`,
    linesOf(s3.saved), linesOf(s0.saved));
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
  const undoOnce = async n => {
    if (L.mobile) {      // the Items drawer shut first: the toolbars are under it
      const open = await evaluate(`document.getElementById('itemsPanel').classList.contains('mopen')`);
      if (open) { await tapOn(`document.querySelector('.mbar-btn[data-act="toggle-items"]')`, 'the foot bar\'s Items'); await sleep(450); }
    }
    return tapBar('undoBtn', `Undo ${n}`);
  };
  for (let n = 1; n <= 2; n++) {
    await undoOnce(n);
    await sleep(400);
  }
  const s4 = await state();
  eq(`${L.name}: two real Undos: the job as it was opened, line for line`, [s4.items, s4.undo], [s0.items, s0.undo]);
  eq(`${L.name}: ...and its save is the opened one's`, JSON.stringify(s4.saved), JSON.stringify(s0.saved));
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
  : `\nAll ${checks} checks pass -- by real taps on a desktop and a phone: one hanger line for two purposes is listed `
    + 'as the desktop left it, removed and typed over as the desktop writes it, saved exactly, and undone');
await finish(fails ? 1 : 0);
