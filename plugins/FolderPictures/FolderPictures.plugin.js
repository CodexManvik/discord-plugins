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
