import { buildDossier } from './vendor/makefun-game.ts';
import { promises as fs } from 'fs';
import path from 'path';

async function main() {
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output dir';
  await fs.mkdir(out, { recursive: true });
  await fs.cp('game', path.join(out, 'game'), { recursive: true });
  await fs.cp('screenshots', path.join(out, 'screenshots'), { recursive: true });
  await buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  });
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
