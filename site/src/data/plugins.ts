import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SpriteName } from './sprites';

// The build runs from site/ (locally and in the Pages workflow). Vite moves this module, so no import.meta.url.
const root = resolve(process.cwd(), '..', 'plugins');
const read = (name: string, file: string) => readFileSync(resolve(root, name, file), 'utf8').replace(/\r\n/g, '\n');

const list: { name: string; sprite: SpriteName; group?: 'tools' | 'home'; pitch: string; topic: string; adds: [string, string] }[] = [
  { name: 'HomeBase', group: 'home', sprite: 'home', pitch: 'One screen for the whole family.', topic: 'Plugin manager', adds: ['Install, update and switch on with a click', 'Every download checked against a fingerprint'] },
  { name: 'FastFavourites', sprite: 'star', pitch: 'Your favourite GIFs load fast.', topic: 'Faster favorite GIFs', adds: ['Previews at the size shown: about a fifth of the data', 'An optional tidy-up for GIFs that no longer load'] },
  { name: 'FavouriteCategories', sprite: 'folder', pitch: 'Your own categories for favourites.', topic: 'Favorite GIF categories', adds: ['Category chips under Search Favorites', 'Share a category as a pack friends can add'] },
  { name: 'FavouriteVideos', sprite: 'video', pitch: 'Favourite videos the way you favourite GIFs.', topic: 'Favorite videos', adds: ['Discord’s own star on videos in chats', 'A Videos tab under Favorites that sends them'] },
  { name: 'FavouriteImages', sprite: 'picture', pitch: 'Favourite pictures the way you favourite GIFs.', topic: 'Favorite images', adds: ['Discord’s own star on pictures in chats', 'A Pictures tab under Favorites that sends them'] },
  { name: 'FavouriteFiles', sprite: 'file', pitch: 'Favourite files and sound clips.', topic: 'Favorite files and audio', adds: ['A star on any file or audio attachment', 'A Files tab under Favorites that sends them again'] },
  { name: 'FavouriteSnippets', sprite: 'bubble', pitch: 'The texts you send often, one click away.', topic: 'Saved text snippets', adds: ['Right-click a message to save it', 'A Texts tab under Favorites that fills your message box'] },
  { name: 'FavouritesBackup', sprite: 'floppy', pitch: 'Keeps a copy of your favourites.', topic: 'Back up favorite GIFs', adds: ['A weekly backup, and one whenever you ask', 'Import only adds: nothing is removed or changed'] },
  { name: 'ReplyReminder', sprite: 'reply', pitch: 'See which DMs you never answered.', topic: 'Unanswered DM reminders', adds: ['A “reply?” mark when they wrote last', 'Keeps no message text and asks Discord for nothing'] },
  { name: 'LocalTimestamps', sprite: 'clock', pitch: 'Times in messages, shown in your zone.', topic: 'Time zones in chat', adds: ['A badge after “8pm EST” with your own time', 'Leaves code blocks and links alone'] },
  { name: 'ScreenshotMode', group: 'tools', sprite: 'camera', pitch: 'Share a chat without showing who is in it.', topic: 'Blur names for screenshots', adds: ['Ctrl+Alt+B blurs names, avatars and servers', 'The same keys bring them back'] },
  { name: 'MediaViewer', group: 'tools', sprite: 'picture', pitch: 'Pictures at full size.', topic: 'View and save full-size images', adds: ['Right-click for the original with zoom', 'Save it to Downloads or copy the link'] },
  { name: 'PlayerControls', group: 'tools', sprite: 'video', pitch: 'Better video and audio controls.', topic: 'Video speed and loop controls', adds: ['Speed, loop and pop-out under each', 'The volume stays where you left it'] },
  { name: 'FolderPictures', group: 'tools', sprite: 'folder', pitch: 'Send pictures from a folder.', topic: 'Send local reaction images', adds: ['A Folder button by the message box', 'Discord asks before anything is sent'] },
  { name: 'ReadItAll', group: 'tools', sprite: 'reply', pitch: 'Mark everything as read.', topic: 'Mark all channels as read', adds: ['One button above your servers', 'It asks before it does'] },
  { name: 'NoTelemetry', group: 'tools', sprite: 'floppy', pitch: 'Stop usage tracking in the app.', topic: 'Block Discord tracking', adds: ['Silences analytics and crash reports', 'Says whether it is working'] },
  { name: 'HideLockedEmojis', group: 'tools', sprite: 'star', pitch: 'Only see what you can send.', topic: 'Hide locked emojis', adds: ['Hides emojis and stickers you cannot use', 'Nothing is unlocked'] },
  { name: 'SmoothDiscord', group: 'tools', sprite: 'clock', pitch: 'Soft animations.', topic: 'Smooth animations', adds: ['Menus and new messages ease in', 'Respects reduced motion'] },
];

export const plugins = list.map((p) => {
  const source = read(p.name, `${p.name}.plugin.js`);
  const version = /@version\s+(\S+)/.exec(source)?.[1];
  if (!version) throw new Error(`${p.name}: no @version`);
  return { ...p, version, file: `${p.name}.plugin.js`, size: Math.max(1, Math.round(Buffer.byteLength(source) / 1024)) };
});

export type Plugin = (typeof plugins)[number];

export const readDoc = (name: string, file: 'README.md' | 'CHANGELOG.md') => read(name, file);
