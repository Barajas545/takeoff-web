// AN ITEM'S OWN PRICE: THE DESKTOP'S BOX, AND A MINUS PRICE REFUSED.
//
// Every item form on the iPad (area, polyline, array, grid, measurement,
// slope roof, tile, count, item not on a sheet) has a price box. The
// desktop's is a QDoubleSpinBox of 2 places from $0.00 to $999,999.00
// (ItemPropertiesDialog, SlopeRoofDialog, DistancePropertiesDialog): it
// cannot hold a minus, a typed 5000000 is 999999, a typed 1.239 is 1.24 and
// a typed 0.125 is 0.13 (Qt sends a half cent away from zero; Python's
// round() would say 0.12). The iPad's took anything: "-250" saved -250,
// and the reports then left the item unpriced without a word.
//
// His decision (2026-12-07): a price typed below zero is REFUSED -- the form
// stays open with a line under the price box: "An item's own price stops at
// $0.00; put a credit on a line in its materials instead." -- and a box left
// as it opened keeps the stored price exactly (a -3 or 12.345 another
// reader wrote is not rewritten by an unrelated rename). The catalog's own
// item form holds its price as the desktop's does too (catalog_item_form),
// and a catalog row stored 'LABOR' opens on Labor and is saved Labor.
//
//   1. itemPriceOut / catalogFormPrice / qtCents == a REAL QDoubleSpinBox
//      set up as the desktop's own source sets each box (read by
//      tests/dialogs-price-python-truth.py), on typed values and 200,000
//      numbers; untouched boxes keep the stored price
//   2. in headless Chrome, real keys and real clicks on every item form: a
//      minus price is refused, said under the box, the finger put back in
//      it; then a price over the cap is held at 999,999.00; an untouched
//      form keeps -3; Enter is refused like OK
//   3. the catalog editor: a 'LABOR' row shows Labor in the list, opens on
//      Labor, and Save keeps it labor; a price over the cap is held
//
// Needs the desktop source (PTT_DESKTOP_SRC) and PyQt5 for part 1, Chrome
// or Edge for parts 2-3: what is missing SKIPS (exit 2) and says so.
// Run: node tests/dialogs-price.mjs
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_SRC, haveDesktopSource, skip } from './config.mjs';
import { itemPriceOut, itemPriceBelowZero, ITEM_PRICE_BELOW_ZERO, ITEM_PRICE_MAX } from '../js/ui/dialogs.js';
import { catalogFormPrice } from '../js/ui/catalog.js';
import { qtCents } from '../js/core/pyformat.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.normalize(path.join(here, '..'));
if (!await haveDesktopSource()) skip('no desktop source at ' + DESKTOP_SRC);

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
const eq = (label, got, want) => ok(label, Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want),
  `got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ═══ 1. the desktop's boxes, real ones ══════════════════════════════════
const TYPED = ['-5', '-0.001', '-0', '0', '', '5000000', '999999.995', '999999.994', '1.239', '0.125', '0.625',
  '0.375', '12.345', '45', '7.60', '0.004', '0.005', '1e3', '2.675', '1000000'];
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const RANDOM = [];
for (let i = 0; i < 200000; i += 1) {
  const k = i % 4;
  RANDOM.push(k === 0 ? (rnd() - 0.5) * 2e6
    : k === 1 ? Math.round((rnd() - 0.5) * 16e6) / 8000
      : k === 2 ? Math.round((rnd() - 0.5) * 2000) / 8
        : (rnd() - 0.5) * 2 * 10 ** Math.floor(rnd() * 16 - 5));
}
const T = await new Promise((res, rej) => {
  const p = execFile('python', ['-B', path.join(here, 'dialogs-price-python-truth.py'), DESKTOP_SRC],
    { maxBuffer: 1 << 28 }, (err, out, errText) => {
      if (!String(out || '').trim()) rej(new Error(errText || String(err)));
      else res(JSON.parse(out));
    });
  p.stdin.end(JSON.stringify({ typed: TYPED, random: RANDOM }));
});
if (T.skip) skip(T.skip);
if (T.error) {
  log(`FAIL the desktop's price boxes could not be read: ${T.error}`);
  log('\n1 check FAILED');
  process.exit(1);
}
log('-- 1. the price an item form keeps == a real QDoubleSpinBox set up as the desktop\'s --');
for (const k of ['item', 'slope', 'distance', 'catalog']) {
  eq(`the desktop's ${k} price box is $0.00 to $999,999.00, 2 places (as this app holds it)`,
    [T.setups[k].lo, T.setups[k].hi, T.setups[k].dec], [0, ITEM_PRICE_MAX, 2]);
}
/** A price box as a form leaves it: opened on `shown`, holding `value`. */
const boxOf = (value, shown) => ({ value, dataset: { shown } });
for (const t of TYPED) {
  const want = T.typed[t];
  // typed over a box that opened on another price (touched)
  const b = boxOf(t, '17.5');
  for (const k of ['item', 'slope', 'distance']) {
    eq(`typed ${JSON.stringify(t)}: itemPriceOut == the desktop's ${k} box`, itemPriceOut(b, 17.5) + 0, want[k]);
  }
  eq(`typed ${JSON.stringify(t)}: catalogFormPrice == the catalog form's round(e_price.value(), 2)`,
    catalogFormPrice(t) + 0, want.catalog);
  eq(`typed ${JSON.stringify(t)}: refused exactly when below zero`, itemPriceBelowZero(b),
    Number(t) < 0);
}
{
  let bad = 0;
  let first = '';
  RANDOM.forEach((v, i) => {
    const w = T.random[i];
    const g = qtCents(v);
    if (!(g === w || (g === 0 && w === 0))) { bad += 1; if (!first) first = `${v}: web ${g}, Qt ${w}`; }
  });
  ok(`qtCents == QDoubleSpinBox(2 places) on ${RANDOM.length.toLocaleString('en-US')} numbers, exact halves among them`,
    bad === 0, `${bad} differ; first ${first}`);
  const halves = RANDOM.filter(v => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-9 && Math.round(Math.abs(v) * 1000) % 10 === 5);
  ok('...with exact half cents in the set (where Python\'s round and Qt part)', halves.length > 1000, String(halves.length));
}
log('-- 1b. a box left as it opened keeps the stored price exactly, and is never refused --');
for (const [stored, shown, want] of [[-3, '-3', -3], [-250.005, '-250.005', -250.005], [12.345, '12.345', 12.345],
  [1250000, '1250000', 1250000], [undefined, '0', 0], [null, '0', 0], ['12.5', '12.5', 12.5], [0, '0', 0]]) {
  const b = boxOf(shown, shown);
  eq(`untouched on ${JSON.stringify(stored)}: keeps ${want}`, itemPriceOut(b, stored), want);
  eq(`untouched on ${JSON.stringify(stored)}: not refused`, itemPriceBelowZero(b), false);
}
eq('a stored -3 retyped as -3 is refused (typed, not left)', itemPriceBelowZero(boxOf('-3', '-3.0')), true);

// ═══ 2-3. real keys in headless Chrome ════════════════════════════════════
const CHROMES = [process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const EXE = CHROMES.find(p => existsSync(p));
if (!EXE || typeof WebSocket === 'undefined') {
  log(fails ? `\n${fails} of ${checks} checks FAILED` : '');
  log('SKIPPED parts 2-3: no Chrome or Edge here (set CHROME), or no WebSocket in this node');
  process.exit(fails ? 1 : 2);
}

const server = http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/__blank.html') {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end('<!doctype html><meta charset="utf-8"><title>price</title><body><div id="modal" hidden></div>');
      return;
    }
    const f = path.normalize(path.join(ROOT, p));
    if (!f.startsWith(path.join(ROOT, 'js'))) { res.writeHead(404); res.end(); return; }
    const b = await readFile(f);
    res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
    res.end(b);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const profile = mkdtempSync(path.join(tmpdir(), 'dpb-'));
const chrome = spawn(EXE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-gpu',
  '--window-size=1100,900', 'about:blank'], { stdio: 'ignore', windowsHide: true });
let ws = null;
const waiting = new Map();
const handlers = new Set();
let seq = 0;
function send(method, params = {}, sessionId) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((res, rej) => waiting.set(id, { res, rej }));
}
async function finish(code) {
  try { if (ws) await Promise.race([send('Browser.close'), sleep(2000)]); } catch { /* gone */ }
  try { chrome.kill(); } catch { /* gone */ }
  server.close();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* locked */ }
  process.exit(code);
}

try {
  let port = '';
  for (let i = 0; i < 150 && !port; i++) {
    try { port = readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8'); } catch { await sleep(100); }
  }
  if (!port) { log('SKIPPED: Chrome did not start'); await finish(fails ? 1 : 2); }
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
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, prm) => send(m, prm, sessionId);
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: 1100, height: 900, deviceScaleFactor: 1, mobile: false });
  const loaded = new Promise(r => {
    const h = msg => { if (msg.sessionId === sessionId && msg.method === 'Page.loadEventFired') { handlers.delete(h); r(); } };
    handlers.add(h);
  });
  await call('Page.navigate', { url: `${ORIGIN}/__blank.html` });
  await Promise.race([loaded, sleep(15000)]);
  const evaluate = async expression => {
    const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    }
    return r.result.value;
  };
  await evaluate(`(async () => {
    window.__errors = [];
    window.addEventListener('error', e => window.__errors.push(String(e.message)));
    window.addEventListener('unhandledrejection', e => window.__errors.push(String(e.reason)));
    window.__D = await import('/js/ui/dialogs.js');
    return true; })()`);

  const KEYS = { Backspace: ['Backspace', 8], Enter: ['Enter', 13] };
  const press = async name => {
    const [code, vk] = KEYS[name];
    const base = { key: name, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
    await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base, ...(name === 'Enter' ? { text: '\r' } : {}) });
    if (name === 'Enter') await call('Input.dispatchKeyEvent', { type: 'char', ...base, text: '\r' });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await sleep(60);
  };
  const type = async text => {
    for (const ch of text) {
      let code = '';
      let vk = 0;
      if (/\d/.test(ch)) { code = `Digit${ch}`; vk = 48 + Number(ch); } else if (ch === '.') { code = 'Period'; vk = 190; } else if (ch === '-') { code = 'Minus'; vk = 189; } else if (/[a-z]/i.test(ch)) { code = `Key${ch.toUpperCase()}`; vk = ch.toUpperCase().charCodeAt(0); } else if (ch === ' ') { code = 'Space'; vk = 32; }
      const base = { key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
      await call('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: ch, unmodifiedText: ch });
      await call('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    }
    await sleep(60);
  };
  const click = async (expr, clickCount = 1) => {
    const r = await evaluate(`(e => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })(${expr})`);
    await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r[0], y: r[1] });
    for (let n = 1; n <= clickCount; n += 1) {
      await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: r[0], y: r[1], button: 'left', clickCount: n, buttons: 1 });
      await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r[0], y: r[1], button: 'left', clickCount: n });
    }
    await sleep(150);
  };
  const LAYER = `[...document.querySelectorAll('#modal .modal-layer')].pop()`;
  const HINT = `${LAYER}.querySelector('[data-role=price-refused]')`;
  const PRICE = `${HINT}.previousElementSibling`;
  const button = label => `[...${LAYER}.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(label)})`;
  /** Empty a box with real keys (focused by a real click), then type. */
  const retype = async (expr, text) => {
    await click(expr);
    await evaluate(`(${expr}).select(); true`);
    await press('Backspace');
    await type(text);
  };
  const open = call0 => evaluate(`(() => { window.__res = undefined;
    ${call0}.then(r => { window.__res = r === null ? 'cancelled' : r; }); return true; })()`);
  const answer = async () => {
    for (let i = 0; i < 50; i++) {
      const r = await evaluate('window.__res');
      if (r !== undefined && r !== null) return r;
      await sleep(50);
    }
    return null;
  };
  const hintState = () => evaluate(`(() => { if (!document.querySelector('#modal .modal-layer')) return { shown: false,
      text: null, focus: false, under: false, layers: 0 };
    const h = ${HINT}; const p = ${PRICE};
    return { shown: !!h && !h.hidden && getComputedStyle(h).display !== 'none', text: h ? h.textContent : null,
      focus: document.activeElement === p, under: !!h && h.previousElementSibling === p && p.type === 'number',
      layers: document.querySelectorAll('#modal .modal-layer').length }; })()`);

  const FORMS = [
    ['a new area (askItem)', `__D.askItem({ type: 'area' })`, null],
    ['an area\'s Properties (askItem, existing)', `__D.askItem({ type: 'area', existing: { name: 'Slab', unit_cost: 2.5 } })`, null],
    ['a measurement (askItem, distance)', `__D.askItem({ type: 'distance', existing: { name: 'Run', unit_cost: 0 } })`, null],
    ['a slope roof (askSlopeRoof)', `__D.askSlopeRoof({ flatArea: 100, existing: { name: 'Roof', unit_cost: 1 } })`, null],
    ['a tile (askTile)', `__D.askTile({ tileWIn: 12, tileHIn: 12, groutIn: 0.125, pattern: 'grid', wastePct: 10, tilesPerBox: 0, areaFt2: 100, existing: { name: 'Floor T', unit_cost: 3 } })`, null],
    ['a count (askCountItem)', `__D.askCountItem({ existing: [] })`, 'Outlets'],
    ['an item not on a sheet (askStandalone)', `__D.askStandalone(null)`, 'Glue'],
  ];
  const priceOfAnswer = a => (a && a.spec ? a.spec.unit_cost : a && a.unit_cost);
  log('-- 2. every item form: a minus price refused and said, by real keys --');
  for (const [what, opener, nameText] of FORMS) {
    await open(opener);
    await sleep(200);
    if (nameText) {
      // the name the count and the item not on a sheet ask for first
      await click(`${LAYER}.querySelector('input[type=text], input:not([type])')`);
      await type(nameText);
    }
    await retype(PRICE, '-5');
    await click(button(what.includes('count') ? 'Start counting' : 'OK'));
    await sleep(200);
    let s = await hintState();
    const stillOpen = await evaluate('window.__res === undefined');
    eq(`${what}: OK on -5 leaves the form open`, stillOpen, true);
    if (!stillOpen) {
      ok(`${what}: ...so -5 was not saved`, priceOfAnswer(await answer()) !== -5, 'the form closed with -5');
      continue;
    }
    eq(`${what}: ...says why, under the price box`, [s.shown, s.text, s.under], [true, ITEM_PRICE_BELOW_ZERO, true]);
    eq(`${what}: ...and puts the finger back in the price box`, s.focus, true);
    await type('0');           // a key in the box takes the line down
    s = await hintState();
    eq(`${what}: typing in the box takes the line down`, s.shown, false);
    await retype(PRICE, '5000000');
    await click(button(what.includes('count') ? 'Start counting' : 'OK'));
    const got = await answer();
    eq(`${what}: 5,000,000 typed: the form closes with $999,999.00, the desktop's most`, priceOfAnswer(got), 999999);
  }
  // Enter does what OK does
  await open(`__D.askItem({ type: 'area', existing: { name: 'Deck', unit_cost: 4 } })`);
  await sleep(200);
  await retype(PRICE, '-250');
  await press('Enter');
  await sleep(200);
  eq('Enter on -250 in an area\'s form: refused too', [await evaluate('window.__res === undefined'), (await hintState()).shown], [true, true]);
  await retype(PRICE, '0.125');
  await press('Enter');
  eq('...Enter on 0.125: $0.13, as the desktop\'s box holds it', priceOfAnswer(await answer()), 0.13);
  // untouched: the stored price exactly, never refused
  for (const [stored, label] of [[-3, '-3'], [12.345, '12.345'], [1250000, '1250000']]) {
    await open(`__D.askItem({ type: 'area', existing: { name: 'Old', unit_cost: ${stored} } })`);
    await sleep(200);
    eq(`an item stored at ${label}: its box opens on ${label}`, await evaluate(`(${PRICE}).value`), label);
    await click(button('OK'));
    eq(`...OK with the box untouched keeps ${label} exactly (a rename never rewrites money)`,
      priceOfAnswer(await answer()), stored);
  }
  await open(`__D.askStandalone({ name: 'Old', qty: 1, unit: 'each', unit_cost: -3 })`);
  await sleep(200);
  await click(button('OK'));
  eq('an item not on a sheet stored at -3, untouched: OK keeps -3', priceOfAnswer(await answer()), -3);

  // ═══ 3. the catalog editor ═══════════════════════════════════════════
  log('-- 3. the catalog: a LABOR row is labor in the list, the editor and on Save; its price is the desktop\'s box --');
  await evaluate(`(async () => {
    localStorage.setItem('ptt.catalog.user.v1', JSON.stringify({ version: 1, removed: [], items: [
      { name: 'Crew labor', code: 'LAB1', unit: 'HR', price: 50, kind: 'LABOR', trade: 'Labor', group: '', dims: [], tags: [] },
      { name: 'Stud pack', code: 'SP1', unit: 'EA', price: 4, kind: 'Labor & Material', trade: '', group: '', dims: [], tags: [] },
      { name: 'Helper', code: 'LAB2', unit: 'HR', price: 30, kind: ' labor ', trade: '', group: '', dims: [], tags: [] } ] }));
    window.__C = await import('/js/ui/catalog.js');
    window.__C.openCatalog();
    return true; })()`);
  await sleep(600);
  const rows = () => evaluate(`[...${LAYER}.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent))`);
  const listed = await rows();
  const kindOf = code => (listed.find(r => r[1] === code) || [])[6];
  eq('the list\'s Kind column: "Labor" for LABOR and " labor ", "Material" for "Labor & Material" (the one rule)',
    [kindOf('LAB1'), kindOf('LAB2'), kindOf('SP1')], ['Labor', 'Labor', 'Material']);
  const rowOf = code => `[...${LAYER}.querySelectorAll('tbody tr')].find(tr => tr.children[1].textContent === ${JSON.stringify(code)})`;
  await click(rowOf('LAB1'), 2);
  await sleep(200);
  eq('a double-click on the LABOR row opens its editor on Labor', await evaluate(`${LAYER}.querySelector('select').value`), 'labor');
  const catPrice = `${LAYER}.querySelector('input[type=number]')`;
  await retype(catPrice, '1250000');
  await click(button('Save'));
  await sleep(400);
  const stored = () => evaluate(`JSON.parse(localStorage.getItem('ptt.catalog.user.v1')).items`);
  let mine = await stored();
  eq('Save keeps it labor', (mine.find(i => i.code === 'LAB1') || {}).kind, 'labor');
  eq('...and a price of 1,250,000 typed is $999,999.00, the catalog form\'s most', (mine.find(i => i.code === 'LAB1') || {}).price, 999999);
  await click(rowOf('SP1'), 2);
  await sleep(200);
  eq('the "Labor & Material" row opens on Material (the desktop reads it material everywhere)',
    await evaluate(`${LAYER}.querySelector('select').value`), 'material');
  await retype(catPrice, '0.125');
  await click(button('Save'));
  await sleep(400);
  mine = await stored();
  eq('...its price typed 0.125 is $0.13, as the desktop\'s box holds it', (mine.find(i => i.code === 'SP1') || {}).price, 0.13);
  const errors = await evaluate('window.__errors || []');
  eq('no page errors', errors, []);
} catch (err) {
  fails += 1;
  log(`FAIL the browser check could not run: ${err && err.stack || err}`);
}

log(fails
  ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- an item's price box is the desktop's, a minus price is refused and said, and a LABOR catalog row stays labor (real QDoubleSpinBox; real keys in headless Chrome, synthetic: no iPad)`);
await finish(fails ? 1 : 0);
