// THE PRICE OF ONE BOX, IN A REAL BROWSER, by real taps (desktop 3.09: a
// counted nail or screw line is priced by the box). The desktop's own job
// (tests/data/box-price.takeoff, made by `desktop-round-trip.py make-r10`
// before that gave Floor B's counted line a price of its own -- here it has
// none: synthetic, sheets X1.0-X2.0) of floors with round 10's keys, whose Floor O
// counts its nails and has $45.00 a box of 2,500 on its 16d line (stored per
// nail: 0.018). Opened by a real tap on "Open a .takeoff project", Edit Mode
// by a real tap, at a desktop's width (mouse) and a phone's held upright
// (touch, the foot bar).
//
//   1. Floor O's Materials window, opened by a real tap: the 16d row says
//      "$45.00 per box of 2,500 (this item: $...)".
//   2. Its Edit form, by a real tap: the box is called "Box price", shows
//      45.00, says "per box of 2,500", and its Unit is a count it will not
//      change. OK untouched, OK: the stored price is the file's, exactly.
//   3. 50 typed in the box by real keys, OK, OK: stored per nail, 50 / 2,500;
//      the row says $50.00 per box; the Quantity Summary charges whole boxes
//      at $50.00 and says the items' share.
//   4. Real Undos give the job as it was opened, and its save is the file's.
//
// Every layout in a Chrome of its own on a fresh profile, its service workers
// and caches cleared and the HTTP cache off, with proof the code came from
// this checkout over the network. Chrome or Edge is found at its usual place
// or at $CHROME; without one this SKIPS (exit 2).
// Run: node tests/box-price-browser.mjs [WxH ...]
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pyG } from '../js/core/pyformat.js';
import { openProject } from '../js/core/takeoff-file.js';
import { countedBoxOf, countedBoxPrice, boxPriceWords, countWords } from '../js/core/framing-lines.js';
import { money } from '../js/ui/report-html.js';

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
const jobDir = mkdtempSync(path.join(tmpdir(), 'bpb-job-'));
const JOB_PATH = path.join(jobDir, 'Box Price.takeoff');
copyFileSync(path.join(here, 'data', 'box-price.takeoff'), JOB_PATH);
const FX = await openProject(new Blob([readFileSync(JOB_PATH)]));
const FLOOR_O = [...Object.values(FX.measurements)].flat().find(m => m && !m.group_child && m.name === 'Floor O');
const NAIL_AT = FLOOR_O.associated_items.findIndex(l => countedBoxOf(l) > 0 && /^16d gun nail/.test(l.name));
const NAIL = FLOOR_O.associated_items[NAIL_AT];
if (!(NAIL && countedBoxPrice(NAIL) === 45)) {
  console.log('FAIL the fixture: Floor O\'s 16d line is not $45.00 a box');
  process.exit(1);
}
const PER = NAIL.box_of;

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
  profile = mkdtempSync(path.join(tmpdir(), 'bpb-'));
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
    writeFileSync(path.join(SHOTS, `bp-${L.w}x${L.h}-${what}.png`), Buffer.from(r.data, 'base64'));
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


  // ── the job, as this app holds it ──
  const state = () => evaluate(`(() => { const p = TakeoffApp.app.project;
    const m = [...p.allItems()].map(x => x[1]).find(x => !x.group_child && x.name === 'Floor O');
    const l = m.associated_items[${NAIL_AT}];
    return { uc: l.unit_cost, unit: l.unit, box: l.box_of, lines: JSON.stringify(m.associated_items),
      saved: JSON.stringify(p.buildSaveMetadata().measurements), dirty: p.dirty, undo: p._undo.length,
      dialog: document.querySelectorAll('#modal .modal-layer').length }; })()`);
  const s0 = await state();
  ok(`${L.name}: the job is open, nothing unsaved, no window up`, s0.dirty === false && s0.dialog === 0, s0);
  eq(`${L.name}: ...the 16d line holds its price per nail, as the file has it`, [s0.uc, s0.unit, s0.box],
    [NAIL.unit_cost, NAIL.unit, PER]);

  const top = `document.querySelector('#modal .modal-layer:last-child .dlg')`;
  const itemsOpen = async () => {
    if (!L.mobile) return;
    const shown = await evaluate(`(() => { const l = document.getElementById('itemList');
      const r = l.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth + 1
        && l.contains(document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2))); })()`);
    if (shown) return;
    await tapOn(`document.querySelector('.mbar-btn[data-act="toggle-items"]')`, 'the foot bar\'s Items');
    await sleep(450);
  };
  const openMats = async () => {
    await itemsOpen();
    if (!L.touch) await mouse('mouseMoved', L.w / 2, L.h / 2, 'none');
    const row = `(() => { const m = [...TakeoffApp.app.project.allItems()].map(x => x[1])
      .find(x => x.name === 'Floor O' && !x.group_child);
      return document.querySelector('#itemList .row[data-id="' + m._uid + '"] .acts .act'); })()`;
    for (let i = 0; i < 30; i++) {
      await evaluate(`(() => { const b = ${row}; if (b) b.closest('.row').scrollIntoView({ block: 'center' }); return !!b; })()`);
      await sleep(150);
      if (await at(row)) break;
    }
    if (!(await tapOn(row, 'Floor O\'s materials button'))) return false;
    for (let i = 0; i < 20 && !(await evaluate(`!!${top} && ${top}.querySelector('.dlg-head').textContent === 'Associated Materials'`)); i++) {
      await sleep(150);
    }
    return ok(`${L.name}: Floor O's Materials window is up`,
      await evaluate(`!!${top} && ${top}.querySelector('.dlg-head').textContent === 'Associated Materials'`));
  };
  const footButton = label => `[...${top}.querySelectorAll('.dlg-foot button')].find(b => b.textContent === ${JSON.stringify(label)})`;
  const tapFoot = async (label, what) => {
    await evaluate(`(() => { const b = ${footButton(label)}; if (b) b.scrollIntoView({ block: 'nearest' }); return true; })()`);
    return tapOn(footButton(label), what);
  };
  const priceCell = () => evaluate(`${top}.querySelectorAll('tbody tr')[${NAIL_AT}].children[4].textContent`);
  const rowButton = glyph => `${top}.querySelectorAll('tbody tr')[${NAIL_AT}].querySelector('td:last-child button[title="${glyph}"]')`;
  const shareOf = uc => money(uc * NAIL.qty);
  const openForm = async () => {
    await evaluate(`(() => { ${rowButton('Edit')}.scrollIntoView({ block: 'center', inline: 'center' }); return true; })()`);
    await sleep(200);
    await tapOn(rowButton('Edit'), 'the 16d row\'s edit button');
    for (let k = 0; k < 20 && !(await evaluate(`${top}.querySelector('.dlg-head').textContent === 'Edit Material'`)); k++) await sleep(150);
    return ok(`${L.name}: the 16d line's form is up`, await evaluate(`${top}.querySelector('.dlg-head').textContent === 'Edit Material'`));
  };
  const priceBox = `${top}.querySelector('input[type="number"][step="0.01"]')`;
  const formWords = () => evaluate(`(() => { const b = ${priceBox}; const u = ${top}.querySelector('input[list="assemblyUnits"]');
    const h = ${top}.querySelector('[data-role="box-price-hint"]');
    return { label: b.previousElementSibling.textContent, value: b.value, unitOff: !!(u && u.disabled),
      unit: u && u.value, hint: h ? h.textContent : null }; })()`);

  // ── 1. the window says the price of one box ──
  if (await openMats()) {
    eq(`${L.name}: the 16d row says the price of one box and the item's share`, await priceCell(),
      `${boxPriceWords(45, PER)} (this item: ${shareOf(NAIL.unit_cost)})`);
    await shot('window');
    // ── 2. the form, and OK untouched ──
    if (await openForm()) {
      const w = await formWords();
      eq(`${L.name}: the form's box is "Box price", 45.00, per box of ${countWords(PER)}, and its Unit stays a count`,
        [w.label, w.value, w.unitOff, w.unit, /^per box of /.test(w.hint || '') && w.hint.includes(countWords(PER))
          && /The unit stays EA/.test(w.hint)], ['Box price', '45.00', true, 'EA', true]);
      await shot('form');
      await tapFoot('OK', 'the form\'s OK');
      await sleep(400);
      await tapFoot('OK', 'the window\'s OK');
      await sleep(400);
    }
  }
  const s1 = await state();
  eq(`${L.name}: OK untouched keeps the stored price exactly (not rounded through the box's cents)`,
    [s1.uc, s1.lines], [s0.uc, s0.lines]);

  // ── 3. 50 typed in the box price by real keys ──
  if (await openMats() && await openForm()) {
    await evaluate(`(() => { ${priceBox}.scrollIntoView({ block: 'center' }); return true; })()`);
    await tapOn(priceBox, 'the Box price box');
    await evaluate(`(() => { ${priceBox}.select(); return true; })()`);
    await call('Input.insertText', { text: '50' });
    await sleep(150);
    await tapFoot('OK', 'the form\'s OK');
    await sleep(400);
    eq(`${L.name}: ...the window says $50.00 per box`, await priceCell(),
      `${boxPriceWords(50, PER)} (this item: ${shareOf(50 / PER)})`);
    await tapFoot('OK', 'the window\'s OK');
    await sleep(400);
  }
  const s2 = await state();
  eq(`${L.name}: the line keeps $50 a box per nail, 50 / ${PER}; still a count`, [s2.uc, s2.unit, s2.box, s2.dirty],
    [50 / PER, 'EA', PER, true]);
  const qs = await evaluate(`(async () => { const R = await import('./js/ui/reports.js');
    const html = R.buildReportHtml(TakeoffApp.app.project, i => 'X' + (i + 1) + '.0', 'rollup', {},
      { groupBy: 'ft', notes: false, sheets: false, materials: true, subtotals: true, costs: true, totalsOnly: false });
    const d = document.createElement('div'); d.innerHTML = html;
    const tr = [...d.querySelectorAll('tr')].find(t => /^16d gun nail/.test(t.children[0] && t.children[0].textContent));
    return tr ? [...tr.children].map(c => c.textContent) : null; })()`);
  // (its cells as the desktop prints them since v37: Item, Total Qty,
  // Unit, Total $, Line Items)
  ok(`${L.name}: the Quantity Summary charges the job's whole 16d boxes at $50.00 a box, and says the items' share`,
    qs && /at \$50\.00 a box; the items' own lines carry \$[\d,.]+ of it/.test(qs[0]) && qs[2] === 'BOX'
      && qs[3] === money(Number(qs[1]) * 50), qs);
  await shot('typed');

  // ── 4. real Undos: the job as it was opened ──
  const reachEl = async btn => {
    for (let i = 0; i < 8; i++) {
      const r = await evaluate(`(() => { const r = ${btn}.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; })()`);
      if (r[3] <= 2) { await pullDown(); continue; }
      if (r[0] >= 4 && r[1] <= L.w - 4) return true;
      const y = (r[2] + r[3]) / 2;
      const dx = Math.max(-L.w * 0.6, Math.min(L.w * 0.6, (r[0] + r[1]) / 2 - L.w / 2));
      await drag(L.w / 2 + dx / 2, y, L.w / 2 - dx / 2, y);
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
  for (let n = 1; n <= s2.undo - s0.undo; n++) {
    if (L.mobile) {
      const open = await evaluate(`document.getElementById('itemsPanel').classList.contains('mopen')`);
      if (open) { await tapOn(`document.querySelector('.mbar-btn[data-act="toggle-items"]')`, 'the foot bar\'s Items'); await sleep(450); }
    }
    await reachEl(`document.getElementById('undoBtn')`);
    await tapOn(`document.getElementById('undoBtn')`, `Undo ${n}`);
    await sleep(400);
  }
  const s4 = await state();
  eq(`${L.name}: real Undos: the 16d line as it was opened, and the save is the opened one's`,
    [s4.uc, s4.lines, s4.saved], [s0.uc, s0.lines, s0.saved]);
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
  : `\nAll ${checks} checks pass -- by real taps on a desktop and a phone: a counted nail line shows and takes `
    + 'the price of one box, keeps its stored price on an untouched OK, and the job charges whole boxes');
await finish(fails ? 1 : 0);
