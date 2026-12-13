// Duskline entry point: stage the game and its screenshots into the output
// directory the platform hands us, then build the dossier the judges read.
//
// Why the environment variable is used exactly as given: on the server,
// MAKEFUN_OUTPUT_DIR is an absolute path that lives outside this repository,
// and the repository snapshot itself may be mounted read-only. If we joined
// that path onto the repo directory, the output would be redirected back
// inside the snapshot, where creating directories can fail outright. So the
// value is trusted verbatim, with '/output' only as the local fallback.
//
// Why cleanup is narrow: a rerun should replace stale staged files, but the
// output root itself belongs to the platform and may hold things we did not
// put there. We therefore remove only the two subdirectories we own --
// game/ and screenshots/ -- and leave the root and everything else intact.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });

// Staging is deliberately idempotent. The platform may run this entry more
// than once against the same output directory, and a second run must land
// on exactly the same tree as the first: no leftover files from an older
// build, no duplicated screenshots, no half-copied game directory. Removing
// each owned subdirectory right before copying its fresh replacement gives
// that guarantee without ever touching the output root, and force:true
// keeps the very first run -- when nothing exists yet -- from failing on
// the cleanup step. The dossier is then built from the staged copy rather
// than from the repository, so what the judges read is byte-for-byte what
// was actually delivered into the output directory.
const STAGED_SUBDIRS = ['game', 'screenshots'] as const;

for (const sub of STAGED_SUBDIRS) {
  rmSync(join(outDir, sub), { recursive: true, force: true });
  cpSync(join(here, sub), join(outDir, sub), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(
  `duskline: staged ${STAGED_SUBDIRS.join('+')} and wrote dossier.json ` +
    `(${dossier.byteLength} bytes) -> ${outDir}`,
);
