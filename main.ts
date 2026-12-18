// Lanternfall Duels hand-in program (best-card-game-20261218-0000).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit library, byte for byte
// the way the sealed scorer rebuilds it.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(sourceDir: string, targetDir: string): string[] {
  const copied: string[] = [];
  mkdirSync(targetDir, { recursive: true });
  const names = readdirSync(sourceDir).sort();
  for (const name of names) {
    const source = join(sourceDir, name);
    const target = join(targetDir, name);
    if (statSync(source).isDirectory()) {
      copied.push(...copyTree(source, target));
    } else {
      copyFileSync(source, target);
      copied.push(relative(outputDir, target));
    }
  }
  return copied;
}

function requireDir(name: string): string {
  const dir = join(repoRoot, name);
  if (!existsSync(dir)) throw new Error(`missing ${name}/ in repository`);
  return dir;
}

mkdirSync(outputDir, { recursive: true });
const gameFiles = copyTree(requireDir('game'), join(outputDir, 'game'));
const shotFiles = copyTree(requireDir('screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

// Read back what we wrote: a hand-in that cannot verify itself is not done.
const readBack = readFileSync(dossierPath);
if (readBack.length !== dossier.length || !readBack.equals(Buffer.from(dossier))) {
  throw new Error('dossier.json read-back mismatch');
}
for (const rel of [...gameFiles, ...shotFiles]) {
  const written = readFileSync(join(outputDir, rel));
  const original = readFileSync(join(repoRoot, rel));
  if (!written.equals(original)) throw new Error(`copy mismatch: ${rel}`);
}
console.log(`handed in ${gameFiles.length} game files, ${shotFiles.length} screenshots, dossier ${dossier.length} bytes`);
