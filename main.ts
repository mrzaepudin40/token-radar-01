// Token Radar entry point (Node 22, standard library only).
//
// Reads the sealed DefiLlama snapshot, scores every pre-token protocol with the
// radar-2 model in lib/model.ts, and writes the ranked board, the dashboard
// data, the static dashboard and screenshots, and finally the dossier the
// judge reads (built with the vendored make.fun library).
//
// Usage outside the grader container, where MAKEFUN_OUTPUT_DIR stands in for
// the sealed /output mount:
//   MAKEFUN_OUTPUT_DIR=out node main.ts --input path/to/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

// Directory this file lives in: dashboard/ and screenshots/ sit beside it.
const here = fileURLToPath(new URL('.', import.meta.url));

// Caps the scorer applies to the dossier (see the kit's reference/gate.json).
const DOSSIER_TEXT_CAP = 65_536;
const SHOT_LIMIT = 4;
const SHOT_MAX_BYTES = 524_288;
const DASH_MAX_FILES = 400;
const DASH_MAX_BYTES = 4_194_304;
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

// Read a `--flag value` or `--flag=value` argument, falling back when absent.
function flagValue(name: string, fallback: string): string {
  const argv = process.argv;
  const idx = argv.indexOf(`--${name}`);
  if (idx >= 0 && idx + 1 < argv.length) return argv[idx + 1]!;
  const joined = argv.find((a) => a.startsWith(`--${name}=`));
  if (joined === undefined) return fallback;
  return joined.slice(name.length + 3);
}

// The snapshot is a file (--input snapshot.json) or a directory holding one.
const inputGiven = flagValue('input', '/input');
const snapshotPath = inputGiven.endsWith('.json') ? inputGiven : join(inputGiven, 'snapshot.json');
if (!existsSync(snapshotPath)) {
  process.stderr.write(`token radar: no snapshot at ${snapshotPath}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const outputDir = flagValue('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = parseSnapshot(readFileSync(snapshotPath, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const problem = boardIssue(board, snapshot);
if (problem !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${problem}\n`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outputDir, 'data.js'), dataScript(radar));

// Copy a directory's regular files into `dest`, skipping dotfiles, and
// return the names copied.
function copyDir(from: string, dest: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(dest, { recursive: true });
  const names: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const src = join(from, name);
    if (!statSync(src).isFile()) continue;
    copyFileSync(src, join(dest, name));
    names.push(name);
  }
  return names;
}

copyDir(join(here, 'dashboard'), join(outputDir, 'dashboard'));
const shots = copyDir(join(here, 'screenshots'), join(outputDir, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!SHOT_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// Dossier last: the scorer rebuilds it from this output and compares bytes.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: DOSSIER_TEXT_CAP,
    screenshots: { max: SHOT_LIMIT, max_bytes: SHOT_MAX_BYTES },
    dashboard: { max_files: DASH_MAX_FILES, max_bytes: DASH_MAX_BYTES },
  }),
);

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.live_size} live set aside)\n` +
    `token radar: wrote ${join(outputDir, 'board.json')}, ${join(outputDir, 'data.js')}, ${join(outputDir, 'dashboard')} (3 files), ${join(outputDir, 'screenshots')} (${shots.length} images) and ${join(outputDir, 'dossier.json')}\n`,
);
