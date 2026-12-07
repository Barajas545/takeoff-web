// speed-v36.mjs -- the v36 code beside the new, for the speed round's
// differentials (not a suite: tests/nail-pool-scale.mjs and
// tests/pyround-quick.mjs import it).
//
// v37's round R3 rewrote some functions for speed only: the job's nail
// boxes (poolBoxes, whyPhrases, apartWords, apartSentences), framing-lines'
// pyStrip and pyFloat, and pyformat's pyRound. Their output must be v36's,
// byte for byte. tests/data/v36-speed-functions.txt carries the v36 TEXT of
// each; buildV36() puts every one back in place of the new one, in a copy of
// pyformat.js and framing-lines.js written to a temp folder, and imports the
// copies -- the v36 functions over the same everything-else as the new.
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
export const CARRIED = path.join(here, 'data', 'v36-speed-functions.txt');
export const FILES = ['js/core/pyformat.js', 'js/core/framing-lines.js'];

/** [start, end) of a top-level function `name` of `src`: its `function`
 *  line to its closing brace at column 0. null when there is none. */
export function fnSpan(src, name) {
  const re = new RegExp(`^(?:export )?function ${name}\\(`, 'm');
  const m = re.exec(src);
  if (!m) return null;
  const end = src.indexOf('\n}\n', m.index);
  return end < 0 ? null : [m.index, end + 3];
}

/** The carried sections: [{file, name, text}]. */
export async function carried() {
  const raw = (await readFile(CARRIED, 'utf-8')).replace(/\r\n/g, '\n');
  const out = [];
  let cur = null;
  for (const line of raw.split('\n')) {
    if (line.startsWith('#') && !cur) continue;
    const m = /^\/\/\/\/ (\S+) (\S+)$/.exec(line);
    if (m) {
      cur = { file: m[1], name: m[2], text: '' };
      out.push(cur);
    } else if (cur) {
      cur.text += `${line}\n`;
    }
  }
  // (the last line of the file ends with \n: one '' line too many)
  if (out.length) out[out.length - 1].text = out[out.length - 1].text.replace(/\n$/, '');
  return out;
}

/**
 * The v36 copies of pyformat.js and framing-lines.js: { P, FL, dir, secs,
 * texts, done() }. Throws when a carried function has no place in the new
 * file (a name that moved) -- the differential would otherwise compare the
 * new code with itself.
 */
export async function buildV36() {
  const secs = await carried();
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ptt-v36-'));
  const texts = {};
  for (const f of FILES) {
    let src = (await readFile(path.join(ROOT, f), 'utf-8')).replace(/\r\n/g, '\n');
    for (const s of secs.filter(x => x.file === f)) {
      const span = fnSpan(src, s.name);
      if (!span) throw new Error(`${f} has no function ${s.name} to put v36's back in place of`);
      // a `const` carried with it that the file still declares is the
      // file's own (declared twice, the module would not load)
      const text = s.text.split('\n').filter(l => {
        const m = /^const (\w+) = /.exec(l);
        return !(m && new RegExp(`^const ${m[1]} = `, 'm').test(src));
      }).join('\n');
      src = src.slice(0, span[0]) + text + src.slice(span[1]);
    }
    texts[f] = src;
    await writeFile(path.join(dir, path.basename(f)), src);
  }
  // framing-lines.js imports './pyformat.js': the v36 copy beside it
  const P = await import(pathToFileURL(path.join(dir, 'pyformat.js')).href);
  const FL = await import(pathToFileURL(path.join(dir, 'framing-lines.js')).href);
  return { P, FL, dir, secs, texts, done: () => rm(dir, { recursive: true, force: true }) };
}
