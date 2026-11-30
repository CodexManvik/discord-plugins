/**
 * @name ReadItAll
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.1.0
 * @description One button under Home that marks every unread server channel as read. Direct messages too, only if you switch that on.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/ReadItAll
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/ReadItAll/ReadItAll.plugin.js
 */

/*
 * A button under the home button. One click marks every unread server channel as read, the same as choosing "Mark as
 * read" on each. Direct messages are left unread unless you switch them on in the settings.
 *
 * This is a client modification: Discord's terms do not allow those, so use it at your own discretion.
 */

/* @shared family rail */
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

/*
 * The family's buttons above the server list: one small stack under Discord's home button, shared by the plugins that
 * have one, always in the same order whichever started first.
 */

const RAIL_CSS = `.cm-rail{display:flex;flex-direction:column;align-items:flex-start;gap:8px;width:100%;box-sizing:border-box;margin:8px 0}
.cm-rail-btn{display:flex;flex:0 0 auto;align-items:center;justify-content:center;box-sizing:border-box;margin:0;padding:0;border:0;border-radius:12px;cursor:pointer;transition:border-radius .15s,filter .15s,scale .1s}
.cm-rail-btn:hover{border-radius:16px;filter:brightness(1.12)}
.cm-rail-btn:active{scale:.94}
.cm-rail-btn svg{display:block;border-radius:inherit}`;

/** Makes the buttons exactly as big as Discord's home icon, and puts them straight under it. */
function alignRail(rail, icon) {
  const want = icon.getBoundingClientRect();
  const have = rail.getBoundingClientRect();
  if (!want.width || !have.width) return;
  // a stack left over from an older version keeps its old styling: bring it up to date
  const style = rail.querySelector(':scope > style');
  if (style && style.textContent !== RAIL_CSS) style.textContent = RAIL_CSS;
  // its own padding is part of where it is now: measured from the stack's left edge
  const left = `${Math.max(0, Math.round(want.left - have.left))}px`;
  if (rail.style.paddingLeft !== left) rail.style.paddingLeft = left;
  for (const b of rail.querySelectorAll(':scope > .cm-rail-btn')) {
    b.style.width = `${Math.round(want.width)}px`;
    b.style.height = `${Math.round(want.height)}px`;
  }
  // eight pixels under the icon, whatever room Discord's own list leaves around it
  const tops = [...rail.querySelectorAll(':scope > .cm-rail-btn')].map((x) => x.getBoundingClientRect().top);
  const off = tops.length ? Math.round(want.bottom + 8 - Math.min(...tops)) : 0;
  if (Math.abs(off) > 1) rail.style.marginTop = `${(Number.parseFloat(getComputedStyle(rail).marginTop) || 0) + off}px`;
}

/** Puts a button in the stack (making the stack under the home button when needed); true when it is there. */
function addToRail(button, order) {
  const icon = document.querySelector('[data-list-item-id="guildsnav___home"]');
  const home = icon?.closest('[class*="listItem"]');
  if (!home?.parentElement) return false;
  let rail = home.parentElement.querySelector(':scope > .cm-rail');
  if (!rail) {
    rail = document.createElement('div');
    rail.className = 'cm-rail';
    const style = document.createElement('style');
    style.textContent = RAIL_CSS;
    rail.append(style);
    home.after(rail);
  }
  if (!rail.contains(button)) {
    button.classList.add('cm-rail-btn');
    button.style.order = String(order);
    rail.append(button);
  }
  alignRail(rail, icon);
  return true;
}

/** Takes this plugin's button out; the stack goes with the last one. */
function removeFromRail(selector) {
  for (const button of document.querySelectorAll(`.cm-rail > ${selector}`)) button.remove();
  for (const rail of document.querySelectorAll('.cm-rail')) if (!rail.querySelector('.cm-rail-btn')) rail.remove();
}
/* @end shared */

/** The channels with something unread, in the shape Discord's own bulk "mark as read" takes. */
function unreadList(channelIds, hasUnread, lastMessageId) {
  const out = [];
  for (const channelId of new Set(channelIds)) {
    if (!hasUnread(channelId)) continue;
    const messageId = lastMessageId(channelId);
    if (messageId) out.push({ channelId, messageId, readStateType: 0 });
  }
  return out;
}

module.exports = class ReadItAll {
  constructor(meta) {
    this.meta = meta || { name: 'ReadItAll' };
  }

  store(name) {
    try { return BdApi.Webpack.getStore(name); } catch { return null; }
  }

  dispatcher() {
    let d = null;
    try { d = BdApi.Webpack.getByKeys?.('dispatch', 'subscribe', 'register'); } catch { /* the field below */ }
    return typeof d?.dispatch === 'function' ? d : this.store('UserStore')?._dispatcher || null;
  }

  includeDms() {
    try { return BdApi.Data.load(this.meta.name, 'dms') === true; } catch { return false; }
  }

  channels() {
    const ids = [];
    const guildChannels = this.store('GuildChannelStore');
    for (const guildId of Object.keys(this.store('GuildStore')?.getGuilds?.() || {})) {
      const all = guildChannels?.getChannels?.(guildId) || {};
      for (const list of [all.SELECTABLE, all.VOCAL]) for (const c of list || []) ids.push(c.channel.id);
    }
    if (this.includeDms()) ids.push(...(this.store('PrivateChannelSortStore')?.getPrivateChannelIds?.() || []));
    return ids;
  }

  unread() {
    const state = this.store('ReadStateStore');
    if (!state) return [];
    return unreadList(this.channels(), (id) => state.hasUnread(id), (id) => state.lastMessageId(id));
  }

  say(text, type = 'info') {
    try { BdApi.UI.showToast(text, { type }); } catch { /* no toast */ }
  }

  readAll() {
    const list = this.unread();
    const d = this.dispatcher();
    if (!d) return this.say('Could not reach Discord’s own "mark as read".', 'error');
    if (!list.length) return this.say('Nothing is unread.');
    for (let i = 0; i < list.length; i += 100) d.dispatch({ type: 'BULK_ACK', context: 'APP', channels: list.slice(i, i + 100) });
    return this.say(`Marked ${list.length} channel${list.length === 1 ? '' : 's'} as read.`, 'success');
  }

  place() {
    if (!this.button) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ra-button';
      b.title = 'Mark everything as read';
      b.setAttribute('aria-label', 'Read all');
      b.textContent = 'Read all';
      b.addEventListener('click', () => this.readAll());
      this.button = b;
    }
    addToRail(this.button, 2);
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, '.ra-button.cm-rail-btn{height:22px!important;border-radius:8px;padding:0;font:700 9px/1 var(--font-primary,sans-serif);letter-spacing:-.2px;text-align:center;white-space:nowrap}.ra-button{background:var(--background-secondary,#2b2d31);color:var(--text-normal,#dbdee1)}.ra-button:hover{background:var(--brand-500,#5865f2);color:#fff}');
    this.place();
    this.timer = setInterval(() => this.place(), 2000);
  }

  stop() {
    clearInterval(this.timer);
    removeFromRail('.ra-button');
    this.button = null;
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('The "Read all" button under the home button marks every unread server channel as read in one click. It cannot be undone.');
    const line = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = this.includeDms();
    check.addEventListener('change', () => BdApi.Data.save(this.meta.name, 'dms', check.checked));
    line.append(check, document.createTextNode(' Also mark direct messages as read'));
    box.append(line);
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { unreadList });
