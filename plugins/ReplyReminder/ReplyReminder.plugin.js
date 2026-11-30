/**
 * @name ReplyReminder
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.1.0
 * @description Marks the direct messages you have not answered: when they wrote last, a "reply?" mark shows on that conversation after a while. Everything stays on your computer.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/ReplyReminder
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/ReplyReminder/ReplyReminder.plugin.js
 */

/*
 * Who wrote last, in one-to-one conversations with people. It learns this from messages as Discord receives them, and
 * from conversations Discord already holds in memory: it asks Discord's servers for nothing and keeps no message text,
 * only the conversation's number, whose turn it was, and when. So it knows about conversations that had a message (or
 * that you opened) since you switched it on.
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

const HOUR = 60 * 60_000;
const WAITS = [[0, 'at once'], [HOUR, 'after an hour'], [6 * HOUR, 'after 6 hours'], [24 * HOUR, 'after a day'], [72 * HOUR, 'after 3 days']];
const FORGET_MS = 60 * 24 * HOUR;
const KEEP_MAX = 500;
const OPENS_TO_DISMISS = 3;

/* ---------- the rules (pure, tested) ---------- */

/** What a message changes: the conversation's last word is theirs or mine. An older message changes nothing. */
function noteMessage(state, { channel, mine, at, id }) {
  if (!channel || !id || !Number.isFinite(at)) return state;
  const old = state[channel];
  if (old && old.at > at) return state;
  if (old && old.id === id) return state;
  return { ...state, [channel]: { mine: Boolean(mine), at, id } };
}

/** The conversations waiting for your answer, longest waiting first. */
function waiting(state, now, after) {
  return Object.entries(state)
    .filter(([, c]) => !c.mine && !c.done && now - c.at >= after && now - c.at < FORGET_MS)
    .sort((a, b) => a[1].at - b[1].at)
    .map(([channel, c]) => ({ channel, at: c.at }));
}

/** "Not this one": quiet until they write again. */
function dismiss(state, channel) {
  return state[channel] ? { ...state, [channel]: { ...state[channel], done: true } } : state;
}

/** Old and surplus conversations forgotten, newest kept. */
function prune(state, now) {
  return Object.fromEntries(Object.entries(state).filter(([, c]) => now - c.at < FORGET_MS).sort((a, b) => b[1].at - a[1].at).slice(0, KEEP_MAX));
}

/** You looked at a waiting conversation; the third time without answering, its mark goes until they write again. */
function noteOpen(state, channel) {
  const c = state[channel];
  if (!c || c.mine || c.done) return state;
  const opens = (c.opens || 0) + 1;
  return { ...state, [channel]: { ...c, opens, done: opens >= OPENS_TO_DISMISS } };
}

function ago(ms) {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / 60_000))} min`;
  if (ms < 48 * HOUR) return `${Math.round(ms / HOUR)} h`;
  return `${Math.round(ms / (24 * HOUR))} days`;
}

/* ---------- the plugin ---------- */

module.exports = class ReplyReminder {
  constructor(meta) {
    this.meta = meta || { name: 'ReplyReminder' };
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

  wait() {
    const after = this.load('after', HOUR);
    return WAITS.some(([ms]) => ms === after) ? after : HOUR;
  }

  store(name) {
    try { return BdApi.Webpack.getStore(name); } catch { return null; }
  }

  /** Discord's dispatcher, which every new message goes through: by its own methods first, then the stores' field. */
  findDispatcher() {
    const fits = (d) => d && typeof d.subscribe === 'function' && typeof d.unsubscribe === 'function' && typeof d.dispatch === 'function';
    let found = null;
    try { found = BdApi.Webpack.getByKeys?.('dispatch', 'subscribe', 'register'); } catch { /* the field below */ }
    if (!fits(found)) found = this.store('UserStore')?._dispatcher;
    return fits(found) ? found : null;
  }

  /** A one-to-one conversation with a person (not a group, a server channel or a bot). */
  person(channelId) {
    const channel = this.store('ChannelStore')?.getChannel?.(channelId);
    if (!channel || channel.type !== 1) return null;
    const id = channel.recipients?.[0];
    const user = id && this.store('UserStore')?.getUser?.(id);
    if (user?.bot || user?.system) return null;
    return { name: user?.globalName || user?.username || 'someone' };
  }

  /** One message, from the dispatcher or from what Discord already holds. */
  note(channelId, message) {
    if (!message?.id || message.state === 'SENDING' || !this.person(channelId)) return;
    const me = this.store('UserStore')?.getCurrentUser?.()?.id;
    if (!me || !message.author?.id) return;
    const at = new Date(message.timestamp?.valueOf?.() ?? message.timestamp).getTime();
    const next = noteMessage(this.state, { channel: channelId, mine: message.author.id === me, at, id: message.id });
    if (next !== this.state) {
      this.state = next;
      this.dirty = true;
    }
  }

  /** The last message of each conversation Discord has loaded (no request is made). */
  look() {
    const messages = this.store('MessageStore');
    const ids = this.store('PrivateChannelSortStore')?.getPrivateChannelIds?.() || [];
    for (const id of ids.slice(0, 100)) {
      const loaded = messages?.getMessages?.(id);
      // only the newest part of a conversation says who wrote last
      if (loaded && !loaded.hasMoreAfter) this.note(id, loaded.last?.());
    }
  }

  /** The marks on the list of direct messages. */
  mark() {
    const now = Date.now();
    const due = new Map(waiting(this.state, now, this.wait()).map((c) => [c.channel, c.at]));
    for (const link of document.querySelectorAll('a[href^="/channels/@me/"]')) {
      const channel = link.getAttribute('href').split('/')[3];
      let badge = link.querySelector(':scope .rr-mark');
      if (!due.has(channel)) {
        badge?.remove();
        continue;
      }
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'rr-mark';
        badge.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.state = dismiss(this.state, badge.dataset.channel);
          this.save('state', this.state);
          this.mark();
        });
        link.append(badge);
      }
      badge.dataset.channel = channel;
      badge.title = `They wrote ${ago(now - due.get(channel))} ago and you have not answered. Click to dismiss.`;
      if (badge.textContent !== 'reply?') badge.textContent = 'reply?';
    }
  }

  /** Counts each time you go into a conversation (only which one is open is read, nothing in it). */
  watchOpen() {
    const now = this.store('SelectedChannelStore')?.getChannelId?.() || '';
    if (now === this.openChannel) return;
    this.openChannel = now;
    // only an open while the mark was showing counts
    if (!waiting(this.state, Date.now(), this.wait()).some((c) => c.channel === now)) return;
    this.state = noteOpen(this.state, now);
    this.save('state', this.state);
    this.mark();
  }

  tick() {
    this.look();
    if (this.dirty) {
      this.state = prune(this.state, Date.now());
      this.save('state', this.state);
      this.dirty = false;
    }
    this.mark();
  }

  start() {
    this.state = this.load('state', {});
    BdApi.DOM.addStyle(this.meta.name, '.rr-mark{margin-left:auto;margin-right:4px;flex:0 0 auto;align-self:center;padding:0 6px;border-radius:8px;background:var(--status-warning,#f0b232);color:#000;font-size:11px;font-weight:700;line-height:16px;cursor:pointer;z-index:1}');
    this.onMessage = (e) => {
      if (e?.optimistic || !e?.message) return;
      this.note(e.channelId || e.message.channel_id, e.message);
    };
    this.dispatcher = this.findDispatcher();
    this.dispatcher?.subscribe('MESSAGE_CREATE', this.onMessage);
    this.openChannel = this.store('SelectedChannelStore')?.getChannelId?.() || '';
    this.tick();
    this.timer = setInterval(() => this.tick(), 3000);
    this.opens = setInterval(() => this.watchOpen(), 500);
  }

  stop() {
    clearInterval(this.timer);
    clearInterval(this.opens);
    this.dispatcher?.unsubscribe?.('MESSAGE_CREATE', this.onMessage);
    if (this.dirty) this.save('state', this.state);
    document.querySelectorAll('.rr-mark').forEach((el) => el.remove());
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('A "reply?" mark shows on a direct message when they wrote last and you have not answered. The mark goes when you answer, when you click it, or once you have opened the conversation 3 times without answering; it comes back when they write again. No message text is kept, and nothing is asked of Discord’s servers, so it knows about conversations that had a message (or that you opened) since you switched it on.');
    const label = p('Show the mark ');
    const pick = document.createElement('select');
    pick.style.cssText = 'padding: 4px';
    for (const [ms, text] of WAITS) {
      const o = document.createElement('option');
      o.value = String(ms);
      o.textContent = text;
      o.selected = ms === this.wait();
      pick.append(o);
    }
    pick.addEventListener('change', () => {
      this.save('after', Number(pick.value));
      this.mark();
    });
    label.append(pick);
    const list = waiting(this.state || this.load('state', {}), Date.now(), this.wait());
    p(`Listening for new messages: ${this.dispatcher ? 'yes' : 'no (only conversations Discord has loaded are marked)'}.`);
    p(list.length ? `Waiting for you: ${list.slice(0, 20).map((c) => `${this.person(c.channel)?.name || 'someone'} (${ago(Date.now() - c.at)})`).join(', ')}.` : 'Nobody is waiting for you.');
    return addFamily(box, this.meta.name);
  }
};

// the rules above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { noteMessage, noteOpen, waiting, dismiss, prune, ago });
