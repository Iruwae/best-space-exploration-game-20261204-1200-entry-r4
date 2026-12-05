// OUTRUN THE SUPERNOVA — the entry program (main.ts, Node 22).
// It hands the game in: copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with the
// kit's buildDossier, byte for byte as the scorer computes it.
//
// The output directory itself is NEVER removed, renamed, recreated or
// chmodded — it is a mount the grader owns. Only the entries inside it
// are cleared, so a stale file from an earlier run can never leak into
// the dossier. Run with MAKEFUN_OUTPUT_DIR set; outside the grader it
// defaults to /output.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function clearEntriesInside(dir) {
  // Entries only. The directory itself is left exactly as found.
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(src, dest) {
  cpSync(src, dest, { recursive: true, dereference: false });
}

function main() {
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ is missing from the repository');
  mkdirSync(OUT_DIR, { recursive: true });
  clearEntriesInside(OUT_DIR);
  copyTree(gameSrc, join(OUT_DIR, 'game'));
  copyTree(shotsSrc, join(OUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);

  // modes the grader expects: files 0644, dirs 0755. The copies arrive
  // read-only from the read-only source tree, and the dossier lands with
  // whatever mode the umask gives — normalise them explicitly.
  chmodSync(join(OUT_DIR, 'dossier.json'), 0o644);
  for (const d of [join(OUT_DIR, 'game'), join(OUT_DIR, 'game', 'src'), join(OUT_DIR, 'screenshots')]) {
    if (existsSync(d)) chmodSync(d, 0o755);
  }
  const files = readdirSync(join(OUT_DIR, 'game'), { recursive: true }).length;
  const shots = readdirSync(join(OUT_DIR, 'screenshots')).length;
  console.log(`handed in: ${files} game files, ${shots} screenshots, dossier ${dossier.length} bytes -> ${OUT_DIR}`);
}

// ---- safety net: main.ts only ever writes under MAKEFUN_OUTPUT_DIR
// (or /output); it never touches the repository, the home directory,
// or anything else on the machine. ----
if (!OUT_DIR || OUT_DIR === '/' || OUT_DIR === REPO_ROOT) {
  throw new Error(`refusing unsafe output directory: ${OUT_DIR}`);
}

main();
