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

/** Adds "Works with" to a settings panel and returns the panel. */
function addFamily(box, self) {
  const on = (name) => {
    try { return Boolean(BdApi.Plugins?.isEnabled?.(name)); } catch { return false; }
  };
  const head = document.createElement('h3');
  head.textContent = 'Works with';
  head.style.cssText = 'margin: 18px 0 6px; font-size: 14px';
  const list = document.createElement('ul');
  list.style.cssText = 'margin: 0; padding: 0; list-style: none';
  for (const [name, what] of FAMILY) { // the third field, if any, is HomeBase's group
    if (name === self) continue;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `${FAMILY_SITE}plugins/${name}/`;
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.textContent = name;
    a.style.cssText = 'color: var(--text-link, #00a8fc)';
    li.append(a, document.createTextNode(`: ${what}${on(name) ? ' (on)' : ''}`));
    list.append(li);
  }
  box.append(head, list);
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
