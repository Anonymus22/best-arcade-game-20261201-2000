// LUMEN DRIFT — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library, so the judge reads
// exactly the game that was built here. The program runs twice and must
// write the same bytes both times: it only copies files and writes the
// deterministic dossier, so it does.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces on the handed-in tree, so a refusal here
// names the same limit the gate would refuse on.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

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
    console.error('main.ts: no dossier.json written:');
    console.error(`  ${err.message}`);
    console.error(checkTree(out));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

/** A short, plain report of what the handed-in tree holds, for the error path. */
function checkTree(dir: string): string {
  const lines: string[] = [];
  const walk = (path: string, label: string): void => {
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      lines.push(`  ${label} cannot be read`);
      return;
    }
    for (const entry of entries) {
      const child = join(path, entry.name);
      const childLabel = `${label}/${entry.name}`;
      if (entry.isDirectory()) walk(child, childLabel);
      else if (entry.isFile()) {
        const head = readFileSync(child).subarray(0, 8);
        const isPng = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
        const kind = label === 'screenshots' && !isPng && !isJpeg ? ' (not a PNG or JPEG)' : '';
        lines.push(`  ${childLabel}: ${lstatSync(child).size.toLocaleString('en-US')} bytes${kind}`);
      } else {
        lines.push(`  ${childLabel}: not a plain file`);
      }
    }
  };
  walk(join(dir, 'game'), 'game');
  walk(join(dir, 'screenshots'), 'screenshots');
  return lines.join('\n');
}
