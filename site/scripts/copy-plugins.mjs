// Copies every plugin file into public/download/ so the site serves its own downloads.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const plugins = join(site, '..', 'plugins');
const out = join(site, 'public', 'download');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const dir of readdirSync(plugins)) {
  for (const file of readdirSync(join(plugins, dir)).filter((f) => f.endsWith('.plugin.js'))) {
    copyFileSync(join(plugins, dir, file), join(out, file));
    console.log('download/' + file);
  }
}
