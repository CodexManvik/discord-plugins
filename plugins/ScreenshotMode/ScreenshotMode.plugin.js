/**
 * @name ScreenshotMode
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.0
 * @description One shortcut (Ctrl+Alt+B) blurs names, avatars, server icons, DMs and media, so you can screenshot or stream a chat without showing who is in it.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/ScreenshotMode
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/ScreenshotMode/ScreenshotMode.plugin.js
 */

/*
 * Press Ctrl+Alt+B and everything that says who is who is blurred; press it again to see it all. Choose what is blurred
 * in the settings. It only changes how your screen looks. It cannot know every place Discord shows a name, so look at a
 * screenshot before you share it.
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

// what can be blurred: [setting, label, on unless switched off, where Discord shows it]
const PARTS = [
  ['names', 'Names, including mentions and replies', true, '[id^="message-username-"], [class*="username"], [class*="mention"], [class*="nameTag"], [class*="repliedTextPreview"], [class*="nameAndDecorators"], [class*="typingDots"] ~ *, [class*="systemMessage"] a, [class*="reactors"]'],
  ['avatars', 'Avatars', true, '[class*="avatar"], img[src*="/avatars/"]'],
  ['servers', 'Server icons and names', true, '[data-list-item-id^="guildsnav___"], nav [class*="header"] h2, nav [class*="header"] [class*="name"]'],
  ['dms', 'Your list of direct messages, and the open conversation’s title', true, 'a[href^="/channels/@me/"], section[class*="title"] h1, section[class*="title"] h2, [class*="titleWrapper"]'],
  ['members', 'Member list, voice channel names and your own account panel', true, '[class*="members_"], [class*="membersWrap"], [class*="voiceUser"], section[class*="panels"], [class*="panels_"]'],
  ['media', 'Pictures, videos and link previews', true, '[id^="message-accessories-"] img, [id^="message-accessories-"] video, [id^="message-accessories-"] [class*="embed"]'],
  ['text', 'Message text', false, '[id^="message-content-"]']
];

/* ---------- the rules (pure, tested) ---------- */

/** The styling for the chosen parts; everything it blurs sits under the one class that switches it on. */
function blurCss(chosen) {
  const on = PARTS.filter(([key, , byDefault]) => (chosen?.[key] ?? byDefault));
  if (!on.length) return '';
  const selectors = on.flatMap(([, , , where]) => where.split(', ')).map((s) => `body.ssm-on ${s}`);
  return `${selectors.join(',\n')} { filter: blur(7px) !important; }`;
}

const isShortcut = (e) => Boolean(e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey && (e.code === 'KeyB' || String(e.key).toLowerCase() === 'b'));

/* ---------- the plugin ---------- */

module.exports = class ScreenshotMode {
  constructor(meta) {
    this.meta = meta || { name: 'ScreenshotMode' };
  }

  chosen() {
    try { return BdApi.Data.load(this.meta.name, 'parts') || {}; } catch { return {}; }
  }

  style() {
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* not there yet */ }
    BdApi.DOM.addStyle(this.meta.name, `${blurCss(this.chosen())}\n.ssm-badge{position:fixed;right:12px;top:40px;z-index:4000;padding:4px 10px;border-radius:12px;background:#000;color:#fff;font-size:12px;font-weight:700;opacity:.75;pointer-events:none}`);
  }

  isOn() {
    return document.body.classList.contains('ssm-on');
  }

  set(on) {
    document.body.classList.toggle('ssm-on', on);
    document.querySelector('.ssm-badge')?.remove();
    clearTimeout(this.badgeTimer);
    if (!on) return;
    const badge = document.createElement('div');
    badge.className = 'ssm-badge';
    badge.textContent = 'Screenshot mode (Ctrl+Alt+B)';
    document.body.append(badge);
    // gone before a screenshot is taken
    this.badgeTimer = setTimeout(() => badge.remove(), 1800);
  }

  start() {
    this.style();
    this.onKey = (e) => {
      if (!isShortcut(e)) return;
      e.preventDefault();
      e.stopPropagation();
      this.set(!this.isOn());
    };
    document.addEventListener('keydown', this.onKey, true);
  }

  stop() {
    document.removeEventListener('keydown', this.onKey, true);
    this.set(false);
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Ctrl+Alt+B switches the blur on and off. It may not catch every place Discord shows a name (a window title, a pop-up), so look at your screenshot before you share it.');
    const chosen = this.chosen();
    for (const [key, label, byDefault] of PARTS) {
      const line = document.createElement('label');
      line.style.cssText = 'display: block';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = chosen[key] ?? byDefault;
      check.addEventListener('change', () => {
        chosen[key] = check.checked;
        BdApi.Data.save(this.meta.name, 'parts', chosen);
        this.style();
      });
      line.append(check, document.createTextNode(` ${label}`));
      box.append(line);
    }
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { blurCss, isShortcut, PARTS });
