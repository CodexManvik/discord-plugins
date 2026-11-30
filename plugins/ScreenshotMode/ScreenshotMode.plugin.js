/**
 * @name ScreenshotMode
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.0
 * @description One shortcut (Ctrl+Alt+B) blurs names, avatars, server icons, DMs and media, so you can screenshot or stream a chat without showing who is in it.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/ScreenshotMode
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/ScreenshotMode/ScreenshotMode.plugin.js
 */

/*
 * Press Ctrl+Alt+B and everything that says who is who is blurred; press it again to see it all. Choose what is blurred
 * in the settings. It only changes how your screen looks. It cannot know every place Discord shows a name, so look at a
 * screenshot before you share it.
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

// what can be blurred: [setting, label, on unless switched off, where Discord shows it]
const PARTS = [
  ['names', 'Names, including mentions and replies', true, '[id^="message-username-"], [class*="username"], [class*="mention"], [class*="nameTag"], [class*="repliedTextPreview"], [class*="nameAndDecorators"], [class*="typingDots"] ~ *, [class*="systemMessage"] a, [class*="reactors"]'],
  ['avatars', 'Avatars', true, '[class*="avatar"], img[src*="/avatars/"]'],
  ['servers', 'Server icons and names', true, '[data-list-item-id^="guildsnav___"], nav [class*="header"] h2, nav [class*="header"] [class*="name"]'],
  ['dms', 'Your list of direct messages, and the open conversation’s title', true, 'a[href^="/channels/@me/"], section[class*="title"] h1, section[class*="title"] h2, [class*="titleWrapper"]'],
  ['members', 'Member list, voice channel names and your own account panel', true, '[class*="members_"], [class*="membersWrap"], [class*="voiceUser"], section[class*="panels"], [class*="panels_"]'],
  ['media', 'Pictures, videos and link previews', true, '[id^="message-accessories-"] img, [id^="message-accessories-"] video, [id^="message-accessories-"] [class*="embed"]'],
  ['text', 'Message text', false, '[id^="message-content-"]']
];

/* ---------- the rules (pure, tested) ---------- */

/** The styling for the chosen parts; everything it blurs sits under the one class that switches it on. */
function blurCss(chosen) {
  const on = PARTS.filter(([key, , byDefault]) => (chosen?.[key] ?? byDefault));
  if (!on.length) return '';
  const selectors = on.flatMap(([, , , where]) => where.split(', ')).map((s) => `body.ssm-on ${s}`);
  return `${selectors.join(',\n')} { filter: blur(7px) !important; }`;
}

const isShortcut = (e) => Boolean(e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey && (e.code === 'KeyB' || String(e.key).toLowerCase() === 'b'));

/* ---------- the plugin ---------- */

module.exports = class ScreenshotMode {
  constructor(meta) {
    this.meta = meta || { name: 'ScreenshotMode' };
  }

  chosen() {
    try { return BdApi.Data.load(this.meta.name, 'parts') || {}; } catch { return {}; }
  }

  style() {
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* not there yet */ }
    BdApi.DOM.addStyle(this.meta.name, `${blurCss(this.chosen())}\n.ssm-badge{position:fixed;right:12px;top:40px;z-index:4000;padding:4px 10px;border-radius:12px;background:#000;color:#fff;font-size:12px;font-weight:700;opacity:.75;pointer-events:none}`);
  }

  isOn() {
    return document.body.classList.contains('ssm-on');
  }

  set(on) {
    document.body.classList.toggle('ssm-on', on);
    document.querySelector('.ssm-badge')?.remove();
    clearTimeout(this.badgeTimer);
    if (!on) return;
    const badge = document.createElement('div');
    badge.className = 'ssm-badge';
    badge.textContent = 'Screenshot mode (Ctrl+Alt+B)';
    document.body.append(badge);
    // gone before a screenshot is taken
    this.badgeTimer = setTimeout(() => badge.remove(), 1800);
  }

  start() {
    this.style();
    this.onKey = (e) => {
      if (!isShortcut(e)) return;
      e.preventDefault();
      e.stopPropagation();
      this.set(!this.isOn());
    };
    document.addEventListener('keydown', this.onKey, true);
  }

  stop() {
    document.removeEventListener('keydown', this.onKey, true);
    this.set(false);
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Ctrl+Alt+B switches the blur on and off. It may not catch every place Discord shows a name (a window title, a pop-up), so look at your screenshot before you share it.');
    const chosen = this.chosen();
    for (const [key, label, byDefault] of PARTS) {
      const line = document.createElement('label');
      line.style.cssText = 'display: block';
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = chosen[key] ?? byDefault;
      check.addEventListener('change', () => {
        chosen[key] = check.checked;
        BdApi.Data.save(this.meta.name, 'parts', chosen);
        this.style();
      });
      line.append(check, document.createTextNode(` ${label}`));
      box.append(line);
    }
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { blurCss, isShortcut, PARTS });
