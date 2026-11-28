// main.ts — hands the site in. Copies app/ and screenshots/ from beside this
// file into the output directory and writes dossier.json there with the
// vendored make.fun library. Node 22, standard library only.
//
//   node main.ts                              writes to /output
//   MAKEFUN_OUTPUT_DIR=out node main.ts       writes to ./out

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-frontend.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function copyDir(name: string): void {
  const from = join(HERE, name);
  const to = join(OUT, name);
  rmSync(to, { recursive: true, force: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
  else mkdirSync(to, { recursive: true });
}

/** Files directly in a directory, skipping dotfiles; [] when it is missing. */
function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

/** Compare screenshots/ with the captures shots.json plans, so a missing one is named. */
function checkShots(): void {
  const planFile = join(HERE, 'shots.json');
  if (!existsSync(planFile)) return;
  let plan: { file: string }[];
  try {
    plan = JSON.parse(readFileSync(planFile, 'utf8'));
  } catch (err) {
    console.warn(`main.ts: shots.json is not valid JSON (${(err as Error).message})`);
    return;
  }
  const have = new Set(listFiles(join(HERE, 'screenshots')));
  const missing = plan.map((s) => s.file).filter((f) => !have.has(f));
  const extra = [...have].filter((f) => !plan.some((s) => s.file === f));
  if (missing.length) console.warn(`main.ts: screenshots/ lacks ${missing.length} of the ${plan.length} planned in shots.json: ${missing.join(', ')}`);
  if (extra.length) console.warn(`main.ts: screenshots/ holds files shots.json does not plan: ${extra.join(', ')}`);
}

const inside = (child: string, parent: string) => child === parent || child.startsWith(parent + sep);
if (OUT === HERE || inside(OUT, join(HERE, 'app')) || inside(OUT, join(HERE, 'screenshots'))) {
  console.error(`main.ts: ${OUT} would overwrite the sources it copies; choose another directory with MAKEFUN_OUTPUT_DIR`);
  process.exit(2);
}

checkShots();
mkdirSync(OUT, { recursive: true });
copyDir('app');
copyDir('screenshots');

try {
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  const shots = listFiles(join(OUT, 'screenshots'));
  console.log(`main.ts: handed in to ${OUT}`);
  console.log(`  app/          ${listFiles(join(OUT, 'app')).length} files`);
  console.log(`  screenshots/  ${shots.length} (${shots.join(', ')})`);
  console.log(`  dossier.json  ${dossier.length} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier written — ${err.message}`);
    process.exit(1);
  }
  throw err;
}
