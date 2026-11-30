/**
 * @name FavouritesBackup
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.1.1
 * @description Backs up your favourite GIFs, the videos, pictures and files you saved, and your categories to one file (by hand, and automatically every week), and puts back whatever a backup has that you no longer do.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/FavouritesBackup
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/FavouritesBackup/FavouritesBackup.plugin.js
 */

/*
 * A favourite GIF is easy to lose (a mis-click on its star, a tidy-up) and Discord keeps no history of them. This writes
 * everything to a JSON file in your Downloads folder ("Discord favourites backups"): Discord's favourite GIFs, what
 * FavouriteVideos, FavouriteImages and FavouriteFiles saved, and FavouriteCategories' categories. An automatic copy is
 * made once a week (the last 8 are kept). Importing a backup first says what it holds and what is missing now, and only
 * adds the missing ones when you press the button: nothing you have is removed or changed.
 *
 * This is a client modification: Discord's terms do not allow those, so use it at your own discretion.
 */

const BACKUP_FORMAT = 1;
const WEEK_MS = 7 * 24 * 60 * 60_000;
const AUTO_KEEP = 8;
const MEDIA = { videos: 'FavouriteVideos', pictures: 'FavouriteImages', files: 'FavouriteFiles', snippets: 'FavouriteSnippets' };

/* ---------- the rules (pure, tested) ---------- */

/** The key of a saved item: a Discord upload by its file path (its link's signature changes), anything else by its link. */
function backupKey(url) {
  try {
    const p = new URL(url).pathname;
    return p.startsWith('/attachments/') ? p : String(url);
  } catch {
    return String(url || '');
  }
}

/** A backup from what is there now. gifs: Discord's { link: { src, width, height, format, order } }. */
function makeBackup({ gifs = {}, media = {}, categories = {}, at = Date.now() }) {
  return {
    app: 'FavouritesBackup',
    format: BACKUP_FORMAT,
    at: new Date(at).toISOString(),
    gifs: Object.entries(gifs).map(([url, g]) => ({ url, src: g?.src || url, width: Number(g?.width) || 0, height: Number(g?.height) || 0, format: Number(g?.format) || 1, order: Number(g?.order) || 0 })),
    videos: Array.isArray(media.videos) ? media.videos : [],
    pictures: Array.isArray(media.pictures) ? media.pictures : [],
    files: Array.isArray(media.files) ? media.files : [],
    snippets: Array.isArray(media.snippets) ? media.snippets : [],
    categories: categories && typeof categories === 'object' ? categories : {}
  };
}

/** Whether a file's contents is one of these backups. */
function isBackup(data) {
  return Boolean(data) && data.app === 'FavouritesBackup' && Array.isArray(data.gifs);
}

/**
 * What importing a backup would add, given what is there now: GIFs missing from your favourites, saved items missing
 * from each list, and categories merged (one of the same name gains the backup's items; a new name is added).
 */
function plan(backup, now) {
  const haveGifs = new Set(Object.keys(now.gifs || {}).map(backupKey));
  const out = { gifs: backup.gifs.filter((g) => !haveGifs.has(backupKey(g.url))), media: {}, categories: {}, newCategories: 0, categorised: 0 };
  for (const kind of Object.keys(MEDIA)) {
    const have = new Set((now.media?.[kind] || []).map((e) => backupKey(e.url)));
    out.media[kind] = (backup[kind] || []).filter((e) => e && e.url && !have.has(backupKey(e.url)));
  }
  for (const [kind, list] of Object.entries(backup.categories || {})) {
    const merged = (now.categories?.[kind] || []).map((c) => ({ ...c, items: [...c.items] }));
    for (const c of Array.isArray(list) ? list : []) {
      const same = merged.find((m) => m.name.toLowerCase() === String(c.name || '').toLowerCase());
      if (same) {
        for (const k of c.items || []) {
          if (!same.items.includes(k)) {
            same.items.push(k);
            out.categorised += 1;
          }
        }
      } else if (c && c.name) {
        merged.push({ id: c.id || `c${Math.random().toString(36).slice(2, 9)}`, name: c.name, items: [...(c.items || [])] });
        out.newCategories += 1;
        out.categorised += (c.items || []).length;
      }
    }
    out.categories[kind] = merged;
  }
  return out;
}

/** The name of a backup file: favourites-2026-11-30-1415.json. */
function backupName(at = Date.now()) {
  const d = new Date(at);
  const two = (n) => String(n).padStart(2, '0');
  return `favourites-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
}

/** Which automatic backups to delete so only the newest `keep` remain (names sort by date). */
function oldBackups(names, keep = AUTO_KEEP) {
  return names.filter((n) => /^favourites-\d{4}-\d\d-\d\d-\d{4}\.json$/.test(n)).sort().reverse().slice(keep);
}

/* ---------- the plugin ---------- */

/* @shared family */
/*
 * Shared by every plugin of the family: the "Works with" part of its settings. It names the others, says which are on,
 * and links to each one's page. Nothing is ever downloaded or installed from here: that stays your own click and move.
 */

const FAMILY_SITE = 'https://codexmanvik.github.io/discord-plugins/';
const FAMILY = [
  ['HomeBase', 'install and manage all of these'],
  ['FastFavourites', 'favourite GIFs load fast'],
  ['FavouriteCategories', 'categories, and packs you can share'],
  ['FavouriteVideos', 'favourite videos'],
  ['FavouriteImages', 'favourite pictures'],
  ['FavouriteFiles', 'favourite files and audio'],
  ['FavouriteSnippets', 'texts you send often'],
  ['FavouritesBackup', 'backups of all of it'],
  ['ReplyReminder', 'DMs you have not answered'],
  ['LocalTimestamps', 'times in your own zone'],
  ['MediaViewer', 'pictures, avatars and banners at full size', 'tools'],
  ['PlayerControls', 'speed, loop and pop-out for videos', 'tools'],
  ['FolderPictures', 'send pictures from a folder', 'tools'],
  ['ReadItAll', 'mark everything as read', 'tools'],
  ['NoTelemetry', 'stop usage tracking', 'tools'],
  ['HideLockedEmojis', 'hide what you cannot send', 'tools'],
  ['SmoothDiscord', 'soft animations', 'tools'],
  ['ScreenshotMode', 'blur who is who before sharing', 'tools']
];

// the website's pixel icons, 12 by 12: '.' clear, 1 light, 2 shade, 3 ink
const FAMILY_SPRITES = {
  bubble: ['............', '.3333333333.', '311111111113', '313333333113', '311111111113', '313333311113', '311111111113', '.3333313333.', '....3113....', '....313.....', '....33......', '............'],
  camera: ['............', '............', '...3333.....', '333333333333', '311111111113', '311133331113', '311312213113', '311312213113', '311133331113', '311111111113', '333333333333', '............'],
  clock: ['...333333...', '..31111113..', '.3111311113.', '311113111113', '311113111113', '311113333113', '311111111113', '311111111113', '.3111111113.', '..31111113..', '...333333...', '............'],
  file: ['.3333333....', '.31111133...', '.311111313..', '.3111113333.', '.3111113113.', '.3111113313.', '.3111113113.', '.3111333113.', '.3111333113.', '.3111111113.', '.3333333333.', '............'],
  floppy: ['3333333333..', '31222212133.', '312222121113', '312222221113', '311111111113', '311111111113', '313333333313', '313111111313', '313122221313', '313111111313', '313111111313', '333333333333'],
  folder: ['............', '3333........', '31113.......', '333333333333', '311111111113', '311111111113', '313333331113', '311111111113', '313333111113', '311111111113', '333333333333', '............'],
  home: ['............', '.....33.....', '....3113....', '...311113...', '..31111113..', '.3111111113.', '333333333333', '.3111111113.', '.3113333113.', '.3113223113.', '.3113223113.', '.3333333333.'],
  picture: ['............', '333333333333', '311111111113', '311111133113', '311111133113', '311121111113', '311222111113', '312222213113', '322222222223', '322222222223', '333333333333', '............'],
  reply: ['............', '............', '....33......', '...313......', '..31133333..', '.3111111113.', '..3113333113', '...313..3113', '....33...313', '.........313', '..........33', '............'],
  star: ['.....33.....', '.....33.....', '....3113....', '333311113333', '.3111111113.', '..31111113..', '...311113...', '..31111113..', '.3113..3113.', '.313....313.', '.33......33.', '............'],
  video: ['............', '333333333333', '311111111113', '311311111113', '311333111113', '311333331113', '311333333113', '311333331113', '311333111113', '311311111113', '333333333333', '.33......33.'],
};
const FAMILY_ICONS = {
  HomeBase: 'home',
  FastFavourites: 'star',
  FavouriteCategories: 'folder',
  FavouriteVideos: 'video',
  FavouriteImages: 'picture',
  FavouriteFiles: 'file',
  FavouriteSnippets: 'bubble',
  FavouritesBackup: 'floppy',
  ReplyReminder: 'reply',
  LocalTimestamps: 'clock',
  MediaViewer: 'picture',
  PlayerControls: 'video',
  FolderPictures: 'folder',
  ReadItAll: 'reply',
  NoTelemetry: 'floppy',
  HideLockedEmojis: 'star',
  SmoothDiscord: 'clock',
  ScreenshotMode: 'camera',
};

/** A plugin's icon: its pixel sprite on a small handheld-green tile. */
function familyIcon(name, size = 36) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-2 -2 16 16');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'flex: 0 0 auto; border-radius: 8px; background: #9bbc0f';
  const rows = FAMILY_SPRITES[FAMILY_ICONS[name] || 'star'] || [];
  const fills = { 1: '#8bac0f', 2: '#306230', 3: '#0f380f' };
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (!fills[row[x]]) continue;
      const dot = document.createElementNS(NS, 'rect');
      for (const [k, v] of Object.entries({ x, y, width: 1.02, height: 1.02, fill: fills[row[x]] })) dot.setAttribute(k, String(v));
      svg.append(dot);
    }
  });
  return svg;
}

// one look for every plugin's settings, scoped to the panel
const FAMILY_PANEL_CSS = `
.cm-set{display:flex;flex-direction:column;gap:10px;font:14px/1.5 var(--font-primary,sans-serif);color:var(--text-normal,#dbdee1)}
.cm-set p{margin:0}
.cm-set>p,.cm-set>label,.cm-set>div:not(.cm-head):not(.cm-family){padding:10px 14px;border-radius:10px;background:var(--background-secondary,#2b2d31)}
.cm-set>div:empty,.cm-set>p:empty{display:none!important}
.cm-set>label{display:flex!important;align-items:center;gap:12px;margin:0!important;cursor:pointer}
.cm-head{display:flex;align-items:center;gap:12px;padding:2px 2px 6px}
.cm-head b{display:block;font-size:17px;color:var(--header-primary,#f2f3f5)}
.cm-head span{font-size:12px;opacity:.65}
.cm-set button{padding:7px 14px!important;border:0;border-radius:6px;background:var(--brand-500,#5865f2);color:#fff;font:600 13px var(--font-primary,sans-serif);cursor:pointer;transition:filter .15s,scale .1s}
.cm-set button:hover{filter:brightness(1.12)}
.cm-set button:active{scale:.97}
.cm-set button:disabled{opacity:.6;cursor:default}
.cm-set select,.cm-set textarea,.cm-set input:not([type=checkbox]):not([type=file]){padding:7px 10px!important;border:1px solid var(--background-modifier-accent,#3f4147);border-radius:6px;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit;max-width:100%;box-sizing:border-box}
.cm-set input[type=checkbox]{appearance:none;flex:0 0 auto;position:relative;width:38px;height:22px;margin:0 4px 0 0;border-radius:11px;background:#80848e;vertical-align:middle;cursor:pointer;transition:background .15s}
.cm-set input[type=checkbox]::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
.cm-set input[type=checkbox]:checked{background:#23a55a}
.cm-set input[type=checkbox]:checked::after{left:19px}
.cm-set :focus-visible{outline:2px solid var(--brand-500,#5865f2);outline-offset:2px}
.cm-family{margin-top:8px;padding-top:12px;border-top:1px solid var(--background-modifier-accent,#3f4147)}
.cm-family summary{cursor:pointer;font-weight:600}
.cm-family ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;margin:10px 0 0;padding:0;list-style:none}
.cm-family li a{display:flex;gap:10px;align-items:center;height:100%;box-sizing:border-box;padding:8px;border-radius:10px;background:var(--background-secondary,#2b2d31);color:inherit;text-decoration:none}
.cm-family li a:hover{background:var(--background-modifier-hover,#35373c)}
.cm-family li b{display:block;font-size:13px}
.cm-family li span{display:block;font-size:12px;opacity:.65}
`;

/** Gives a settings panel the family's look (a heading with its icon) and its "Works with" list, and returns it. */
function addFamily(box, self) {
  const on = (name) => {
    try { return Boolean(BdApi.Plugins?.isEnabled?.(name)); } catch { return false; }
  };
  const el = (tag, text) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  box.className = 'cm-set';
  box.style.cssText = '';
  const head = el('div');
  head.className = 'cm-head';
  const title = el('div');
  title.append(el('b', self), el('span', FAMILY.find(([name]) => name === self)?.[1] || ''));
  head.append(familyIcon(self, 44), title);
  box.prepend(el('style', FAMILY_PANEL_CSS), head);
  const family = el('details');
  family.className = 'cm-family';
  const list = el('ul');
  for (const [name, what] of FAMILY) { // the third field, if any, is HomeBase's group
    if (name === self) continue;
    const li = el('li');
    const a = el('a');
    a.href = `${FAMILY_SITE}plugins/${name}/`;
    a.target = '_blank';
    a.rel = 'noreferrer';
    const words = el('div');
    words.append(el('b', name), el('span', `${what}${on(name) ? ' · on' : ''}`));
    a.append(familyIcon(name, 30), words);
    li.append(a);
    list.append(li);
  }
  family.append(el('summary', 'Works with'), list);
  box.append(family);
  return box;
}
/* @end shared */

module.exports = class FavouritesBackup {
  constructor(meta) {
    this.meta = meta || { name: 'FavouritesBackup' };
  }

  setting(key, fallback) {
    try {
      const v = BdApi.Data.load(this.meta.name, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  saveSetting(key, value) {
    try { BdApi.Data.save(this.meta.name, key, value); } catch { /* not kept */ }
  }

  other(plugin, key, fallback) {
    try {
      const v = BdApi.Data.load(plugin, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  /** Discord's favourite GIFs as it keeps them ({ link: { src, width, height, format, order } }). */
  gifs() {
    try {
      const W = BdApi.Webpack;
      const store = (W.getStore && W.getStore('UserSettingsProtoStore')) || (W.getByKeys && W.getByKeys('frecencyWithoutFetchingLatest'));
      return { ...(store?.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs || {}) };
    } catch {
      return {};
    }
  }

  now() {
    const media = {};
    for (const [kind, plugin] of Object.entries(MEDIA)) media[kind] = this.other(plugin, kind, []);
    return { gifs: this.gifs(), media, categories: this.other('FavouriteCategories', 'categories', {}) };
  }

  folder(auto = false) {
    const path = require('path');
    const home = process.env.USERPROFILE || process.env.HOME || '';
    return path.join(home, 'Downloads', 'Discord favourites backups', ...(auto ? ['automatic'] : []));
  }

  /** Writes a backup file and returns its path (and, for automatic ones, deletes all but the newest 8). */
  write(auto = false) {
    const fs = require('fs');
    const path = require('path');
    const dir = this.folder(auto);
    fs.mkdirSync(dir, { recursive: true });
    const backup = makeBackup({ ...this.now() });
    const file = path.join(dir, backupName());
    fs.writeFileSync(file, JSON.stringify(backup, null, 1));
    if (auto) for (const old of oldBackups(fs.readdirSync(dir))) fs.rmSync(path.join(dir, old), { force: true });
    this.saveSetting('last', { at: Date.now(), file, gifs: backup.gifs.length, videos: backup.videos.length, pictures: backup.pictures.length, files: backup.files.length, auto });
    return file;
  }

  autoOn() {
    return this.setting('auto', true) !== false;
  }

  /** The weekly backup, when one is due (looked at an hour after Discord starts, then every few hours). */
  maybeAuto() {
    if (!this.autoOn()) return;
    const last = Number(this.setting('lastAuto', 0));
    if (Date.now() - last < WEEK_MS) return;
    try {
      this.write(true);
      this.saveSetting('lastAuto', Date.now());
    } catch (err) {
      this.saveSetting('autoError', String(err?.message || err));
    }
  }

  /** Adds what a backup has and you do not (see plan), pausing between GIFs; returns what was done. */
  async restore(p) {
    const done = { gifs: 0, gifsFailed: 0, media: 0, categorised: p.categorised };
    if (p.gifs.length) {
      const add = BdApi.Webpack.getByKeys?.('addFavoriteGIF');
      for (const g of p.gifs) {
        try {
          if (typeof add?.addFavoriteGIF !== 'function') throw new Error('no action');
          add.addFavoriteGIF({ url: g.url, src: g.src, width: g.width || 320, height: g.height || 320, format: g.format || 1 });
          done.gifs += 1;
        } catch {
          done.gifsFailed += 1;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    for (const [kind, plugin] of Object.entries(MEDIA)) {
      if (!p.media[kind].length) continue;
      BdApi.Data.save(plugin, kind, [...this.other(plugin, kind, []), ...p.media[kind]]);
      done.media += p.media[kind].length;
      document.dispatchEvent(new CustomEvent('fx:items', { detail: { from: this.meta.name, kind, added: p.media[kind].length } }));
    }
    if (Object.keys(p.categories).length) {
      BdApi.Data.save('FavouriteCategories', 'categories', { ...this.other('FavouriteCategories', 'categories', {}), ...p.categories });
      for (const kind of Object.keys(p.categories)) document.dispatchEvent(new CustomEvent('fx:filter', { detail: { from: this.meta.name, kind } }));
    }
    return done;
  }

  start() {
    this.first = setTimeout(() => this.maybeAuto(), 60 * 60_000);
    this.timer = setInterval(() => this.maybeAuto(), 4 * 60 * 60_000);
  }

  stop() {
    clearTimeout(this.first);
    clearInterval(this.timer);
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    const row = document.createElement('div');
    row.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0';
    const btn = (text, run) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.style.cssText = 'padding: 6px 12px; cursor: pointer';
      b.addEventListener('click', () => run(b));
      row.append(b);
      return b;
    };
    const now = this.now();
    p(`Now: ${Object.keys(now.gifs).length} favourite GIFs, ${now.media.videos.length} videos, ${now.media.pictures.length} pictures, ${now.media.files.length} files, ${now.media.snippets.length} texts, ${Object.values(now.categories).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0)} categories.`);
    const last = this.setting('last', null);
    p(last ? `Last backup: ${new Date(last.at).toLocaleString()}${last.auto ? ' (automatic)' : ''}, ${last.gifs} GIFs. In ${this.folder()}.` : `No backup yet. They go in ${this.folder()}.`);
    const said = p('');
    btn('Back up now', () => {
      try {
        const file = this.write(false);
        said.textContent = `Saved: ${file}`;
        try { DiscordNative.fileManager.showItemInFolder(file); } catch { /* the path is shown above */ }
      } catch (err) {
        said.textContent = `Could not save it: ${err?.message || err}`;
      }
    });
    const pick = document.createElement('input');
    pick.type = 'file';
    pick.accept = '.json,application/json';
    pick.style.display = 'none';
    btn('Import a backup…', () => pick.click());
    box.append(row, pick);
    const confirm = document.createElement('div');
    box.append(confirm);
    pick.addEventListener('change', async () => {
      confirm.replaceChildren();
      const file = pick.files?.[0];
      pick.value = '';
      if (!file) return;
      let data;
      try { data = JSON.parse(await file.text()); } catch { said.textContent = 'That file is not a backup (it is not JSON).'; return; }
      if (!isBackup(data)) { said.textContent = 'That file is not one of these backups.'; return; }
      const todo = plan(data, this.now());
      const parts = [`${todo.gifs.length} GIF${todo.gifs.length === 1 ? '' : 's'} missing from your favourites`, ...Object.entries(todo.media).filter(([, l]) => l.length).map(([k, l]) => `${l.length} ${k === 'snippets' ? 'texts' : k}`), todo.categorised ? `${todo.categorised} category entries (${todo.newCategories} new categories)` : ''].filter(Boolean);
      said.textContent = `Backup from ${new Date(data.at).toLocaleString()}: ${data.gifs.length} GIFs, ${data.videos.length} videos, ${data.pictures.length} pictures, ${data.files.length} files.`;
      if (!todo.gifs.length && !Object.values(todo.media).some((l) => l.length) && !todo.categorised) {
        confirm.textContent = 'You already have everything in it.';
        return;
      }
      const go = document.createElement('button');
      go.textContent = `Add what is missing: ${parts.join(', ')}`;
      go.style.cssText = 'padding: 6px 12px; cursor: pointer';
      go.addEventListener('click', async () => {
        go.disabled = true;
        go.textContent = 'Adding…';
        const done = await this.restore(todo);
        confirm.textContent = `Added ${done.gifs} GIFs${done.gifsFailed ? ` (${done.gifsFailed} could not be added)` : ''}, ${done.media} saved items, ${done.categorised} category entries. Nothing you had was changed.`;
      });
      confirm.append(go);
    });
    const auto = document.createElement('label');
    auto.style.cssText = 'display: block; margin-top: 10px';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = this.autoOn();
    check.addEventListener('change', () => this.saveSetting('auto', check.checked));
    auto.append(check, document.createTextNode(` Back up automatically every week (the last ${AUTO_KEEP} are kept, in "automatic")`));
    box.append(auto);
    return addFamily(box, 'FavouritesBackup');
  }
};

// the rules above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { backupKey, makeBackup, isBackup, plan, backupName, oldBackups });
