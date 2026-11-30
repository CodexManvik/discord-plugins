/**
 * @name MediaViewer
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Right-click a picture, avatar or banner: see it full size with zoom, save it to Downloads, or copy its link.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/MediaViewer
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/MediaViewer/MediaViewer.plugin.js
 */

/*
 * Right-click a picture in a chat, or a person, for the original at full size (not the shrunk preview Discord shows):
 * open it in a viewer you can zoom and drag, save it to Downloads, or copy its link.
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

/* ---------- the rules (pure, tested) ---------- */

/** The original behind a preview link: Discord's media server shrinks, its file server does not. '' when not media. */
function fullSize(link) {
  let u;
  try { u = new URL(link); } catch { return ''; }
  if (u.protocol !== 'https:') return '';
  if (u.hostname === 'media.discordapp.net' && /^\/(ephemeral-)?attachments\//.test(u.pathname)) u.hostname = 'cdn.discordapp.com';
  if (u.hostname === 'cdn.discordapp.com' && /^\/(ephemeral-)?attachments\//.test(u.pathname)) {
    for (const key of ['width', 'height', 'format', 'quality']) u.searchParams.delete(key);
  } else if (u.hostname === 'cdn.discordapp.com' && /^\/(avatars|banners|icons|guilds)\//.test(u.pathname)) {
    u.searchParams.set('size', '4096');
  }
  return u.href;
}

/** A safe file name for saving what a link points at. */
function fileName(link, fallback = 'picture.png') {
  try {
    const last = decodeURIComponent(new URL(link).pathname.split('/').pop() || '');
    const safe = last.replace(/[^\p{L}\p{N} ._-]+/gu, '_').replace(/^\.+/, '').slice(-80);
    return /\.[a-z0-9]{2,5}$/i.test(safe) ? safe : fallback;
  } catch {
    return fallback;
  }
}

/* ---------- the plugin ---------- */

module.exports = class MediaViewer {
  constructor(meta) {
    this.meta = meta || { name: 'MediaViewer' };
  }

  toast(text, type = 'info') {
    try { BdApi.UI.showToast(text, { type }); } catch { /* no toast */ }
  }

  /** Fits the picture to the screen; wheel zooms, dragging moves, Esc or a click outside closes. */
  open(link) {
    this.close();
    const shade = document.createElement('div');
    shade.className = 'mv-shade';
    const img = document.createElement('img');
    img.className = 'mv-img';
    img.src = link;
    img.draggable = false;
    let scale = 1;
    let x = 0;
    let y = 0;
    let from = null;
    const put = () => { img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`; };
    shade.addEventListener('wheel', (e) => {
      e.preventDefault();
      scale = Math.min(12, Math.max(0.2, scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
      put();
    }, { passive: false });
    img.addEventListener('pointerdown', (e) => { from = [e.clientX - x, e.clientY - y]; img.setPointerCapture(e.pointerId); });
    img.addEventListener('pointermove', (e) => { if (from) { x = e.clientX - from[0]; y = e.clientY - from[1]; put(); } });
    img.addEventListener('pointerup', () => { from = null; });
    shade.addEventListener('click', (e) => { if (e.target === shade) this.close(); });
    shade.append(img);
    document.body.append(shade);
    this.shade = shade;
    this.onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } };
    document.addEventListener('keydown', this.onKey, true);
  }

  close() {
    this.shade?.remove();
    this.shade = null;
    if (this.onKey) document.removeEventListener('keydown', this.onKey, true);
    this.onKey = null;
  }

  async download(link) {
    try {
      const res = await (BdApi.Net?.fetch ? BdApi.Net.fetch(link) : fetch(link));
      if (!res.ok) throw new Error(`Discord answered ${res.status}`);
      const fs = require('fs');
      const path = require('path');
      const dir = path.join(process.env.USERPROFILE || process.env.HOME || '', 'Downloads');
      const name = fileName(link);
      const dot = name.lastIndexOf('.');
      let file = path.join(dir, name);
      for (let i = 2; fs.existsSync(file) && i < 100; i += 1) file = path.join(dir, `${name.slice(0, dot)} (${i})${name.slice(dot)}`);
      fs.writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
      this.toast(`Saved to Downloads: ${path.basename(file)}`, 'success');
    } catch (err) {
      this.toast(`Could not save it: ${err?.message || err}`, 'error');
    }
  }

  copy(link) {
    try { DiscordNative.clipboard.copy(link); } catch { navigator.clipboard?.writeText(link).catch(() => {}); }
    this.toast('Link copied.');
  }

  items(what, link) {
    return BdApi.ContextMenu.buildItem({
      type: 'submenu',
      id: `mv-${what.toLowerCase().replace(/\W+/g, '-')}`,
      label: what,
      children: [
        BdApi.ContextMenu.buildItem({ id: 'mv-open', label: 'View full size', action: () => this.open(link) }),
        BdApi.ContextMenu.buildItem({ id: 'mv-save', label: 'Save to Downloads', action: () => this.download(link) }),
        BdApi.ContextMenu.buildItem({ id: 'mv-copy', label: 'Copy link', action: () => this.copy(link) })
      ]
    });
  }

  add(tree, ...items) {
    if (!tree?.props || !items.length) return;
    const children = tree.props.children;
    if (Array.isArray(children)) children.push(...items);
    else tree.props.children = [children, ...items];
  }

  onMessage(tree, props) {
    const t = props?.target;
    const img = t?.tagName === 'IMG' ? t : t?.closest?.('[class*="imageWrapper"]')?.querySelector('img');
    if (!img || /emoji|avatar/i.test(String(img.className))) return;
    const link = fullSize(img.closest('[class*="imageWrapper"]')?.querySelector('a[href^="https"]')?.href || img.src);
    if (link) this.add(tree, this.items('Picture', link));
  }

  onUser(tree, props) {
    const user = props?.user;
    if (!user) return;
    const found = [];
    try {
      const avatar = user.getAvatarURL?.(props.guildId, 4096, true);
      if (avatar) found.push(this.items('Avatar', fullSize(new URL(avatar, 'https://discord.com').href)));
    } catch { /* no avatar */ }
    try {
      const profile = BdApi.Webpack.getStore('UserProfileStore')?.getUserProfile?.(user.id);
      if (profile?.banner) found.push(this.items('Banner', `https://cdn.discordapp.com/banners/${user.id}/${profile.banner}.${profile.banner.startsWith('a_') ? 'gif' : 'png'}?size=4096`));
    } catch { /* no banner known */ }
    this.add(tree, ...found.filter(Boolean));
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, '.mv-shade{position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;overflow:hidden}.mv-img{max-width:92vw;max-height:92vh;cursor:grab;user-select:none;touch-action:none}');
    this.unpatch = [
      BdApi.ContextMenu.patch('message', (tree, props) => this.onMessage(tree, props)),
      BdApi.ContextMenu.patch('user-context', (tree, props) => this.onUser(tree, props))
    ];
  }

  stop() {
    for (const undo of this.unpatch || []) undo?.();
    this.close();
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Right-click a picture in a chat for "Picture", or a person for "Avatar" and "Banner": view full size (scroll to zoom, drag to move, Esc to close), save to Downloads, or copy the link. A banner shows up after you have opened that person’s profile.');
    return addFamily(box, this.meta.name);
  }
};

// the rules above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { fullSize, fileName });
