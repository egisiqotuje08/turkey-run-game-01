// Hands in the Gobble Gap entry: game/ is the playable game (plain static
// files, ES modules, no build and no network), screenshots/ are real renders of
// it, and this program copies both to MAKEFUN_OUTPUT_DIR (default /output) and
// writes dossier.json there with the vendored make.fun library, under the
// scorer's own caps.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22, standard library only; runs as TypeScript with no flags. Every file
// it writes is derived from the repository's bytes, never from the clock, so
// two runs into two different directories are byte-identical.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

/** Where this entry lives and where it is handed in. */
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The caps come from the bounty's gate.json. Only text_max_bytes shapes the
 * dossier's bytes; the rest refuse an entry the scorer would refuse (4 images
 * of at most 256 KiB each; 993 game entries and 48 MiB of game files; a path
 * under game/ no longer than 1000 bytes).
 */
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
process.stdout.write(`Gobble Gap handed in to ${out}\n`);
