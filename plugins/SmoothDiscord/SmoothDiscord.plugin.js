/**
 * @name SmoothDiscord
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.1.0
 * @description Springy animations: menus and pop-ups grow from where you clicked, only messages that have really just arrived slide in, and buttons give under your finger. Respects reduced motion.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/SmoothDiscord
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/SmoothDiscord/SmoothDiscord.plugin.js
 */

/*
 * Menus and pop-ups spring out of the point you clicked. A message slides up only when it has really just been written
 * (its number says when), so scrolling back or changing channel moves nothing. Buttons give a little when pressed. Only
 * scale, position and opacity are animated, which the graphics card does cheaply; none of it when your system is set to
 * reduce motion.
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

const DISCORD_EPOCH = 1420070400000;
const FRESH_MS = 30_000; // generous, for a computer clock that is a little off

/* ---------- the rules (pure, tested) ---------- */

/** A spring that settles at 1, as a CSS linear() easing: it overshoots a little and comes back. */
function springEasing(damping = 0.72, frequency = 11, steps = 32) {
  const w = frequency * Math.sqrt(1 - damping * damping);
  const at = (t) => 1 - Math.exp(-damping * frequency * t) * (Math.cos(w * t) + ((damping * frequency) / w) * Math.sin(w * t));
  const points = [];
  for (let i = 0; i <= steps; i += 1) points.push(i === steps ? 1 : Number(at(i / steps).toFixed(4)));
  return `linear(${points.join(', ')})`;
}

/** When a message was written, read from its number; 0 when the element is not a message. */
function writtenAt(elementId) {
  const m = /^chat-messages-(?:\d+-)?(\d{15,21})$/.exec(String(elementId));
  return m ? Number(BigInt(m[1]) >> 22n) + DISCORD_EPOCH : 0;
}

const isFresh = (elementId, now) => {
  const at = writtenAt(elementId);
  return at > 0 && Math.abs(now - at) < FRESH_MS;
};

/** The point something should grow from: where the pointer was, kept inside the box. */
function originIn(box, point) {
  const within = (v, size) => Math.round(Math.max(0, Math.min(size, v)));
  return `${within(point.x - box.left, box.width)}px ${within(point.y - box.top, box.height)}px`;
}

const POPS = '[role="menu"], [role="dialog"], [class*="userPopout"], [class*="tooltip_"]';

const motion = () => `@media (prefers-reduced-motion: no-preference) {
:root { --sd-spring: ${springEasing()}; }
@keyframes sd-pop { from { scale: .9; } }
@keyframes sd-fade { from { opacity: 0; } }
@keyframes sd-rise { from { translate: 0 14px; } }
${POPS} { animation: sd-pop .42s var(--sd-spring) backwards, sd-fade .12s linear backwards; }
li.sd-new { animation: sd-rise .45s var(--sd-spring) backwards, sd-fade .18s linear backwards; }
button, [role="button"] { transition: scale .18s var(--sd-spring); }
button:active, [role="button"]:active { scale: .96; }
}`;

/* ---------- the plugin ---------- */

module.exports = class SmoothDiscord {
  constructor(meta) {
    this.meta = meta || { name: 'SmoothDiscord' };
    this.point = null;
  }

  /** A message that arrived just now, and the pop-ups that should grow from the click. */
  seen(records) {
    const added = records.flatMap((r) => [...r.addedNodes]).filter((n) => n.nodeType === 1);
    const messages = added.filter((n) => n.matches('li[id^="chat-messages-"]'));
    // a channel opening adds many at once; one that has just been written comes alone
    if (messages.length === 1 && isFresh(messages[0].id, Date.now())) messages[0].classList.add('sd-new');
    if (!this.point || Date.now() - this.point.at > 600) return;
    for (const node of added) {
      const pop = node.matches(POPS) ? node : node.querySelector(POPS);
      if (!pop) continue;
      // the animation has already scaled it about its middle: its true box is its layout size around that middle
      const seen = pop.getBoundingClientRect();
      const width = pop.offsetWidth;
      const height = pop.offsetHeight;
      const box = { left: seen.left + seen.width / 2 - width / 2, top: seen.top + seen.height / 2 - height / 2, width, height };
      if (box.width && box.height) pop.style.transformOrigin = originIn(box, this.point);
    }
  }

  start() {
    BdApi.DOM.addStyle(this.meta.name, motion());
    this.onPoint = (e) => { this.point = { x: e.clientX, y: e.clientY, at: Date.now() }; };
    for (const type of ['pointerdown', 'contextmenu']) document.addEventListener(type, this.onPoint, true);
    this.observer = new MutationObserver((records) => this.seen(records));
    this.observer.observe(document.body, { childList: true, subtree: true });
  }

  stop() {
    this.observer?.disconnect();
    for (const type of ['pointerdown', 'contextmenu']) document.removeEventListener(type, this.onPoint, true);
    document.querySelectorAll('.sd-new').forEach((el) => el.classList.remove('sd-new'));
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Menus and pop-ups spring from where you clicked, new messages slide in and buttons give when pressed. Nothing moves when your system is set to reduce motion.');
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { springEasing, writtenAt, isFresh, originIn });
