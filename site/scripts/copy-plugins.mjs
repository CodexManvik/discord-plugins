// Copies every plugin file into public/download/ so the site serves its own downloads.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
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

// The starter pack: the ones to begin with, in one zip (files stored as they are).
const starter = ['FastFavourites', 'FavouriteCategories', 'FavouriteVideos', 'FavouritesBackup'];
const parts = [];
const index = [];
let offset = 0;
for (const name of starter) {
  const file = Buffer.from(`${name}.plugin.js`);
  const data = readFileSync(join(plugins, name, `${name}.plugin.js`));
  const common = Buffer.alloc(26);
  common.writeUInt16LE(20, 0); // version needed
  common.writeUInt16LE(0x21, 8); // date: 1 January 1980, so the zip is the same every build
  common.writeUInt32LE(crc32(data), 10);
  common.writeUInt32LE(data.length, 14);
  common.writeUInt32LE(data.length, 18);
  common.writeUInt16LE(file.length, 22);
  const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), common, file, data]);
  const entry = Buffer.alloc(46);
  entry.write('PK\x01\x02', 0, 'latin1');
  entry.writeUInt16LE(20, 4);
  common.copy(entry, 6);
  entry.writeUInt32LE(offset, 42);
  parts.push(local);
  index.push(Buffer.concat([entry, file]));
  offset += local.length;
}
const directory = Buffer.concat(index);
const end = Buffer.alloc(22);
end.write('PK\x05\x06', 0, 'latin1');
end.writeUInt16LE(starter.length, 8);
end.writeUInt16LE(starter.length, 10);
end.writeUInt32LE(directory.length, 12);
end.writeUInt32LE(offset, 16);
writeFileSync(join(out, 'starter-pack.zip'), Buffer.concat([...parts, directory, end]));
console.log('download/starter-pack.zip');
