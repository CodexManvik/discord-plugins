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
