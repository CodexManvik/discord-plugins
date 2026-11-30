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
