// TerraBloom Garden — make.fun entry program (Node 22, standard library only).
//
// Hands the game in: copies game/ and screenshots/ from beside this file to
// /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Before it builds, it validates the caps it hands to buildDossier against the
// gate's own limits, so a typo in a cap fails here with a plain message instead
// of silently handing in an entry the gate would refuse. If buildDossier
// refuses, it prints every refusal it can find in the output tree, not just
// the first one buildDossier stopped at, so all of them can be fixed at once.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate itself enforces on this competition's entries.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The library's own hard limits: the caps above must never claim more than
// these, or buildDossier would refuse an entry the gate itself would take.
function validateCaps(caps: DossierCaps): void {
  const problems: string[] = [];
  const positiveInt = (value: unknown, name: string) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
      problems.push(`caps.${name} must be a positive integer, got ${JSON.stringify(value)}`);
    }
  };
  positiveInt(caps.text_max_bytes, 'text_max_bytes');
  positiveInt(caps.screenshots?.max, 'screenshots.max');
  positiveInt(caps.screenshots?.max_bytes, 'screenshots.max_bytes');
  positiveInt(caps.game_max_files, 'game_max_files');
  positiveInt(caps.game_max_bytes, 'game_max_bytes');
  positiveInt(caps.game_path_max_bytes, 'game_path_max_bytes');
  if (caps.text_max_bytes > 1572864) problems.push('caps.text_max_bytes is over the dossier limit of 1.5 MiB');
  if ((caps.screenshots?.max ?? 0) > DOSSIER_MAX_IMAGES) problems.push(`caps.screenshots.max is over the library limit of ${DOSSIER_MAX_IMAGES}`);
  if ((caps.screenshots?.max_bytes ?? 0) > DOSSIER_MAX_BYTES) problems.push(`caps.screenshots.max_bytes is over the library limit of ${DOSSIER_MAX_BYTES}`);
  if ((caps.game_path_max_bytes ?? 0) > GAME_PATH_MAX_BYTES) problems.push(`caps.game_path_max_bytes is over the library limit of ${GAME_PATH_MAX_BYTES}`);
  if (problems.length > 0) {
    throw new Error(`main.ts: bad caps:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  }
}

validateCaps(caps);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(refusalReport(out, caps, err));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// ---- dossier refusals: every violation in the output tree, one line each ----

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found = findRefusals(dir, caps);
  const head = `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`;
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [head, ...found.map((line) => `  ${line}`), `(buildDossier stopped at the first it met: ${err.message})`].join('\n');
}

function findRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  // game/: plain files and directories only, within the file, byte and path caps.
  let gameEntries = 0;
  let gameBytes = 0;
  let indexBytes: number | null = null;
  const walk = (path: string, rel: string) => {
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const e of entries) {
      const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
      const childPath = join(path, e.name);
      if (Buffer.byteLength(childRel) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        found.push(`dossier cap: game/${childRel} is a path of ${n(Buffer.byteLength(childRel))} bytes (max ${n(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)})`);
      }
      gameEntries++;
      let st;
      try {
        st = lstatSync(childPath);
      } catch {
        found.push(`dossier: game/${childRel} cannot be read`);
        continue;
      }
      if (st.isDirectory()) walk(childPath, childRel);
      else if (st.isFile()) {
        gameBytes += st.size;
        if (childRel === 'index.html') indexBytes = st.size;
      } else {
        found.push(`dossier: game/${childRel} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing (it is a directory of static files, its index.html at its root)');
  } else {
    walk(gameDir, '');
    if (gameEntries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ has ${n(gameEntries)} files and directories (max ${n(caps.game_max_files ?? 0)})`);
    }
    if (gameBytes > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/'s files come to ${n(gameBytes)} bytes (max ${n(caps.game_max_bytes ?? 0)})`);
    }
    if (indexBytes === null) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${n(indexBytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: 1 to 4 images (the gate wants 3 to 4; fewer is flagged here
  // too so a missing shot is caught before submitting), each a PNG or JPEG
  // within the size cap and with a legal name.
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length < 3) found.push(`dossier: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'} (this competition needs 3 or 4)`);
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}
