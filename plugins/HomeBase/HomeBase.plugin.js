/**
 * @name HomeBase
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.0
 * @description One screen for all of CodexManvik’s plugins: install the ones you want with a click, switch them on and off, update them, and get a setup suggested for your PC.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/HomeBase
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/HomeBase/HomeBase.plugin.js
 */

/*
 * Open it with Ctrl+Alt+H, or the "Home" button above your servers. Nothing is installed or updated unless you click.
 * Every file it downloads comes from the plugins' own website and is checked against a fingerprint (SHA-256) written
 * into this file: a file that does not match is thrown away. That also means a newer version of a plugin than this
 * HomeBase knows is refused until HomeBase itself is updated.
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

const DOWNLOADS = 'https://codexmanvik.github.io/discord-plugins/download/';

// written by scripts/build.js from the plugin files
/* @catalogue */
const CATALOGUE = [
  { name: 'FastFavourites', version: '2.1.1', group: 'favourites', what: 'favourite GIFs load fast', sha256: '20c357ddcea39b13010d34d993d2de28531d17d4fcf0e3390f4220333dc557c8' },
  { name: 'FavouriteCategories', version: '1.1.1', group: 'favourites', what: 'categories, and packs you can share', sha256: '912bbd0f1ea8f3bdd8ca2b6b75e30a924efbead6e18f33b6c60467370971d1b8' },
  { name: 'FavouriteVideos', version: '1.1.1', group: 'favourites', what: 'favourite videos', sha256: '0b3de002a34a64ba28aff8f6485cb61264adfa94086849823b6f0b417ed8527e' },
  { name: 'FavouriteImages', version: '1.1.1', group: 'favourites', what: 'favourite pictures', sha256: '2c51475f8dd2813a86e41c75e7835d06d26ece8682998b7ac44fa15360ba0872' },
  { name: 'FavouriteFiles', version: '1.1.1', group: 'favourites', what: 'favourite files and audio', sha256: '8eb7b7641622682a454ee123f2c835e41c75ecb93d0be5807a363ca2d7536931' },
  { name: 'FavouriteSnippets', version: '1.0.1', group: 'favourites', what: 'texts you send often', sha256: '68fd981253bbbff4fc16d49d9512b25a8f790a24263aa3405f6946304c69d3b4' },
  { name: 'FavouritesBackup', version: '1.1.1', group: 'favourites', what: 'backups of all of it', sha256: 'abf2df92aff53dafb1d97d6dc8f1583065a12c3459a3890cc4013f97aee836d0' },
  { name: 'ReplyReminder', version: '1.0.1', group: 'favourites', what: 'DMs you have not answered', sha256: '8695c1f95e8b97995588be1c0bbce0725b3d778103ee29776b453cb07b23baf6' },
  { name: 'LocalTimestamps', version: '1.1.1', group: 'favourites', what: 'times in your own zone', sha256: '39c1d9cb6972da44de8f5374d61500f60867ee215a7f383554f99faef2ebe3e8' },
  { name: 'MediaViewer', version: '1.0.1', group: 'tools', what: 'pictures, avatars and banners at full size', sha256: '2c321028e0ec35b3e89aae241d9e88e41f4bb2ef6aaef3b5e5bb0ca7c08933cb' },
  { name: 'PlayerControls', version: '1.0.1', group: 'tools', what: 'speed, loop and pop-out for videos', sha256: '3cd0594d9d16bfc5167ef18b7467b7aff007ad2ed854b46409dda02ef4bb2910' },
  { name: 'FolderPictures', version: '1.0.1', group: 'tools', what: 'send pictures from a folder', sha256: '1f29c4a4b32e14d460a5b8f1f42c187c9d2baedda3dad6b737782d5648769650' },
  { name: 'ReadItAll', version: '1.0.1', group: 'tools', what: 'mark everything as read', sha256: 'dc888ed046bcf22f86e34b2d7a98bfcc782e016bf9276be261216d648f695f2d' },
  { name: 'NoTelemetry', version: '1.0.1', group: 'tools', what: 'stop usage tracking', sha256: 'cab87bfb00f747bb6bac871158ead6954e7b5b65d49a5947c6d0065c8d980ed0' },
  { name: 'HideLockedEmojis', version: '1.0.1', group: 'tools', what: 'hide what you cannot send', sha256: '3c1c62ae74303657c176b79e8a0c392459bd8edc7c6c040fa0049bd5a8262a85' },
  { name: 'SmoothDiscord', version: '1.1.0', group: 'tools', what: 'soft animations', sha256: 'cc7a1d0ee4774e6f4e3875a8dc258347ebc0873a949625995761cc712172f9bf' },
  { name: 'ScreenshotMode', version: '1.0.0', group: 'tools', what: 'blur who is who before sharing', sha256: '90551432d51e5ecf5dfbc2a2519091f451e239d86c44e32e01834cac8f6873e1' }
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

  row(entry) {
    const row = this.el('li', 'hb-row');
    row.dataset.name = entry.name;
    const words = this.el('div', 'hb-words');
    const version = this.installed(entry.name);
    words.append(this.el('b', '', entry.name), this.el('span', '', `${entry.what}${version ? ` · v${version}` : ''}`));
    row.append(words);
    const state = stateOf(entry, version);
    if (state !== 'installed') {
      row.append(this.button(state === 'update' ? `Update to ${entry.version}` : 'Install', async (b) => {
        b.disabled = true;
        b.textContent = 'Working…';
        try {
          await this.install(entry);
          this.say(`${entry.name} ${state === 'update' ? 'updated' : 'installed'}.`, 'success');
        } catch (err) {
          this.say(`${entry.name}: ${err?.message || err}`, 'error');
        }
        setTimeout(() => this.draw(), 800);
      }));
    }
    if (version) {
      const on = this.enabled(entry.name);
      row.append(this.button(on ? 'On' : 'Off', () => {
        if (this.enabled(entry.name)) BdApi.Plugins.disable(entry.name);
        else BdApi.Plugins.enable(entry.name);
        setTimeout(() => this.draw(), 300);
      }, on ? 'on' : ''));
    }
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
      for (const pick of picks) list.append(this.el('li', '', `${pick.name}: ${pick.why}`));
      const status = this.el('p', '');
      const go = this.button(`Install and switch on these ${picks.length}`, async (b) => {
        b.disabled = true;
        await this.installMany(picks.map((p) => p.name), status);
      }, 'on');
      box.replaceChildren(this.el('p', '', `${tier === 'light' ? 'A lighter setup suits this computer.' : 'This computer can take the fuller setup.'} (${navigator.hardwareConcurrency || '?'} processor threads, test ${Math.round(ms)} ms.)`), list, go, status);
    }, 50);
  }

  draw() {
    const body = this.shade?.querySelector('.hb-body');
    if (!body) return;
    const top = body.scrollTop;
    const parts = [];
    const check = this.el('div', 'hb-check');
    check.append(this.button('Suggest a setup for this PC', () => this.check(check)));
    parts.push(this.keptCheck || check);
    this.keptCheck = this.keptCheck || check;
    for (const [group, title] of [['favourites', 'Favourites'], ['tools', 'Toolbox']]) {
      parts.push(this.el('h3', '', title));
      const list = this.el('ul', 'hb-list');
      for (const entry of CATALOGUE.filter((e) => e.group === group)) list.append(this.row(entry));
      parts.push(list);
    }
    parts.push(this.el('h3', '', 'Shared settings'));
    const speed = this.el('label', '', 'Background caching speed (FastFavourites and the media plugins): ');
    const pick = this.el('select', 'hb-select');
    for (const [value, text] of [['auto', 'Automatic'], ['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']]) {
      const o = this.el('option', '', text);
      o.value = value;
      o.selected = this.load('speedProfile', 'auto', 'FastFavourites') === value;
      pick.append(o);
    }
    pick.addEventListener('change', () => BdApi.Data.save('FastFavourites', 'speedProfile', pick.value));
    speed.append(pick);
    parts.push(speed);
    body.replaceChildren(...parts);
    body.scrollTop = top;
  }

  open() {
    if (this.shade) return this.close();
    const shade = this.el('div', 'hb-shade');
    const panel = this.el('div', 'hb-panel');
    const head = this.el('div', 'hb-head');
    head.append(this.el('h2', '', 'HomeBase'), this.button('Close', () => this.close()));
    panel.append(head, this.el('div', 'hb-body'));
    shade.append(panel);
    shade.addEventListener('mousedown', (e) => { if (e.target === shade) this.close(); });
    document.body.append(shade);
    this.shade = shade;
    this.keptCheck = null;
    this.draw();
    return null;
  }

  close() {
    this.shade?.remove();
    this.shade = null;
    this.keptCheck = null;
  }

  place() {
    const holder = document.querySelector('[data-list-item-id="guildsnav___home"]')?.closest('[class*="listItem"]');
    if (!holder || holder.parentElement.querySelector(':scope > .hb-open')) return;
    const b = this.button('Home', () => this.open());
    b.className = 'hb-open';
    b.title = 'HomeBase (Ctrl+Alt+H)';
    holder.after(b);
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, `.hb-open{display:block;margin:0 auto 8px;width:48px;padding:4px 0;border:0;border-radius:8px;background:var(--brand-500,#5865f2);color:#fff;font-size:10px;font-weight:700;cursor:pointer}
.hb-shade{position:fixed;inset:0;z-index:2500;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center}
.hb-panel{width:min(640px,94vw);height:min(680px,88vh);display:flex;flex-direction:column;border-radius:10px;background:var(--background-primary,#313338);color:var(--text-normal,#dbdee1);box-shadow:0 8px 30px rgba(0,0,0,.5);font:14px/1.4 var(--font-primary,sans-serif)}
.hb-head{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--background-modifier-accent,#3f4147)}.hb-head h2{margin:0;font-size:18px}
.hb-body{flex:1;overflow-y:auto;padding:12px 16px}.hb-body h3{margin:18px 0 8px;font-size:12px;text-transform:uppercase;opacity:.6}
.hb-list,.hb-picks{list-style:none;margin:0;padding:0}.hb-picks{margin:8px 0}.hb-picks li{padding:2px 0}
.hb-row{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--background-modifier-accent,#3f4147)}
.hb-words{flex:1;min-width:0;display:flex;flex-direction:column}.hb-words span{opacity:.7;font-size:12px}
.hb-btn{padding:6px 12px;border:0;border-radius:4px;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit;cursor:pointer}.hb-btn.on{background:var(--brand-500,#5865f2);color:#fff}.hb-btn:disabled{opacity:.6}
.hb-select{margin-left:6px;padding:4px}`);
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
    document.querySelectorAll('.hb-open').forEach((el) => el.remove());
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
