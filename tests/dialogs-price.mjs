// AN ITEM'S OWN PRICE: THE DESKTOP'S BOX, AND A MINUS PRICE REFUSED.
//
// Every item form on the iPad (area, polyline, array, grid, measurement,
// slope roof, tile, count, item not on a sheet) has a price box. The
// desktop's is a QDoubleSpinBox of 2 places from $0.00 to $999,999.00
// (ItemPropertiesDialog, SlopeRoofDialog, DistancePropertiesDialog), and he
// TYPES into it: a key its validator cannot take is refused as he types it.
// So a typed 1.239 is 1.23 and 0.125 is 0.12 (the third decimal is refused,
// not rounded), 5000000 is 500000 (the seventh digit is refused), a minus
// is not taken, and a box he empties keeps what it held. (setValue -- a
// price the program puts in a box -- rounds instead: 0.125 -> 0.13. That is
// the path of a box opening on a stored price and of a catalog pick, and
// only those.) The iPad's took anything: "-250" saved -250, and the reports
// then left the item unpriced without a word.
//
// His decision (2026-12-07): a price typed below zero is REFUSED -- the form
// stays open with a line under the price box: "An item's own price stops at
// $0.00; put a credit on a line in its materials instead." -- and a box left
// as it opened keeps the stored price exactly (a -3 or 12.345 another
// reader wrote is not rewritten by an unrelated rename). The catalog's own
// item form holds its price as the desktop's does too (catalog_item_form),
// and a catalog row stored 'LABOR' opens on Labor and is saved Labor.
//
//   1. itemPriceOut / catalogFormPrice / the line form's box (qtBoxTyped,
//      qtBoxKeys) == a REAL QDoubleSpinBox set up as the desktop's own
//      source sets each box (read by tests/dialogs-price-python-truth.py),
//      the same text typed into it by real keys (QTest.keyClicks): named
//      texts and 6,000+ random ones; qtCents == setValue on 200,000
//      numbers; untouched boxes keep the stored price
//   2. in headless Chrome, real keys and real clicks on every item form: a
//      minus price is refused, said under the box, the finger put back in
//      it; the seventh digit is refused as he types it (the box shows
//      500000, and that is kept); every form left untouched keeps a stored
//      -3, 12.345 or 1,250,000; Enter is refused like OK; a material line's
//      box takes the same keys; the refusal line moves no other field, on
//      the iPad's and the phone's layout and the desktop's
//   3. the catalog editor: a 'LABOR' row shows Labor in the list, opens on
//      Labor, and Save keeps it labor; its price box takes the desktop's keys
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
import { qtCents, qtBoxKeys, qtBoxTyped } from '../js/core/pyformat.js';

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

// ═══ 1. the desktop's boxes, real ones, typed into by real keys ═══════════
const TYPED = ['-5', '-0.001', '-0', '0', '', '5000000', '999999.995', '999999.994', '999999.99', '1.239', '0.125',
  '0.625', '0.375', '12.345', '45', '7.60', '0.004', '0.005', '1e3', '2.675', '1000000', '-0.125', '-250.005',
  '1,000.5', '+5', ' 12', '1.2.3', '-', '.', '-.', '.5', '00012', '1e', 'abc', '5-', '--5'];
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
// what he could type, a key at a time: digits mostly, points and minus
// signs anywhere, and the keys that are no part of a price here (a
// generator of their own: the one above repeats after ~10,000 draws)
let kseed = 20261207;
const krnd = () => {
  kseed = (kseed + 0x6D2B79F5) | 0;
  let x = Math.imul(kseed ^ (kseed >>> 15), 1 | kseed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const digit = () => String(Math.floor(krnd() * 10));
const KEYSET = new Set();
while (KEYSET.size < 6000) {
  let s = '';
  for (let n = 1 + Math.floor(krnd() * 10), j = 0; j < n; j += 1) {
    const r = krnd();
    s += r < 0.62 ? digit() : r < 0.76 ? '.' : r < 0.86 ? '-' : r < 0.89 ? ',' : r < 0.92 ? ' '
      : r < 0.95 ? 'e' : r < 0.98 ? '+' : 'x';
  }
  KEYSET.add(s);
}
// ...and long runs of digits, where the box stops at $999,999
while (KEYSET.size < 6600) {
  let s = (krnd() < 0.3 ? '-' : '');
  for (let n = 5 + Math.floor(krnd() * 5), j = 0; j < n; j += 1) s += digit();
  if (krnd() < 0.5) { s += '.'; for (let n = 1 + Math.floor(krnd() * 3), j = 0; j < n; j += 1) s += digit(); }
  KEYSET.add(s);
}
const KEYS = [...KEYSET].filter(s => !TYPED.includes(s));
const T = await new Promise((res, rej) => {
  const p = execFile('python', ['-B', path.join(here, 'dialogs-price-python-truth.py'), DESKTOP_SRC],
    { maxBuffer: 1 << 28 }, (err, out, errText) => {
      if (!String(out || '').trim()) rej(new Error(errText || String(err)));
      else res(JSON.parse(out));
    });
  p.stdin.end(JSON.stringify({ typed: TYPED, keys: KEYS, random: RANDOM }));
});
if (T.skip) skip(T.skip);
if (T.error) {
  log(`FAIL the desktop's price boxes could not be read: ${T.error}`);
  log('\n1 check FAILED');
  process.exit(1);
}
log('-- 1. the price a form keeps == a real QDoubleSpinBox set up as the desktop\'s, the same keys typed into it --');
for (const k of ['item', 'slope', 'distance', 'catalog']) {
  eq(`the desktop's ${k} price box is $0.00 to $999,999.00, 2 places (as this app holds it)`,
    [T.setups[k].lo, T.setups[k].hi, T.setups[k].dec], [0, ITEM_PRICE_MAX, 2]);
}
/** A price box as a form leaves it: opened on `shown`, holding `value`. */
const boxOf = (value, shown) => ({ value, dataset: { shown } });
const MAX = ITEM_PRICE_MAX;
/** Every web reading of `t` typed into a box that opened on 17.50, against
 *  the desktop's boxes (`want`: [text shown, value held] per box). Returns
 *  the failures as [what, web, desktop]. */
function readings(t, want, kinds) {
  const bad = [];
  const same = (what, web, desk) => {
    if (!(Object.is(web + 0, desk + 0))) bad.push([what, web, desk]);
  };
  const b = boxOf(t, '17.5');
  const refused = itemPriceBelowZero(b);
  // his decision: refused exactly when the keys make a price below zero
  // (in a box that lets a minus in: the desktop's credit box, same keys)
  if (refused !== (want.credit[1] < 0)) bad.push(['item form refuses it', refused, want.credit[1] < 0]);
  if (!refused) for (const k of kinds) same(`itemPriceOut (${k} box)`, itemPriceOut(b, 17.5), want[k][1]);
  same('catalogFormPrice', catalogFormPrice(t, 17.5), want.catalog[1]);
  same("a counted line's box price (qtBoxTyped 0..999999)", qtBoxTyped(t, 0, MAX, 17.5), want.linebox[1]);
  same("any other line's price, a credit allowed (qtBoxTyped -999999..999999)", qtBoxTyped(t, -MAX, MAX, 17.5),
    want.credit[1]);
  // the text the box shows: the same keys taken (the desktop's box keeps a
  // comma, a space or a '+' that changes no number; the iPad's refuses them)
  if (/^[0-9.-]*$/.test(t)) {
    if (qtBoxKeys(t, 0, MAX) !== want.linebox[0]) bad.push(['shows (0..999999)', qtBoxKeys(t, 0, MAX), want.linebox[0]]);
    if (qtBoxKeys(t, -MAX, MAX) !== want.credit[0]) {
      bad.push(['shows (-999999..999999)', qtBoxKeys(t, -MAX, MAX), want.credit[0]]);
    }
  }
  return bad;
}
for (const t of TYPED) {
  const bad = readings(t, T.typed[t], ['item', 'slope', 'distance']);
  ok(`typed ${JSON.stringify(t)}: the item forms, the catalog form and the line form keep what the desktop's boxes hold`
    + ` (${T.typed[t].item[1]} on an item, ${T.typed[t].credit[1]} on a credit line)`, bad.length === 0, bad);
}
{
  let bad = 0;
  let first = '';
  let refusedN = 0;
  for (const t of KEYS) {
    const b = readings(t, T.keys[t], ['item']);
    if (itemPriceBelowZero(boxOf(t, '17.5'))) refusedN += 1;
    if (b.length) { bad += 1; if (!first) first = `${JSON.stringify(t)}: ${JSON.stringify(b)}`; }
  }
  ok(`...and on ${KEYS.length.toLocaleString('en-US')} random texts typed key by key`, bad === 0, `${bad} differ; first ${first}`);
  ok('...among them refused minus prices, and kept ones', refusedN > 300 && refusedN < KEYS.length - 3000, String(refusedN));
}
// the named cases, said plainly
eq('typed 1.239 on an item: 1.23, the third decimal refused (not 1.24)', T.typed['1.239'].item, ['1.23', 1.23]);
eq('typed 0.125: 0.12 (not 0.13)', itemPriceOut(boxOf('0.125', '17.5'), 17.5), 0.12);
eq('typed 5000000: 500000, the seventh digit refused (not 999,999)', itemPriceOut(boxOf('5000000', '17.5'), 17.5), 500000);
eq('a box emptied keeps what it held', [T.typed[''].item[1], itemPriceOut(boxOf('', '17.5'), 17.5)], [17.5, 17.5]);
eq('-0.125 on a credit line: -0.12', qtBoxTyped('-0.125', -MAX, MAX, 0), -0.12);
{
  let bad = 0;
  let first = '';
  RANDOM.forEach((v, i) => {
    const w = T.random[i];
    const g = qtCents(v);
    if (!(g === w || (g === 0 && w === 0))) { bad += 1; if (!first) first = `${v}: web ${g}, Qt ${w}`; }
  });
  ok(`qtCents == QDoubleSpinBox.setValue (a price the program puts in a box) on ${RANDOM.length.toLocaleString('en-US')} numbers, exact halves among them`,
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
eq('the catalog form left as it opened on 12.345 keeps what the desktop\'s box opened on (setValue: 12.35)',
  catalogFormPrice('12.345', 12.345, '12.345'), 12.35);
eq('...on 1,250,000: $999,999.00', catalogFormPrice('1250000', 1250000, '1250000'), 999999);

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
    if (p === '/__styled.html') {
      // the app's own stylesheet, for the layout check (part 4)
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end('<!doctype html><html><meta charset="utf-8"><title>price</title>'
        + '<link rel="stylesheet" href="/css/app.css"><body><div id="modal" hidden></div></html>');
      return;
    }
    if (p === '/css/app.css') {
      res.writeHead(200, { 'content-type': 'text/css', 'cache-control': 'no-store' });
      res.end(await readFile(path.join(ROOT, 'css', 'app.css')));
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
  /** Tab into a box from the control before it: what is in it is selected. */
  const tabInto = async expr => {
    await evaluate(`(() => { const all = [...${LAYER}.querySelectorAll('input, select, textarea, button')];
      all[all.indexOf(${expr}) - 1].focus(); return true; })()`);
    const base = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 };
    await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await sleep(60);
  };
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

  // every form with a price box, opened on an item stored at `uc`
  const STORED_FORMS = [
    ['an area\'s Properties (askItem, existing)', uc => `__D.askItem({ type: 'area', existing: { name: 'Slab', unit_cost: ${uc} } })`],
    ['a measurement (askItem, distance)', uc => `__D.askItem({ type: 'distance', existing: { name: 'Run', unit_cost: ${uc} } })`],
    ['a count\'s Properties (askItem, count)', uc => `__D.askItem({ type: 'count', existing: { name: 'Outlets', unit_cost: ${uc} } })`],
    ['a slope roof (askSlopeRoof)', uc => `__D.askSlopeRoof({ flatArea: 100, existing: { name: 'Roof', unit_cost: ${uc} } })`],
    ['a tile (askTile)', uc => `__D.askTile({ tileWIn: 12, tileHIn: 12, groutIn: 0.125, pattern: 'grid', wastePct: 10, tilesPerBox: 0, areaFt2: 100, existing: { name: 'Floor T', unit_cost: ${uc} } })`],
    ['an item not on a sheet (askStandalone)', uc => `__D.askStandalone({ name: 'Glue', qty: 1, unit: 'each', unit_cost: ${uc} })`],
  ];
  const FORMS = [
    ['a new area (askItem)', `__D.askItem({ type: 'area' })`, null],
    ...STORED_FORMS.map(([what, opener]) => [what, opener(2.5), null]),
    ['a count (askCountItem)', `__D.askCountItem({ existing: [] })`, 'Outlets'],
    ['a new item not on a sheet (askStandalone)', `__D.askStandalone(null)`, 'Glue'],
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
    await click(button(what.includes('askCountItem') ? 'Start counting' : 'OK'));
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
    eq(`${what}: 5000000 typed: the seventh digit is refused as it is typed, as on the desktop`,
      await evaluate(`(${PRICE}).value`), '500000');
    await click(button(what.includes('askCountItem') ? 'Start counting' : 'OK'));
    const got = await answer();
    eq(`${what}: ...and the form closes with what the box shows, $500,000.00`, priceOfAnswer(got), 500000);
  }
  // Enter does what OK does
  await open(`__D.askItem({ type: 'area', existing: { name: 'Deck', unit_cost: 4 } })`);
  await sleep(200);
  await retype(PRICE, '-250');
  await press('Enter');
  await sleep(200);
  eq('Enter on -250 in an area\'s form: refused too', [await evaluate('window.__res === undefined'), (await hintState()).shown], [true, true]);
  await retype(PRICE, '0.125');
  eq('...0.125 typed: the third decimal is refused as it is typed (0.12), as on the desktop',
    await evaluate(`(${PRICE}).value`), '0.12');
  await press('Enter');
  eq('...Enter on it: $0.12, what the box shows', priceOfAnswer(await answer()), 0.12);
  // a letter is no key of a price: 1e3 typed is 13 (the desktop's box refuses the e)
  await open(`__D.askItem({ type: 'area', existing: { name: 'Deck', unit_cost: 4 } })`);
  await sleep(200);
  await retype(PRICE, '1e3');
  eq('1e3 typed: the e is not taken, the box shows 13', await evaluate(`(${PRICE}).value`), '13');
  await click(button('OK'));
  eq('...and OK keeps 13', priceOfAnswer(await answer()), 13);
  // untouched: the stored price exactly, never refused -- on every form
  for (const [what, opener] of STORED_FORMS) {
    for (const [stored, label] of [[-3, '-3'], [12.345, '12.345'], [1250000, '1250000']]) {
      await open(opener(stored));
      await sleep(200);
      const shown = await evaluate(`(${PRICE}).value`);
      await click(button('OK'));
      eq(`${what} stored at ${label}: its box opens on ${label}, and OK with it untouched keeps ${label} exactly `
        + '(a rename never rewrites money)', [shown, priceOfAnswer(await answer())], [label, stored]);
    }
  }

  // typed OVER a selected price (Tab into the box, or select it): -5 and
  // .75 begin with a key that is no number yet, and must not be undone
  // back to the old price -- the -5 became 12.55 and the .75 12.57, kept
  // without a word, when they were
  log('-- 2a. a price typed over the selected one --');
  for (const how of ['selected', 'Tab']) {
    await open(`__D.askItem({ type: 'area', existing: { name: 'Slab', unit_cost: 12.5 } })`);
    await sleep(200);
    if (how === 'Tab') await tabInto(PRICE);
    else { await click(PRICE); await evaluate(`(${PRICE}).select(); true`); }
    await type('-5');
    const shows = await evaluate(`(${PRICE}).value`);
    await click(button('OK'));
    await sleep(200);
    eq(`${how}: 12.50 with -5 typed over it shows -5, and OK refuses it with the line`,
      [shows, await evaluate('window.__res === undefined'), (await hintState()).shown], ['-5', true, true]);
    if (await evaluate('window.__res === undefined')) await click(button('Cancel'));
    await sleep(150);
    await open(`__D.askItem({ type: 'area', existing: { name: 'Slab', unit_cost: 12.5 } })`);
    await sleep(200);
    if (how === 'Tab') await tabInto(PRICE);
    else { await click(PRICE); await evaluate(`(${PRICE}).select(); true`); }
    await type('.75');
    const shows2 = await evaluate(`(${PRICE}).value`);
    await click(button('OK'));
    eq(`${how}: 12.50 with .75 typed over it shows .75, and OK keeps $0.75`,
      [shows2, priceOfAnswer(await answer())], ['.75', 0.75]);
  }
  // a stray '-' after a number: the desktop refuses it (3); here the box
  // shows no number until it is left, and OK -- with the keyboard still in
  // the box, as a tap on the iPad may leave it -- keeps the 3 it showed
  for (const how of ['a real click', 'a click that does not take the keyboard from the box']) {
    await open(`__D.askItem({ type: 'area', existing: { name: 'Slab', unit_cost: 12.5 } })`);
    await sleep(200);
    await retype(PRICE, '3-');
    if (how === 'a real click') await click(button('OK'));
    else await evaluate(`(${button('OK')}).click(); true`);
    eq(`3- typed, OK by ${how}: keeps 3, as the desktop's box`, priceOfAnswer(await answer()), 3);
  }

  // ═══ 2b. a material line's price box takes the same keys ═══════════════
  log('-- 2b. a material line\'s price box takes the desktop\'s keys --');
  await evaluate(`(async () => { window.__A = await import('/js/ui/assemblies.js'); return true; })()`);
  const LINE_PRICE = `[...${LAYER}.querySelectorAll('input[type=number]')].find(i => i.previousElementSibling && /Unit cost|Box price/.test(i.previousElementSibling.textContent))`;
  for (const [typed, shows, keeps] of [['-0.125', '-0.12', -0.12], ['5000000', '500000', 500000], ['12.345', '12.34', 12.34]]) {
    await open(`__A.editLine({ value: 1 }, { name: 'Credit', unit: 'each', unit_cost: 5, qty: 1 }, 'each')`);
    await sleep(250);
    await retype(LINE_PRICE, typed);
    const box = await evaluate(`(${LINE_PRICE}).value`);
    await click(button('OK'));
    const got = await answer();
    eq(`a line's price ${typed} typed: the box shows ${shows} and OK keeps ${keeps}, as the desktop's credit box`,
      [box, got && got.unit_cost], [shows, keeps]);
  }
  // a credit typed over the selected price: -2 over 5 is -2 (it was 52)
  for (const how of ['selected', 'Tab']) {
    await open(`__A.editLine({ value: 1 }, { name: 'Credit', unit: 'each', unit_cost: 5, qty: 1 }, 'each')`);
    await sleep(250);
    if (how === 'Tab') await tabInto(LINE_PRICE);
    else { await click(LINE_PRICE); await evaluate(`(${LINE_PRICE}).select(); true`); }
    await type('-2');
    const box = await evaluate(`(${LINE_PRICE}).value`);
    await click(button('OK'));
    const got = await answer();
    eq(`${how}: a line at $5.00 with -2 typed over it: the box shows -2 and OK keeps -2`, [box, got && got.unit_cost], ['-2', -2]);
  }
  // a price the program put in the box (a catalog pick sets it so, with no
  // key): a refused key goes back to THAT price, not to the one the form
  // opened with (it went back to $5.00, kept without a word)
  await open(`__A.editLine({ value: 1 }, { name: 'Stud', unit: 'each', unit_cost: 5, qty: 1 }, 'each')`);
  await sleep(250);
  await evaluate(`(${LINE_PRICE}).value = '12.55'; true`);
  await click(LINE_PRICE);
  {
    const base = { key: 'End', code: 'End', windowsVirtualKeyCode: 35, nativeVirtualKeyCode: 35 };
    await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  }
  await type('1');
  {
    const box = await evaluate(`(${LINE_PRICE}).value`);
    await click(button('OK'));
    const got = await answer();
    eq('a catalog price of 12.55 in the box, 1 typed after it: refused, the box shows 12.55 and OK keeps it',
      [box, got && got.unit_cost], ['12.55', 12.55]);
  }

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
  // the list is drawn once the catalog has loaded: wait for its rows, not
  // a fixed time (600 ms was once not enough on a busy machine)
  for (let i = 0; i < 100; i += 1) {
    if (await evaluate(`!!document.querySelector('#modal .modal-layer tbody tr')`)) break;
    await sleep(100);
  }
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
  eq('a price of 1250000 typed: the seventh digit is refused as it is typed', await evaluate(`(${catPrice}).value`), '125000');
  await click(button('Save'));
  await sleep(400);
  const stored = () => evaluate(`JSON.parse(localStorage.getItem('ptt.catalog.user.v1')).items`);
  let mine = await stored();
  eq('Save keeps it labor', (mine.find(i => i.code === 'LAB1') || {}).kind, 'labor');
  eq('...and the price the box shows, $125,000.00', (mine.find(i => i.code === 'LAB1') || {}).price, 125000);
  await click(rowOf('SP1'), 2);
  await sleep(200);
  eq('the "Labor & Material" row opens on Material (the desktop reads it material everywhere)',
    await evaluate(`${LAYER}.querySelector('select').value`), 'material');
  await retype(catPrice, '0.125');
  await click(button('Save'));
  await sleep(400);
  mine = await stored();
  eq('...its price typed 0.125 is $0.12: the third decimal refused, as the desktop\'s box does', (mine.find(i => i.code === 'SP1') || {}).price, 0.12);
  await click(rowOf('LAB2'), 2);
  await sleep(200);
  await click(button('Save'));
  await sleep(400);
  mine = await stored();
  eq('a row saved with its price box untouched keeps its price', (mine.find(i => i.code === 'LAB2') || {}).price, 30);
  const errors = await evaluate('window.__errors || []');
  eq('no page errors', errors, []);

  // ═══ 4. the line under the box moves no other field ═══════════════════
  log('-- 4. the refusal line appears under the price box and nothing else moves (the app\'s own stylesheet) --');
  const loaded2 = new Promise(r => {
    const h = msg => { if (msg.sessionId === sessionId && msg.method === 'Page.loadEventFired') { handlers.delete(h); r(); } };
    handlers.add(h);
  });
  await call('Page.navigate', { url: `${ORIGIN}/__styled.html` });
  await Promise.race([loaded2, sleep(15000)]);
  await evaluate(`(async () => { window.__errors = [];
    window.addEventListener('error', e => window.__errors.push(String(e.message)));
    window.__D = await import('/js/ui/dialogs.js'); return true; })()`);
  const layout = () => evaluate(`(() => { const f = ${LAYER}.querySelector('.form');
    return [...f.children].filter(c => c.getAttribute('data-role') !== 'price-refused' && getComputedStyle(c).display !== 'none')
      .map(c => { const r = c.getBoundingClientRect(); return [c.tagName, Math.round(r.left), Math.round(r.width)]; }); })()`);
  const placed = () => evaluate(`(() => { const h = ${HINT}.getBoundingClientRect(); const p = (${PRICE}).getBoundingClientRect();
    return { below: h.top >= p.bottom - 1 && h.top - p.bottom < 40, inside: h.left >= p.left - 1 && h.right <= p.right + 1 }; })()`);
  for (const [ui, w, h] of [['touch', 820, 1180], ['touch', 1180, 820], ['touch', 375, 812], ['standard', 1100, 900]]) {
    await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.documentElement.dataset.ui = ${JSON.stringify(ui)}; true`);
    for (const [what, opener] of STORED_FORMS) {
      await open(opener(2.5));
      await sleep(200);
      const before = await layout();
      await retype(PRICE, '-5');
      await click(button('OK'));
      await sleep(200);
      const s = await hintState();
      const after = await layout();
      const where = await placed();
      eq(`${ui} ${w}x${h}, ${what}: the line shows, under the price box and no wider, and no other field moves`,
        [s.shown, where.below, where.inside, after], [true, true, true, before]);
      await click(button('Cancel'));
      await sleep(150);
    }
  }
  // (v37 leftovers) a form with a hint that never changes ("What are you
  // counting?", "e.g. 3'-0" or 36"", "Leave at 0 if you order loose.", the
  // roof's and the tile's readouts): in the touch layout ONE column, every
  // field under its label and every hint under its field, as wide as the
  // fields -- the hint's place in the standard layout, column 2, made the
  // touch layout's one-column form grow a second column beside every field,
  // squeezing them. The standard layout keeps its two columns, each hint
  // under its field in column 2.
  const HINT_FORMS = [
    ['a count (askCountItem)', `__D.askCountItem({ existing: [] })`],
    ['a window pin (askOpening)', `__D.askOpening('window', { win_seq: 1 })`],
    ['a slope roof (askSlopeRoof)', `__D.askSlopeRoof({ flatArea: 100 })`],
    ['a tile (askTile)', `__D.askTile({ tileWIn: 12, tileHIn: 12, groutIn: 0.125, pattern: 'grid', wastePct: 10, `
      + 'tilesPerBox: 0, areaFt2: 100 })'],
  ];
  const hintPlace = () => evaluate(`(() => { const f = ${LAYER}.querySelector('.form');
    const cols = getComputedStyle(f).gridTemplateColumns.split(' ').filter(Boolean).length;
    const fieldsOf = [...f.children].filter(c => /^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName));
    const lefts = [...new Set(fieldsOf.map(c => Math.round(c.getBoundingClientRect().left)))];
    const right = Math.max(...fieldsOf.map(c => Math.round(c.getBoundingClientRect().right)));
    const hints = [...f.children].filter(c => c.classList.contains('hint') && getComputedStyle(c).display !== 'none');
    return { cols, lefts, hints: hints.length,
      placed: hints.every(h => { const r = h.getBoundingClientRect();
        return Math.round(r.left) === lefts[0] && Math.round(r.right) <= right + 1; }) }; })()`);
  for (const [ui, w, h] of [['touch', 820, 1180], ['touch', 375, 812], ['standard', 1100, 900]]) {
    await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await evaluate(`document.documentElement.dataset.ui = ${JSON.stringify(ui)}; true`);
    for (const [what, opener] of HINT_FORMS) {
      await open(opener);
      await sleep(200);
      const got = await hintPlace();
      eq(`${ui} ${w}x${h}, ${what}: ${ui === 'touch' ? 'one column' : 'two columns'}, every field in one column and `
        + 'every hint under its field, no wider than the fields', [got.cols, got.lefts.length, got.hints > 0, got.placed],
      [ui === 'touch' ? 1 : 2, 1, true, true]);
      await click(button('Cancel'));
      await sleep(150);
    }
  }
  await call('Emulation.setDeviceMetricsOverride', { width: 1100, height: 900, deviceScaleFactor: 1, mobile: false });
  eq('no page errors on the styled page', await evaluate('window.__errors || []'), []);
} catch (err) {
  fails += 1;
  log(`FAIL the browser check could not run: ${err && err.stack || err}`);
}

log(fails
  ? `\n${fails} of ${checks} checks FAILED`
  : `\nAll ${checks} checks pass -- a price box keeps what the desktop's keeps for the same keys, a minus item price is refused and said without moving the form, and a LABOR catalog row stays labor (real QDoubleSpinBox by real keys; real keys in headless Chrome, synthetic: no iPad)`);
await finish(fails ? 1 : 0);
