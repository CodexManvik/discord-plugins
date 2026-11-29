/**
 * @name FastFavourites
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.3.2
 * @description Makes your favourite GIFs load fast and keeps them organised, and lets you favourite videos and pictures too: smaller previews, everything cached in the background so it opens ready, your own categories right under Search Favorites, and a tidy-up for favourites that no longer load.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/FastFavourites
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/FastFavourites/FastFavourites.plugin.js
 */

/*
 * Why the Favourites tab is slow (measured): for a GIF uploaded to Discord, the picker asks Discord's media server for
 * the whole animation converted to WebP at full size, typically 1 to 9 MB each. On an ordinary connection that is
 * seconds per GIF, and the tab loads dozens at once.
 *
 * What this does:
 *   1. Smaller previews. When the picker asks for one of those full-size animations, the plugin asks for it at the size
 *      the tile is shown, in the GIF's own shape (worked out from its size in Discord's list of favourites, because the
 *      media server crops to whatever width and height it is given). About a fifth of the data. Everything else is
 *      left as it is.
 *   2. Every favourite cached in the background. Discord keeps what it has loaded, but a favourite's link changes when
 *      Discord renews its signature (about once a day), and then the kept copy no longer matches. So, 30 seconds after
 *      Discord starts, the plugin goes through your favourites, newest first (the picker's order), builds each preview
 *      link exactly as the picker will ask for it, and loads the ones whose link changed since it last did, one at a
 *      time with a short pause, so it never crowds your connection. Then one timer waits for the soonest of those links
 *      to run out (its expiry is written in the link), and only what Discord has renewed by then is loaded again; a
 *      full check every 6 hours is the safety net. Roughly 0.5 MB per favourite, about once a day.
 *   3. Categories, named by you, as chips right under Search Favorites in the GIF picker: All is Discord's own grid, a
 *      category shows just its GIFs in the same place (Search Favorites filters them too). Right-click any favourite GIF
 *      to tick its categories, right-click a chip to rename or delete it, + New makes one. Ctrl+Alt+G (or the chip at
 *      the end of the row) opens the same in a bigger view. Click a GIF to send it in the channel you are in, as the
 *      picker does. Categories are kept in this plugin's settings file.
 *   4. Removing favourites: "Remove from favourites" in a GIF's right-click menu (two clicks), and, only if you switch
 *      it on in the settings, a daily check that removes favourites whose link no longer works (a GIF goes only after
 *      two checks at least 12 hours apart both find it gone; a run where over half look gone changes nothing).
 * Nothing is sent anywhere except the GIFs you choose to send, the preview requests Discord's picker would make, and
 * (when switched on) the header-only checks of your favourites' own links.
 *
 * This is a client modification: Discord's terms do not allow those, so use it at your own discretion.
 */

const SIGNATURE = ['ex', 'is', 'hm'];
// Discord's own star (the one on GIFs): its outline, and filled once saved
const STAR_OUTLINE = 'M2.07 10.94a1.25 1.25 0 0 1 .73-2.25h6.12l1.9-5.83c.37-1.15 2-1.15 2.37 0l1.89 5.83h6.12c1.2 0 1.71 1.54.73 2.25l-4.95 3.6 1.9 5.82a1.25 1.25 0 0 1-1.93 1.4L12 18.16l-4.95 3.6c-.98.7-2.3-.25-1.92-1.4l1.89-5.82-4.95-3.6Zm11.55-.25h5.26l-4.25 3.09 1.62 5-4.25-3.1-4.25 3.1 1.62-5-4.25-3.1h5.26l1.62-5 1.62 5Z';
const STAR_FILLED = 'M10.81 2.86c.38-1.15 2-1.15 2.38 0l1.89 5.83h6.12c1.2 0 1.71 1.54.73 2.25l-4.95 3.6 1.9 5.82a1.25 1.25 0 0 1-1.93 1.4L12 18.16l-4.95 3.6c-.98.7-2.3-.25-1.92-1.4l1.89-5.82-4.95-3.6a1.25 1.25 0 0 1 .73-2.25h6.12l1.9-5.83Z';
const FIRST_RUN_MS = 30_000;
const PRUNE_EVERY_MS = 20 * 60 * 60_000; // the dead-favourites check, about once a day
const PRUNE_GAP_MS = 12 * 60 * 60_000; // a second "gone" at least this long after the first before removing
const PRUNE_PAUSE_MS = 250;
const SAFETY_MS = 6 * 60 * 60_000; // a full check now and then, whatever the timer says
const AFTER_EXPIRY_MS = 60_000; // Discord renews a link once it has run out: look a minute after
const NOT_YET_MS = 10 * 60_000; // ran out but not renewed yet: look again this much later
const PAUSE_MS = 300;
// background work (caching, the dead-favourite check) waits until Discord has been left alone this long, or is in the
// background, so it never competes with the chats you are reading for your connection
const IDLE_MS = 30_000;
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
const NAME = 'FastFavourites';
// what the picker's switch offers, and where each one's categories are kept
const KINDS = { gifs: 'GIFs', videos: 'Videos', pictures: 'Pictures' };
const CAT_KEY = { gifs: 'categories', videos: 'videoCategories', pictures: 'pictureCategories' };

/* ---------- links (pure, tested outside Discord) ---------- */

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
 * What a favourite's headers say: 'gone' only for a clear answer that it is not there any more (not found, gone, or
 * something that is not a picture or video), 'fine' for a picture or video, 'unknown' for anything else (no answer,
 * not allowed, rate limited, server errors), which never counts against it.
 */
function verdictFor(answer) {
  if (!answer || !answer.status) return 'unknown';
  const { status } = answer;
  const type = String(answer.type || '').toLowerCase();
  if ([400, 404, 410, 415, 451].includes(status)) return 'gone';
  if (status >= 200 && status < 300) {
    if (!type || /^(image|video)\//.test(type) || type.includes('octet-stream')) return 'fine';
    if (/^text\/html/.test(type)) return 'gone'; // a page (often "not found") where the GIF was
    return 'unknown';
  }
  return 'unknown';
}

/**
 * Which favourites to remove after a check. strikes: link -> when it first looked gone. A link gone again at least
 * PRUNE_GAP_MS after its first strike is removed; a link that looked fine (or is no longer a favourite) loses its
 * strike. If more than half of what was checked looks gone at once (10 or more), the run is not trusted.
 */
function decideRemovals(strikes, goneUrls, checkedUrls, now) {
  const gone = new Set(goneUrls);
  if (gone.size >= 10 && gone.size > checkedUrls.length / 2) return { suspicious: true, remove: [], strikes: { ...strikes } };
  const next = {};
  const remove = [];
  for (const url of checkedUrls) {
    if (!gone.has(url)) continue;
    const first = Number(strikes[url]) || 0;
    if (first && now - first >= PRUNE_GAP_MS) remove.push(url);
    else next[url] = first || now;
  }
  return { suspicious: false, remove, strikes: next };
}

/** The first solid background colour at or above an element (what our grid needs to cover Discord's). */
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

/** A GIF's width and height from the first bytes of the file ([0, 0] when it is not a GIF). */
function gifSize(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (b.length < 10 || String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') return [0, 0];
  return [b[6] | (b[7] << 8), b[8] | (b[9] << 8)];
}

/** The favourite to put back for a removed one: its own details where they were kept, a fresh link and size where not. */
function restoreEntry(record, fresh = '', size = [0, 0]) {
  const [w, h] = size;
  const src = record.src && checkable(record.src) ? record.src : fresh || record.src || record.url;
  return {
    url: record.url,
    src,
    width: record.width > 0 ? record.width : w > 0 ? w : 320,
    height: record.height > 0 ? record.height : h > 0 ? h : 320,
    format: record.format || (/\.(mp4|webm)(\?|$)/i.test(src) ? 2 : 1)
  };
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

/* ---------- the panel's look ---------- */

const CSS = `
.ff-prow{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 10px;flex:0 0 auto}
.ff-prow .ff-chip{flex:0 0 auto;padding:3px 10px;font-size:12px;white-space:nowrap}
.ff-chip:hover{background:var(--background-modifier-hover,#35373c);color:var(--interactive-hover,#fff)}
.ff-pgrid{position:absolute;z-index:5;overflow-y:auto;overflow-x:hidden;display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));grid-auto-rows:100px;gap:6px;padding:0 12px 12px;align-content:start;box-sizing:border-box}
.ff-pgrid[hidden]{display:none}
.ff-mtitle{padding:4px 8px 6px;font-size:11px;font-weight:700;text-transform:uppercase;opacity:.6}
.ff-shade{position:fixed;inset:0;z-index:1002;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}
.ff-panel{width:min(820px,94vw);height:min(640px,88vh);display:flex;flex-direction:column;background:var(--background-primary,#313338);color:var(--text-normal,#dbdee1);border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.5);overflow:hidden;font:14px/1.4 var(--font-primary,sans-serif)}
.ff-head{display:flex;gap:8px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--background-modifier-accent,#3f4147)}
.ff-head h2{margin:0;font-size:16px;font-weight:700;flex:0 0 auto;color:var(--header-primary,#f2f3f5)}
.ff-search{flex:1;min-width:0;padding:7px 10px;border-radius:6px;border:0;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit}
.ff-x{border:0;background:none;color:var(--interactive-normal,#b5bac1);font-size:20px;cursor:pointer;padding:0 6px}
.ff-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 14px;border-bottom:1px solid var(--background-modifier-accent,#3f4147)}
.ff-chip{padding:4px 10px;border-radius:14px;border:1px solid var(--background-modifier-accent,#4e5058);background:var(--background-tertiary,#1e1f22);color:var(--text-normal,#dbdee1);cursor:pointer;font:inherit;font-size:13px;font-weight:500}
.ff-chip.on{background:var(--brand-500,#5865f2);border-color:transparent;color:#fff}
.ff-chip input{width:120px;border:0;background:transparent;color:inherit;font:inherit;outline:none}
.ff-grid{flex:1;overflow-y:auto;padding:10px 14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));grid-auto-rows:120px;gap:8px;align-content:start}
.ff-tile{position:relative;border-radius:6px;overflow:hidden;background:var(--background-secondary,#2b2d31);cursor:pointer}
.ff-tile img,.ff-tile video{width:100%;height:100%;object-fit:contain;display:block}
.ff-tile:hover{outline:2px solid var(--brand-500,#5865f2)}
.ff-tags{position:absolute;left:4px;bottom:4px;right:4px;display:flex;flex-wrap:wrap;gap:3px;pointer-events:none}
.ff-tag{font-size:10px;padding:1px 5px;border-radius:8px;background:rgba(0,0,0,.65);color:#fff}
.ff-empty{grid-column:1/-1;opacity:.7;padding:30px 0;text-align:center}
.ff-foot{padding:8px 14px;font-size:12px;opacity:.75;border-top:1px solid var(--background-modifier-accent,#3f4147)}
.ff-menu{position:fixed;z-index:1003;min-width:190px;max-width:260px;max-height:60vh;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;padding:6px;border-radius:8px;background:var(--background-floating,#111214);color:var(--text-normal,#dbdee1);box-shadow:0 8px 24px rgba(0,0,0,.5);font:14px/1.4 var(--font-primary,sans-serif)}
.ff-menu label,.ff-menu button{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:4px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.ff-menu label:hover,.ff-menu button:hover{background:var(--background-modifier-hover,rgba(79,84,92,.4))}
.ff-menu input[type=text]{box-sizing:border-box;width:100%;margin-top:4px;padding:6px 8px;border-radius:4px;border:0;background:var(--background-tertiary,#1e1f22);color:inherit;font:inherit}
.ff-menu .ff-danger{color:var(--text-danger,#f23f43)}
.ff-prow .ff-kind,.ff-chips .ff-kind{font-weight:700}
.ff-sep{width:1px;align-self:stretch;margin:2px 4px;background:var(--background-modifier-accent,#4e5058)}
.ff-starwrap{position:absolute;top:6px;left:6px;z-index:4;opacity:0;transform:translateY(-4px);transition:opacity .1s ease,transform .2s ease;pointer-events:none}
*:hover>.ff-starwrap,.ff-starwrap:focus-within{opacity:1;transform:none;pointer-events:auto}
.ff-ownstar{display:flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;border-radius:6px;background:rgba(0,0,0,.55);color:#fff;cursor:pointer}
.ff-star svg{filter:drop-shadow(2px 2px 2px rgb(0 0 0 / .3))}
.ff-ownstar:hover{background:rgba(0,0,0,.75)}
.ff-ownstar.on{color:#faa61a}
.ff-play{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:14px;line-height:34px;text-align:center;pointer-events:none}
.ff-tname{display:flex;align-items:flex-end;justify-content:center;height:100%;padding:8px 8px 10px;box-sizing:border-box;text-align:center;font-size:12px;word-break:break-word;background:var(--background-tertiary,#1e1f22);color:var(--text-muted,#b5bac1)}
`;

/* ---------- the plugin ---------- */

module.exports = class FastFavourites {
  constructor(meta) {
    this.meta = meta || { name: NAME };
    this.changed = 0;
    this.cached = 0;
    this.lastRun = '';
    this.done = new Set(); // links loaded this session
  }

  /* settings */

  setting(key, fallback) {
    try {
      const v = BdApi.Data.load(this.meta.name, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  saveSetting(key, value) {
    try { BdApi.Data.save(this.meta.name, key, value); } catch { /* not kept */ }
  }

  /** Your categories for GIFs, videos or pictures (each has its own). */
  categories(kind = 'gifs') {
    const list = this.setting(CAT_KEY[kind] || 'categories', []);
    return Array.isArray(list) ? list.filter((c) => c && c.id && Array.isArray(c.items)) : [];
  }

  saveCategories(list, kind = 'gifs') {
    this.saveSetting(CAT_KEY[kind] || 'categories', list);
  }

  /* Discord's pieces */

  store() {
    const W = BdApi.Webpack;
    return (W.getStore && W.getStore('UserSettingsProtoStore')) || (W.getByKeys && W.getByKeys('frecencyWithoutFetchingLatest'));
  }

  /** Your favourites, newest first. */
  favourites() {
    try { return listFavourites(this.store()?.frecencyWithoutFetchingLatest?.favoriteGifs?.gifs); } catch { return []; }
  }

  /** A favourite's [width, height] (looked up again at most every 30 s for one not found). */
  sizeOf(src) {
    const file = attachmentPath(src);
    if (!file) return null;
    if (!this.sizes || (!this.sizes.has(file) && Date.now() - this.sizesAt > 30_000)) {
      this.sizes = new Map();
      this.sizesAt = Date.now();
      for (const f of this.favourites()) {
        if (!(f.width > 0 && f.height > 0)) continue;
        for (const link of [f.src, f.url]) {
          const p = attachmentPath(link);
          if (p && !this.sizes.has(p)) this.sizes.set(p, [f.width, f.height]);
        }
      }
    }
    return this.sizes.get(file) || null;
  }

  /** The tile size the picker uses, as last seen (so cached previews match what it will ask for). */
  tilePx() {
    const px = Number(this.setting('tileWidth', 320));
    return px >= 160 && px <= 640 ? px : 320;
  }

  /** The small link for a full-size favourite preview, or null to leave it as it is. */
  rewrite(value) {
    if (typeof value !== 'string' || !value.includes('media.discordapp.net') || !value.includes('animated=true')) return null;
    return smaller(value, this.tilePx(), this.sizeOf(value));
  }

  /**
   * The link is changed the moment Discord sets it on a picture, before the browser starts loading anything; changing it
   * afterwards (as before) meant the full-size download had already begun, and it then missed the cache and used the
   * connection twice. Both ways a page sets a picture's link are covered: setAttribute('src') and the src property.
   */
  intercept() {
    const self = this;
    const proto = Element.prototype;
    const setAttr = proto.setAttribute;
    this.restore = [];
    proto.setAttribute = function setAttribute(name, value) {
      if (this instanceof HTMLImageElement && String(name).toLowerCase() === 'src') {
        const next = self.rewrite(value);
        if (next) {
          self.changed += 1;
          self.mark(this);
          return setAttr.call(this, name, next);
        }
      }
      return setAttr.call(this, name, value);
    };
    this.restore.push(() => { proto.setAttribute = setAttr; });
    const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (desc && desc.set && desc.configurable) {
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...desc,
        set(value) {
          const next = self.rewrite(value);
          if (next) {
            self.changed += 1;
            self.mark(this);
          }
          desc.set.call(this, next || value);
        }
      });
      this.restore.push(() => Object.defineProperty(HTMLImageElement.prototype, 'src', desc));
    }
  }

  /**
   * A picture whose link was made smaller: a preview in the GIF picker (the picker asks for favourites at full size; a GIF
   * in a chat is asked for at a set size, so it is never one of these). Only these teach the plugin the picker's tile size.
   */
  mark(img) {
    try { (this.previews ||= new WeakSet()).add(img); } catch { /* not kept */ }
  }

  /* start and stop */

  start() {
    this.stopped = false;
    // when you last used Discord (typed, clicked, scrolled, moved the mouse): background work waits for a quiet spell
    this.activeAt = Date.now();
    this.onActive = () => { this.activeAt = Date.now(); };
    for (const type of ['keydown', 'pointerdown', 'wheel', 'mousemove']) window.addEventListener(type, this.onActive, { capture: true, passive: true });
    try { BdApi.DOM.addStyle(NAME, CSS); } catch { /* old BetterDiscord: the panel looks plainer */ }
    this.intercept();
    this.measureSpeed();
    // once: strikes against Discord uploads from before 1.2 came from links that could not answer truthfully
    if (!this.setting('pruneFixed', false)) {
      const strikes = this.setting('pruneStrikes', {});
      for (const url of Object.keys(strikes)) if (attachmentPath(url)) delete strikes[url];
      this.saveSetting('pruneStrikes', strikes);
      this.saveSetting('pruneFixed', true);
    }
    this.pruneReport = this.setting('pruneReport', '');
    this.observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'attributes') this.consider(r.target);
        else for (const node of r.addedNodes) {
          this.scan(node);
          this.decorate(node);
        }
      }
    });
    this.observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    this.scan(document.body);
    this.decorate(document.body);
    this.onKey = (e) => {
      if (e.ctrlKey && e.altKey && !e.shiftKey && (e.code === 'KeyG' || e.key.toLowerCase() === 'g')) {
        e.preventDefault();
        e.stopPropagation();
        if (this.panel) this.closePanel();
        else this.openPanel();
      } else if (e.key === 'Escape' && (this.menu || this.panel)) {
        e.stopPropagation();
        if (this.menu) this.closeMenu();
        else this.closePanel();
      }
    };
    window.addEventListener('keydown', this.onKey, true);
    this.first = setTimeout(() => this.cacheAll(), FIRST_RUN_MS);
    this.timer = setInterval(() => this.cacheAll(), SAFETY_MS);
    this.pruneFirst = setTimeout(() => this.pruneDead(), FIRST_RUN_MS * 4);
    this.pruneTimer = setInterval(() => this.pruneDead(), 60 * 60_000); // runs only when a day has passed
    this.watch = setInterval(() => this.placePicker(), 400);
    this.onMenu = (e) => this.onContextMenu(e);
    document.addEventListener('contextmenu', this.onMenu, true);
  }

  stop() {
    this.stopped = true;
    for (const type of ['keydown', 'pointerdown', 'wheel', 'mousemove']) window.removeEventListener(type, this.onActive, { capture: true, passive: true });
    for (const undo of (this.restore || []).reverse()) undo();
    this.restore = [];
    this.observer?.disconnect();
    this.observer = null;
    this.speedObserver?.disconnect();
    this.speedObserver = null;
    window.removeEventListener('keydown', this.onKey, true);
    clearTimeout(this.first);
    clearInterval(this.timer);
    clearTimeout(this.pruneFirst);
    clearInterval(this.pruneTimer);
    clearTimeout(this.expiryTimer);
    clearInterval(this.watch);
    document.removeEventListener('contextmenu', this.onMenu, true);
    this.removeStars();
    this.closePanel();
    this.leavePicker();
    try { BdApi.DOM.removeStyle(NAME); } catch { /* nothing to remove */ }
  }

  /* 1. smaller previews in the picker */

  scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'IMG') this.consider(node);
    for (const img of node.querySelectorAll?.('img') || []) this.consider(img);
  }

  /** A picture now on screen: a favourite preview tells where the picker is and how wide its tiles are. */
  consider(img) {
    if (img.tagName !== 'IMG' || img.closest?.('.ff-panel')) return;
    const src = img.getAttribute('src');
    if (!src || !src.includes('media.discordapp.net') || !this.sizeOf(src)) return;
    this.pickerImg = img; // the picker is open: the Categories button goes next to it
    // anything set before the plugin started is changed here instead (rewrite leaves small links alone)
    const next = this.rewrite(src);
    if (next) {
      img.removeAttribute('srcset');
      img.setAttribute('src', next);
    }
    // the tile width, learned once the picture is laid out: what every preview, and the background cache, asks for. Only
    // from the picker's own previews: a favourite someone posts in a chat is shown wider, and learning from it changed the
    // size back and forth, so every cached preview stopped matching and was downloaded again
    if (next) this.mark(img);
    if (!this.previews?.has(img)) return;
    const width = img.clientWidth || 0;
    if (width > 40) {
      const px = sizeFor(width, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
      if (px !== this.tilePx()) this.saveSetting('tileWidth', px);
    }
  }

  /* 2. every favourite cached in the background */

  cacheOn() {
    return this.setting('cacheAll', true) !== false;
  }

  /** How many favourites to cache: the number set in the settings, and no more than the speed profile takes. */
  cacheLimit() {
    const n = Number(this.setting('cacheLimit', 0));
    const set = Number.isFinite(n) && n > 0 ? Math.round(n) : Infinity;
    return Math.min(set, SPEEDS[this.speed()].limit);
  }

  /** The preview links to load now: newest first, Discord uploads only, not expired, changed since they were last loaded. */
  toCache(favs, loaded, px = this.tilePx()) {
    const out = [];
    for (const f of favs.slice(0, this.cacheLimit())) {
      const link = previewLink(f.src, px, f.width > 0 && f.height > 0 ? [f.width, f.height] : null);
      if (!link || expired(link) || this.done.has(link) || loaded[attachmentPath(link)] === link) continue;
      out.push(link);
    }
    return out;
  }

  async cacheAll() {
    if (!this.cacheOn() || this.stopped || this.busy) return;
    this.busy = true;
    try {
      const favs = this.favourites();
      const loaded = this.setting('loaded', {}); // file path -> the preview link last loaded for it
      const links = this.toCache(favs, loaded);
      this.progress = { total: links.length, done: 0 };
      for (const link of links) {
        if (!(await this.whenIdle()) || !this.cacheOn()) break;
        if (await this.load(link)) loaded[attachmentPath(link)] = link;
        this.done.add(link);
        this.progress.done += 1;
        // written now and then, not after every few: it is one file with a line per favourite
        if (this.progress.done % 200 === 0) this.saveSetting('loaded', loaded);
        await new Promise((r) => setTimeout(r, SPEEDS[this.speed()].pauseMs));
      }
      // only favourites still there are remembered
      const keep = new Set(favs.map((f) => attachmentPath(f.src)).filter(Boolean));
      for (const p of Object.keys(loaded)) if (!keep.has(p)) delete loaded[p];
      this.saveSetting('loaded', loaded);
      try { await this.cacheMedia(); } catch { /* tried again next run */ }
      this.lastRun = `${new Date().toLocaleTimeString()}: ${links.length ? `${this.progress.done} of ${links.length} favourite previews brought up to date` : 'everything was already cached'}.`;
    } finally {
      this.busy = false;
      this.progress = null;
    }
    this.scheduleNext();
  }

  /** The speed measured on the plugin's own downloads (Mbit/s), or Chromium's own estimate, or 0 when there is neither yet. */
  speedMbps() {
    const kept = Number(this.setting('speedMbps', 0));
    if (kept > 0) return kept;
    const guess = Number(globalThis.navigator?.connection?.downlink || 0); // capped at 10 by the browser: a first guess only
    return guess > 0 ? guess : 0;
  }

  /** The profile in use: the one picked in the settings, or the one the measured speed gets. */
  speed() {
    const picked = this.setting('speedProfile', 'auto');
    return SPEEDS[picked] ? picked : speedFor(this.speedMbps());
  }

  /** Watches the plugin's own preview downloads (they are the only ones it asked for) to measure the connection. */
  measureSpeed() {
    this.pending = new Set();
    if (typeof PerformanceObserver !== 'function') return;
    this.speedObserver = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (!this.pending.has(e.name)) continue;
        this.pending.delete(e.name);
        // a real download of some size (one from the cache, or a tiny one, says nothing about the connection)
        const bytes = e.transferSize || 0;
        const secs = (e.responseEnd - e.responseStart) / 1000;
        if (bytes < 100_000 || !(secs > 0.05)) continue;
        const mbps = (bytes * 8) / secs / 1e6;
        this.saveSetting('speedMbps', Math.round(blend(Number(this.setting('speedMbps', 0)), mbps) * 10) / 10);
      }
    });
    try { this.speedObserver.observe({ type: 'resource' }); } catch { this.speedObserver = null; }
  }

  /** Discord is not being used: in the background, or left alone for IDLE_MS. */
  idle() {
    return document.hidden || Date.now() - (this.activeAt || 0) >= IDLE_MS;
  }

  /** Resolves once Discord is not being used (checked every 2 s), or false if the plugin was stopped meanwhile. */
  async whenIdle() {
    // on a fast connection there is no need to wait: the background work cannot crowd anything out
    if (!SPEEDS[this.speed()].idle) return !this.stopped;
    while (!this.stopped && !this.idle()) {
      this.waiting = true;
      await new Promise((r) => setTimeout(r, 2000));
    }
    this.waiting = false;
    return !this.stopped;
  }

  /** One timer, for when the soonest cached link runs out; then only what changed is loaded again. */
  scheduleNext() {
    clearTimeout(this.expiryTimer);
    if (this.stopped || !this.cacheOn()) return;
    const links = Object.values(this.setting('loaded', {}));
    const wait = nextCheckIn(links);
    if (wait === null) return;
    this.nextAt = Date.now() + wait;
    this.expiryTimer = setTimeout(() => this.cacheAll(), wait);
  }

  /** One preview, loaded as a picture just like the picker loads it, so it lands in the same cache. */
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

  /* 3. categories */

  /**
   * Discord's Favorites view in the GIF picker: its "Search Favorites" box, the row it sits in, and the grid below it.
   * Found by the box (its placeholder names the favourites) and what sits beside it, not by Discord's class names,
   * which change. null when the picker is not showing your favourites.
   */
  findPicker() {
    const input = [...document.querySelectorAll('input[placeholder]')].find((i) => /favou?rite/i.test(i.placeholder) && i.offsetParent !== null && !i.closest('.ff-panel'));
    if (!input) return null;
    let box = input.parentElement;
    for (let i = 0; box && i < 10; i += 1, box = box.parentElement) {
      const header = [...box.children].find((c) => c.contains(input));
      const grid = [...box.children]
        .filter((c) => c !== header && !c.classList.contains('ff-prow') && !c.classList.contains('ff-pgrid') && (c.querySelector('img, video') || c.scrollHeight > 100))
        .sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
      if (header && grid) return { input, box, header, grid };
    }
    return null;
  }

  /**
   * Keeps the category chips under "Search Favorites", and the chosen category's GIFs over Discord's grid. Discord's
   * grid is never hidden or resized (it only draws the GIFs that fit its space, so hiding it empties it): ours is laid
   * on top of it, the same place and size, and Discord's is made invisible underneath.
   */
  placePicker() {
    const p = this.picker;
    if (this.panel) {
      if (p) this.leavePicker();
      return;
    }
    // the same picker still showing: only keep our grid lined up with Discord's
    if (p && p.row.isConnected && p.input.isConnected && p.input.offsetParent !== null) {
      if (p.kind !== 'gifs' || p.view !== 'all') this.fitOverlay(p);
      return;
    }
    const at = this.findPicker();
    if (!at) {
      if (p) this.leavePicker();
      return;
    }
    // Discord redrew the picker under us: put the chips back, on the same category
    const back = this.pickerLeft && Date.now() - this.pickerLeft.at < 2000;
    const view = p ? p.view : back ? this.pickerLeft.view : 'all';
    const kind = p ? p.kind : back ? this.pickerLeft.kind : 'gifs';
    if (p) this.leavePicker();
    const row = document.createElement('div');
    row.className = 'ff-prow';
    const grid = document.createElement('div');
    grid.className = 'ff-pgrid';
    at.header.after(row);
    const picker = { input: at.input, box: at.box, header: at.header, theirs: at.grid, row, grid, view, kind: kind || 'gifs', query: at.input.value || '' };
    picker.tiles = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) this.fill(e.target, picker.tiles);
    }, { root: grid, rootMargin: '200px' });
    picker.onSearch = () => {
      picker.query = picker.input.value;
      if (picker.kind !== 'gifs' || picker.view !== 'all') this.drawGrid(picker);
    };
    at.input.addEventListener('input', picker.onSearch);
    this.picker = picker;
    this.drawPicker();
  }

  /** Back to Discord's own view: our chips and grid go, its grid shows again. */
  leavePicker() {
    const p = this.picker;
    if (!p) return;
    this.pickerLeft = { at: Date.now(), view: p.view, kind: p.kind };
    p.tiles?.disconnect();
    p.row.remove();
    p.grid.remove();
    this.uncover(p);
    p.input.removeEventListener('input', p.onSearch);
    this.picker = null;
  }

  /** Discord's grid visible again, and its box as it was. */
  uncover(p) {
    if (p.covered) {
      p.covered.style.visibility = p.coveredVisibility || '';
      p.covered = null;
    }
    if (p.boxPosition !== undefined) {
      p.box.style.position = p.boxPosition;
      delete p.boxPosition;
    }
  }

  /** Our grid exactly over Discord's (which keeps its own size, so it keeps its GIFs). */
  fitOverlay(p) {
    if (!p.theirs?.isConnected) {
      const again = this.findPicker();
      if (!again || again.box !== p.box) return;
      this.uncover(p);
      p.theirs = again.grid;
    }
    if (!p.covered) {
      p.covered = p.theirs;
      p.coveredVisibility = p.theirs.style.visibility;
      p.theirs.style.visibility = 'hidden';
    }
    if (p.boxPosition === undefined && getComputedStyle(p.box).position === 'static') {
      p.boxPosition = p.box.style.position;
      p.box.style.position = 'relative';
    }
    if (p.grid.parentElement !== p.box) p.box.append(p.grid);
    const b = p.box.getBoundingClientRect();
    const r = p.theirs.getBoundingClientRect();
    if (!p.bg) p.bg = backgroundOf(p.theirs);
    Object.assign(p.grid.style, {
      top: `${Math.round(r.top - b.top + p.box.scrollTop - p.box.clientTop)}px`,
      left: `${Math.round(r.left - b.left - p.box.clientLeft)}px`,
      width: `${Math.round(r.width)}px`,
      height: `${Math.round(Math.max(120, r.height))}px`,
      background: p.bg
    });
  }

  /** The picker's chips, and either Discord's grid (All) or ours on top of it (a category). */
  drawPicker() {
    const p = this.picker;
    if (!p) return;
    this.drawChips(p, () => this.drawPicker());
    // All GIFs is Discord's own grid; everything else (a GIF category, your videos, your pictures) is ours on top of it
    if (p.kind === 'gifs' && p.view === 'all') {
      p.tiles?.disconnect();
      p.grid.replaceChildren();
      p.grid.remove();
      this.uncover(p);
      return;
    }
    this.fitOverlay(p);
    this.drawGrid(p);
  }

  /** The bigger view (Ctrl+Alt+G): the same chips and GIFs, with room to sort a lot at once. */
  openPanel() {
    if (this.panel) return;
    if (this.picker) this.leavePicker();
    const shade = document.createElement('div');
    shade.className = 'ff-shade';
    shade.addEventListener('mousedown', (e) => { if (e.target === shade) this.closePanel(); });
    const panel = document.createElement('div');
    panel.className = 'ff-panel';
    panel.innerHTML = '<div class="ff-head"><h2>Favourites</h2><input class="ff-search" placeholder="Search by name"><button class="ff-x" title="Close (Esc)">×</button></div><div class="ff-chips"></div><div class="ff-grid"></div><div class="ff-foot"></div>';
    shade.append(panel);
    document.body.append(shade);
    const view = { row: panel.querySelector('.ff-chips'), grid: panel.querySelector('.ff-grid'), foot: panel.querySelector('.ff-foot'), view: this.lastView || 'all', kind: this.lastKind || 'gifs', query: '' };
    view.tiles = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) this.fill(e.target, view.tiles);
    }, { root: view.grid, rootMargin: '300px' });
    this.panel = shade;
    this.panelView = view;
    const search = panel.querySelector('.ff-search');
    search.addEventListener('input', () => { view.query = search.value; this.drawGrid(view); });
    panel.querySelector('.ff-x').addEventListener('click', () => this.closePanel());
    this.drawPanel();
    search.focus();
  }

  drawPanel() {
    const v = this.panelView;
    if (!v) return;
    this.drawChips(v, () => this.drawPanel());
    this.drawGrid(v);
    this.lastView = v.view;
    this.lastKind = v.kind;
  }

  closePanel() {
    this.closeMenu();
    this.panelView?.tiles?.disconnect();
    this.panelView = null;
    this.panel?.remove();
    this.panel = null;
  }

  /** After any change to categories: both places drawn again (counts, labels, what is shown). */
  redrawAll() {
    if (this.panelView) this.drawPanel();
    if (this.picker) this.drawPicker();
  }

  /** The chips: All, each category (right-click to rename or delete), In no category, and + New. */
  drawChips(v, redraw) {
    const kind = v.kind || 'gifs';
    const cats = this.categories(kind);
    const favs = this.items(kind);
    if (v.view !== 'all' && v.view !== 'none' && !cats.some((c) => c.id === v.view)) v.view = 'all';
    const chip = (label, view, onRight) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `ff-chip${v.view === view ? ' on' : ''}`;
      b.textContent = label;
      b.addEventListener('click', () => { v.view = view; redraw(); });
      if (onRight) b.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); onRight(e, b); });
      return b;
    };
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'ff-chip';
    add.textContent = '+ New';
    add.title = 'Make a category';
    add.addEventListener('click', () => this.nameInput(add, '', (name) => {
      const list = this.categories(kind);
      const id = `c${Date.now().toString(36)}`;
      list.push({ id, name, items: [] });
      this.saveCategories(list, kind);
      v.view = id;
      this.redrawAll();
    }, redraw));
    const extra = [];
    if (v.input) {
      const big = document.createElement('button');
      big.type = 'button';
      big.className = 'ff-chip';
      big.textContent = '⤢';
      big.title = 'Bigger view (Ctrl+Alt+G)';
      big.addEventListener('click', () => this.openPanel());
      extra.push(big);
    }
    // GIFs | Videos | Pictures: each its own favourites and its own categories
    const kinds = Object.entries(KINDS).map(([k, text]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `ff-chip ff-kind${kind === k ? ' on' : ''}`;
      b.textContent = text;
      b.addEventListener('click', () => {
        if (v.kind === k) return;
        v.kind = k;
        v.view = 'all';
        redraw();
      });
      return b;
    });
    const sep = document.createElement('span');
    sep.className = 'ff-sep';
    v.row.replaceChildren(
      ...kinds,
      sep,
      chip(`All (${favs.length})`, 'all'),
      ...cats.map((c) => chip(`${c.name} (${filterFavourites(favs, cats, c.id).length})`, c.id, (e, el) => this.categoryMenu(e, c, el, kind))),
      chip(`In no category (${filterFavourites(favs, cats, 'none').length})`, 'none'),
      add,
      ...extra
    );
  }

  /** Turns a chip into a text box for a name; Enter (or clicking away) keeps it, Esc cancels. */
  nameInput(chipEl, value, done, cancel) {
    const input = document.createElement('input');
    input.value = value;
    input.placeholder = 'Category name';
    chipEl.replaceChildren(input);
    input.focus({ preventScroll: true });
    input.select();
    let finished = false;
    const finish = (keep) => {
      if (finished) return;
      finished = true;
      const name = cleanName(input.value);
      if (keep && name) done(name);
      else cancel();
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') finish(true);
      if (e.key === 'Escape') finish(false);
    });
    input.addEventListener('blur', () => finish(true));
    input.addEventListener('click', (e) => e.stopPropagation());
  }

  /** Right-click on a category: rename it, or delete it (the GIFs stay in your favourites). */
  categoryMenu(e, cat, chipEl, kind = 'gifs') {
    const menu = this.openMenu(e);
    const rename = document.createElement('button');
    rename.textContent = 'Rename';
    rename.addEventListener('click', () => {
      this.closeMenu();
      this.nameInput(chipEl, cat.name, (name) => {
        this.saveCategories(this.categories(kind).map((c) => (c.id === cat.id ? { ...c, name } : c)), kind);
        this.redrawAll();
      }, () => this.redrawAll());
    });
    const del = document.createElement('button');
    del.className = 'ff-danger';
    del.textContent = `Delete "${cat.name}"`;
    let armed = false;
    del.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        del.textContent = 'Click again to delete (your favourites stay)';
        return;
      }
      this.saveCategories(this.categories(kind).filter((c) => c.id !== cat.id), kind);
      this.closeMenu();
      this.redrawAll();
    });
    menu.append(rename, del);
  }

  /** The GIFs for a view: lazily filled tiles, with their category labels. */
  drawGrid(v) {
    const kind = v.kind || 'gifs';
    const cats = this.categories(kind);
    const favs = this.items(kind);
    const list = filterFavourites(favs, cats, v.view, v.query);
    const same = v.drawn === `${kind}|${v.view}|${v.query}`;
    const top = same ? v.grid.scrollTop : 0;
    v.drawn = `${kind}|${v.view}|${v.query}`;
    v.tiles?.disconnect();
    v.grid.replaceChildren();
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'ff-empty';
      empty.textContent = !favs.length && kind !== 'gifs' ? `No saved ${KINDS[kind].toLowerCase()} yet. Point at a ${kind === 'videos' ? 'video' : 'picture'} in any chat and click the ☆ in its corner.` : !favs.length ? 'Your favourites have not loaded yet: open the GIF picker once.' : v.query ? 'Nothing by that name here.' : v.view === 'all' || v.view === 'none' ? 'Nothing here.' : 'This category is empty. Right-click any favourite GIF to put it in.';
      v.grid.append(empty);
    }
    const byKey = new Map();
    for (const c of cats) for (const k of c.items) byKey.set(k, [...(byKey.get(k) || []), c.name]);
    for (const f of list) {
      const tile = document.createElement('div');
      tile.className = 'ff-tile';
      tile.title = nameOf(f);
      tile.fav = f;
      const tags = byKey.get(keyOf(f));
      if (tags) {
        const t = document.createElement('div');
        t.className = 'ff-tags';
        for (const name of tags) { const s = document.createElement('span'); s.className = 'ff-tag'; s.textContent = name; t.append(s); }
        tile.append(t);
      }
      if (f.kind === 'videos') {
        const play = document.createElement('span');
        play.className = 'ff-play';
        play.textContent = '▶';
        tile.append(play);
      }
      tile.addEventListener('click', () => (f.kind ? this.sendMedia(f) : this.send(f)));
      tile.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this.tileMenu(e, f); });
      v.grid.append(tile);
      v.tiles?.observe(tile);
    }
    v.grid.scrollTop = top;
    if (v.foot) v.foot.textContent = `${list.length} shown. Click ${kind === 'gifs' ? 'a GIF' : kind === 'videos' ? 'a video' : 'a picture'} to send it here; right-click to put it in a category. ${this.progress ? `Caching in the background: ${this.progress.done} of ${this.progress.total}.` : ''}`;
  }

  /** A tile's picture, only once it is near the visible part of the grid. */
  fill(tile, observer) {
    if (tile.filled) return;
    tile.filled = true;
    observer?.unobserve(tile);
    const f = tile.fav;
    if (f.kind) {
      // a saved video or picture: its still from Discord's media server, or its name when there is none to show
      const still = this.mediaThumb(f);
      if (!still) {
        const name = document.createElement('div');
        name.className = 'ff-tname';
        name.textContent = nameOf(f);
        tile.prepend(name);
        return;
      }
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = nameOf(f);
      img.src = still;
      tile.prepend(img);
      return;
    }
    const link = previewLink(f.src, this.tilePx(), f.width > 0 && f.height > 0 ? [f.width, f.height] : null) || f.src;
    const media = f.video && !attachmentPath(f.src) ? Object.assign(document.createElement('video'), { muted: true, loop: true, autoplay: true, playsInline: true }) : document.createElement('img');
    media.src = link;
    if (media.tagName === 'IMG') { media.loading = 'lazy'; media.alt = nameOf(f); }
    tile.prepend(media);
  }

  /** The favourite a picture in Discord's own grid shows, matched by its file (or its link), or null. */
  favouriteFor(src) {
    if (!src) return null;
    const file = attachmentPath(src);
    const clean = String(src).split('?')[0];
    return this.favourites().find((f) => (file && (attachmentPath(f.src) === file || attachmentPath(f.url) === file)) || f.src.split('?')[0] === clean || f.url.split('?')[0] === clean) || null;
  }

  /** Right-click on a GIF in Discord's own Favorites grid: the same category menu. */
  onContextMenu(e) {
    const media = e.target?.closest?.('img, video');
    if (!media || !this.picker || !this.picker.box.contains(media) || media.closest('.ff-pgrid, .ff-prow')) return;
    const fav = this.favouriteFor(media.currentSrc || media.getAttribute('src') || media.querySelector?.('source')?.src);
    if (!fav) return;
    e.preventDefault();
    e.stopPropagation();
    this.tileMenu(e, fav);
  }

  /**
   * Where every scrolled list around `el` is (Discord's Favorites grid, or ours), and a function that puts them back.
   * Opening the menu, focusing its box and drawing the chips again must never move the list you were scrolling through.
   */
  holdScroll(el) {
    const held = [];
    for (let n = el?.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      if (n.scrollHeight > n.clientHeight + 1) held.push([n, n.scrollTop]);
    }
    const put = () => {
      for (const [n, top] of held) if (n.isConnected && Math.abs(n.scrollTop - top) > 1) n.scrollTop = top;
    };
    // the page settles over a few frames (the chips are drawn again, Discord answers the focus change): put back each time
    return () => {
      put();
      requestAnimationFrame(put);
      for (const ms of [50, 150, 400]) setTimeout(put, ms);
    };
  }

  /** Right-click on a GIF: tick a category to put it in (or take it out), or make a new one with it in. Closes after either. */
  tileMenu(e, fav) {
    const kind = fav.kind || 'gifs';
    const keep = this.holdScroll(e.target);
    const menu = this.openMenu(e);
    const key = keyOf(fav);
    const cats = this.categories(kind);
    const title = document.createElement('div');
    title.className = 'ff-mtitle';
    title.textContent = 'Categories';
    menu.append(title);
    for (const c of cats) {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = c.items.includes(key);
      box.addEventListener('change', () => {
        this.saveCategories(toggle(this.categories(kind), c.id, key), kind);
        this.closeMenu();
        this.redrawAll();
        keep();
      });
      label.append(box, document.createTextNode(c.name));
      menu.append(label);
    }
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = cats.length ? `New category with this ${kind === 'gifs' ? 'GIF' : kind === 'videos' ? 'video' : 'picture'}` : 'Name your first category';
    input.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key !== 'Enter') return;
      const name = cleanName(input.value);
      if (!name) return;
      const list = this.categories(kind);
      list.push({ id: `c${Date.now().toString(36)}`, name, items: [key] });
      this.saveCategories(list, kind);
      this.closeMenu();
      this.redrawAll();
      keep();
    });
    menu.append(input);
    // dead links and the like: out of Discord's favourites altogether (two clicks, it cannot be undone here)
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'ff-danger';
    remove.textContent = 'Remove from favourites';
    let armed = false;
    remove.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        remove.textContent = 'Click again to remove it';
        return;
      }
      this.closeMenu();
      if (fav.kind) {
        this.toggleMedia(fav.kind, fav); // saved already, so this takes it out
        this.redrawAll();
        return;
      }
      if (!this.dropFavourite(fav)) {
        try { BdApi.UI.showToast('Could not remove it: unfavourite it with the star instead.', { type: 'error' }); } catch { /* no toast */ }
      }
    });
    menu.append(remove);
    // the text box is ready to type in, without the page scrolling to show it
    setTimeout(() => {
      input.focus({ preventScroll: true });
      keep();
    }, 0);
    // clicking a tick box or the button moves the focus too: no scrolling for that either
    menu.addEventListener('mousedown', (ev) => {
      if (ev.target.closest('label, button')) {
        ev.preventDefault();
        keep();
      }
    });
  }

  /**
   * Takes a GIF out of your Discord favourites, as its star does. Discord's own action when it can be found, otherwise
   * its settings updater (the favourites live in its synced settings, keyed by the GIF's link). false if neither is there.
   */
  removeFavourite(fav) {
    const W = BdApi.Webpack;
    try {
      const actions = W.getByKeys?.('removeFavoriteGIF');
      if (typeof actions?.removeFavoriteGIF === 'function') {
        actions.removeFavoriteGIF(fav.url);
        return true;
      }
    } catch { /* the other way below */ }
    try {
      const settings = W.getModule?.((m) => typeof m?.updateAsync === 'function' && /FrecencyUserSettings/.test(m?.ProtoClass?.typeName || ''), { searchExports: true });
      if (settings) {
        settings.updateAsync('favoriteGifs', (state) => { if (state?.gifs) delete state.gifs[fav.url]; }, 0);
        return true;
      }
    } catch { /* not found */ }
    return false;
  }

  openMenu(e) {
    this.closeMenu();
    const menu = document.createElement('div');
    menu.className = 'ff-menu';
    // inside the GIF picker when opened from it: a click on a menu outside the picker counts, for Discord, as a click
    // away from the picker, and closes it
    const host = this.picker && this.picker.box.isConnected && this.picker.box.contains(e.target) ? this.picker.box : document.body;
    const bounds = () => (host === document.body ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : host.getBoundingClientRect());
    if (host !== document.body) menu.style.maxHeight = `${Math.max(120, bounds().bottom - bounds().top - 16)}px`;
    menu.style.left = `${e.clientX}px`;
    menu.style.top = `${e.clientY}px`;
    host.append(menu);
    // once the caller has filled it: kept within the picker (or the window), corrected if a parent shifts fixed positions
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
    });
    this.menu = menu;
    this.offMenu = (ev) => { if (!menu.contains(ev.target)) this.closeMenu(); };
    setTimeout(() => document.addEventListener('mousedown', this.offMenu, true), 0);
    return menu;
  }

  closeMenu() {
    if (this.offMenu) document.removeEventListener('mousedown', this.offMenu, true);
    this.offMenu = null;
    this.menu?.remove();
    this.menu = null;
  }

  /* 4. dead favourites removed (optional, off unless turned on) */

  pruneOn() {
    return this.setting('pruneDead', false) === true;
  }

  /**
   * Once a day: asks for each favourite's headers only (no download). A clear "gone" (verdictFor) is a strike; a GIF is
   * removed from your favourites at its second strike, at least 12 hours after the first. Anything unclear (no
   * connection, rate limits, server errors) changes nothing, and a run where too many look gone at once is ignored.
   * Discord uploads whose link has run out are skipped: their link cannot tell.
   */
  async pruneDead(force = false) {
    if (!this.pruneOn() || this.stopped || this.pruning) return;
    if (!force && Date.now() - Number(this.setting('pruneCheckedAt', 0)) < PRUNE_EVERY_MS) return;
    this.pruning = { done: 0, total: 0 };
    try {
      const keep = new Set(this.setting('pruneKeep', []));
      const all = this.favourites();
      const favs = all.filter((f) => checkable(f.src) && !keep.has(f.url));
      this.pruning.total = favs.length;
      const gone = [];
      let fine = 0;
      let unclear = 0;
      for (const f of favs) {
        if (!(await this.whenIdle()) || !this.pruneOn()) return;
        const verdict = verdictFor(await this.headers(f.src));
        if (verdict === 'gone') gone.push(f);
        else if (verdict === 'fine') fine += 1;
        else unclear += 1;
        this.pruning.done += 1;
        await new Promise((r) => setTimeout(r, PRUNE_PAUSE_MS));
      }
      const now = Date.now();
      const strikes = this.setting('pruneStrikes', {}); // favourite link -> when it first looked gone
      const result = decideRemovals(strikes, gone.map((f) => f.url), favs.map((f) => f.url), now);
      if (result.suspicious) {
        this.pruneReport = `${new Date().toLocaleString()}: ${gone.length} of ${gone.length + fine} looked gone at once, which is more likely a problem on the way than dead GIFs, so nothing was changed.`;
        this.saveSetting('pruneCheckedAt', now);
        return;
      }
      let removed = 0;
      for (const url of result.remove) {
        const fav = favs.find((f) => f.url === url);
        if (fav && this.dropFavourite(fav)) {
          removed += 1;
          delete result.strikes[url];
          const log = this.setting('pruneRemoved', []);
          // everything needed to put it back exactly as it was
          log.unshift({ url, src: fav.src, width: fav.width, height: fav.height, format: fav.video ? 2 : 1, at: now });
          this.saveSetting('pruneRemoved', log.slice(0, 200));
        }
        await new Promise((r) => setTimeout(r, 1000));
      }
      this.saveSetting('pruneStrikes', result.strikes);
      this.saveSetting('pruneCheckedAt', now);
      const waiting = Object.keys(result.strikes).length;
      this.pruneReport = `${new Date().toLocaleString()}: ${favs.length} checked (${fine} fine, ${gone.length} gone, ${unclear} could not tell), ${removed} removed${waiting ? `, ${waiting} looked gone for the first time (removed if still gone in 12 hours or more)` : ''}. ${all.length - favs.length} skipped: uploads whose link Discord has not renewed yet cannot be checked.`;
      this.saveSetting('pruneReport', this.pruneReport);
      if (removed) {
        try { BdApi.UI.showToast(`FastFavourites removed ${removed} favourite GIF${removed === 1 ? '' : 's'} that no longer load.`, { type: 'info' }); } catch { /* no toast */ }
      }
    } finally {
      this.pruning = null;
    }
  }

  /** A link's status and type, from its headers only; null when there was no answer. */
  async headers(link) {
    const ask = async (method, extra) => {
      const res = await BdApi.Net.fetch(link, { method, headers: { 'User-Agent': 'Mozilla/5.0', ...extra }, timeout: 15_000 });
      const type = res.headers?.get ? res.headers.get('content-type') : '';
      try { res.body?.cancel?.(); } catch { /* nothing to cancel */ }
      return { status: res.status, type: type || '' };
    };
    try {
      const head = await ask('HEAD', {});
      // some servers do not answer HEAD properly: then the first byte only
      if ([404, 405, 501].includes(head.status) || head.status >= 500) return await ask('GET', { Range: 'bytes=0-0' });
      return head;
    } catch {
      return null;
    }
  }

  /**
   * Fresh, signed links for Discord uploads, as Discord's own picker gets them (its link-renewal request): Map of the old
   * link to the new one. Empty when Discord's request helper cannot be found; the old link is used then.
   */
  async freshLinks(urls) {
    return this.renewLinks(urls);
  }

  /** A GIF's size from its first bytes, without downloading the rest ([0, 0] when it cannot be told). */
  async sizeFromLink(link) {
    try {
      const res = await BdApi.Net.fetch(link, { headers: { Range: 'bytes=0-15', 'User-Agent': 'Mozilla/5.0' }, timeout: 15_000 });
      return gifSize(new Uint8Array(await res.arrayBuffer()));
    } catch {
      return [0, 0];
    }
  }

  /**
   * Puts back what the tidy-up removed (all of it, or the links given), with Discord's own "add to favourites" action. Those
   * are kept out of later checks. Resolves to { put, failed, reason }.
   */
  async restoreRemoved(only = null) {
    const W = BdApi.Webpack;
    const actions = W.getByKeys?.('addFavoriteGIF');
    if (typeof actions?.addFavoriteGIF !== 'function') return { put: 0, failed: 0, reason: 'Discord\'s "add to favourites" action was not found, so nothing was changed.' };
    const have = new Set(this.favourites().map((f) => f.url));
    const log = this.setting('pruneRemoved', []);
    const todo = log.filter((r) => !have.has(r.url) && (!only || only.includes(r.url)));
    const fresh = await this.freshLinks(todo.filter((r) => attachmentPath(r.url) && !(r.src && checkable(r.src))).map((r) => r.url));
    const keep = new Set(this.setting('pruneKeep', []));
    let put = 0;
    let failed = 0;
    for (const r of todo) {
      try {
        const link = fresh.get(r.url) || '';
        const size = r.width > 0 && r.height > 0 ? [r.width, r.height] : await this.sizeFromLink(link || r.src || r.url);
        actions.addFavoriteGIF(restoreEntry(r, link, size));
        keep.add(r.url);
        put += 1;
      } catch {
        failed += 1;
      }
      await new Promise((res) => setTimeout(res, 250));
    }
    this.saveSetting('pruneKeep', [...keep]);
    this.saveSetting('pruneRemoved', this.setting('pruneRemoved', []).filter((r) => !keep.has(r.url)));
    setTimeout(() => this.redrawAll(), 800);
    return { put, failed, reason: '' };
  }

  /** Out of Discord's favourites and out of every category. */
  dropFavourite(fav) {
    if (!this.removeFavourite(fav)) return false;
    const key = keyOf(fav);
    this.saveCategories(this.categories().map((c) => ({ ...c, items: c.items.filter((k) => k !== key) })));
    this.redrawAll();
    setTimeout(() => this.redrawAll(), 600); // Discord's list updates a moment later
    return true;
  }

  /** Sends a favourite in the channel you are in, as the picker does (its link as the message). */
  send(fav) {
    const text = fav.url;
    try {
      const W = BdApi.Webpack;
      const channel = W.getStore('SelectedChannelStore')?.getChannelId();
      const actions = W.getByKeys('sendMessage', 'editMessage');
      if (channel && actions) {
        actions.sendMessage(channel, { content: text, tts: false, invalidEmojis: [], validNonShortcutEmojis: [] }, undefined, {});
        this.closeMenu();
        this.closePanel();
        return;
      }
    } catch { /* fall back below */ }
    try {
      // otherwise into the message box, to send yourself
      const dispatch = BdApi.Webpack.getByKeys('ComponentDispatch')?.ComponentDispatch;
      if (dispatch) {
        dispatch.dispatch('INSERT_TEXT', { plainText: text, rawText: text });
        this.closePanel();
        return;
      }
    } catch { /* last way below */ }
    try { DiscordNative.clipboard.copy(text); } catch { navigator.clipboard?.writeText(text).catch(() => {}); }
    try { BdApi.UI.showToast('Could not send it, so its link is copied: paste it in.', { type: 'info' }); } catch { /* no toast */ }
  }

  /* 5. saved videos and pictures */

  /** The saved videos or pictures, newest last: [{ url, name, label, addedAt, width, height, thumb }]. */
  mediaList(kind) {
    const own = this.setting(kind === 'videos' ? 'videos' : 'pictures', []);
    return Array.isArray(own) ? own : [];
  }

  saveMediaList(kind, list) {
    this.saveSetting(kind === 'videos' ? 'videos' : 'pictures', list);
  }

  /** What a view shows: your favourite GIFs (Discord's), or your saved videos or pictures, in the same shape. */
  items(kind = 'gifs') {
    if (kind === 'gifs') return this.favourites();
    return this.mediaList(kind).map((e) => asItem(e, kind)).sort((a, b) => b.order - a.order);
  }

  /** The saved entry for a link, or null. */
  savedEntry(kind, url) {
    const key = attachmentPath(url) || url;
    return this.mediaList(kind).find((e) => (attachmentPath(e.url) || e.url) === key) || null;
  }

  /** Saves a video or picture (or takes it out again when it is saved already). Resolves to true when it is now saved. */
  toggleMedia(kind, entry) {
    const list = this.mediaList(kind).slice();
    const key = attachmentPath(entry.url) || entry.url;
    const at = list.findIndex((e) => (attachmentPath(e.url) || e.url) === key);
    if (at >= 0) {
      list.splice(at, 1);
      this.saveMediaList(kind, list);
      this.saveCategories(this.categories(kind).map((c) => ({ ...c, items: c.items.filter((k) => k !== key) })), kind);
      return false;
    }
    list.push({ url: entry.url, name: cleanName(entry.name).slice(0, 80) || nameOf({ url: entry.url }) || (kind === 'videos' ? 'video' : 'picture'), label: '', addedAt: Date.now(), width: entry.width || 0, height: entry.height || 0, ...(entry.thumb ? { thumb: entry.thumb } : {}) });
    this.saveMediaList(kind, list);
    return true;
  }

  /*
   * The star on videos and pictures in chats, placed the way FavoriteMedia does it: inside each one's own frame (the
   * picture's wrapper, the video player), in its top-left corner, shown while you point at that frame. It moves with the
   * picture, and nothing laid over the picture (Discord puts a clickable layer on top to open the big view) can hide it.
   */
  decorate(root) {
    if (!root || root.nodeType !== 1) return;
    const media = root.matches?.('img, video') ? [root] : root.querySelectorAll?.('img, video') || [];
    for (const m of media) {
      try { this.starOn(m); } catch { /* one picture must not stop the rest */ }
    }
  }

  /** The frame a picture or video sits in, which gets the star: Discord's picture wrapper, or the video player's box. */
  frameOf(media) {
    if (media.tagName === 'VIDEO') return media.parentElement;
    const cls = this.imageWrapperClass();
    return (cls && media.closest(`.${cls}`)) || media.closest('[class*="imageWrapper"]') || media.parentElement;
  }

  /**
   * Discord's own class names for the GIF star and the corner it sits in, the way FavoriteMedia finds them: the button
   * (two classes), its icon, its "saved" look, and the accessory slot media overlays go in. null when not all are there.
   */
  starClasses() {
    if (this.dstar === undefined) {
      this.dstar = null;
      try {
        const W = BdApi.Webpack;
        const gif = W.getByKeys?.('icon', 'gifFavoriteButton', 'selected');
        const gif2 = W.getByKeys?.('container', 'gifFavoriteButton', 'giftCodeContainer');
        const image = W.getByKeys?.('clickable', 'imageWrapper', 'imageAccessory');
        if (gif?.gifFavoriteButton && gif2?.gifFavoriteButton && gif?.selected && image?.imageAccessory) {
          this.dstar = { button: `${gif2.gifFavoriteButton} ${gif.gifFavoriteButton}`, shown: gif2.gifFavoriteButton.split(' ')[0], icon: gif.icon || '', selected: gif.selected, accessory: `${image.imageAccessory} ${image.clickable || ''}`.trim(), accessoryFirst: image.imageAccessory.split(' ')[0] };
          // Discord shows its star when you point at a picture's wrapper; the same for every frame given one here
          BdApi.DOM.addStyle(`${NAME}-star`, `.ff-starframe:hover .${this.dstar.shown},.ff-starframe:focus-within .${this.dstar.shown}{opacity:1;transform:translateY(0)}
.${this.dstar.accessoryFirst}:not(.ff-dstarwrap):has(+ .ff-dstarwrap){display:none}`);
        }
      } catch { this.dstar = null; }
    }
    return this.dstar;
  }

  /** The star's icon: Discord's outline, or filled once saved. */
  starSvg(saved) {
    const d = this.starClasses();
    return `<svg class="${d?.icon || ''}" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor"${saved ? '' : ' fill-rule="evenodd" clip-rule="evenodd"'} d="${saved ? STAR_FILLED : STAR_OUTLINE}"/></svg>`;
  }

  /** The star shows whether its video or picture is saved, the way Discord's GIF star does. */
  paintStar(star, kind, saved) {
    const d = this.starClasses();
    if (d) star.classList.toggle(d.selected.split(' ')[0], saved);
    star.classList.toggle('on', saved);
    star.innerHTML = this.starSvg(saved);
    star.title = saved ? `Saved in your favourite ${KINDS[kind].toLowerCase()} (click to take it out)` : `Save to your favourite ${KINDS[kind].toLowerCase()}`;
  }

  /** Discord's class name for a picture's wrapper (it changes between builds; asked of Discord once). */
  imageWrapperClass() {
    if (this.wrapperClass === undefined) {
      try { this.wrapperClass = String(BdApi.Webpack.getByKeys?.('clickable', 'imageWrapper', 'imageAccessory')?.imageWrapper || '').split(' ')[0]; } catch { this.wrapperClass = ''; }
    }
    return this.wrapperClass;
  }

  /** Adds the star to one picture or video in a chat, if it is one that can be saved and has none yet. */
  starOn(media) {
    const info = this.chatMedia(media);
    if (!info) return;
    const frame = this.frameOf(media);
    if (!frame || frame.querySelector(':scope > .ff-starwrap, :scope > .ff-dstarwrap')) return;
    if (getComputedStyle(frame).position === 'static') frame.style.position = 'relative';
    const d = this.starClasses();
    const wrap = document.createElement('div');
    const star = document.createElement('div');
    star.setAttribute('role', 'button');
    star.tabIndex = -1;
    if (d) {
      // Discord's own GIF star, in Discord's own corner slot: it looks, sits and shows on hover exactly as on a GIF
      frame.classList.add('ff-starframe');
      wrap.className = `${d.accessory} ff-dstarwrap`;
      star.className = `${d.button} ff-star`;
    } else {
      wrap.className = 'ff-starwrap';
      star.className = 'ff-star ff-ownstar';
    }
    star.dataset.key = attachmentPath(info.url) || info.url;
    star.dataset.kind = info.kind;
    this.paintStar(star, info.kind, Boolean(this.savedEntry(info.kind, info.url)));
    // the picture's own click (open the big view) and Discord's handlers never see a click on the star
    for (const type of ['mousedown', 'mouseup', 'pointerdown', 'pointerup']) star.addEventListener(type, (e) => e.stopPropagation());
    star.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      // what the picture or video is now (its link may have been renewed since the star was added)
      const now = this.chatMedia(media) || info;
      const saved = this.toggleMedia(now.kind, now);
      this.paintStars();
      try { BdApi.UI.showToast(saved ? `Saved to your favourite ${KINDS[now.kind].toLowerCase()}.` : `Taken out of your favourite ${KINDS[now.kind].toLowerCase()}.`, { type: 'info' }); } catch { /* no toast */ }
      this.redrawAll();
    });
    wrap.append(star);
    frame.append(wrap);
  }

  /** Every star on the page shows whether its picture or video is saved (after one is saved or taken out). */
  paintStars() {
    for (const star of document.querySelectorAll('.ff-star[data-key]')) {
      const kind = star.dataset.kind;
      this.paintStar(star, kind, this.mediaList(kind).some((e) => (attachmentPath(e.url) || e.url) === star.dataset.key));
    }
  }

  /** Takes every star off (when the plugin stops). */
  removeStars() {
    for (const wrap of document.querySelectorAll('.ff-starwrap, .ff-dstarwrap')) wrap.remove();
    for (const frame of document.querySelectorAll('.ff-starframe')) frame.classList.remove('ff-starframe');
    try { BdApi.DOM.removeStyle(`${NAME}-star`); } catch { /* nothing to remove */ }
    this.dstar = undefined;
  }

  /** A video or picture in a chat message, as something to save: { kind, url, name, width, height, thumb }, or null. */
  chatMedia(media) {
    if (media.closest('.ff-panel, .ff-pgrid, .ff-prow, .ff-menu')) return null;
    if (!media.closest('li[id^="chat-messages-"], [id^="message-accessories-"]')) return null;
    if (media.closest('[class*="avatar"], [class*="emoji"], [class*="reaction"], [class*="sticker"]') || media.classList.contains('emoji')) return null;
    const src = media.currentSrc || media.getAttribute('src') || media.querySelector?.('source')?.src || '';
    if (!/^https?:\/\//i.test(src)) return null;
    // a picture's original: Discord's "open original" link in the same frame when there is one, as FavoriteMedia uses
    const frame = media.tagName === 'IMG' ? this.frameOf(media) : null;
    const original = frame?.querySelector?.('a[href^="http"]')?.getAttribute('href') || '';
    const kind = mediaKind({ tag: media.tagName, src: original || src, loop: media.loop, autoplay: media.autoplay });
    if (!kind) return null;
    const url = originalOf(original && /discordapp\.(com|net)|^https?:\/\/(?!.*discord)/.test(original) ? original : src);
    const dims = kind === 'videos' ? [media.videoWidth, media.videoHeight] : [media.naturalWidth, media.naturalHeight];
    const thumb = kind === 'pictures' ? src : media.getAttribute('poster') || '';
    return { kind, url, name: nameOf({ url }), width: dims[0] || 0, height: dims[1] || 0, thumb };
  }

  /** A tile's still for a saved video or picture: Discord's media server makes one for its uploads, at the tile's size. */
  mediaThumb(item) {
    const link = attachmentPath(item.url) && checkable(item.url) ? item.url : item.src;
    return thumbLink(link, this.tilePx(), item.width > 0 && item.height > 0 ? [item.width, item.height] : null) || (item.kind === 'pictures' ? item.src : '');
  }

  /**
   * Discord's web-request helper and the address form that really answers a link renewal with { refreshed_urls }. Not
   * the same in every Discord build (a wrong pair answers with Discord's web page, or never), so each is tried on a few
   * links until one answers properly; the pair is kept for the session. Measured in this Discord: the third helper and
   * the first form answer, the others do not.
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

  /**
   * Keeps saved videos' and pictures' Discord links working: those running out within 12 hours are renewed, then each
   * one's still is loaded into Discord's cache,
   * like the GIF previews. In the background, by the same rules (when you are not using Discord, at your connection's pace).
   */
  async cacheMedia() {
    const soon = Date.now() + 12 * 60 * 60_000;
    for (const kind of ['pictures', 'videos']) {
      const due = this.mediaList(kind).filter((e) => attachmentPath(e.url) && !(checkable(e.url) && Number.parseInt(new URL(e.url).searchParams.get('ex') || '0', 16) * 1000 > soon));
      if (!due.length || !(await this.whenIdle())) continue;
      const fresh = await this.renewLinks(due.map((e) => e.url));
      if (!fresh.size) continue;
      const list = this.mediaList(kind).slice(); // read again: something may have been saved meanwhile
      for (const e of list) {
        const link = fresh.get(e.url) || fresh.get(attachmentPath(e.url));
        if (link) Object.assign(e, { url: link, renewedAt: Date.now() });
      }
      this.saveMediaList(kind, list);
    }
    const loaded = this.setting('loadedMedia', {});
    for (const kind of ['videos', 'pictures']) {
      for (const item of this.items(kind).slice(0, this.cacheLimit())) {
        const link = this.mediaThumb(item);
        if (!link || expired(link) || loaded[item.url] === link) continue;
        if (!(await this.whenIdle()) || !this.cacheOn()) return;
        if (await this.load(link)) loaded[item.url] = link;
        await new Promise((r) => setTimeout(r, SPEEDS[this.speed()].pauseMs));
      }
    }
    this.saveSetting('loadedMedia', loaded);
  }

  /** Sends a saved video or picture, renewing its Discord link first if it has run out. */
  async sendMedia(item) {
    let link = item.url;
    if (attachmentPath(link) && !checkable(link)) {
      const fresh = await this.renewLinks([link]);
      const renewed = fresh.get(link) || fresh.get(attachmentPath(link));
      if (renewed) {
        link = renewed;
        const list = this.mediaList(item.kind).slice();
        const hit = list.find((e) => (attachmentPath(e.url) || e.url) === (attachmentPath(item.url) || item.url));
        if (hit) {
          Object.assign(hit, { url: renewed, renewedAt: Date.now() });
          this.saveMediaList(item.kind, list);
        }
      }
    }
    this.send({ ...item, url: link });
  }

  /* settings */

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p(`This session: ${this.changed} picker previews made smaller; ${this.cached} cached in the background.`);
    p(`Saved videos: ${this.mediaList('videos').length}. Saved pictures: ${this.mediaList('pictures').length}. Point at a video or picture in any chat and click the ☆ in its corner to save it; they are in the GIF picker under Favorites, Videos and Pictures.`);
    p(this.progress ? `Caching${this.waiting ? ' (paused while you use Discord)' : ' now'}: ${this.progress.done} of ${this.progress.total}.` : this.lastRun ? `Last background run at ${this.lastRun}${this.nextAt ? ` Next, when the soonest link runs out: ${new Date(this.nextAt).toLocaleTimeString()}.` : ''}` : (SPEEDS[this.speed()].idle ? 'The first background run starts once Discord has been left alone for 30 seconds (or is in the background), so it never slows your chats.' : 'The first background run starts 30 seconds after Discord starts.'));
    const mbps = this.speedMbps();
    const now = this.speed();
    const conn = p(`Connection: ${mbps ? `about ${mbps >= 10 ? Math.round(mbps) : mbps.toFixed(1)} Mbit/s, measured on its own downloads` : 'not measured yet'}. Profile: `);
    const pick = document.createElement('select');
    pick.style.cssText = 'padding: 4px; margin-left: 4px';
    for (const [value, text] of [['auto', `Automatic (${SPEEDS[speedFor(mbps)].label.toLowerCase()} now)`], ...Object.entries(SPEEDS).map(([k, v]) => [k, v.label])]) {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = text;
      o.selected = this.setting('speedProfile', 'auto') === value;
      pick.append(o);
    }
    const says = document.createElement('div');
    says.style.cssText = 'font-size: 12px; opacity: .8';
    says.textContent = `This ${SPEEDS[now].says}.`;
    pick.addEventListener('change', () => {
      this.saveSetting('speedProfile', pick.value);
      says.textContent = `This ${SPEEDS[this.speed()].says}.`;
    });
    conn.append(pick, says);
    const on = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = this.cacheOn();
    check.addEventListener('change', () => this.saveSetting('cacheAll', check.checked));
    on.append(check, document.createTextNode(' Cache all favourites in the background (about 0.5 MB each, roughly once a day)'));
    box.append(on);
    const limit = p('Only the newest (empty for all):');
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.value = this.cacheLimit() === Infinity ? '' : String(this.cacheLimit());
    input.style.cssText = 'width: 100px; padding: 6px; margin-left: 8px';
    input.addEventListener('change', () => this.saveSetting('cacheLimit', Math.max(0, Math.round(Number(input.value) || 0))));
    limit.append(input);
    const prune = document.createElement('label');
    prune.style.cssText = 'display: block; margin-top: 14px';
    const pruneCheck = document.createElement('input');
    pruneCheck.type = 'checkbox';
    pruneCheck.checked = this.pruneOn();
    pruneCheck.addEventListener('change', () => {
      this.saveSetting('pruneDead', pruneCheck.checked);
      if (pruneCheck.checked) setTimeout(() => this.pruneDead(), 2000);
    });
    prune.append(pruneCheck, document.createTextNode(' Remove favourites that no longer load (checked about once a day; a GIF goes only after two checks at least 12 hours apart both find it gone)'));
    box.append(prune);
    const removedLog = this.setting('pruneRemoved', []);
    p(this.pruning ? `Checking now: ${this.pruning.done} of ${this.pruning.total}.` : this.pruneReport ? `Last check ${this.pruneReport}` : this.pruneOn() ? 'The first check runs 2 minutes after Discord starts, then about once a day.' : 'Off.');
    const row = document.createElement('div');
    row.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap; margin: 6px 0';
    const btn = (text, run) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.style.cssText = 'padding: 6px 12px; cursor: pointer';
      b.addEventListener('click', async () => {
        b.disabled = true;
        try { await run(b); } finally { b.disabled = false; }
      });
      row.append(b);
      return b;
    };
    const said = p('');
    if (this.pruneOn()) {
      btn('Check now', async () => {
        said.textContent = 'Checking (it pauses while you use Discord, unless your connection is fast)…';
        await this.pruneDead(true);
        said.textContent = this.pruneReport ? `Last check ${this.pruneReport}` : 'Done.';
      });
    }
    // what the check before 1.2 got wrong: Discord uploads judged through a link that could not answer (their records
    // have no src). The rest it removed were really gone, and stay out unless put back one by one.
    const mistaken = removedLog.filter((r) => attachmentPath(r.url) && !r.src).map((r) => r.url);
    if (mistaken.length) {
      btn(`Put back the ${mistaken.length} uploads removed by mistake`, async () => {
        said.textContent = 'Putting them back…';
        const r = await this.restoreRemoved(mistaken);
        said.textContent = r.reason || `Put back ${r.put} favourite${r.put === 1 ? '' : 's'}${r.failed ? `; ${r.failed} could not be` : ''}. They will not be checked again.`;
      });
    }
    box.append(row);
    if (removedLog.length) {
      const list = document.createElement('details');
      const sum = document.createElement('summary');
      sum.textContent = `Removed so far: ${removedLog.length} (their links, if you want one back)`;
      list.append(sum);
      for (const r of removedLog.slice(0, 50)) {
        const line = document.createElement('div');
        line.style.cssText = 'font-size: 12px; opacity: .8; word-break: break-all; user-select: text';
        line.textContent = `${new Date(r.at).toLocaleDateString()}  ${r.url}`;
        list.append(line);
      }
      box.append(list);
    }
    const open = document.createElement('button');
    open.textContent = 'Open categories (Ctrl+Alt+G)';
    open.style.cssText = 'margin-top: 10px; padding: 6px 12px; cursor: pointer';
    open.addEventListener('click', () => this.openPanel());
    box.append(open);
    return box;
  }
};

module.exports.sizeFor = sizeFor;
module.exports.smaller = smaller;
module.exports.attachmentPath = attachmentPath;
module.exports.pickerLink = pickerLink;
module.exports.previewLink = previewLink;
module.exports.expired = expired;
module.exports.nextCheckIn = nextCheckIn;
module.exports.keyOf = keyOf;
module.exports.nameOf = nameOf;
module.exports.listFavourites = listFavourites;
module.exports.filterFavourites = filterFavourites;
module.exports.toggle = toggle;
module.exports.cleanName = cleanName;
module.exports.verdictFor = verdictFor;
module.exports.decideRemovals = decideRemovals;
module.exports.speedFor = speedFor;
module.exports.blend = blend;
module.exports.checkable = checkable;
module.exports.gifSize = gifSize;
module.exports.restoreEntry = restoreEntry;
module.exports.originalOf = originalOf;
module.exports.mediaKind = mediaKind;
module.exports.asItem = asItem;
module.exports.thumbLink = thumbLink;
