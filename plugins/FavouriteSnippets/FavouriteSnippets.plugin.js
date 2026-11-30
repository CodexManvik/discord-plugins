/**
 * @name FavouriteSnippets
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Keep the texts you send often: right-click a message and save it, then pick it from the Texts tab under Favorites in the GIF picker. It is put in your message box for you to send.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/FavouriteSnippets
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/FavouriteSnippets/FavouriteSnippets.plugin.js
 */

/*
 * A text snippet is a favourite like any other in this family: it has a tab in the GIF picker, goes in categories when
 * FavouriteCategories is on, can be shared in a pack and is in FavouritesBackup's backups. Picking one never sends it:
 * it is put in the message box.
 *
 * This is a client modification: Discord's terms do not allow those, so use it at your own discretion.
 */

/* @shared pure base media family */
/* Shared by the favourites plugins: links, timing, speed and naming rules. Pure (no Discord, no page), and tested. */

const SIGNATURE = ['ex', 'is', 'hm'];
const SAFETY_MS = 6 * 60 * 60_000; // a full check now and then, whatever the timer says
const AFTER_EXPIRY_MS = 60_000; // Discord renews a link once it has run out: look a minute after
const NOT_YET_MS = 10 * 60_000; // ran out but not renewed yet: look again this much later
// background work waits until Discord has been left alone this long (or is in the background)
const IDLE_MS = 30_000;

// Discord's own star (the one on GIFs): its outline, and filled once saved
const STAR_OUTLINE = 'M2.07 10.94a1.25 1.25 0 0 1 .73-2.25h6.12l1.9-5.83c.37-1.15 2-1.15 2.37 0l1.89 5.83h6.12c1.2 0 1.71 1.54.73 2.25l-4.95 3.6 1.9 5.82a1.25 1.25 0 0 1-1.93 1.4L12 18.16l-4.95 3.6c-.98.7-2.3-.25-1.92-1.4l1.89-5.82-4.95-3.6Zm11.55-.25h5.26l-4.25 3.09 1.62 5-4.25-3.1-4.25 3.1 1.62-5-4.25-3.1h5.26l1.62-5 1.62 5Z';

const STAR_FILLED = 'M10.81 2.86c.38-1.15 2-1.15 2.38 0l1.89 5.83h6.12c1.2 0 1.71 1.54.73 2.25l-4.95 3.6 1.9 5.82a1.25 1.25 0 0 1-1.93 1.4L12 18.16l-4.95 3.6c-.98.7-2.3-.25-1.92-1.4l1.89-5.82-4.95-3.6a1.25 1.25 0 0 1 .73-2.25h6.12l1.9-5.83Z';

/**
 * How hard the background work goes, by connection: on a fast one it carries on while you use Discord, on a slow one it
 * waits for a quiet spell, takes longer pauses and keeps to your newest favourites. Chosen from the speed measured on its
 * own preview downloads (or picked by hand in the settings).
 */
const SPEEDS = {
  fast: { label: 'Fast', idle: false, pauseMs: 100, limit: Infinity, says: 'caches all your favourites, even while you use Discord' },
  normal: { label: 'Normal', idle: true, pauseMs: 300, limit: Infinity, says: 'caches all your favourites, only while you are not using Discord' },
  slow: { label: 'Slow', idle: true, pauseMs: 1000, limit: 200, says: 'caches your newest 200, slowly, only while you are not using Discord' }
};

/** The size to ask for: what the picture is shown at, in screen pixels, rounded up to a step of 80 (so similar tiles share one cached copy). */
function sizeFor(shownPx, pixelRatio = 1) {
  const want = Math.ceil((shownPx > 0 ? shownPx : 240) * (pixelRatio || 1));
  return Math.min(640, Math.max(160, Math.ceil(want / 80) * 80));
}

/**
 * A full-size animated preview from Discord's media server, turned into one whose longer side is `px`, in the GIF's own
 * shape (`size` is its [width, height] from Discord's list of favourites). The media server crops to the exact width and
 * height it is given (keep_aspect_ratio does not stop that, and a width alone is ignored), so both are worked out from
 * the GIF's own proportions. null, leaving the link as it is, for anything else: not Discord's media server, already
 * sized, a GIF no bigger than that anyway, or one whose size is not known.
 */
function smaller(src, px, size) {
  let u;
  try { u = new URL(src); } catch { return null; }
  if (u.hostname !== 'media.discordapp.net') return null;
  if (u.searchParams.get('animated') !== 'true') return null;
  if (u.searchParams.has('width') || u.searchParams.has('height')) return null; // it already asks for a size
  const [w, h] = (size || []).map(Number);
  if (!(w > 0 && h > 0)) return null;
  // by width only: the picker's tiles are all one width, so each GIF gets one size (the same one the background cache asks for)
  const scale = px / w;
  if (scale >= 1) return null; // already no wider than that: full size it is
  u.searchParams.set('width', String(Math.max(1, Math.round(w * scale))));
  u.searchParams.set('height', String(Math.max(1, Math.round(h * scale))));
  return u.href;
}

/** The file path of a Discord upload, which stays the same when its link is renewed; '' for anything else. */
function attachmentPath(link) {
  try {
    const p = new URL(link).pathname;
    return p.startsWith('/attachments/') ? p : '';
  } catch {
    return '';
  }
}

/**
 * The link the picker asks for to show a Discord upload, built from its link in Discord's list of favourites, in the
 * picker's own order (seen in its requests): media server, format=webp&animated=true, then the signature.
 */
function pickerLink(src) {
  const file = attachmentPath(src);
  if (!file) return '';
  try {
    const from = new URL(src).searchParams;
    const u = new URL(`https://media.discordapp.net${file}`);
    if (!/\.webp$/i.test(file)) u.searchParams.set('format', 'webp'); // a WebP already is one: the picker leaves format out
    u.searchParams.set('animated', 'true');
    for (const k of SIGNATURE) if (from.has(k)) u.searchParams.set(k, from.get(k));
    return u.href;
  } catch {
    return '';
  }
}

/** The preview link the picker ends up using for a favourite (with this plugin's smaller size applied). */
function previewLink(src, px, size) {
  const base = pickerLink(src);
  return base ? smaller(base, px, size) || base : '';
}

/** True once a signed link's expiry (the hex time in "ex") has passed. */
function expired(link, now = Date.now()) {
  try {
    const ex = Number.parseInt(new URL(link).searchParams.get('ex') || '', 16);
    return Number.isFinite(ex) && ex * 1000 < now;
  } catch {
    return false;
  }
}

/**
 * When to look again: a minute after the soonest of these links runs out (that is when Discord gives it a new link,
 * and the cached copy stops matching). Ms from now, at least `NOT_YET_MS` once one has run out, never more than the
 * safety check; null when no link carries an expiry.
 */
function nextCheckIn(links, now = Date.now()) {
  let soonest = Infinity;
  for (const link of links) {
    try {
      const ex = Number.parseInt(new URL(link).searchParams.get('ex') || '', 16) * 1000;
      if (Number.isFinite(ex) && ex < soonest) soonest = ex;
    } catch { /* not a link */ }
  }
  if (soonest === Infinity) return null;
  const wait = soonest + AFTER_EXPIRY_MS - now;
  return Math.min(SAFETY_MS, wait > 0 ? wait : NOT_YET_MS);
}

/** What identifies a favourite for categories: a Discord upload by its file path (its link changes), anything else by its link. */
function keyOf(fav) {
  return attachmentPath(fav.src) || attachmentPath(fav.url) || String(fav.url || '');
}

/** A short readable name for a favourite: the file name, or the last part of its link. */
function nameOf(fav) {
  if (fav.name) return fav.name;
  try {
    const p = new URL(fav.url || fav.src).pathname.split('/').filter(Boolean).pop() || '';
    return decodeURIComponent(p).replace(/\.(gif|webp|mp4|webm|png|jpe?g)$/i, '').replace(/[-_]+/g, ' ').replace(/ gif \d+$/, '').trim();
  } catch {
    return '';
  }
}

/** Discord's list of favourites ({ link: { src, width, height, order, format } }) as a list, newest first (the picker's order). */
function listFavourites(gifs) {
  return Object.entries(gifs || {})
    .map(([url, g]) => ({ url, src: g?.src || url, width: Number(g?.width) || 0, height: Number(g?.height) || 0, order: Number(g?.order) || 0, video: g?.format === 2 || /\.(mp4|webm)(\?|$)/i.test(g?.src || '') }))
    .sort((a, b) => b.order - a.order);
}

/** The favourites to show for a view ('all', 'none', or a category id) and a search. */
function filterFavourites(favs, categories, view, query = '') {
  const q = String(query).trim().toLowerCase();
  let list = favs;
  if (view === 'none') {
    const used = new Set(categories.flatMap((c) => c.items));
    list = favs.filter((f) => !used.has(keyOf(f)));
  } else if (view !== 'all') {
    const cat = categories.find((c) => c.id === view);
    const items = new Set(cat ? cat.items : []);
    list = favs.filter((f) => items.has(keyOf(f)));
  }
  return q ? list.filter((f) => nameOf(f).toLowerCase().includes(q)) : list;
}

/** Categories with one favourite put in or taken out of one category (a new list; the old one is left as it was). */
function toggle(categories, id, key) {
  return categories.map((c) => (c.id !== id ? c : { ...c, items: c.items.includes(key) ? c.items.filter((k) => k !== key) : [...c.items, key] }));
}

/** A tidy category name: one line, not empty, not too long; '' when nothing is left. */
function cleanName(raw) {
  return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 40);
}

/**
 * Whether a favourite's link can be checked at all. A Discord upload's link only answers with its signature (ex, is, hm)
 * and before that runs out: without one Discord says 404 for a file that is still there (an old favourite keeps an
 * unsigned link, and Discord renews it only when it shows the GIF). Checking those removed working GIFs; they are skipped.
 */
function checkable(link, now = Date.now()) {
  if (!attachmentPath(link)) return true;
  try {
    const q = new URL(link).searchParams;
    return SIGNATURE.every((k) => q.get(k)) && !expired(link, now);
  } catch {
    return false;
  }
}

/**
 * The link to keep for a picture or video seen in a chat. A Discord upload is shown through its media server (resized,
 * converted): the file's own link is kept, with its signature. A picture from elsewhere is shown through Discord's image
 * proxy (/external/<hash>/https/the/address): the original address is kept. Anything else as it is.
 */
function originalOf(link) {
  try {
    const u = new URL(link);
    if (/(^|\.)discordapp\.(net|com)$/.test(u.hostname) && u.pathname.startsWith('/attachments/')) {
      const out = new URL(`https://cdn.discordapp.com${u.pathname}`);
      for (const k of SIGNATURE) if (u.searchParams.has(k)) out.searchParams.set(k, u.searchParams.get(k));
      return out.href;
    }
    const ext = /^\/external\/[^/]+\/(?:(%3F[^/]*)\/)?(https?)\/(.+)$/i.exec(u.pathname);
    if (/^(images-ext-\d+|media)\.discordapp\.net$/.test(u.hostname) && ext) {
      return `${ext[2]}://${ext[3]}${ext[1] ? decodeURIComponent(ext[1]) : ''}`;
    }
    return u.href;
  } catch {
    return String(link || '');
  }
}

/**
 * What a piece of chat media is: 'videos', 'pictures', or '' for a GIF (Discord's own star saves those) and anything
 * else. Discord plays a GIF from Tenor or Giphy as a silent looping video, so a looping autoplaying video is a GIF.
 */
function mediaKind({ tag, src, loop, autoplay }) {
  let path = '';
  try { path = new URL(src).pathname.toLowerCase(); } catch { return ''; }
  if (tag === 'VIDEO') return loop && autoplay ? '' : 'videos';
  if (tag === 'IMG') return /\.gif$/.test(path) ? '' : 'pictures';
  return '';
}

/** A saved video or picture in the shape the grid and the categories use for a favourite GIF. */
function asItem(entry, kind) {
  return {
    url: entry.url,
    src: entry.thumb || entry.url,
    width: Number(entry.width) || 0,
    height: Number(entry.height) || 0,
    order: Number(entry.addedAt) || 0,
    video: kind === 'videos',
    ...(entry.text ? { text: String(entry.text) } : {}),
    name: String(entry.label || entry.name || ''),
    kind
  };
}

/**
 * A still for a Discord upload (a picture, or the first frame of a video) from Discord's media server, at the tile's
 * width in the file's own shape (square when the shape is not known); '' when it is not a signed, current Discord link.
 */
function thumbLink(link, px, size) {
  const file = attachmentPath(link);
  if (!file || !checkable(link)) return '';
  const from = new URL(link).searchParams;
  const u = new URL(`https://media.discordapp.net${file}`);
  for (const k of SIGNATURE) u.searchParams.set(k, from.get(k));
  u.searchParams.set('format', 'webp');
  const [w, h] = (size || []).map(Number);
  const scale = w > 0 && h > 0 ? Math.min(1, px / w) : 0;
  u.searchParams.set('width', String(scale ? Math.max(1, Math.round(w * scale)) : px));
  u.searchParams.set('height', String(scale ? Math.max(1, Math.round(h * scale)) : px));
  return u.href;
}

/** A promise that gives up after `ms`. */
function within(promise, ms) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('no answer')), ms); })]).finally(() => clearTimeout(timer));
}

/** The JSON body of a Discord API answer (some keep it as text only). */
function bodyOf(res) {
  let body = res?.body;
  if ((!body || typeof body !== 'object') && typeof res?.text === 'string' && res.text.trim().startsWith('{')) {
    try { body = JSON.parse(res.text); } catch { body = null; }
  }
  return body && typeof body === 'object' ? body : null;
}

/** The speed profile for a measured speed in Mbit/s ('normal' when nothing has been measured yet). */
function speedFor(mbps) {
  if (!(mbps > 0)) return 'normal';
  if (mbps >= 25) return 'fast';
  if (mbps >= 5) return 'normal';
  return 'slow';
}

/** A new measurement folded into the running figure (recent downloads count most). */
function blend(old, sample) {
  return old > 0 ? old * 0.7 + sample * 0.3 : sample;
}

function backgroundOf(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const c = getComputedStyle(n).backgroundColor;
    if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) return c;
  }
  return 'var(--background-secondary,#2b2d31)';
}

/*
 * Shared by the favourites plugins (see docs/CONTRACT.md): settings, Discord's favourite GIFs, the pace of background
 * work, link renewal, sending, the right-click menu, the row under "Search Favorites" with its tabs, a grid laid over
 * Discord's, and Discord's own star. Each plugin's class extends FxBase. Nothing global is set: the plugins talk only
 * through events on `document` and each other's saved settings, read-only.
 */

const FX_KINDS = { gifs: 'GIFs', videos: 'Videos', pictures: 'Pictures', files: 'Files', snippets: 'Texts' };
const FX_ORDER = ['gifs', 'videos', 'pictures', 'files', 'snippets'];
const FX_OWNERS = { videos: 'FavouriteVideos', pictures: 'FavouriteImages', files: 'FavouriteFiles', snippets: 'FavouriteSnippets' };
const FX_DATA_KEY = { videos: 'videos', pictures: 'pictures', files: 'files', snippets: 'snippets' };

const FX_CSS = `
.fx-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 16px 10px;flex:0 0 auto}
.fx-tabs,.fx-chips{display:contents}
.fx-tab,.fx-chip{flex:0 0 auto;padding:3px 10px;border-radius:14px;border:1px solid var(--background-modifier-accent,#4e5058);background:var(--background-tertiary,#1e1f22);color:var(--text-normal,#dbdee1);cursor:pointer;font:inherit;font-size:12px;font-weight:500;white-space:nowrap}
.fx-tab{font-weight:700}
.fx-tab:hover,.fx-chip:hover{background:var(--background-modifier-hover,#35373c);color:var(--interactive-hover,#fff)}
.fx-tab.on,.fx-chip.on{background:var(--brand-500,#5865f2);border-color:transparent;color:#fff}
.fx-chip input{width:120px;border:0;background:transparent;color:inherit;font:inherit;outline:none}
.fx-sep{width:1px;align-self:stretch;margin:2px 4px;background:var(--background-modifier-accent,#4e5058)}
.fx-overlay{position:absolute;z-index:5;overflow-y:auto;overflow-x:hidden;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));grid-auto-rows:100px;gap:6px;padding:0 12px 12px;align-content:start;box-sizing:border-box}
.fx-overlay[hidden]{display:none}
.fx-tile{position:relative;border-radius:6px;overflow:hidden;background:var(--background-secondary,#2b2d31);cursor:pointer}
.fx-tile img,.fx-tile video{width:100%;height:100%;object-fit:contain;display:block}
.fx-tile:hover{outline:2px solid var(--brand-500,#5865f2)}
.fx-tags{position:absolute;left:4px;bottom:4px;right:4px;display:flex;flex-wrap:wrap;gap:3px;pointer-events:none}
.fx-tag{font-size:10px;padding:1px 5px;border-radius:8px;background:rgba(0,0,0,.65);color:#fff}
.fx-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:14px;line-height:34px;text-align:center;pointer-events:none}
.fx-tname{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;padding:8px 8px 10px;box-sizing:border-box;text-align:center;font-size:12px;word-break:break-word;background:var(--background-tertiary,#1e1f22);color:var(--text-muted,#b5bac1)}
.fx-tname b{font-size:22px;line-height:1;color:var(--text-normal,#dbdee1)}
.fx-empty{grid-column:1/-1;opacity:.7;padding:30px 0;text-align:center}
.fx-menu{position:fixed;z-index:1003;min-width:190px;max-width:260px;max-height:60vh;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;padding:6px;border-radius:8px;background:var(--background-floating,#111214);color:var(--text-normal,#dbdee1);box-shadow:0 8px 24px rgba(0,0,0,.5);font:14px/1.4 var(--font-primary,sans-serif)}
.fx-menu label,.fx-menu button{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:4px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.fx-menu label:hover,.fx-menu button:hover{background:var(--background-modifier-hover,rgba(79,84,92,.4))}
.fx-menu input[type=text]{box-sizing:border-box;width:100%;margin-top:4px;padding:6px 8px;border-radius:4px;border:0;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit}
.fx-menu .fx-danger{color:var(--text-danger,#f23f43)}
.fx-mtitle{padding:4px 8px 6px;font-size:11px;font-weight:700;text-transform:uppercase;opacity:.6}
.fx-starwrap{position:absolute;top:6px;left:6px;z-index:4;opacity:0;transform:translateY(-4px);transition:opacity .1s ease,transform .2s ease;pointer-events:none}
*:hover>.fx-starwrap,.fx-starwrap:focus-within{opacity:1;transform:none;pointer-events:auto}
.fx-ownstar{display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;border-radius:6px;background:rgba(0,0,0,.55);color:#fff;cursor:pointer}
.fx-star svg{filter:drop-shadow(2px 2px 2px rgb(0 0 0 / .3))}
.fx-ownstar:hover{background:rgba(0,0,0,.75)}
.fx-ownstar.on{color:#faa61a}
`;

class FxBase {
  constructor(meta, name) {
    this.meta = meta || { name };
    this.name = this.meta.name || name;
    this.cached = 0;
  }

  /* settings, and the other plugins' (read-only) */

  setting(key, fallback) {
    try {
      const v = BdApi.Data.load(this.name, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  saveSetting(key, value) {
    try { BdApi.Data.save(this.name, key, value); } catch { /* not kept */ }
  }

  /** Another plugin's saved setting (the contract between the favourites plugins), or `fallback`. */
  other(plugin, key, fallback) {
    try {
      const v = BdApi.Data.load(plugin, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  enabled(plugin) {
    try { return Boolean(BdApi.Plugins?.isEnabled?.(plugin)); } catch { return false; }
  }

  /** Tells the other favourites plugins something happened (see docs/CONTRACT.md). */
  emit(type, detail) {
    try { document.dispatchEvent(new CustomEvent(type, { detail: { from: this.name, ...detail } })); } catch { /* nobody listening */ }
  }

  /** Listens to the other favourites plugins; everything listened to is let go in stopBase(). */
  on(type, fn) {
    const handler = (e) => { try { fn(e.detail || {}); } catch { /* one listener must not break another */ } };
    document.addEventListener(type, handler);
    (this.listeners ||= []).push([type, handler]);
  }

  /* Discord's favourite GIFs */

  store() {
    const W = BdApi.Webpack;
    return (W.getStore && W.getStore('UserSettingsProtoStore')) || (W.getByKeys && W.getByKeys('frecencyWithoutFetchingLatest'));
  }

  /** Your favourite GIFs, newest first. */
  favourites() {
    try { return listFavourites(this.store()?.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs); } catch { return []; }
  }

  /** What a kind's tab shows: Discord's favourite GIFs, or another favourites plugin's saved list in the same shape. */
  itemsOf(kind) {
    if (kind === 'gifs') return this.favourites();
    const list = this.other(FX_OWNERS[kind], FX_DATA_KEY[kind], []);
    return (Array.isArray(list) ? list : []).map((e) => asItem(e, kind)).sort((a, b) => b.order - a.order);
  }

  /** The tile size the GIF picker uses, as FastFavourites learned it (320 until it has). */
  tilePx() {
    const px = Number(this.other('FastFavourites', 'tileWidth', 0)) || Number(this.setting('tileWidth', 320));
    return px >= 160 && px <= 640 ? px : 320;
  }

  /* the pace of background work: only while you are not using Discord, unless the connection is fast */

  startPace() {
    this.activeAt = Date.now();
    this.onActive = () => { this.activeAt = Date.now(); };
    for (const type of ['keydown', 'pointerdown', 'wheel', 'mousemove']) window.addEventListener(type, this.onActive, { capture: true, passive: true });
  }

  /** The connection's speed (Mbit/s): as FastFavourites measured it, or this plugin's own, or Chromium's estimate. */
  speedMbps() {
    const kept = Number(this.other('FastFavourites', 'speedMbps', 0)) || Number(this.setting('speedMbps', 0));
    if (kept > 0) return kept;
    const guess = Number(globalThis.navigator?.connection?.downlink || 0);
    return guess > 0 ? guess : 0;
  }

  /** The speed profile in use: the one picked in FastFavourites' settings, or the one the measured speed gets. */
  speed() {
    const picked = this.other('FastFavourites', 'speedProfile', 'auto');
    return SPEEDS[picked] ? picked : speedFor(this.speedMbps());
  }

  idle() {
    return document.hidden || Date.now() - (this.activeAt || 0) >= IDLE_MS;
  }

  /** Resolves once Discord is not being used (checked every 2 s), or false if the plugin was stopped meanwhile. */
  async whenIdle() {
    if (!SPEEDS[this.speed()].idle) return !this.stopped;
    while (!this.stopped && !this.idle()) {
      this.waiting = true;
      await new Promise((r) => setTimeout(r, 2000));
    }
    this.waiting = false;
    return !this.stopped;
  }

  /** One picture, loaded the way the page loads it, so it lands in Discord's cache. */
  load(link) {
    return new Promise((resolve) => {
      const img = new Image();
      const done = (ok) => {
        clearTimeout(timer);
        img.onload = img.onerror = null;
        if (ok) this.cached += 1;
        resolve(ok);
      };
      const timer = setTimeout(() => done(false), 30_000);
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.decoding = 'async';
      this.pending?.add(link);
      img.src = link;
    });
  }

  /* renewing Discord links (they carry a signature that runs out about a day later) */

  /**
   * Discord's web-request helper and the address form that really answer a link renewal with { refreshed_urls }. Not the
   * same in every Discord build (a wrong pair answers with Discord's web page, or never), so each is tried on a few links
   * until one answers properly; the pair is kept for the session.
   */
  async renewer(probe) {
    if (this.renewWith) return this.renewWith;
    const W = BdApi.Webpack || {};
    const looksLikeRest = (m) => m && typeof m.post === 'function' && typeof m.get === 'function' && (typeof m.getAPIBaseURL === 'function' || typeof m.del === 'function' || typeof m.patch === 'function');
    const mods = [];
    const add = (m) => { if (looksLikeRest(m) && !mods.includes(m)) mods.push(m); };
    try { add(W.getByKeys?.('getAPIBaseURL', 'post')); add(W.getByKeys?.('get', 'post', 'del', 'patch')); } catch { /* not in this build */ }
    try { [].concat(W.getModule?.(looksLikeRest, { first: false, searchExports: true }) || []).forEach(add); } catch { /* not in this build */ }
    const origin = (typeof location !== 'undefined' && location.origin) || 'https://discord.com';
    const forms = ['/attachments/refresh-urls', '/api/v9/attachments/refresh-urls', `${origin}/api/v9/attachments/refresh-urls`];
    const tried = [];
    for (const [m, mod] of mods.slice(0, 8).entries()) {
      for (const [f, url] of forms.entries()) {
        try {
          const res = await within(mod.post({ url, body: { attachment_urls: probe.slice(0, 3) }, oldFormErrors: true }), 12_000);
          const ok = Array.isArray(bodyOf(res)?.refreshed_urls);
          tried.push({ m, f, ok, status: res?.status });
          if (ok) {
            this.renewWith = { mod, url };
            this.saveSetting('renewDebug', { chose: { m, f }, of: mods.length, tried });
            return this.renewWith;
          }
        } catch (err) {
          tried.push({ m, f, error: String(err?.message || err).slice(0, 80) });
        }
      }
    }
    this.saveSetting('renewDebug', { chose: null, of: mods.length, tried });
    return null;
  }

  /** Fresh, signed links for Discord uploads: Map(old link, and its file path -> new link). Empty when renewal is not possible. */
  async renewLinks(urls) {
    const out = new Map();
    if (!urls.length) return out;
    try {
      const how = await this.renewer(urls);
      if (!how) return out;
      for (let i = 0; i < urls.length; i += 20) {
        const batch = urls.slice(i, i + 20);
        const res = await within(how.mod.post({ url: how.url, body: { attachment_urls: batch }, oldFormErrors: true }), 30_000);
        const list = bodyOf(res)?.refreshed_urls || [];
        for (const x of list) {
          if (!x?.original || !x?.refreshed) continue;
          out.set(x.original, x.refreshed);
          out.set(attachmentPath(x.original), x.refreshed);
        }
        if (list.length === batch.length) batch.forEach((u, j) => { if (!out.has(u) && list[j]?.refreshed) out.set(u, list[j].refreshed); });
        if (i + 20 < urls.length) await new Promise((r) => setTimeout(r, 1500));
      }
    } catch { /* what was renewed so far is used */ }
    return out;
  }

  /* sending: the link as a message in the channel you are in, as Discord's picker sends a GIF */

  sendText(text) {
    this.closeMenu();
    try {
      const W = BdApi.Webpack;
      const channel = W.getStore('SelectedChannelStore')?.getChannelId();
      const actions = W.getByKeys('sendMessage', 'editMessage');
      if (channel && actions) {
        actions.sendMessage(channel, { content: text, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] }, undefined, {});
        return true;
      }
    } catch { /* fall back below */ }
    try {
      const dispatch = BdApi.Webpack.getByKeys('ComponentDispatch')?.ComponentDispatch;
      if (dispatch) {
        dispatch.dispatch('INSERT_TEXT', { plainText: text, rawText: text });
        return true;
      }
    } catch { /* last way below */ }
    try { DiscordNative.clipboard.copy(text); } catch { navigator.clipboard?.writeText(text).catch(() => {}); }
    try { BdApi.UI.showToast('Could not send it, so its link is copied: paste it in.', { type: 'info' }); } catch { /* no toast */ }
    return false;
  }

  /* the right-click menu: inside the GIF picker when opened from it (a click outside it would close the picker) */

  /**
   * Opens the menu for a tile and lets the other favourites plugins add their items to it (`fx:menu`), then returns it
   * so the caller adds its own. Any item calls menu.close() when it is done.
   */
  openMenu(e, kind, item) {
    this.closeMenu();
    const keep = this.holdScroll(e.target);
    const menu = document.createElement('div');
    menu.className = 'fx-menu';
    const at = this.findPicker();
    const host = at && at.box.contains(e.target) ? at.box : document.body;
    const bounds = () => (host === document.body ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : host.getBoundingClientRect());
    if (host !== document.body) menu.style.maxHeight = `${Math.max(120, bounds().bottom - bounds().top - 16)}px`;
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;
    host.append(menu);
    queueMicrotask(() => {
      if (this.menu !== menu) return;
      const b = bounds();
      let r = menu.getBoundingClientRect();
      const x = Math.max(b.left + 4, Math.min(e.clientX, b.right - r.width - 4));
      const y = Math.max(b.top + 4, Math.min(e.clientY, b.bottom - r.height - 4));
      menu.style.left = `${x}px`;
      menu.style.top = `${y}px`;
      r = menu.getBoundingClientRect();
      menu.style.left = `${x + (x - r.left)}px`;
      menu.style.top = `${y + (y - r.top)}px`;
      keep();
    });
    menu.close = () => {
      this.closeMenu();
      keep();
    };
    menu.keep = keep;
    // a tick box or button moves the focus when clicked: no scrolling for that
    menu.addEventListener('mousedown', (ev) => {
      if (ev.target.closest('label, button')) {
        ev.preventDefault();
        keep();
      }
    });
    this.menu = menu;
    this.offMenu = (ev) => { if (!menu.contains(ev.target)) this.closeMenu(); };
    setTimeout(() => document.addEventListener('mousedown', this.offMenu, true), 0);
    this.emit('fx:menu', { kind, item, menu });
    return menu;
  }

  closeMenu() {
    if (this.offMenu) document.removeEventListener('mousedown', this.offMenu, true);
    this.offMenu = null;
    this.menu?.remove();
    this.menu = null;
  }

  /** Where every scrolled list around `el` is, and a function that puts them back (a menu must never move the list). */
  holdScroll(el) {
    const held = [];
    for (let n = el?.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1) held.push([n, n.scrollTop]);
    }
    const put = () => {
      for (const [n, top] of held) if (n.isConnected && Math.abs(n.scrollTop - top) > 1) n.scrollTop = top;
    };
    return () => {
      put();
      requestAnimationFrame(put);
      for (const ms of [50, 150, 400]) setTimeout(put, ms);
    };
  }

  /** A "Remove from favourites" item that asks for a second click. */
  removeItem(menu, run) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'fx-danger';
    b.textContent = 'Remove from favourites';
    let armed = false;
    b.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        b.textContent = 'Click again to remove it';
        return;
      }
      menu.close();
      run();
    });
    menu.append(b);
    return b;
  }

  /* the GIF picker's Favorites view, and the row under its search box */

  /**
   * Discord's Favorites view: its "Search Favorites" box, the box around it, the header row and Discord's grid. Found by
   * the box (its placeholder names the favourites), not by Discord's class names, which change. null when not showing.
   */
  findPicker() {
    const input = [...document.querySelectorAll('input[placeholder]')].find((i) => /favou?rite/i.test(i.placeholder) && i.offsetParent !== null);
    if (!input) return null;
    let box = input.parentElement;
    for (let i = 0; box && i < 10; i += 1, box = box.parentElement) {
      const header = [...box.children].find((c) => c.contains(input));
      const grid = [...box.children]
        .filter((c) => c !== header && !c.classList.contains('fx-row') && !c.classList.contains('fx-overlay') && (c.querySelector('img, video') || c.scrollHeight > 100))
        .sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
      if (header && grid) return { input, box, header, grid };
    }
    return null;
  }

  /** The shared row under "Search Favorites" (made by whichever plugin gets there first), with the GIFs tab. */
  ensureRow(at) {
    let row = at.box.querySelector(':scope > .fx-row');
    if (row) return row;
    row = document.createElement('div');
    row.className = 'fx-row';
    row.dataset.kind = 'gifs';
    const tabs = document.createElement('div');
    tabs.className = 'fx-tabs';
    const chips = document.createElement('div');
    chips.className = 'fx-chips';
    row.append(tabs, chips);
    at.header.after(row);
    this.addTab(row, 'gifs', '');
    return row;
  }

  /** A tab in the row for a kind (GIFs is everyone's; the others belong to their plugin), kept in GIFs, Videos, Pictures, Files order. */
  addTab(row, kind, by = this.name) {
    const tabs = row.querySelector('.fx-tabs');
    if (tabs.querySelector(`[data-kind="${kind}"]`)) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `fx-tab${(row.dataset.kind || 'gifs') === kind ? ' on' : ''}`;
    b.dataset.kind = kind;
    if (by) b.dataset.by = by;
    b.textContent = FX_KINDS[kind];
    b.addEventListener('click', () => this.selectKind(row, kind));
    const after = [...tabs.children].filter((t) => FX_ORDER.indexOf(t.dataset.kind) < FX_ORDER.indexOf(kind)).pop();
    if (after) after.after(b);
    else tabs.prepend(b);
  }

  kindOf(row) {
    return row?.dataset.kind || 'gifs';
  }

  selectKind(row, kind) {
    if (row.dataset.kind === kind) return;
    row.dataset.kind = kind;
    for (const t of row.querySelectorAll('.fx-tab')) t.classList.toggle('on', t.dataset.kind === kind);
    this.emit('fx:tab', { kind });
  }

  /** Takes this plugin's parts out of the row; the row goes when nothing in it belongs to a plugin any more. */
  leaveRow() {
    for (const row of document.querySelectorAll('.fx-row')) {
      for (const el of row.querySelectorAll(`[data-by="${this.name}"]`)) {
        if (el.classList.contains('fx-tab') && el.classList.contains('on')) this.selectKind(row, 'gifs');
        el.remove();
      }
      if (!row.querySelector('[data-by]')) row.remove();
    }
  }

  /* a grid of our own laid exactly over Discord's (which keeps its size, so it keeps drawing its GIFs) */

  /** Shows `grid` over Discord's grid in the picker `at`, and hides Discord's underneath. */
  cover(at, grid) {
    if (getComputedStyle(at.box).position === 'static') {
      at.box.dataset.fxPosition = at.box.style.position || ' ';
      at.box.style.position = 'relative';
    }
    if (grid.parentElement !== at.box) at.box.append(grid);
    grid.hidden = false;
    at.grid.style.visibility = 'hidden';
    const b = at.box.getBoundingClientRect();
    const r = at.grid.getBoundingClientRect();
    Object.assign(grid.style, {
      top: `${Math.round(r.top - b.top + at.box.scrollTop - at.box.clientTop)}px`,
      left: `${Math.round(r.left - b.left - at.box.clientLeft)}px`,
      width: `${Math.round(r.width)}px`,
      height: `${Math.round(Math.max(120, r.height))}px`,
      background: grid.dataset.bg || (grid.dataset.bg = backgroundOf(at.grid))
    });
  }

  /** Takes `grid` away; Discord's grid shows again once no other plugin's grid is over it. */
  uncover(grid) {
    const box = grid?.parentElement;
    grid?.remove();
    if (!box) return;
    if (box.querySelector(':scope > .fx-overlay:not([hidden])')) return;
    const at = this.findPicker();
    if (at && at.box === box) at.grid.style.visibility = '';
    for (const c of box.children) if (c.style.visibility === 'hidden' && !c.classList.contains('fx-overlay')) c.style.visibility = '';
    if (box.dataset.fxPosition !== undefined) {
      box.style.position = box.dataset.fxPosition.trim();
      delete box.dataset.fxPosition;
    }
  }

  /**
   * Draws tiles into a grid: lazily filled as they come near the visible part, kept at the same scroll position when
   * the same view is drawn again. opts: { view (a name for what is shown), fill(tile, item), click(item), menu(e, item),
   * tags(item) -> [names], empty (text) }.
   */
  drawTiles(grid, items, opts) {
    const same = grid.dataset.view === opts.view;
    const top = same ? grid.scrollTop : 0;
    grid.dataset.view = opts.view;
    grid.observer?.disconnect();
    grid.observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || e.target.filled) continue;
        e.target.filled = true;
        grid.observer.unobserve(e.target);
        try { opts.fill(e.target, e.target.item); } catch { /* one tile must not stop the rest */ }
      }
    }, { root: grid, rootMargin: '200px' });
    grid.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'fx-empty';
      empty.textContent = opts.empty || 'Nothing here.';
      grid.append(empty);
    }
    for (const item of items) {
      const tile = document.createElement('div');
      tile.className = 'fx-tile';
      tile.title = nameOf(item);
      tile.item = item;
      const tags = opts.tags ? opts.tags(item) : [];
      if (tags.length) {
        const t = document.createElement('div');
        t.className = 'fx-tags';
        for (const name of tags) { const s = document.createElement('span'); s.className = 'fx-tag'; s.textContent = name; t.append(s); }
        tile.append(t);
      }
      tile.addEventListener('click', () => opts.click(item));
      tile.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); opts.menu(e, item); });
      grid.append(tile);
      grid.observer.observe(tile);
    }
    grid.scrollTop = top;
  }

  /* Discord's own star, as on GIFs (its classes looked up as FavoriteMedia does; our own look if they were renamed) */

  starClasses() {
    if (this.dstar === undefined) {
      this.dstar = null;
      try {
        const W = BdApi.Webpack;
        const gif = W.getByKeys?.('icon', 'gifFavoriteButton', 'selected');
        const gif2 = W.getByKeys?.('container', 'gifFavoriteButton', 'giftCodeContainer');
        const image = W.getByKeys?.('clickable', 'imageWrapper', 'imageAccessory');
        if (gif?.gifFavoriteButton && gif2?.gifFavoriteButton && gif?.selected && image?.imageAccessory) {
          this.dstar = { button: `${gif2.gifFavoriteButton} ${gif.gifFavoriteButton}`, shown: gif2.gifFavoriteButton.split(' ')[0], icon: gif.icon || '', selected: gif.selected, accessory: `${image.imageAccessory} ${image.clickable || ''}`.trim(), accessoryFirst: image.imageAccessory.split(' ')[0], wrapper: String(image.imageWrapper || '').split(' ')[0] };
          BdApi.DOM.addStyle(`${this.name}-star`, `.fx-starframe:hover .${this.dstar.shown},.fx-starframe:focus-within .${this.dstar.shown}{opacity:1;transform:translateY(0)}
.${this.dstar.accessoryFirst}:not(.fx-dstarwrap):has(+ .fx-dstarwrap){display:none}`);
        }
      } catch { this.dstar = null; }
    }
    return this.dstar;
  }

  starSvg(saved) {
    const d = this.starClasses();
    return `<svg class="${d?.icon || ''}" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor"${saved ? '' : ' fill-rule="evenodd" clip-rule="evenodd"'} d="${saved ? STAR_FILLED : STAR_OUTLINE}"/></svg>`;
  }

  /** A star (Discord's, or ours) inside `frame`, top-left, shown on hover; click(star) when it is clicked. */
  makeStar(frame, saved, title, click) {
    if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative';
    const d = this.starClasses();
    const wrap = document.createElement('div');
    const star = document.createElement('div');
    star.setAttribute('role', 'button');
    star.tabIndex = -1;
    if (d) {
      frame.classList.add('fx-starframe');
      wrap.className = `${d.accessory} fx-dstarwrap`;
      star.className = `${d.button} fx-star`;
    } else {
      wrap.className = 'fx-starwrap';
      star.className = 'fx-star fx-ownstar';
    }
    wrap.dataset.by = this.name;
    this.paintStar(star, saved, title);
    for (const type of ['mousedown', 'mouseup', 'pointerdown', 'pointerup']) star.addEventListener(type, (e) => e.stopPropagation());
    star.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      click(star);
    });
    wrap.append(star);
    frame.append(wrap);
    return star;
  }

  paintStar(star, saved, title) {
    const d = this.starClasses();
    if (d) star.classList.toggle(d.selected.split(' ')[0], saved);
    star.classList.toggle('on', saved);
    star.innerHTML = this.starSvg(saved);
    star.title = title(saved);
  }

  /** Takes this plugin's stars off (when it stops). */
  removeStars() {
    for (const wrap of document.querySelectorAll(`.fx-dstarwrap[data-by="${this.name}"], .fx-starwrap[data-by="${this.name}"]`)) {
      const frame = wrap.parentElement;
      wrap.remove();
      if (frame && !frame.querySelector('.fx-dstarwrap, .fx-starwrap')) frame.classList.remove('fx-starframe');
    }
    try { BdApi.DOM.removeStyle(`${this.name}-star`); } catch { /* nothing to remove */ }
    this.dstar = undefined;
  }

  /** The frame a picture or video in a chat sits in: Discord's picture wrapper, or the video player's box. */
  frameOf(media) {
    if (media.tagName === 'VIDEO') return media.parentElement;
    const cls = this.starClasses()?.wrapper;
    return (cls && media.closest(`.${cls}`)) || media.closest('[class*="imageWrapper"]') || media.parentElement;
  }

  /** In a chat message (not an avatar, emoji, reaction or sticker, and not one of our own grids). */
  inMessage(el) {
    if (el.closest('.fx-overlay, .fx-row, .fx-menu')) return false;
    if (!el.closest('li[id^="chat-messages-"], [id^="message-accessories-"]')) return false;
    return !el.closest('[class*="avatar"], [class*="emoji"], [class*="reaction"], [class*="sticker"]');
  }

  /* start and stop */

  startBase() {
    this.stopped = false;
    try { BdApi.DOM.addStyle(`${this.name}-shared`, FX_CSS); } catch { /* old BetterDiscord */ }
    this.startPace();
  }

  stopBase() {
    this.stopped = true;
    for (const type of ['keydown', 'pointerdown', 'wheel', 'mousemove']) window.removeEventListener(type, this.onActive, { capture: true, passive: true });
    for (const [type, handler] of this.listeners || []) document.removeEventListener(type, handler);
    this.listeners = [];
    this.closeMenu();
    this.removeStars();
    this.leaveRow();
    try { BdApi.DOM.removeStyle(`${this.name}-shared`); } catch { /* nothing to remove */ }
  }
}

/*
 * Shared by FavouriteVideos, FavouriteImages and FavouriteFiles: a star on that kind of media in chats, the saved list,
 * a tab in the GIF picker's Favorites view showing them (searched by "Search Favorites", and narrowed to a category when
 * FavouriteCategories is on), sending, renewing Discord links, and caching previews in the background. The plugin says
 * what its media is: candidates(root), detect(el), frameFor(el), and optionally fillTile(tile, item).
 */

class FxMedia extends FxBase {
  constructor(meta, name, kind, noun) {
    super(meta, name);
    this.kind = kind;
    this.noun = noun; // 'video', 'picture', 'file'
  }

  /* the saved list (the contract: [{ url, name, label, addedAt, width, height, thumb? }]) */

  list() {
    const l = this.setting(FX_DATA_KEY[this.kind], []);
    return Array.isArray(l) ? l : [];
  }

  saveList(list, detail = {}) {
    this.saveSetting(FX_DATA_KEY[this.kind], list);
    this.emit('fx:items', { kind: this.kind, ...detail });
  }

  items() {
    return this.list().map((e) => asItem(e, this.kind)).sort((a, b) => b.order - a.order);
  }

  keyFor(url) {
    return attachmentPath(url) || url;
  }

  savedEntry(url) {
    const key = this.keyFor(url);
    return this.list().find((e) => this.keyFor(e.url) === key) || null;
  }

  /** Saves it, or takes it out when it is saved already. true when it is now saved. */
  toggle(entry) {
    const list = this.list().slice();
    const key = this.keyFor(entry.url);
    const at = list.findIndex((e) => this.keyFor(e.url) === key);
    if (at >= 0) {
      list.splice(at, 1);
      this.saveList(list, { removed: key });
      return false;
    }
    const kept = { url: entry.url, name: cleanName(entry.name).slice(0, 80) || nameOf({ url: entry.url }) || this.noun, label: '', addedAt: Date.now(), width: entry.width || 0, height: entry.height || 0 };
    for (const k of ['thumb', 'type', 'size']) if (entry[k]) kept[k] = entry[k];
    list.push(kept);
    this.saveList(list, { added: key });
    return true;
  }

  /* the star on this kind of media in chats */

  decorate(root) {
    if (!root || root.nodeType !== 1) return;
    for (const el of this.candidates(root)) {
      try { this.starOn(el); } catch { /* one must not stop the rest */ }
    }
  }

  starOn(el) {
    const info = this.detect(el);
    if (!info) return;
    const frame = this.frameFor(el);
    if (!frame || frame.querySelector(':scope > .fx-dstarwrap, :scope > .fx-starwrap')) return;
    const title = (saved) => (saved ? `Saved in your favourite ${FX_KINDS[this.kind].toLowerCase()} (click to take it out)` : `Save to your favourite ${FX_KINDS[this.kind].toLowerCase()}`);
    const star = this.makeStar(frame, Boolean(this.savedEntry(info.url)), title, () => {
      const now = this.detect(el) || info;
      const saved = this.toggle(now);
      this.paintStars();
      this.draw();
      try { BdApi.UI.showToast(saved ? `Saved to your favourite ${FX_KINDS[this.kind].toLowerCase()}.` : `Taken out of your favourite ${FX_KINDS[this.kind].toLowerCase()}.`, { type: 'info' }); } catch { /* no toast */ }
    });
    star.dataset.key = this.keyFor(info.url);
    star.title = title(Boolean(this.savedEntry(info.url)));
  }

  /** Every star of this plugin shows whether its media is saved. */
  paintStars() {
    const keys = new Set(this.list().map((e) => this.keyFor(e.url)));
    const title = (saved) => (saved ? `Saved in your favourite ${FX_KINDS[this.kind].toLowerCase()} (click to take it out)` : `Save to your favourite ${FX_KINDS[this.kind].toLowerCase()}`);
    for (const star of document.querySelectorAll(`[data-by="${this.name}"] .fx-star[data-key]`)) {
      const key = star.dataset.key;
      this.paintStar(star, keys.has(key), title);
      star.dataset.key = key;
    }
  }

  /* the tab in the GIF picker */

  /** Kept in step every 400 ms: the tab is there whenever the Favorites view is, and our grid shows while it is chosen. */
  placeTab() {
    const at = this.findPicker();
    if (!at) {
      if (this.grid) this.hideGrid();
      return;
    }
    const row = this.ensureRow(at);
    this.addTab(row, this.kind);
    if (this.kindOf(row) !== this.kind) {
      if (this.grid && !this.grid.hidden) this.hideGrid();
      return;
    }
    if (!this.grid) {
      this.grid = document.createElement('div');
      this.grid.className = 'fx-overlay';
      this.grid.dataset.by = this.name;
    }
    const fresh = this.grid.parentElement !== at.box || this.grid.hidden;
    this.cover(at, this.grid);
    if (this.searchBox !== at.input) {
      this.searchBox?.removeEventListener('input', this.onSearch);
      this.searchBox = at.input;
      this.onSearch = () => this.draw();
      at.input.addEventListener('input', this.onSearch);
    }
    if (fresh) this.draw();
  }

  hideGrid() {
    this.uncover(this.grid);
    if (this.grid) this.grid.hidden = true;
  }

  /** What the tab shows: everything, or one category's (FavouriteCategories marks which on the row), searched by name. */
  shown() {
    const row = document.querySelector('.fx-row');
    const view = row?.dataset[`view${this.kind}`] || 'all';
    const cats = (this.other('FavouriteCategories', 'categories', {}) || {})[this.kind] || [];
    const query = this.searchBox?.value || '';
    return { view, cats, list: filterFavourites(this.items(), cats, view, query), query };
  }

  draw() {
    if (!this.grid || this.grid.hidden || !this.grid.isConnected) return;
    const { view, cats, list, query } = this.shown();
    const byKey = new Map();
    for (const c of cats) for (const k of c.items) byKey.set(k, [...(byKey.get(k) || []), c.name]);
    const all = this.list().length;
    this.drawTiles(this.grid, list, {
      view: `${view}|${query}`,
      empty: !all ? `No saved ${FX_KINDS[this.kind].toLowerCase()} yet. Point at a ${this.noun} in any chat and click the star in its corner.` : query ? 'Nothing by that name here.' : 'Nothing in this category yet.',
      tags: (item) => byKey.get(keyOf(item)) || [],
      fill: (tile, item) => this.fillTile(tile, item),
      click: (item) => this.sendItem(item),
      menu: (e, item) => {
        const menu = this.openMenu(e, this.kind, item);
        this.removeItem(menu, () => {
          this.toggle(item); // saved, so this takes it out
          this.paintStars();
          this.draw();
        });
      }
    });
  }

  /** A tile's still: Discord's media server makes one for its uploads; otherwise the saved thumbnail, or its name. */
  fillTile(tile, item) {
    const link = attachmentPath(item.url) && checkable(item.url) ? item.url : item.src;
    const still = thumbLink(link, this.tilePx(), item.width > 0 && item.height > 0 ? [item.width, item.height] : null) || (this.kind === 'pictures' ? item.src : '');
    if (this.kind === 'videos') {
      const play = document.createElement('span');
      play.className = 'fx-play';
      play.textContent = '▶';
      tile.append(play);
    }
    if (!still) {
      const name = document.createElement('div');
      name.className = 'fx-tname';
      name.textContent = nameOf(item);
      tile.prepend(name);
      return;
    }
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = nameOf(item);
    img.src = still;
    tile.prepend(img);
  }

  /** Sends it, renewing its Discord link first if that has run out. */
  async sendItem(item) {
    let link = item.url;
    if (attachmentPath(link) && !checkable(link)) {
      const fresh = await this.renewLinks([link]);
      const renewed = fresh.get(link) || fresh.get(attachmentPath(link));
      if (renewed) {
        link = renewed;
        const list = this.list().slice();
        const hit = list.find((e) => this.keyFor(e.url) === this.keyFor(item.url));
        if (hit) {
          Object.assign(hit, { url: renewed, renewedAt: Date.now() });
          this.saveList(list, { renewed: 1 });
        }
      }
    }
    this.sendText(link);
  }

  /* background: links renewed before they run out, previews cached (by FastFavourites' pace and idle rules) */

  async background() {
    if (this.busy || this.stopped) return;
    this.busy = true;
    try {
      const soon = Date.now() + 12 * 60 * 60_000;
      const due = this.list().filter((e) => attachmentPath(e.url) && !(checkable(e.url) && Number.parseInt(new URL(e.url).searchParams.get('ex') || '0', 16) * 1000 > soon));
      if (due.length && (await this.whenIdle())) {
        const fresh = await this.renewLinks(due.map((e) => e.url));
        if (fresh.size) {
          const list = this.list().slice();
          for (const e of list) {
            const link = fresh.get(e.url) || fresh.get(attachmentPath(e.url));
            if (link) Object.assign(e, { url: link, renewedAt: Date.now() });
          }
          this.saveList(list, { renewed: fresh.size });
        }
      }
      if (this.kind === 'files') return;
      const loaded = this.setting('loadedPreviews', {});
      const limit = SPEEDS[this.speed()].limit;
      for (const item of this.items().slice(0, limit)) {
        const link = thumbLink(item.url, this.tilePx(), item.width > 0 && item.height > 0 ? [item.width, item.height] : null);
        if (!link || loaded[item.url] === link) continue;
        if (!(await this.whenIdle())) return;
        if (await this.load(link)) loaded[item.url] = link;
        await new Promise((r) => setTimeout(r, SPEEDS[this.speed()].pauseMs));
      }
      this.saveSetting('loadedPreviews', loaded);
    } finally {
      this.busy = false;
    }
  }

  /* moving over from FastFavourites 1.x, which kept saved videos and pictures itself */

  migrate() {
    if (this.setting('migrated', false)) return;
    const old = this.other('FastFavourites', FX_DATA_KEY[this.kind], null);
    if (Array.isArray(old) && old.length && !this.list().length) this.saveSetting(FX_DATA_KEY[this.kind], old);
    this.saveSetting('migrated', true);
  }

  startMedia() {
    this.startBase();
    this.migrate();
    this.observer = new MutationObserver((records) => {
      for (const r of records) for (const node of r.addedNodes) this.decorate(node);
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.decorate(document.body);
    // pictures are laid out a moment after they arrive: what was too early to judge is looked at again
    this.rescan = setInterval(() => { for (const m of document.querySelectorAll('[id^="message-accessories-"]')) this.decorate(m); }, 2000);
    this.watch = setInterval(() => this.placeTab(), 400);
    this.on('fx:tab', () => this.placeTab());
    this.on('fx:filter', ({ kind }) => { if (kind === this.kind) this.draw(); });
    this.on('fx:items', ({ kind, from }) => {
      if (kind !== this.kind || from === this.name) return;
      this.paintStars();
      this.draw();
    });
    this.first = setTimeout(() => this.background(), 45_000);
    this.timer = setInterval(() => this.background(), 6 * 60 * 60_000);
  }

  stopMedia() {
    this.observer?.disconnect();
    clearInterval(this.rescan);
    clearInterval(this.watch);
    clearTimeout(this.first);
    clearInterval(this.timer);
    this.searchBox?.removeEventListener('input', this.onSearch);
    this.searchBox = null;
    this.uncover(this.grid);
    this.grid = null;
    this.stopBase();
  }

  start() {
    this.startMedia();
  }

  stop() {
    this.stopMedia();
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p(`Saved ${FX_KINDS[this.kind].toLowerCase()}: ${this.list().length}.`);
    p(`Point at a ${this.noun} in any chat and click the star in its corner to save it (again to take it out). They are in the GIF picker under Favorites, on the ${FX_KINDS[this.kind]} tab: click one to send it, right-click to remove it${this.enabled('FavouriteCategories') ? ' or put it in a category' : ''}.`);
    if (!this.enabled('FavouriteCategories')) p('With FavouriteCategories on, you can sort them into your own categories too.');
    return addFamily(box, this.name);
  }
}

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

const SNIPPET_MAX = 2000;

/** A snippet from a text, or null when there is nothing in it. The same text always gets the same address. */
function snippet(raw) {
  const text = String(raw || '').trim().slice(0, SNIPPET_MAX);
  if (!text) return null;
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return { url: `snippet:${h.toString(36)}-${text.length}`, name: text.replace(/\s+/g, ' ').slice(0, 80), text };
}

module.exports = class FavouriteSnippets extends FxMedia {
  constructor(meta) {
    super(meta, 'FavouriteSnippets', 'snippets', 'text');
  }

  /* no star in chats: a message is saved from its right-click menu */

  candidates() {
    return [];
  }

  keyFor(url) {
    return url;
  }

  /** Saves a text; true when it was new. */
  add(raw) {
    const s = snippet(raw);
    if (!s || this.savedEntry(s.url)) return false;
    this.saveList([...this.list(), { ...s, label: '', addedAt: Date.now() }], { added: s.url });
    this.draw();
    return true;
  }

  /** Takes a saved text out (the menu's "Remove from favourites"). */
  toggle(item) {
    const list = this.list();
    const kept = list.filter((e) => e.url !== item.url);
    if (kept.length === list.length) return this.add(item.text);
    this.saveList(kept, { removed: item.url });
    return false;
  }

  fillTile(tile, item) {
    const box = document.createElement('div');
    box.className = 'fx-tname fx-text';
    box.textContent = item.text || item.name;
    tile.title = item.text || item.name;
    tile.prepend(box);
  }

  /** Puts the text in the message box (never sends it); copies it when the box cannot be reached. */
  sendItem(item) {
    this.closeMenu();
    const text = item.text || item.name;
    try {
      const dispatch = BdApi.Webpack.getByKeys('ComponentDispatch')?.ComponentDispatch;
      if (dispatch) {
        dispatch.dispatch('INSERT_TEXT', { plainText: text, rawText: text });
        return true;
      }
    } catch { /* copied below */ }
    try { DiscordNative.clipboard.copy(text); } catch { navigator.clipboard?.writeText(text).catch(() => {}); }
    this.toast('Copied: paste it into your message.');
    return false;
  }

  toast(text) {
    try { BdApi.UI.showToast(text, { type: 'info' }); } catch { /* no toast */ }
  }

  background() { /* texts have no links to renew or previews to cache */ }

  /** "Save as text snippet" on a message's right-click menu. */
  addToMenu(tree, props) {
    const content = props?.message?.content;
    if (!content || !tree?.props) return;
    const saved = this.savedEntry(snippet(content)?.url || '');
    const item = BdApi.ContextMenu.buildItem({
      id: 'fx-save-snippet',
      label: saved ? 'Already in your texts' : 'Save as text snippet',
      disabled: Boolean(saved),
      action: () => { if (this.add(content)) this.toast('Saved. It is on the Texts tab of the GIF picker, under Favorites.'); }
    });
    const children = tree.props.children;
    if (Array.isArray(children)) children.push(item);
    else tree.props.children = [children, item];
  }

  start() {
    this.startMedia();
    BdApi.DOM.addStyle(`${this.name}-text`, '.fx-tile .fx-text{justify-content:flex-start;align-items:flex-start;text-align:left;overflow:hidden;white-space:pre-wrap;color:var(--text-normal,#dbdee1)}');
    try { this.unpatch = BdApi.ContextMenu.patch('message', (tree, props) => this.addToMenu(tree, props)); } catch { /* settings can still add texts */ }
  }

  stop() {
    this.unpatch?.();
    this.unpatch = null;
    try { BdApi.DOM.removeStyle(`${this.name}-text`); } catch { /* nothing to remove */ }
    this.stopMedia();
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    const count = p(`Saved texts: ${this.list().length}.`);
    p('Right-click a message and choose "Save as text snippet", or write one here. They are on the Texts tab of the GIF picker, under Favorites: click one to put it in your message box, right-click to remove it.');
    const write = document.createElement('textarea');
    write.rows = 3;
    write.maxLength = SNIPPET_MAX;
    write.placeholder = 'A text you send often';
    write.style.cssText = 'width: 100%; box-sizing: border-box; padding: 8px';
    const add = document.createElement('button');
    add.textContent = 'Add it';
    add.style.cssText = 'padding: 6px 12px; cursor: pointer; display: block; margin-top: 6px';
    add.addEventListener('click', () => {
      if (this.add(write.value)) write.value = '';
      count.textContent = `Saved texts: ${this.list().length}.`;
    });
    box.append(write, add);
    return addFamily(box, this.name);
  }
};

// the rule above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { snippet });
