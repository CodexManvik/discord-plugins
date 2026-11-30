/**
 * @name HomeBase
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.2
 * @description One screen for all of CodexManvik’s plugins: install the ones you want with a click, switch them on and off, update them, and get a setup suggested for your PC.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/HomeBase
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/HomeBase/HomeBase.plugin.js
 */

/*
 * Open it with Ctrl+Alt+H, or the "Home" button under Discord's home button. Nothing is installed or updated unless you click.
 * Every file it downloads comes from the plugins' own website and is checked against a fingerprint (SHA-256) written
 * into this file: a file that does not match is thrown away. That also means a newer version of a plugin than this
 * HomeBase knows is refused until HomeBase itself is updated.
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

const DOWNLOADS = 'https://codexmanvik.github.io/discord-plugins/download/';

// written by scripts/build.js from the plugin files
/* @catalogue */
const CATALOGUE = [
  { name: 'FastFavourites', version: '2.1.1', group: 'favourites', what: 'favourite GIFs load fast', sha256: 'c6f369fdaa7a627d29118f3b2269b8685bea86ae74d1407fcb0c5958d9780450' },
  { name: 'FavouriteCategories', version: '1.1.1', group: 'favourites', what: 'categories, and packs you can share', sha256: 'cc3c3bb5c9c58b253bf072d5954c341a6af0a147332db7ba09e56c0ab475e5db' },
  { name: 'FavouriteVideos', version: '1.1.1', group: 'favourites', what: 'favourite videos', sha256: '86c1392020577756f132e8599e330290fb99197f58c50926e6616b9eca18fb9b' },
  { name: 'FavouriteImages', version: '1.1.1', group: 'favourites', what: 'favourite pictures', sha256: '91bb93cccc3ac59fe6d1b82a8e36ebde56e3073d7b87a92b6721d1f615383c66' },
  { name: 'FavouriteFiles', version: '1.1.1', group: 'favourites', what: 'favourite files and audio', sha256: '01c417c3db4a1315234fe707daf0569db71f77a7ca6407b763b7568ec2faf671' },
  { name: 'FavouriteSnippets', version: '1.0.1', group: 'favourites', what: 'texts you send often', sha256: 'f2c8ef9a2e8435aee9ff84bed489f65d5e26bd5ec87571b72dd8e210257f876e' },
  { name: 'FavouritesBackup', version: '1.1.1', group: 'favourites', what: 'backups of all of it', sha256: 'bffc933306b9964f52ac435b6a6bbeb327802fcebf7b116575e8e750820e827e' },
  { name: 'ReplyReminder', version: '1.1.0', group: 'favourites', what: 'DMs you have not answered', sha256: '7c210ee0a21400509ee9003ef02fbba2d7acc58afaaa1ddbca3d510848658605' },
  { name: 'LocalTimestamps', version: '1.1.1', group: 'favourites', what: 'times in your own zone', sha256: '34e95e5902ae81bcd9c95894e4acd75fcbb18061703007cf8089b36ab246cd39' },
  { name: 'MediaViewer', version: '1.0.1', group: 'tools', what: 'pictures, avatars and banners at full size', sha256: 'e0071dbe6539da2480c2425a6fde359111826f3d6aa4458d7bce14ee52162c98' },
  { name: 'PlayerControls', version: '1.1.0', group: 'tools', what: 'speed, loop and pop-out for videos', sha256: '66637f2b0b357ef1922f244bd976beb65f7c348c06bf0a0793b0d91976539189' },
  { name: 'FolderPictures', version: '1.0.1', group: 'tools', what: 'send pictures from a folder', sha256: 'bbfc83fa3827eb8f6990556a7693fa08a14315c518d4a54bc5bd01c35b1e9343' },
  { name: 'ReadItAll', version: '1.1.0', group: 'tools', what: 'mark everything as read', sha256: '5138f2502fd910a1d772e4d53b7224a41d9897d3d1c811204d8c661212aba31c' },
  { name: 'NoTelemetry', version: '1.0.1', group: 'tools', what: 'stop usage tracking', sha256: 'ecc8f6a10ecf07298264f28e3d3c0b2b028de457a5c01574e30ae672847db6b0' },
  { name: 'HideLockedEmojis', version: '1.0.1', group: 'tools', what: 'hide what you cannot send', sha256: '36c56843f4eac01ba21035257771737b86be55788594e076ef2d33c40976c810' },
  { name: 'SmoothDiscord', version: '1.1.0', group: 'tools', what: 'soft animations', sha256: '819a814a1360fe6aa056daf6baee6892c4ba51dfe94999fcaff6a4c9e308da4e' },
  { name: 'ScreenshotMode', version: '1.0.0', group: 'tools', what: 'blur who is who before sharing', sha256: 'e3c2046489d7c961f59e1fa8c54954c2797909f1a476c0fc1f7204af4928ef7f' }
];
/* @end catalogue */

/* ---------- the rules (pure, tested) ---------- */

/** -1, 0 or 1 as version a is older than, the same as, or newer than b. */
function compareVersions(a, b) {
  const x = String(a || '0').split('.').map(Number);
  const y = String(b || '0').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

/** 'missing', 'update' (this HomeBase knows a newer one) or 'installed'. */
function stateOf(entry, installedVersion) {
  if (!installedVersion) return 'missing';
  return compareVersions(entry.version, installedVersion) > 0 ? 'update' : 'installed';
}

/** A light or a capable PC, from what the page can tell and a short timed test (ms; lower is faster). */
function tierOf({ cores = 0, memory = 0, ms = 0 }) {
  return (cores && cores <= 4) || (memory && memory <= 4) || ms > 250 ? 'light' : 'capable';
}

/** The setup suggested for a tier, each with its reason. Nothing that cannot be undone is ever suggested. */
function suggest(tier) {
  const picks = [
    ['FastFavourites', 'GIFs load at the size shown, which saves data and memory'],
    ['FavouriteCategories', 'keeps favourites findable and lets you share packs'],
    ['FavouritesBackup', 'a copy of your favourites, in case something goes wrong'],
    ['ScreenshotMode', 'share a chat without showing who is in it']
  ];
  if (tier === 'capable') {
    picks.push(
      ['FavouriteVideos', 'video previews are cached in the background, which your PC can spare'],
      ['FavouriteImages', 'the same for pictures'],
      ['MediaViewer', 'full-size pictures with zoom'],
      ['SmoothDiscord', 'animations your PC has room for']
    );
  }
  return picks.map(([name, why]) => ({ name, why }));
}

/** The text with Windows line ends made plain, as the fingerprints are taken. */
const plain = (text) => String(text).replace(/\r\n/g, '\n');

async function sha256(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(plain(text)));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** About how long this computer takes for a fixed piece of work. */
function speedTest() {
  const start = performance.now();
  let h = 0;
  for (let i = 0; i < 3e7; i += 1) h = (h + i * 31) | 0;
  return { ms: performance.now() - start, h };
}

/* ---------- the plugin ---------- */

module.exports = class HomeBase {
  constructor(meta) {
    this.meta = meta || { name: 'HomeBase' };
  }

  load(key, fallback, plugin = this.meta.name) {
    try {
      const v = BdApi.Data.load(plugin, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  say(text, type = 'info') {
    try { BdApi.UI.showToast(text, { type, timeout: 6000 }); } catch { /* no toast */ }
  }

  installed(name) {
    try { return BdApi.Plugins.get(name)?.version || ''; } catch { return ''; }
  }

  enabled(name) {
    try { return Boolean(BdApi.Plugins.isEnabled(name)); } catch { return false; }
  }

  /** Downloads one plugin, checks its fingerprint, and only then writes it into the plugins folder. */
  async install(entry) {
    const url = `${DOWNLOADS}${entry.name}.plugin.js`;
    const res = await (BdApi.Net?.fetch ? BdApi.Net.fetch(url) : fetch(url));
    if (!res.ok) throw new Error(`the website answered ${res.status}`);
    const text = plain(await res.text());
    if ((await sha256(text)) !== entry.sha256) throw new Error('the file does not match its fingerprint (a newer version may be out: update HomeBase)');
    const fs = require('fs');
    const path = require('path');
    const file = path.join(BdApi.Plugins.folder, `${entry.name}.plugin.js`);
    // never over someone else's plugin that happens to share the name
    if (fs.existsSync(file) && !/@author\s+CodexManvik\b/.test(String(fs.readFileSync(file, 'utf8')).slice(0, 2000))) throw new Error('a plugin of that name by someone else is already there');
    fs.writeFileSync(file, text);
  }

  /** Switches a plugin on once BetterDiscord has noticed its file. */
  async switchOn(name) {
    for (let i = 0; i < 20 && !this.installed(name); i += 1) await new Promise((r) => setTimeout(r, 250));
    if (!this.installed(name)) return false;
    BdApi.Plugins.enable(name);
    return true;
  }

  async installMany(names, status) {
    const failed = [];
    for (const name of names) {
      const entry = CATALOGUE.find((e) => e.name === name);
      status.textContent = `Installing ${name}…`;
      try {
        if (stateOf(entry, this.installed(name)) !== 'installed') await this.install(entry);
        if (!(await this.switchOn(name))) failed.push(`${name} (installed, switch it on in Settings → Plugins)`);
      } catch (err) {
        failed.push(`${name}: ${err?.message || err}`);
      }
    }
    status.textContent = failed.length ? `Not done: ${failed.join('; ')}` : 'All installed and switched on.';
    this.draw();
  }

  el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  button(text, run, cls = '') {
    const b = this.el('button', `hb-btn ${cls}`.trim(), text);
    b.type = 'button';
    b.addEventListener('click', () => run(b));
    return b;
  }

  /** A plugin as a card: icon, what it does, and either Install/Update or its switch. */
  row(entry) {
    const row = this.el('li', 'hb-row');
    row.dataset.name = entry.name;
    const version = this.installed(entry.name);
    const state = stateOf(entry, version);
    const words = this.el('div', 'hb-words');
    words.append(this.el('b', '', entry.name), this.el('span', '', entry.what), this.el('small', '', version ? `v${version}` : 'not installed'));
    const act = this.el('div', 'hb-act');
    if (state !== 'installed') {
      act.append(this.button(state === 'update' ? 'Update' : 'Install', async (b) => {
        b.disabled = true;
        b.textContent = 'Working…';
        try {
          await this.install(entry);
          this.say(`${entry.name} ${state === 'update' ? 'updated' : 'installed'}.`, 'success');
        } catch (err) {
          this.say(`${entry.name}: ${err?.message || err}`, 'error');
        }
        setTimeout(() => this.draw(), 800);
      }, 'primary'));
    }
    if (version) {
      const on = this.enabled(entry.name);
      const sw = this.button('', () => {
        const now = !this.enabled(entry.name);
        if (now) BdApi.Plugins.enable(entry.name);
        else BdApi.Plugins.disable(entry.name);
        sw.setAttribute('aria-checked', String(now));
        setTimeout(() => this.draw(), 350);
      }, 'switch');
      sw.className = 'hb-switch';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', String(on));
      sw.setAttribute('aria-label', entry.name);
      act.append(sw);
    }
    row.append(familyIcon(entry.name, 40), words, act);
    return row;
  }

  /** The suggested setup for this PC, shown before anything is done. */
  check(box) {
    box.replaceChildren(this.el('p', '', 'Testing this computer…'));
    setTimeout(() => {
      const { ms } = speedTest();
      const tier = tierOf({ cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory, ms });
      const picks = suggest(tier);
      const list = this.el('ul', 'hb-picks');
      for (const pick of picks) {
        const li = this.el('li');
        const words = this.el('div', 'hb-words');
        words.append(this.el('b', '', pick.name), this.el('span', '', pick.why));
        li.append(familyIcon(pick.name, 30), words);
        list.append(li);
      }
      const status = this.el('p', 'hb-status');
      const go = this.button(`Install and switch on these ${picks.length}`, async (b) => {
        b.disabled = true;
        await this.installMany(picks.map((p) => p.name), status);
      }, 'primary');
      box.replaceChildren(this.el('h3', '', tier === 'light' ? 'A lighter setup suits this computer' : 'This computer can take the fuller setup'), this.el('p', 'hb-dim', `${navigator.hardwareConcurrency || '?'} processor threads, speed test ${Math.round(ms)} ms. Nothing happens until you press the button.`), list, go, status);
    }, 50);
  }

  settingsPage() {
    const card = this.el('label', 'hb-setting');
    const words = this.el('div', 'hb-words');
    words.append(this.el('b', '', 'Background caching speed'), this.el('span', '', 'Used by FastFavourites and the media plugins.'));
    const pick = this.el('select', 'hb-select');
    for (const [value, text] of [['auto', 'Automatic'], ['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']]) {
      const o = this.el('option', '', text);
      o.value = value;
      o.selected = this.load('speedProfile', 'auto', 'FastFavourites') === value;
      pick.append(o);
    }
    pick.addEventListener('change', () => BdApi.Data.save('FastFavourites', 'speedProfile', pick.value));
    card.append(words, pick);
    return card;
  }

  /** The list for the chosen section, narrowed by the search box. */
  draw() {
    const body = this.shade?.querySelector('.hb-body');
    if (!body) return;
    const top = body.scrollTop;
    const q = (this.query || '').trim().toLowerCase();
    const tab = this.tab || 'favourites';
    for (const t of this.shade.querySelectorAll('.hb-tab')) t.setAttribute('aria-selected', String(!q && t.dataset.tab === tab));
    const installed = CATALOGUE.filter((e) => this.installed(e.name));
    this.shade.querySelector('.hb-count').textContent = `${installed.length} of ${CATALOGUE.length} installed · ${installed.filter((e) => this.enabled(e.name)).length} on`;
    const parts = [];
    if (!q && tab === 'setup') {
      if (!this.keptCheck) {
        this.keptCheck = this.el('div', 'hb-check');
        this.keptCheck.append(this.el('h3', '', 'A setup for this PC'), this.el('p', 'hb-dim', 'A short speed test, then a list of what to install and why.'), this.button('Suggest a setup for this PC', () => this.check(this.keptCheck), 'primary'));
      }
      parts.push(this.keptCheck);
    } else if (!q && tab === 'settings') {
      parts.push(this.settingsPage());
    } else {
      const found = CATALOGUE.filter((e) => (q ? `${e.name} ${e.what}`.toLowerCase().includes(q) : e.group === tab));
      const list = this.el('ul', 'hb-list');
      for (const entry of found) list.append(this.row(entry));
      parts.push(found.length ? list : this.el('p', 'hb-dim', 'No plugin matches that.'));
    }
    body.replaceChildren(...parts);
    body.scrollTop = top;
  }

  open() {
    if (this.shade) return this.close();
    const shade = this.el('div', 'hb-shade');
    const panel = this.el('div', 'hb-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'HomeBase');
    const head = this.el('div', 'hb-head');
    const title = this.el('div', 'hb-words');
    title.append(this.el('b', 'hb-title', 'HomeBase'), this.el('span', 'hb-count'));
    const x = this.button('✕', () => this.close(), 'x');
    x.setAttribute('aria-label', 'Close');
    head.append(familyIcon('HomeBase', 44), title, x);
    const nav = this.el('div', 'hb-nav');
    nav.setAttribute('role', 'tablist');
    for (const [id, text] of [['favourites', 'Favourites'], ['tools', 'Toolbox'], ['setup', 'Setup'], ['settings', 'Settings']]) {
      const t = this.button(text, () => {
        this.tab = id;
        this.query = '';
        search.value = '';
        this.draw();
      });
      t.className = 'hb-tab';
      t.dataset.tab = id;
      t.setAttribute('role', 'tab');
      nav.append(t);
    }
    const search = this.el('input', 'hb-search');
    search.placeholder = 'Search plugins';
    search.addEventListener('input', () => { this.query = search.value; this.draw(); });
    search.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
    nav.append(search);
    panel.append(head, nav, this.el('div', 'hb-body'));
    shade.append(panel);
    shade.addEventListener('mousedown', (e) => { if (e.target === shade) this.close(); });
    document.body.append(shade);
    this.shade = shade;
    this.keptCheck = null;
    this.query = '';
    this.draw();
    return null;
  }

  close() {
    this.shade?.remove();
    this.shade = null;
    this.keptCheck = null;
  }

  place() {
    if (!this.homeButton) {
      const b = this.button('', () => this.open());
      b.className = 'hb-open';
      b.setAttribute('aria-label', 'HomeBase');
      b.append(familyIcon('HomeBase', '100%'));
      b.title = 'HomeBase (Ctrl+Alt+H)';
      this.homeButton = b;
    }
    addToRail(this.homeButton, 1);
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, `.hb-open{background:#9bbc0f}
@keyframes hb-in{from{opacity:0;scale:.96;translate:0 10px}}@keyframes hb-fade{from{opacity:0}}
.hb-shade{position:fixed;inset:0;z-index:2500;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;animation:hb-fade .15s}
.hb-panel{width:min(760px,94vw);height:min(660px,88vh);display:flex;flex-direction:column;overflow:hidden;border-radius:16px;background:var(--background-primary,#313338);color:var(--text-normal,#dbdee1);box-shadow:0 20px 60px rgba(0,0,0,.55);font:14px/1.4 var(--font-primary,sans-serif);animation:hb-in .28s cubic-bezier(.2,.9,.3,1)}
@media (prefers-reduced-motion:reduce){.hb-shade,.hb-panel{animation:none}}
.hb-head{display:flex;align-items:center;gap:12px;padding:16px 18px 10px}.hb-head .hb-words{flex:1}.hb-title{font-size:20px;color:var(--header-primary,#f2f3f5)}
.hb-nav{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:0 18px 12px;border-bottom:1px solid var(--background-modifier-accent,#3f4147)}
.hb-tab{padding:6px 14px;border:0;border-radius:999px;background:none;color:inherit;font:600 13px var(--font-primary,sans-serif);cursor:pointer}.hb-tab:hover{background:var(--background-modifier-hover,#35373c)}.hb-tab[aria-selected=true]{background:var(--brand-500,#5865f2);color:#fff}
.hb-search{margin-left:auto;width:180px;padding:7px 12px;border:0;border-radius:999px;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit}
.hb-body{flex:1;overflow-y:auto;padding:14px 18px 18px}.hb-body h3{margin:0 0 4px;font-size:16px;color:var(--header-primary,#f2f3f5)}.hb-body p{margin:0 0 10px}.hb-dim{opacity:.65}
.hb-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;margin:0;padding:0;list-style:none}
.hb-row,.hb-setting{display:flex;gap:12px;align-items:center;padding:12px;border-radius:12px;background:var(--background-secondary,#2b2d31)}
.hb-words{min-width:0;display:flex;flex-direction:column}.hb-row .hb-words,.hb-setting .hb-words{flex:1}.hb-words span{font-size:12px;opacity:.7}.hb-words small{font-size:11px;opacity:.45}
.hb-act{display:flex;align-items:center;gap:8px}
.hb-btn{padding:7px 14px;border:0;border-radius:6px;background:var(--background-tertiary,#1e1f22);color:inherit;font:600 13px var(--font-primary,sans-serif);cursor:pointer;transition:filter .15s,scale .1s}.hb-btn:hover{filter:brightness(1.12)}.hb-btn:active{scale:.97}.hb-btn.primary{background:var(--brand-500,#5865f2);color:#fff}.hb-btn.x{background:none;font-size:16px}.hb-btn:disabled{opacity:.6}
.hb-switch{position:relative;flex:0 0 auto;width:40px;height:24px;border:0;border-radius:12px;background:#80848e;cursor:pointer;transition:background .15s}.hb-switch::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .18s cubic-bezier(.2,.9,.3,1)}.hb-switch[aria-checked=true]{background:#23a55a}.hb-switch[aria-checked=true]::after{left:19px}
.hb-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px;margin:0 0 14px;padding:0;list-style:none}.hb-picks li{display:flex;gap:10px;align-items:center;padding:10px;border-radius:10px;background:var(--background-secondary,#2b2d31)}
.hb-status{margin-top:10px}.hb-select{padding:7px 10px;border:0;border-radius:6px;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit}
.hb-panel :focus-visible{outline:2px solid var(--brand-500,#5865f2);outline-offset:2px}`);
    this.onKey = (e) => {
      if (e.ctrlKey && e.altKey && !e.shiftKey && (e.code === 'KeyH' || String(e.key).toLowerCase() === 'h')) {
        e.preventDefault();
        e.stopPropagation();
        this.open();
      } else if (e.key === 'Escape' && this.shade) {
        e.stopPropagation();
        this.close();
      }
    };
    document.addEventListener('keydown', this.onKey, true);
    this.place();
    this.timer = setInterval(() => this.place(), 2000);
  }

  stop() {
    clearInterval(this.timer);
    document.removeEventListener('keydown', this.onKey, true);
    this.close();
    removeFromRail('.hb-open');
    this.homeButton = null;
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = document.createElement('p');
    p.textContent = 'Press Ctrl+Alt+H, or the "Home" button above your servers. Nothing is installed or updated unless you click, and every download is checked against a fingerprint built into this plugin.';
    box.append(p, this.button('Open HomeBase', () => this.open()));
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { compareVersions, stateOf, tierOf, suggest, sha256, CATALOGUE });
