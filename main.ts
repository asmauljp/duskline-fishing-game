// Duskline build step: assemble the entry exactly as it will be judged.
// Copies the playable game and its screenshots into the output directory,
// then writes the dossier that describes them. Running it twice over the
// same tree produces byte-identical output — nothing here reads a clock,
// a random source or the network.
//
// The game itself is a single day of fishing (dawn to dusk) split by job:
// config holds the tuning and day palette, species the catch tables and
// tackle shelves, world the rules of casting, bites and tension, render
// the lake, panel the log board and HUD, fishart the procedural species
// portraits, sound the synthesised audio, shots the deterministic
// screenshot staging, and main the boot loop that ties them together.

import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? join(here, process.env.MAKEFUN_OUTPUT_DIR)
  : '/output';

// Start from a clean slate so stale files can never leak into the entry.
if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// Caps mirror the competition gate: 160 KiB of source text in the dossier,
// at most four screenshots of 256 KiB, and the game tree limits.
const dossier = buildDossier(outDir, {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log('duskline: game + screenshots copied, dossier.json ' + dossier.length + ' bytes');
