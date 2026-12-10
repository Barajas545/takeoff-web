// Every module must parse AS A MODULE, and every import must resolve.
//
// `node --check foo.js` parses a .js file as a CommonJS script and is lenient
// about things a module parser rejects — it happily accepted a literal newline
// inside a single-quoted string that broke the whole app in the browser, with
// nothing but "Invalid or unexpected token" and no file name.
//
// So: copy each file to .mjs to force module parsing, then actually import the
// graph, which also catches a missing or misspelled export.
import { readdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import vm from 'node:vm';

const run = promisify(execFile);
const ROOT = new URL('../js/', import.meta.url);

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.js')) yield p;
  }
}

const jsDir = path.resolve(ROOT.pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const tmp = await mkdtemp(path.join(tmpdir(), 'ptt-parse-'));
let fails = 0;
let n = 0;
// A look-behind ((?<= or (?<!) in a regular expression makes Safari before 16.4
// refuse the WHOLE module — the app would not start there — and the portal's
// own copy of this app is held to that rule (its code checks). Every shipped
// file is read for one, sw.js and the vendored pdf.js included.
const lookBehind = [];
const LOOK_BEHIND = /\(\?<[=!]/;

for await (const file of walk(jsDir)) {
  n += 1;
  const rel = path.relative(jsDir, file);
  if (LOOK_BEHIND.test(await readFile(file, 'utf8'))) lookBehind.push(`js/${rel.split(path.sep).join('/')}`);
  const probe = path.join(tmp, rel.replace(/[\\/]/g, '_') + '.mjs');
  await writeFile(probe, await readFile(file));
  try {
    await run(process.execPath, ['--check', probe]);
  } catch (err) {
    fails += 1;
    const msg = String(err.stderr || err.message)
      .split('\n').filter(l => l.trim()).slice(0, 4).join('\n    ');
    console.log(`FAIL ${rel}\n    ${msg}`);
  }
}
await rm(tmp, { recursive: true, force: true });

const appDir = path.resolve(jsDir, '..');
const others = [path.join(appDir, 'sw.js')];
for await (const f of walk(path.join(appDir, 'vendor'))) others.push(f);
for (const f of others) {
  if (LOOK_BEHIND.test(await readFile(f, 'utf8'))) lookBehind.push(path.relative(appDir, f).split(path.sep).join('/'));
}
if (lookBehind.length) {
  fails += 1;
  console.log(`FAIL a look-behind in a shipped file (Safari before 16.4 refuses the whole module):\n    ${lookBehind.join('\n    ')}`);
}

// A doc comment belongs to the declaration under it. Two in a row means one
// was pushed off its function by code put in between (pyformat.js's pyRound
// lost its comment to qtCents that way, v37 R2): the tooltip of one shows the
// other's words, and the first has none.
const orphanDocs = [];
for await (const file of walk(jsDir)) {
  const lines = (await readFile(file, 'utf8')).split(/\r?\n/);
  for (let i = 1; i < lines.length; i += 1) {
    if (/^\s*\/\*\*/.test(lines[i]) && /\*\/\s*$/.test(lines[i - 1])) {
      orphanDocs.push(`js/${path.relative(jsDir, file).split(path.sep).join('/')}:${i + 1}`);
    }
  }
}
if (orphanDocs.length) {
  fails += 1;
  console.log(`FAIL a doc comment straight after another (one has lost its declaration):\n    ${orphanDocs.join('\n    ')}`);
}

// Every suite in tests/ is one the project's own runner runs: a suite left
// out of tests/run-all.mjs stops being checked the day it was written for
// (v37 R2: dialogs-price, board-price-follows, rename-stamps, work-areas-keep).
{
  const testsDir = path.join(appDir, 'tests');
  const runAll = await readFile(path.join(testsDir, 'run-all.mjs'), 'utf8');
  const HELPERS = new Set(['config', 'config.local', 'lib-scan', 'run-all', 'speed-v36']);
  const unlisted = (await readdir(testsDir)).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4))
    .filter(n => !HELPERS.has(n) && !runAll.includes(`'${n}'`));
  if (unlisted.length) {
    fails += 1;
    console.log(`FAIL suites tests/run-all.mjs never runs (add each to PORTABLE or LOCAL):\n    ${unlisted.join('\n    ')}`);
  }
}

// The layout boot is no module: index.html loads it as a classic script in
// its <head>, before the stylesheet. It must parse as one too.
try {
  new vm.Script(await readFile(path.join(jsDir, 'ui-mode-boot.js'), 'utf8'), { filename: 'ui-mode-boot.js' });
} catch (err) {
  fails += 1;
  console.log(`FAIL ui-mode-boot.js does not parse as a classic script\n    ${err.message}`);
}

// The import graph. A module that parses can still reference an export that
// does not exist — that only shows up when something imports it.
//
// Anything touching the DOM at module scope cannot be imported here; those are
// covered by the browser smoke test instead.
const BROWSER_ONLY = new Set(['main.js', 'settings.js', 'dialogs.js', 'catalog.js',
  'assemblies.js', 'items-panel.js', 'reports.js', 'thumbnails.js', 'plans-archive.js']);
const IMPORTABLE = [
  'site-config.js', 'core/plans-folder.js', 'core/device-plans.js', 'core/plans-link.js', 'core/portal-handoff.js',
  'core/save-route.js', 'core/embedded.js',
  'core/takeoff-file.js', 'core/zlib.js', 'core/page-store.js', 'core/project.js',
  'core/geom.js', 'core/units.js', 'core/measure.js', 'core/xlsx.js',
  // Every number as the desktop writes it (Python's rounding).
  'core/pyformat.js',
  // The desktop's JSON: Infinity, -Infinity and NaN where Python's json reads them.
  'core/py-json.js',
  // The printed reports' markup (the Report Center is reports.js's).
  'ui/report-html.js',
  'core/revisions.js',
  'core/scratch.js',
  'core/classify.js',
  // Which takeoff an item is in (desktop 3.08's takeoff lists).
  'core/takeoff-lists.js',
  // The saved overlay's look and its rules (the strip and the mask are main.js's).
  'core/overlay-look.js', 'core/saved-overlay.js',
  'render/viewport.js', 'render/theme.js', 'render/markers.js', 'render/callouts.js',
  'render/zoom-floor.js',
  // The renderer and its two label modules touch no DOM at module scope —
  // they take a context, they do not go looking for one — and leaving them
  // out meant a renderer importing a name that does not exist parsed clean
  // here and failed in the browser, which is the one thing this file is for.
  'render/renderer.js', 'render/labels.js', 'render/layout.js',
  'tools/markup.js', 'tools/controller.js',
  // The Items list's hold (it reads the canvas's two numbers).
  'ui/hold.js',
];
for (const rel of IMPORTABLE) {
  try {
    await import(new URL(rel, ROOT).href);
  } catch (err) {
    fails += 1;
    console.log(`FAIL import ${rel}\n    ${err.message}`);
  }
}

console.log(fails
  ? `\n${fails} MODULE(S) FAILED`
  : `\nAll ${n} modules parse as modules; ${IMPORTABLE.length} import cleanly; no look-behind in ${n + others.length} shipped files`
    + `\n(${BROWSER_ONLY.size} DOM-bound modules are covered by the browser smoke test)`);
process.exit(fails ? 1 : 0);
