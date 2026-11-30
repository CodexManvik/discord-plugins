/**
 * @name LocalTimestamps
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.1.1
 * @description When someone writes a time with a time zone in a message ("8pm EST", "20:00 UTC", "3:30 PM PST"), shows that time in your own time zone right after it.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/LocalTimestamps
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/LocalTimestamps/LocalTimestamps.plugin.js
 */

/*
 * "Stream starts at 8pm EST" becomes "Stream starts at 8pm EST [6:30 AM]" for someone in India: a small badge after the
 * time, in your own time zone, with the day when it falls on another one ("Sun 6:30 AM"). Point at it for the full date.
 * The time is read on the day the message was sent. Times already in your own zone get no badge, and nothing is changed
 * in the message itself: the badges are added beside the text, and all go when the plugin is switched off.
 *
 * This is a client modification: Discord's terms do not allow those, so use it at your own discretion.
 */

/* ---------- reading times (pure, tested) ---------- */

/**
 * Time zones by their common abbreviation: minutes ahead of UTC. Ambiguous ones are read the way they are most often
 * meant in chats: IST is India's, CST is US Central, BST is British Summer Time.
 */
const ZONES = {
  UTC: 0, GMT: 0, Z: 0, WET: 0, WEST: 60, BST: 60, IST: 330, CET: 60, CEST: 120, EET: 120, EEST: 180, MSK: 180,
  GST: 240, PKT: 300, NPT: 345, BDT: 360, ICT: 420, WIB: 420, SGT: 480, HKT: 480, PHT: 480, AWST: 480, CST_CN: 480,
  JST: 540, KST: 540, ACST: 570, AEST: 600, AEDT: 660, NZST: 720, NZDT: 780,
  HST: -600, AKST: -540, AKDT: -480, PST: -480, PDT: -420, MST: -420, MDT: -360, CST: -360, CDT: -300,
  EST: -300, EDT: -240, AST: -240, ADT: -180, NST: -210, BRT: -180, ART: -180, SAST: 120
};
const ZONE_NAMES = Object.keys(ZONES).filter((z) => z !== 'CST_CN').sort((a, b) => b.length - a.length);

// 8pm EST, 8 pm EST, 8:30pm EST, 20:00 UTC, 20:00 UTC+2, 9am GMT+5:30, 15:45 CEST (a bare "8 EST" needs am/pm or minutes)
const TIME = new RegExp(String.raw`\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(${ZONE_NAMES.join('|')})(?:\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?)?\b`, 'gi');

/**
 * Every time with a zone in a piece of text: [{ index, end, hour, minute, offset }] where offset is the zone's minutes
 * ahead of UTC. Only real times: a minute part or am/pm is needed, and the hour must fit its clock.
 */
function findTimes(text) {
  const out = [];
  for (const m of String(text || '').matchAll(TIME)) {
    const [, h, min, ampm, zone, sign, oh, om] = m;
    if (!min && !ampm) continue; // "5 EST" is too likely to be something else
    let hour = Number(h);
    const minute = min ? Number(min) : 0;
    const half = ampm ? ampm.toLowerCase().replace(/\./g, '') : '';
    if (half && (hour < 1 || hour > 12)) continue;
    if (!half && hour > 23) continue;
    if (minute > 59) continue;
    if (half === 'pm' && hour !== 12) hour += 12;
    if (half === 'am' && hour === 12) hour = 0;
    let offset = ZONES[zone.toUpperCase()];
    if (offset === undefined) continue;
    if (sign) offset += (sign === '-' ? -1 : 1) * (Number(oh) * 60 + Number(om || 0));
    out.push({ index: m.index, end: m.index + m[0].length, hour, minute, offset });
  }
  return out;
}

/** The moment a time means, read on the day `ref` (the message's date) in that time zone. */
function moment({ hour, minute, offset }, ref = new Date()) {
  // that zone's calendar day at the moment of the message
  const there = new Date(ref.getTime() + offset * 60_000);
  return new Date(Date.UTC(there.getUTCFullYear(), there.getUTCMonth(), there.getUTCDate(), hour, minute) - offset * 60_000);
}

/** The badge's text: the time in your zone, with the weekday when it is not the day the message was sent. */
function localLabel(when, ref = new Date(), locale = undefined) {
  const time = when.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  return when.toDateString() === ref.toDateString() ? time : `${when.toLocaleDateString(locale, { weekday: 'short' })} ${time}`;
}

/* ---------- the plugin ---------- */

const CSS = `
.lt-time{display:inline-block;margin:0 2px 0 4px;padding:0 5px;border-radius:4px;background:var(--background-modifier-accent,rgba(79,84,92,.48));color:var(--text-normal,#dbdee1);font-size:.85em;line-height:1.35;white-space:nowrap;cursor:default;vertical-align:baseline}
`;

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

module.exports = class LocalTimestamps {
  constructor(meta) {
    this.meta = meta || { name: 'LocalTimestamps' };
  }

  /** Adds badges to one message's text (each time with a zone other than yours), once per version of its text. */
  mark(content) {
    if (!content) return;
    this.unmark(content);
    const li = content.closest('li[id^="chat-messages-"]');
    const stamp = li?.querySelector('time[datetime]')?.getAttribute('datetime');
    const ref = stamp ? new Date(stamp) : new Date();
    const mine = -ref.getTimezoneOffset();
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('code, pre, .lt-time, a') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    for (const node of nodes) {
      const found = findTimes(node.nodeValue).filter((t) => t.offset !== mine);
      // from the last match back, so the earlier positions stay right as the text is split
      for (const t of found.reverse()) {
        const when = moment(t, ref);
        const badge = document.createElement('span');
        badge.className = 'lt-time';
        badge.textContent = localLabel(when, ref);
        badge.title = `Your time: ${when.toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}`;
        const after = node.splitText(t.end);
        after.parentNode.insertBefore(badge, after);
      }
    }
    content.dataset.ltText = this.plain(content);
  }

  /** A message's text without our badges (to tell when Discord has changed it, after an edit). */
  plain(content) {
    const copy = content.cloneNode(true);
    copy.querySelectorAll('.lt-time').forEach((b) => b.remove());
    return copy.textContent;
  }

  unmark(content) {
    const badges = content.querySelectorAll('.lt-time');
    if (!badges.length) return;
    const parents = new Set();
    for (const b of badges) {
      parents.add(b.parentNode);
      b.remove();
    }
    for (const p of parents) p.normalize();
    delete content.dataset.ltText;
  }

  scan(root) {
    if (!root || root.nodeType !== 1) return;
    const contents = root.matches?.('[id^="message-content-"]') ? [root] : root.querySelectorAll?.('[id^="message-content-"]') || [];
    for (const c of contents) {
      try {
        if (c.dataset.ltText !== undefined && c.dataset.ltText === this.plain(c)) continue;
        this.mark(c);
      } catch { /* one message must not stop the rest */ }
    }
  }

  start() {
    try { BdApi.DOM.addStyle(this.meta.name, CSS); } catch { /* plainer badges */ }
    this.observer = new MutationObserver((records) => {
      for (const r of records) {
        const host = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        const msg = host?.closest?.('[id^="message-content-"]');
        if (msg) this.scan(msg);
        for (const node of r.addedNodes) this.scan(node);
      }
    });
    this.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    this.scan(document.body);
  }

  stop() {
    this.observer?.disconnect();
    for (const c of document.querySelectorAll('[id^="message-content-"]')) this.unmark(c);
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    box.textContent = `Times written with a time zone ("8pm EST", "20:00 UTC", "9am GMT+5:30") get a badge with the same time in your zone (${zone}). It reads them on the day the message was sent; IST is read as India, CST as US Central, BST as British Summer Time.`;
    return addFamily(box, 'LocalTimestamps');
  }
};

// the rules above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { findTimes, moment, localLabel, ZONES });
