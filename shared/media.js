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
