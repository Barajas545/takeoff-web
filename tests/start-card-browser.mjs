// THE START SCREEN'S BUTTONS DO NOT MOVE when its Plans Archive part fills
// in (v37, the estimator's decision (c) of 2026-12-09), in a real browser.
//
// The Plans Archive part of the start card (#esArchive, js/ui/plans-archive.js
// renderStart) is filled after the page loads -- on a fresh profile here
// 0.2 to 18 s after it -- and the card was centred by its height, so the
// card grew and "Open a .takeoff project" and "Start from a PDF" jumped up
// under the finger about to tap them (takeoff-lists-browser and
// phone-layout-browser both had to wait for it). The card now keeps the
// archive part's space from the first paint (css/app.css .empty-state), so:
//
//   1. from the first frame the buttons work (main.js has run) to a second
//      after the fill, neither button moves on the screen -- where the fill
//      is late (Chrome on a computer) through working frames before it;
//   2. from the FIRST PAINT, before main.js, both keep their place in the
//      stage. (The stage itself moves once as main.js starts: the unpinned
//      toolbars go out of the flow and the stage takes their room. That is
//      the toolbars', not the card's; it is said in the log, not failed.)
//   3. once filled, the card fits: its bottom is inside the stage, so the
//      end of the "Recently opened" list is not under the fold. A laptop's
//      1366x657 window as Chrome on a computer is a case of its own: there
//      the room kept was the iPad's card's, and the filled card's last
//      24 px were below the stage where before v37 it fitted (v37 review
//      COR-1).
//
// Each case is a fresh browser context (its own storage), the page served
// from this checkout, the archive's IndexedDB opened 1.5 s late (so the
// frames before the fill are certainly seen; the app's code is not
// touched), and every animation frame from the first to 1 s after the fill
// records both buttons' boxes. Cases: an iPad 1024x1366, a phone 390x844
// and a laptop's window 1366x657;
// as an iPad / iPhone (touch, its own user agent: the archive part says
// where plans come from on a phone or tablet) and as Chrome on a computer
// (the folder step); with an empty archive (nothing chosen) and a non-empty
// one (a made-up folder, holding the archive's marker, chosen on this
// device, with three made-up plans recently opened: the search row and the
// "Recently opened" list). Every name is made up.
//
// Chrome or Edge is found at its usual place or at $CHROME; without one this
// SKIPS (exit 2). PTT_SHOTS=<folder> keeps a screenshot of each case after
// the fill.
// Run: node tests/start-card-browser.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const sleep = ms => new Promise(r => setTimeout(r, ms));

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

// ── headless Chrome, a throw-away profile, the DevTools protocol ──────────
const profile = mkdtempSync(path.join(tmpdir(), 'scb-'));
const chrome = spawn(EXE, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-gpu', 'about:blank'],
{ stdio: 'ignore', windowsHide: true });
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

const UA_IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const SIZES = [
  { name: 'iPad upright', w: 1024, h: 1366, ua: UA_IPAD, mobile: false },
  { name: 'phone upright', w: 390, h: 844, ua: UA_IPHONE, mobile: true },
  { name: 'laptop', w: 1366, h: 657, ua: UA_IPAD, mobile: false },
];
const DELAY = 1500;

// The archive's IndexedDB opened late (the app's own idbBackend, untouched:
// only the request it is handed arrives DELAY ms later), and every frame's
// two buttons written down from the first frame on.
const SLOW_AND_WATCH = `(() => {
  const real = IDBFactory.prototype.open;
  IDBFactory.prototype.open = function (name, version) {
    if (name !== 'ptt-plans-archive') return real.apply(this, arguments);
    const fake = { result: undefined, error: null, readyState: 'pending',
      onsuccess: null, onerror: null, onblocked: null, onupgradeneeded: null };
    const self = this;
    setTimeout(() => {
      const req = version === undefined ? real.call(self, name) : real.call(self, name, version);
      req.onupgradeneeded = e => { fake.result = req.result; if (fake.onupgradeneeded) fake.onupgradeneeded(e); };
      req.onsuccess = e => { fake.result = req.result; fake.readyState = 'done'; if (fake.onsuccess) fake.onsuccess(e); };
      req.onerror = e => { fake.error = req.error; if (fake.onerror) fake.onerror(e); };
      req.onblocked = e => { if (fake.onblocked) fake.onblocked(e); };
    }, ${DELAY});
    return fake;
  };
  const frames = window.__startFrames = [];
  const t0 = performance.now();
  let filledAt = null;
  const box = e => { if (!e) return null; const r = e.getBoundingClientRect();
    return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100); };
  const tick = () => {
    const arch = document.getElementById('esArchive');
    const open = document.querySelector('.es-actions [data-act="open-project"]');
    if (open) {
      const filled = !!arch && arch.childElementCount > 0;
      if (filled && filledAt === null) filledAt = performance.now();
      frames.push({ t: Math.round(performance.now() - t0), filled, app: !!window.TakeoffApp,
        open: box(open), pdf: box(document.querySelector('.es-actions [data-act="import-pdf"]')),
        card: box(document.querySelector('.es-card')), stage: box(document.getElementById('stage')),
        bar: (() => { const b = document.getElementById('mobileBar'); return b && !b.hidden ? box(b) : null; })(),
        mbar: (() => { const s = document.getElementById('stage'); return s && s.parentElement
          ? s.parentElement.style.getPropertyValue('--mbar-h') : ''; })() });
    }
    if (filledAt !== null && performance.now() - filledAt > 1000) { window.__startDone = true; return; }
    if (performance.now() - t0 > 40000) { window.__startDone = true; return; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();`;

async function runCase(S, kind, archive) {
  const label = `${S.name} ${S.w}x${S.h}, ${kind === 'handheld' ? (S.mobile ? 'as an iPhone' : 'as an iPad') : 'as Chrome on a computer'}, ${archive} archive`;
  const { browserContextId } = await send('Target.createBrowserContext', { disposeOnDetach: true });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, prm) => send(m, prm, sessionId);
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: S.w, height: S.h, deviceScaleFactor: 1, mobile: kind === 'handheld' && S.mobile });
  if (kind === 'handheld') {
    await call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await call('Emulation.setUserAgentOverride', { userAgent: S.ua, platform: S.mobile ? 'iPhone' : 'iPad' });
  }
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
  // a made-up folder on this device, holding the archive's marker, chosen,
  // with three made-up plans opened from it (the app's own store: an
  // IndexedDB 'ptt-plans-archive' kv of 'folders' and 'recent')
  if (archive === 'non-empty') {
    await go(`${ORIGIN}/index.html`);
    const seeded = await evaluate(`(async () => {
      const { ARCHIVE_MARKER, PlansFolders, idbBackend } = await import('./js/core/plans-folder.js');
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('Made-up Plans Archive', { create: true });
      await dir.getFileHandle(ARCHIVE_MARKER, { create: true });
      const st = new PlansFolders({ backend: idbBackend() });
      const { record } = await st.add(dir);
      for (const nm of ['Sample cabin', 'Sample garage', 'Sample deck']) {
        const proj = await dir.getDirectoryHandle(nm, { create: true });
        const fh = await proj.getFileHandle(nm + '.takeoff', { create: true });
        await st.noteRecent({ handle: fh, folderId: record.id, folderName: dir.name, project: nm,
          name: nm + '.takeoff', path: '', size: 1024, dir: proj });
      }
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for (const k of await caches.keys()) await caches.delete(k);
      return { folders: (await st.list()).length, recent: (await st.recent()).length };
    })()`);
    ok(`${label}: the made-up archive is on this device (1 folder, 3 recent plans)`,
      seeded.folders === 1 && seeded.recent === 3, seeded);
    await go('about:blank');
  }
  const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: SLOW_AND_WATCH });
  await go(`${ORIGIN}/index.html`);
  for (let i = 0; i < 450 && !(await evaluate('!!window.__startDone')); i++) await sleep(100);
  await call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  const frames = await evaluate('window.__startFrames || []');
  const shown = await evaluate(`(() => { const a = document.getElementById('esArchive');
    return { hidden: a.hidden, text: a.textContent.replace(/\\s+/g, ' ').slice(0, 90),
      recent: a.querySelectorAll('.es-arch-recent .es-lib-item').length,
      choose: /Choose your Plans Archive folder/.test(a.textContent), handheld: /only in Chrome or Edge on a computer/.test(a.textContent) }; })()`);
  // 3. the filled card as he sees it, scrolled to the top: its bottom and the
  //    start screen's (the stage above the foot bar)
  const fit = await evaluate(`(() => { const e = document.getElementById('emptyState');
    const c = document.querySelector('.es-card'); e.scrollTop = 0;
    const er = e.getBoundingClientRect(), cr = c.getBoundingClientRect();
    return { cardTop: Math.round(cr.top * 10) / 10, cardBottom: Math.round(cr.bottom * 10) / 10,
      stageBottom: Math.round(er.bottom * 10) / 10 }; })()`);
  if (SHOTS) {
    const r = await call('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(SHOTS, `${S.w}x${S.h}-${kind}-${archive}.png`), Buffer.from(r.data, 'base64'));
  }
  await send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});

  const before = frames.filter(f => !f.filled);
  const after = frames.filter(f => f.filled);
  // what the archive part says, so the case is the one named
  const want = kind === 'handheld' ? shown.handheld
    : archive === 'empty' ? shown.choose : shown.recent === 3;
  ok(`${label}: the archive part filled in as this case's (${kind === 'handheld' ? 'where a phone or tablet gets plans'
    : archive === 'empty' ? 'the folder step' : 'the search row and three recent plans'})`, !shown.hidden && want, shown);
  ok(`${label}: frames seen before the archive part filled (${before.length}) and after (${after.length})`,
    before.length > 0 && after.length > 0);
  const same = (a, b) => JSON.stringify([a.open, a.pdf]) === JSON.stringify([b.open, b.pdf]);
  const brief = f => f && { t: f.t, filled: f.filled, app: f.app, open: f.open, pdf: f.pdf, card: f.card, stage: f.stage };
  // 1. what he sees: from the first frame the buttons work (main.js has run:
  //    window.TakeoffApp) to a second after the fill, neither button moves.
  //    Where the fill is late (Chrome on a computer reads the archive's
  //    store, opened late here) there are working frames before it.
  const working = frames.filter(f => f.app);
  const w0 = working[0];
  if (kind === 'computer') {
    ok(`${label}: frames where the buttons work, seen before the archive part filled`,
      working.some(f => !f.filled), `first working frame ${JSON.stringify(brief(w0))}`);
  }
  const movedW = working.filter(f => !same(f, w0));
  ok(`${label}: "Open a .takeoff project" and "Start from a PDF" do not move, from the first frame they work `
    + `through the fill (${working.length} frames)`, !!w0 && movedW.length === 0,
    `first working ${JSON.stringify(brief(w0))}; first that moved ${JSON.stringify(brief(movedW[0]))}; `
    + `just before the fill ${JSON.stringify(brief(before.at(-1)))}; just after ${JSON.stringify(brief(after[0]))}; `
    + `${movedW.length} frames differ`);
  // 2. from the FIRST PAINT, before main.js: the buttons keep their place
  //    in the stage. (The stage itself may move once as main.js starts: the
  //    toolbars, unpinned, go out of the flow and the stage takes their
  //    room. That is the toolbars', not the start card's, and is said.)
  const inStage = f => f.open && f.stage && [f.open[0] - (f.stage[0] + f.stage[2] / 2),
    f.open[1] - (f.stage[1] + f.stage[3] / 2), f.pdf[0] - (f.stage[0] + f.stage[2] / 2), f.pdf[1] - (f.stage[1] + f.stage[3] / 2)]
    .map(v => Math.round(v * 2) / 2);
  //    A first paint whose stage (the toolbars still in it) is shorter than
  //    the room kept -- a laptop's window as Chrome on a computer, where the
  //    room is the filled card's -- puts the card at the stage's top (the
  //    first row is nothing, the .empty-state's 12 px padding above it), and
  //    the stage's move cannot then keep it its distance from the centre.
  //    There it is asked in each stage the screen is drawn in: while the
  //    stage does not move, nothing moves the buttons (the fill does not),
  //    and the shift with the stage's move is said.
  const atTop = f => !!(f && f.card && f.stage) && Math.abs(f.card[1] - (f.stage[1] + 12)) < 0.75;
  if (atTop(frames[0])) {
    const inEach = new Map();
    const movedS = frames.filter(f => {
      const k = JSON.stringify(f.stage);
      const b = JSON.stringify([f.open, f.pdf]);
      if (!inEach.has(k)) { inEach.set(k, b); return false; }
      return inEach.get(k) !== b;
    });
    ok(`${label}: from the first paint (the card at the stage's top), in each stage it is drawn in both buttons `
      + `keep one place (${frames.length} frames, ${inEach.size} stage${inEach.size === 1 ? '' : 's'})`,
    frames.length > 0 && movedS.length === 0,
    `first paint ${JSON.stringify(brief(frames[0]))}; first that moved ${JSON.stringify(brief(movedS[0]))}`);
    const last = frames.at(-1);
    if (JSON.stringify(inStage(last)) !== JSON.stringify(inStage(frames[0]))) {
      log(`   (${label}: the card stood at the top of the first paint's stage; with the stage's move its buttons `
        + `went from ${JSON.stringify(inStage(frames[0]))} to ${JSON.stringify(inStage(last))} from the stage's centre)`);
    }
  } else {
    const p0 = JSON.stringify(inStage(frames[0]));
    const movedP = frames.filter(f => JSON.stringify(inStage(f)) !== p0);
    ok(`${label}: from the first paint, both buttons keep their place in the stage (${frames.length} frames)`,
      frames.length > 0 && movedP.length === 0,
      `first paint ${JSON.stringify(brief(frames[0]))}; first that moved ${JSON.stringify(brief(movedP[0]))}`);
  }
  const stageMoved = frames.find(f => JSON.stringify(f.stage) !== JSON.stringify(frames[0].stage));
  if (stageMoved) {
    log(`   (${label}: the stage moved as main.js started, ${JSON.stringify(frames[0].stage)} to `
      + `${JSON.stringify(stageMoved.stage)} at ${stageMoved.t} ms -- the toolbars going out of the flow)`);
  }
  const inside = f => f.open && f.open[1] >= 0 && f.open[1] + f.open[3] <= S.h && f.open[0] >= 0 && f.open[0] + f.open[2] <= S.w;
  ok(`${label}: the button is on the screen, first frame and last`, inside(frames[0] || {}) && inside(frames.at(-1) || {}),
    JSON.stringify([frames[0] && frames[0].open, frames.at(-1) && frames.at(-1).open]));
  ok(`${label}: the filled card fits: its bottom is inside the stage, nothing of it under the fold`,
    fit.cardBottom <= fit.stageBottom + 0.5, fit);
  log(`   ${label}: ${frames.length} frames, filled at ${after[0] ? after[0].t : '-'} ms, working from ${w0 ? w0.t : '-'} ms; `
    + `Open at ${JSON.stringify(w0 && w0.open)} working, ${JSON.stringify(frames.at(-1) && frames.at(-1).open)} last; `
    + `card ${JSON.stringify(frames.at(-1) && frames.at(-1).card)}`);
}

try {
  let port = '';
  for (let i = 0; i < 150 && !port; i++) {
    try { port = await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8'); } catch { await sleep(100); }
  }
  if (!port) {
    console.log('SKIPPED: Chrome did not start');
    await finish(2);
  }
  const [pt, wsPath] = port.trim().split('\n');
  ws = new WebSocket(`ws://127.0.0.1:${pt}${wsPath}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
    if (msg.id && waiting.has(msg.id)) {
      const w = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) w.rej(new Error(`${msg.error.message} ${msg.error.data || ''}`)); else w.res(msg.result);
    } else for (const h of [...handlers]) h(msg);
  };
  const only = process.argv.slice(2);
  for (const S of SIZES) {
    if (only.length && !only.includes(`${S.w}x${S.h}`)) continue;
    for (const kind of ['handheld', 'computer']) {
      for (const archive of ['empty', 'non-empty']) await runCase(S, kind, archive);
    }
  }
} catch (err) {
  ok('the run finished', false, err && err.stack || String(err));
}

if (fails) {
  log(`\n${fails} of ${checks} checks FAILED`);
  await finish(1);
}
log(`\nAll ${checks} checks pass -- the start screen's buttons do not move while its Plans Archive part fills in, `
  + 'and keep their place in the stage from the first paint; once filled, the card fits the stage');
await finish(0);
