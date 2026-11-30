/**
 * @name SmoothDiscord
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.0
 * @description Soft animations for menus, pop-ups and new messages. Off by itself when your computer asks for less motion.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/SmoothDiscord
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/SmoothDiscord/SmoothDiscord.plugin.js
 */

/*
 * Menus and pop-ups ease in, and a message that has just arrived slides up. Only styling, and none of it when your
 * system is set to reduce motion.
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
  ['FastFavourites', 'favourite GIFs load fast'],
  ['FavouriteCategories', 'categories, and packs you can share'],
  ['FavouriteVideos', 'favourite videos'],
  ['FavouriteImages', 'favourite pictures'],
  ['FavouriteFiles', 'favourite files and audio'],
  ['FavouriteSnippets', 'texts you send often'],
  ['FavouritesBackup', 'backups of all of it'],
  ['ReplyReminder', 'DMs you have not answered'],
  ['LocalTimestamps', 'times in your own zone'],
  ['MediaViewer', 'pictures, avatars and banners at full size'],
  ['PlayerControls', 'speed, loop and pop-out for videos'],
  ['FolderPictures', 'send pictures from a folder'],
  ['ReadItAll', 'mark everything as read'],
  ['NoTelemetry', 'stop usage tracking'],
  ['HideLockedEmojis', 'hide what you cannot send'],
  ['SmoothDiscord', 'soft animations']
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
  for (const [name, what] of FAMILY) {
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

const MOTION = `@media (prefers-reduced-motion: no-preference) {
@keyframes sd-pop { from { opacity: 0; scale: .96; } }
@keyframes sd-rise { from { opacity: 0; translate: 0 8px; } }
[role="menu"], [role="dialog"], [class*="userPopout"], [class*="tooltip_"] { animation: sd-pop .16s cubic-bezier(.2,.9,.3,1) backwards; }
li.sd-new { animation: sd-rise .22s cubic-bezier(.2,.9,.3,1) backwards; }
}`;

module.exports = class SmoothDiscord {
  constructor(meta) {
    this.meta = meta || { name: 'SmoothDiscord' };
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, MOTION);
    // only a message added by itself at the end has just arrived: a channel opening adds many at once
    this.observer = new MutationObserver((records) => {
      const added = records.flatMap((r) => [...r.addedNodes]).filter((n) => n.nodeType === 1 && n.matches?.('li[id^="chat-messages-"]'));
      if (added.length === 1 && !added[0].nextElementSibling?.matches?.('li')) added[0].classList.add('sd-new');
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
  }

  stop() {
    this.observer?.disconnect();
    document.querySelectorAll('.sd-new').forEach((el) => el.classList.remove('sd-new'));
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Menus, pop-ups and new messages ease in. Nothing moves when your system is set to reduce motion.');
    return addFamily(box, this.meta.name);
  }
};
