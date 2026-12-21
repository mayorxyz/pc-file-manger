import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('dist-electron');
const workersOutDir = path.join(outDir, 'workers');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(workersOutDir, { recursive: true });

await build({
  entryPoints: ['electron/main/index.ts'],
  outfile: path.join(outDir, 'main.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  external: ['electron', 'systeminformation', 'electron-store'],
  sourcemap: true,
  logLevel: 'info',
});

await build({
  entryPoints: ['electron/main/preload.ts'],
  outfile: path.join(outDir, 'preload.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['electron'],
  sourcemap: true,
  logLevel: 'info',
});

const workerFiles = fs
  .readdirSync(path.resolve('electron/workers'))
  .filter((f) => f.endsWith('.ts'));

for (const file of workerFiles) {
  const name = file.replace(/\.ts$/, '');
  await build({
    entryPoints: [path.join('electron/workers', file)],
    outfile: path.join(workersOutDir, `${name}.mjs`),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    external: ['electron'],
    sourcemap: true,
    logLevel: 'info',
  });
}

console.log(`Built Electron main, preload, and ${workerFiles.length} workers to dist-electron/`);
