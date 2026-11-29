import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SpriteName } from './sprites';

// The build runs from site/ (locally and in the Pages workflow). Vite moves this module, so no import.meta.url.
const root = resolve(process.cwd(), '..', 'plugins');
const read = (name: string, file: string) => readFileSync(resolve(root, name, file), 'utf8').replace(/\r\n/g, '\n');

const list: { name: string; sprite: SpriteName; pitch: string; adds: [string, string] }[] = [
  { name: 'FastFavourites', sprite: 'star', pitch: 'Your favourite GIFs load fast.', adds: ['Previews at the size shown: about a fifth of the data', 'An optional tidy-up for GIFs that no longer load'] },
  { name: 'FavouriteCategories', sprite: 'folder', pitch: 'Your own categories for favourites.', adds: ['Category chips under Search Favorites', 'A bigger view for sorting: Ctrl+Alt+G'] },
  { name: 'FavouriteVideos', sprite: 'video', pitch: 'Favourite videos the way you favourite GIFs.', adds: ['Discord’s own star on videos in chats', 'A Videos tab under Favorites that sends them'] },
  { name: 'FavouriteImages', sprite: 'picture', pitch: 'Favourite pictures the way you favourite GIFs.', adds: ['Discord’s own star on pictures in chats', 'A Pictures tab under Favorites that sends them'] },
  { name: 'FavouriteFiles', sprite: 'file', pitch: 'Favourite files and sound clips.', adds: ['A star on any file or audio attachment', 'A Files tab under Favorites that sends them again'] },
  { name: 'FavouritesBackup', sprite: 'floppy', pitch: 'Keeps a copy of your favourites.', adds: ['A weekly backup, and one whenever you ask', 'Import only adds: nothing is removed or changed'] },
  { name: 'LocalTimestamps', sprite: 'clock', pitch: 'Times in messages, shown in your zone.', adds: ['A badge after “8pm EST” with your own time', 'Leaves code blocks and links alone'] },
];

export const plugins = list.map((p) => {
  const source = read(p.name, `${p.name}.plugin.js`);
  const version = /@version\s+(\S+)/.exec(source)?.[1];
  if (!version) throw new Error(`${p.name}: no @version`);
  return { ...p, version, file: `${p.name}.plugin.js`, size: Math.max(1, Math.round(Buffer.byteLength(source) / 1024)) };
});

export type Plugin = (typeof plugins)[number];

export const readDoc = (name: string, file: 'README.md' | 'CHANGELOG.md') => read(name, file);
