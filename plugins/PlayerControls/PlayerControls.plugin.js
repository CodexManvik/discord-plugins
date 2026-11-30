/**
 * @name PlayerControls
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.1.0
 * @description Speed, loop and pop-out buttons on videos and audio in chats, and a volume that stays where you left it.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/PlayerControls
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/PlayerControls/PlayerControls.plugin.js
 */

/*
 * Speed, loop and picture-in-picture buttons inside each video in a chat: they show at the top when you point at it.
 * Audio clips have them underneath. The volume you set is kept for the next one.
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

const SMALL_PX = 420;
const SPEED_STEPS = [1, 1.25, 1.5, 2, 0.5, 0.75];

/** The next speed in the cycle: 1, 1.25, 1.5, 2, 0.5, 0.75, then 1 again. */
function nextSpeed(now) {
  const i = SPEED_STEPS.indexOf(now);
  return SPEED_STEPS[(i + 1) % SPEED_STEPS.length];
}

module.exports = class PlayerControls {
  constructor(meta) {
    this.meta = meta || { name: 'PlayerControls' };
  }

  load(key, fallback) {
    try {
      const v = BdApi.Data.load(this.meta.name, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  save(key, value) {
    try { BdApi.Data.save(this.meta.name, key, value); } catch { /* not kept */ }
  }

  decorate() {
    for (const media of document.querySelectorAll('[id^="message-accessories-"] video, [id^="message-accessories-"] audio')) {
      // looping, silent, self-playing videos are GIFs: nothing to control
      if (media.tagName === 'VIDEO' && media.loop && media.autoplay) continue;
      if (!media.dataset.pc) this.attach(media);
      // Discord redraws its player now and then: the bar goes back if it was dropped
      this.show(media);
    }
  }

  attach(media) {
    media.dataset.pc = '1';
    const volume = this.load('volume', null);
    if (typeof volume === 'number' && volume >= 0 && volume <= 1) media.volume = volume;
    const onVolume = () => this.save('volume', media.volume);
    const onPlay = () => { media.playbackRate = Number(media.dataset.pcSpeed || 1); };
    media.addEventListener('volumechange', onVolume);
    media.addEventListener('play', onPlay);
    this.undo.push(() => {
      media.removeEventListener('volumechange', onVolume);
      media.removeEventListener('play', onPlay);
      delete media.dataset.pc;
      delete media.dataset.pcSpeed;
      media.playbackRate = 1;
      media.pcBar = null;
    });
  }

  bar(media) {
    const bar = document.createElement('div');
    bar.className = `pc-bar ${media.tagName === 'VIDEO' ? 'pc-over' : 'pc-under'}`;
    // clicks on the bar are the bar's alone: they must not play, pause or open the video
    for (const type of ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'dblclick']) bar.addEventListener(type, (e) => e.stopPropagation());
    const button = (text, title, run) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.title = title;
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); run(b); });
      bar.append(b);
      return b;
    };
    button(`${media.dataset.pcSpeed || 1}×`, 'Playback speed', (b) => {
      const speed = nextSpeed(Number(media.dataset.pcSpeed || 1));
      media.dataset.pcSpeed = String(speed);
      media.playbackRate = speed;
      b.textContent = `${speed}×`;
    });
    const loop = button('Loop', 'Play it again and again', (b) => {
      media.loop = !media.loop;
      b.classList.toggle('on', media.loop);
    });
    loop.classList.toggle('on', media.loop);
    if (media.tagName === 'VIDEO' && document.pictureInPictureEnabled) {
      button('PiP', 'Keep watching in a floating window', () => { media.requestPictureInPicture().catch(() => {}); });
    }
    return bar;
  }

  /** The bar inside the video's own box (under an audio clip's player). */
  show(media) {
    const frame = media.parentElement;
    if (!frame) return;
    if (media.pcBar?.parentElement === frame) {
      this.fit(media);
      return;
    }
    media.pcBar?.remove();
    media.pcBar = this.bar(media);
    if (media.tagName === 'VIDEO') {
      if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative';
      frame.classList.add('pc-frame');
    }
    frame.append(media.pcBar);
    this.fit(media);
  }

  /** In a small video the star and Discord's download button fill the top row, so the bar goes along the bottom. */
  fit(media) {
    const width = media.parentElement?.clientWidth || 0;
    if (media.tagName === 'VIDEO' && width) media.pcBar.classList.toggle('pc-small', width < SMALL_PX);
  }

  start() {
    this.undo = [];
    // top middle: the favourite star has the top left corner and Discord's own buttons the top right
    BdApi.DOM.addStyle(this.meta.name, `.pc-bar{display:flex;gap:4px;white-space:nowrap}
.pc-over{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:5;padding:3px;border-radius:8px;background:rgba(0,0,0,.65);opacity:0;pointer-events:none;transition:opacity .15s}
.pc-frame:hover>.pc-over,.pc-over:focus-within{opacity:1;pointer-events:auto}
.pc-over.pc-small{top:auto;bottom:40px;gap:0;padding:2px}
.pc-over.pc-small button{padding:3px 7px;font-size:11px}
.pc-under{margin-top:4px}
.pc-bar button{padding:3px 8px;border:0;border-radius:5px;background:transparent;color:#fff;font:600 12px var(--font-primary,sans-serif);cursor:pointer}
.pc-under button{background:var(--background-secondary,#2b2d31);color:var(--text-normal,#dbdee1)}
.pc-bar button:hover{background:rgba(255,255,255,.2)}
.pc-bar button.on{background:var(--brand-500,#5865f2);color:#fff}`);
    this.decorate();
    this.timer = setInterval(() => this.decorate(), 1000);
  }

  stop() {
    clearInterval(this.timer);
    for (const undo of this.undo || []) undo();
    this.undo = [];
    document.querySelectorAll('.pc-bar').forEach((el) => el.remove());
    document.querySelectorAll('.pc-frame').forEach((el) => el.classList.remove('pc-frame'));
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Point at a video in a chat for speed (click to cycle), Loop and PiP (a floating window) at its top. Audio clips have them underneath. The volume you set is used for the next one.');
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { nextSpeed });
