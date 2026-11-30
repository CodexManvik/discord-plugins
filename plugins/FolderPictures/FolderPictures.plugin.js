/**
 * @name FolderPictures
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Send pictures from a folder on your computer: a button by the message box shows them, and Discord asks before anything is uploaded.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/FolderPictures
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/FolderPictures/FolderPictures.plugin.js
 */

/*
 * Keep reaction pictures in a folder (by default Pictures/Discord pictures) and send them without a file dialog. Choosing
 * one hands it to Discord's own upload box, where you confirm before it is sent.
 *
 * This is a client modification: Discord's terms do not allow those, so use it at your own discretion.
 */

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

const PICTURE = /\.(png|jpe?g|gif|webp)$/i;
const MAX_SHOWN = 120;
const MAX_BYTES = 25 * 1024 * 1024;

/** The pictures among a folder's names, narrowed by what is typed, in name order. */
function pictures(names, query = '') {
  const q = query.trim().toLowerCase();
  return names.filter((n) => PICTURE.test(n) && (!q || n.toLowerCase().includes(q))).sort((a, b) => a.localeCompare(b)).slice(0, MAX_SHOWN);
}

const typeOf = (name) => `image/${/\.jpe?g$/i.test(name) ? 'jpeg' : name.split('.').pop().toLowerCase()}`;

module.exports = class FolderPictures {
  constructor(meta) {
    this.meta = meta || { name: 'FolderPictures' };
    this.urls = [];
  }

  load(key, fallback) {
    try {
      const v = BdApi.Data.load(this.meta.name, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  folder() {
    const path = require('path');
    return this.load('folder', '') || path.join(process.env.USERPROFILE || process.env.HOME || '', 'Pictures', 'Discord pictures');
  }

  say(text, type = 'info') {
    try { BdApi.UI.showToast(text, { type }); } catch { /* no toast */ }
  }

  read(name) {
    const fs = require('fs');
    const path = require('path');
    const file = path.join(this.folder(), name);
    if (fs.statSync(file).size > MAX_BYTES) throw new Error('over 25 MB');
    return new Blob([fs.readFileSync(file)], { type: typeOf(name) });
  }

  /** Discord's own upload box: it shows the picture and waits for you to send it. */
  send(name) {
    try {
      const W = BdApi.Webpack;
      const channel = W.getStore('ChannelStore').getChannel(W.getStore('SelectedChannelStore').getChannelId());
      const upload = W.getByKeys('promptToUpload');
      if (!channel || !upload) throw new Error('Discord’s upload box was not found');
      upload.promptToUpload([new File([this.read(name)], name, { type: typeOf(name) })], channel, 0);
      this.close();
    } catch (err) {
      this.say(`Could not attach it: ${err?.message || err}`, 'error');
    }
  }

  draw(grid, query) {
    for (const u of this.urls) URL.revokeObjectURL(u);
    this.urls = [];
    grid.replaceChildren();
    const fs = require('fs');
    let names = [];
    try {
      fs.mkdirSync(this.folder(), { recursive: true });
      names = pictures(fs.readdirSync(this.folder()), query);
    } catch { /* said below */ }
    if (!names.length) grid.textContent = `No pictures here. Put some in ${this.folder()}`;
    for (const name of names) {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = name;
      try {
        const url = URL.createObjectURL(this.read(name));
        this.urls.push(url);
        const img = document.createElement('img');
        img.src = url;
        img.loading = 'lazy';
        img.alt = name;
        b.append(img);
      } catch {
        b.textContent = name;
      }
      b.addEventListener('click', () => this.send(name));
      grid.append(b);
    }
  }

  open() {
    if (this.box) return this.close();
    const box = document.createElement('div');
    box.className = 'fp-box';
    const search = document.createElement('input');
    search.placeholder = 'Search your pictures';
    const grid = document.createElement('div');
    grid.className = 'fp-grid';
    search.addEventListener('input', () => this.draw(grid, search.value));
    box.append(search, grid);
    document.body.append(box);
    this.box = box;
    this.draw(grid, '');
    search.focus();
    this.onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } };
    document.addEventListener('keydown', this.onKey, true);
    return null;
  }

  close() {
    this.box?.remove();
    this.box = null;
    for (const u of this.urls) URL.revokeObjectURL(u);
    this.urls = [];
    if (this.onKey) document.removeEventListener('keydown', this.onKey, true);
    this.onKey = null;
  }

  place() {
    const bar = document.querySelector('form [class*="buttons"]');
    if (!bar || bar.querySelector(':scope > .fp-button')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fp-button';
    b.textContent = 'Folder';
    b.title = 'Pictures from your folder';
    b.addEventListener('click', () => this.open());
    bar.prepend(b);
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, `.fp-button{align-self:center;margin:0 4px;padding:4px 8px;border:0;border-radius:4px;background:none;color:var(--interactive-normal,#b5bac1);font-size:12px;font-weight:700;cursor:pointer}.fp-button:hover{color:var(--interactive-hover,#fff)}
.fp-box{position:fixed;right:16px;bottom:80px;z-index:1000;width:380px;height:420px;display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:8px;background:var(--background-floating,#111214);box-shadow:0 8px 24px rgba(0,0,0,.5);color:var(--text-normal,#dbdee1)}
.fp-box input{padding:6px 8px;border:0;border-radius:4px;background:var(--background-tertiary,#1e1f22);color:inherit}
.fp-grid{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:110px;gap:6px;align-content:start;word-break:break-all}
.fp-grid button{padding:0;border:0;border-radius:6px;overflow:hidden;background:var(--background-secondary,#2b2d31);color:inherit;cursor:pointer}.fp-grid img{width:100%;height:100%;object-fit:contain}`);
    this.place();
    this.timer = setInterval(() => this.place(), 1500);
  }

  stop() {
    clearInterval(this.timer);
    this.close();
    document.querySelectorAll('.fp-button').forEach((el) => el.remove());
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('The "Folder" button by the message box shows the pictures in your folder. Choosing one opens Discord’s upload box, where you decide whether to send it.');
    const label = p('Folder: ');
    const input = document.createElement('input');
    input.value = this.folder();
    input.style.cssText = 'width: 70%; padding: 4px 8px';
    input.addEventListener('change', () => BdApi.Data.save(this.meta.name, 'folder', input.value.trim()));
    label.append(input);
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { pictures });
