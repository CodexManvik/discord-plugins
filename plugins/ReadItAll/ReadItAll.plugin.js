/**
 * @name ReadItAll
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description One button above your servers that marks every unread channel as read. Asks before it does.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/ReadItAll
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/ReadItAll/ReadItAll.plugin.js
 */

/*
 * A button above the server list. It marks every unread server channel and DM as read, after a second click to
 * confirm: the same as choosing "Mark as read" on each, all at once.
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

/** The channels with something unread, in the shape Discord's own bulk "mark as read" takes. */
function unreadList(channelIds, hasUnread, lastMessageId) {
  const out = [];
  for (const channelId of new Set(channelIds)) {
    if (!hasUnread(channelId)) continue;
    const messageId = lastMessageId(channelId);
    if (messageId) out.push({ channelId, messageId, readStateType: 0 });
  }
  return out;
}

module.exports = class ReadItAll {
  constructor(meta) {
    this.meta = meta || { name: 'ReadItAll' };
  }

  store(name) {
    try { return BdApi.Webpack.getStore(name); } catch { return null; }
  }

  dispatcher() {
    let d = null;
    try { d = BdApi.Webpack.getByKeys?.('dispatch', 'subscribe', 'register'); } catch { /* the field below */ }
    return typeof d?.dispatch === 'function' ? d : this.store('UserStore')?._dispatcher || null;
  }

  channels() {
    const ids = [];
    const guildChannels = this.store('GuildChannelStore');
    for (const guildId of Object.keys(this.store('GuildStore')?.getGuilds?.() || {})) {
      const all = guildChannels?.getChannels?.(guildId) || {};
      for (const list of [all.SELECTABLE, all.VOCAL]) for (const c of list || []) ids.push(c.channel.id);
    }
    ids.push(...(this.store('PrivateChannelSortStore')?.getPrivateChannelIds?.() || []));
    return ids;
  }

  unread() {
    const state = this.store('ReadStateStore');
    if (!state) return [];
    return unreadList(this.channels(), (id) => state.hasUnread(id), (id) => state.lastMessageId(id));
  }

  say(text, type = 'info') {
    try { BdApi.UI.showToast(text, { type }); } catch { /* no toast */ }
  }

  readAll() {
    const list = this.unread();
    const d = this.dispatcher();
    if (!d) return this.say('Could not reach Discord’s own "mark as read".', 'error');
    if (!list.length) return this.say('Nothing is unread.');
    for (let i = 0; i < list.length; i += 100) d.dispatch({ type: 'BULK_ACK', context: 'APP', channels: list.slice(i, i + 100) });
    return this.say(`Marked ${list.length} channel${list.length === 1 ? '' : 's'} as read.`, 'success');
  }

  place() {
    const home = document.querySelector('[data-list-item-id="guildsnav___home"]');
    const holder = home?.closest('[class*="listItem"]');
    if (!holder || holder.parentElement.querySelector(':scope > .ra-button')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ra-button';
    b.textContent = 'Read all';
    let armed = 0;
    b.addEventListener('click', () => {
      if (armed) {
        clearTimeout(armed);
        armed = 0;
        b.textContent = 'Read all';
        this.readAll();
        return;
      }
      b.textContent = 'Sure?';
      armed = setTimeout(() => { armed = 0; b.textContent = 'Read all'; }, 4000);
    });
    holder.after(b);
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, '.ra-button{display:block;margin:0 auto 8px;width:48px;padding:4px 0;border:0;border-radius:8px;background:var(--background-secondary,#2b2d31);color:var(--text-normal,#dbdee1);font-size:10px;font-weight:700;cursor:pointer}.ra-button:hover{background:var(--brand-500,#5865f2);color:#fff}');
    this.place();
    this.timer = setInterval(() => this.place(), 2000);
  }

  stop() {
    clearInterval(this.timer);
    document.querySelectorAll('.ra-button').forEach((el) => el.remove());
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('The "Read all" button above your servers marks every unread channel and DM as read. It asks "Sure?" first, because this cannot be undone.');
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { unreadList });
