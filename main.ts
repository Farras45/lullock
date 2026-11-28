// Lullock's hand-in program (Node 22, standard library only): the game is this
// directory's game/ folder, plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request), and this
// program hands it in. It copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. Put 3 or 4 PNG or JPEG screenshots in screenshots/
// (the first by name is the cover) and run it.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed: only its contents are cleared, so a
// stale file from an earlier run can never ride along into the hand-in.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Clear a directory's contents without removing the directory itself. */
function clearContents(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

mkdirSync(out, { recursive: true });
clearContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a path under
// game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it
  // is over, and exit 1. The grader keeps a run's output from you, so a local run
  // (above) is where you read this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: every refusal buildDossier would make, one line each ----

/**
 * Every refusal buildDossier would make of the `game` tree and `screenshots` in `dir`
 * under `caps`, one line each, where buildDossier itself stops at the first: a cap
 * (`dossier cap:`) with the path over it and what was measured, a count or bytes, or
 * another rule a file breaks (`dossier:`). It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  // game/: plain files and directories only, within the file, byte and path caps.
  const gameDir = join(dir, 'game');
  const gameEntries = walkTree(gameDir, 'game', found);
  if (gameEntries !== null) {
    if (gameEntries.count > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${n(gameEntries.count)} files and directories (max ${n(caps.game_max_files)})`);
    }
    if (gameEntries.bytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/'s files come to ${n(gameEntries.bytes)} bytes (max ${n(caps.game_max_bytes)})`);
    }
    for (const longPath of gameEntries.longPaths.slice(0, 5)) {
      found.push(`dossier cap: game/${longPath} is over ${n(caps.game_path_max_bytes)} bytes long`);
    }
    if (gameEntries.longPaths.length > 5) {
      found.push(`dossier cap: ... and ${n(gameEntries.longPaths.length - 5)} more paths under game/ over ${n(caps.game_path_max_bytes)} bytes`);
    }
    if (!gameEntries.hasIndex) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (gameEntries.indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${n(gameEntries.indexBytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: 3 to 4 PNG or JPEG images, each within the byte cap, sanely named.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  }
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const path = join(shotsDir, name);
    let bytes = 0;
    try {
      bytes = statSync(path).size;
    } catch {
      found.push(`dossier: screenshots/${name} cannot be read`);
      continue;
    }
    if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
  return found;
}

// The walk, kept separate so the refusal report above stays readable.
function walkTree(
  root: string,
  label: string,
  found: string[],
): { count: number; bytes: number; longPaths: string[]; hasIndex: boolean; indexBytes: number } | null {
  let rootStat;
  try {
    rootStat = lstatSync(root);
  } catch {
    found.push(`dossier: ${label}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
    return null;
  }
  if (!rootStat.isDirectory()) {
    found.push(`dossier: ${label}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
    return null;
  }
  let count = 0;
  let bytes = 0;
  const longPaths: string[] = [];
  let hasIndex = false;
  let indexBytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let entries;
    try {
      entries = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      found.push(`dossier: ${label}/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of entries) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) longPaths.push(path);
      count += 1;
      const st = lstatSync(join(root, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) {
        bytes += st.size;
        if (path === 'index.html') {
          hasIndex = true;
          indexBytes = st.size;
        }
      } else {
        found.push(`dossier: ${label}/${path} is a symbolic link or special file (${label}/ holds plain files and directories only)`);
      }
    }
  }
  return { count, bytes, longPaths, hasIndex, indexBytes };
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name it.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
