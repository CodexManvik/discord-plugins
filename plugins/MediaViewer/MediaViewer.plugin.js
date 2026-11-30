/**
 * @name MediaViewer
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Right-click a picture, avatar or banner: see it full size with zoom, save it to Downloads, or copy its link.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/MediaViewer
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/MediaViewer/MediaViewer.plugin.js
 */

/*
 * Right-click a picture in a chat, or a person, for the original at full size (not the shrunk preview Discord shows):
 * open it in a viewer you can zoom and drag, save it to Downloads, or copy its link.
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

/* ---------- the rules (pure, tested) ---------- */

/** The original behind a preview link: Discord's media server shrinks, its file server does not. '' when not media. */
function fullSize(link) {
  let u;
  try { u = new URL(link); } catch { return ''; }
  if (u.protocol !== 'https:') return '';
  if (u.hostname === 'media.discordapp.net' && /^\/(ephemeral-)?attachments\//.test(u.pathname)) u.hostname = 'cdn.discordapp.com';
  if (u.hostname === 'cdn.discordapp.com' && /^\/(ephemeral-)?attachments\//.test(u.pathname)) {
    for (const key of ['width', 'height', 'format', 'quality']) u.searchParams.delete(key);
  } else if (u.hostname === 'cdn.discordapp.com' && /^\/(avatars|banners|icons|guilds)\//.test(u.pathname)) {
    u.searchParams.set('size', '4096');
  }
  return u.href;
}

/** A safe file name for saving what a link points at. */
function fileName(link, fallback = 'picture.png') {
  try {
    const last = decodeURIComponent(new URL(link).pathname.split('/').pop() || '');
    const safe = last.replace(/[^\p{L}\p{N} ._-]+/gu, '_').replace(/^\.+/, '').slice(-80);
    return /\.[a-z0-9]{2,5}$/i.test(safe) ? safe : fallback;
  } catch {
    return fallback;
  }
}

/* ---------- the plugin ---------- */

module.exports = class MediaViewer {
  constructor(meta) {
    this.meta = meta || { name: 'MediaViewer' };
  }

  toast(text, type = 'info') {
    try { BdApi.UI.showToast(text, { type }); } catch { /* no toast */ }
  }

  /** Fits the picture to the screen; wheel zooms, dragging moves, Esc or a click outside closes. */
  open(link) {
    this.close();
    const shade = document.createElement('div');
    shade.className = 'mv-shade';
    const img = document.createElement('img');
    img.className = 'mv-img';
    img.src = link;
    img.draggable = false;
    let scale = 1;
    let x = 0;
    let y = 0;
    let from = null;
    const put = () => { img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`; };
    shade.addEventListener('wheel', (e) => {
      e.preventDefault();
      scale = Math.min(12, Math.max(0.2, scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
      put();
    }, { passive: false });
    img.addEventListener('pointerdown', (e) => { from = [e.clientX - x, e.clientY - y]; img.setPointerCapture(e.pointerId); });
    img.addEventListener('pointermove', (e) => { if (from) { x = e.clientX - from[0]; y = e.clientY - from[1]; put(); } });
    img.addEventListener('pointerup', () => { from = null; });
    shade.addEventListener('click', (e) => { if (e.target === shade) this.close(); });
    shade.append(img);
    document.body.append(shade);
    this.shade = shade;
    this.onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } };
    document.addEventListener('keydown', this.onKey, true);
  }

  close() {
    this.shade?.remove();
    this.shade = null;
    if (this.onKey) document.removeEventListener('keydown', this.onKey, true);
    this.onKey = null;
  }

  async download(link) {
    try {
      const res = await (BdApi.Net?.fetch ? BdApi.Net.fetch(link) : fetch(link));
      if (!res.ok) throw new Error(`Discord answered ${res.status}`);
      const fs = require('fs');
      const path = require('path');
      const dir = path.join(process.env.USERPROFILE || process.env.HOME || '', 'Downloads');
      const name = fileName(link);
      const dot = name.lastIndexOf('.');
      let file = path.join(dir, name);
      for (let i = 2; fs.existsSync(file) && i < 100; i += 1) file = path.join(dir, `${name.slice(0, dot)} (${i})${name.slice(dot)}`);
      fs.writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
      this.toast(`Saved to Downloads: ${path.basename(file)}`, 'success');
    } catch (err) {
      this.toast(`Could not save it: ${err?.message || err}`, 'error');
    }
  }

  copy(link) {
    try { DiscordNative.clipboard.copy(link); } catch { navigator.clipboard?.writeText(link).catch(() => {}); }
    this.toast('Link copied.');
  }

  items(what, link) {
    return BdApi.ContextMenu.buildItem({
      type: 'submenu',
      id: `mv-${what.toLowerCase().replace(/\W+/g, '-')}`,
      label: what,
      children: [
        BdApi.ContextMenu.buildItem({ id: 'mv-open', label: 'View full size', action: () => this.open(link) }),
        BdApi.ContextMenu.buildItem({ id: 'mv-save', label: 'Save to Downloads', action: () => this.download(link) }),
        BdApi.ContextMenu.buildItem({ id: 'mv-copy', label: 'Copy link', action: () => this.copy(link) })
      ]
    });
  }

  add(tree, ...items) {
    if (!tree?.props || !items.length) return;
    const children = tree.props.children;
    if (Array.isArray(children)) children.push(...items);
    else tree.props.children = [children, ...items];
  }

  onMessage(tree, props) {
    const t = props?.target;
    const img = t?.tagName === 'IMG' ? t : t?.closest?.('[class*="imageWrapper"]')?.querySelector('img');
    if (!img || /emoji|avatar/i.test(String(img.className))) return;
    const link = fullSize(img.closest('[class*="imageWrapper"]')?.querySelector('a[href^="https"]')?.href || img.src);
    if (link) this.add(tree, this.items('Picture', link));
  }

  onUser(tree, props) {
    const user = props?.user;
    if (!user) return;
    const found = [];
    try {
      const avatar = user.getAvatarURL?.(props.guildId, 4096, true);
      if (avatar) found.push(this.items('Avatar', fullSize(new URL(avatar, 'https://discord.com').href)));
    } catch { /* no avatar */ }
    try {
      const profile = BdApi.Webpack.getStore('UserProfileStore')?.getUserProfile?.(user.id);
      if (profile?.banner) found.push(this.items('Banner', `https://cdn.discordapp.com/banners/${user.id}/${profile.banner}.${profile.banner.startsWith('a_') ? 'gif' : 'png'}?size=4096`));
    } catch { /* no banner known */ }
    this.add(tree, ...found.filter(Boolean));
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, '.mv-shade{position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;overflow:hidden}.mv-img{max-width:92vw;max-height:92vh;cursor:grab;user-select:none;touch-action:none}');
    this.unpatch = [
      BdApi.ContextMenu.patch('message', (tree, props) => this.onMessage(tree, props)),
      BdApi.ContextMenu.patch('user-context', (tree, props) => this.onUser(tree, props))
    ];
  }

  stop() {
    for (const undo of this.unpatch || []) undo?.();
    this.close();
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Right-click a picture in a chat for "Picture", or a person for "Avatar" and "Banner": view full size (scroll to zoom, drag to move, Esc to close), save to Downloads, or copy the link. A banner shows up after you have opened that person’s profile.');
    return addFamily(box, this.meta.name);
  }
};

// the rules above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { fullSize, fileName });
