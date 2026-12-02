// Builds the hand-in: game/ and screenshots/ beside this file become the output directory's copies,
// then dossier.json describes them with make.fun's vendored library. Run with `node main.ts`.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(outputDir, { recursive: true });

  for (const folder of ['game', 'screenshots']) {
    const source = resolve(repoRoot, folder);
    const target = resolve(outputDir, folder);
    // Copying a folder onto itself is a hard error in Node, and there is nothing to copy anyway.
    if (source === target) continue;
    cpSync(source, target, { recursive: true, force: true });
  }

  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (error instanceof DossierError) {
    console.error(error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
