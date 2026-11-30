/**
 * @name PlayerControls
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Speed, loop and pop-out buttons on videos and audio in chats, and a volume that stays where you left it.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/PlayerControls
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/PlayerControls/PlayerControls.plugin.js
 */

/*
 * A small bar on every video and audio clip in a chat: playback speed, loop, and picture-in-picture for videos. The
 * volume you set is kept for the next one.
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

const SPEED_STEPS = [1, 1.25, 1.5, 2, 0.5, 0.75];

/** The next speed in the cycle: 1, 1.25, 1.5, 2, 0.5, 0.75, then 1 again. */
function nextSpeed(now) {
  const i = SPEED_STEPS.indexOf(now);
  return SPEED_STEPS[(i + 1) % SPEED_STEPS.length];
}

module.exports = class PlayerControls {
  constructor(meta) {
    this.meta = meta || { name: 'PlayerControls' };
  }

  load(key, fallback) {
    try {
      const v = BdApi.Data.load(this.meta.name, key);
      return v === undefined || v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  save(key, value) {
    try { BdApi.Data.save(this.meta.name, key, value); } catch { /* not kept */ }
  }

  decorate() {
    for (const media of document.querySelectorAll('[id^="message-accessories-"] video, [id^="message-accessories-"] audio')) {
      // looping, silent, self-playing videos are GIFs: nothing to control
      if (media.dataset.pc || (media.tagName === 'VIDEO' && media.loop && media.autoplay)) continue;
      const holder = media.closest('[id^="message-accessories-"]');
      media.dataset.pc = '1';
      const volume = this.load('volume', null);
      if (typeof volume === 'number' && volume >= 0 && volume <= 1) media.volume = volume;
      const onVolume = () => this.save('volume', media.volume);
      const onPlay = () => { media.playbackRate = Number(media.dataset.pcSpeed || 1); };
      media.addEventListener('volumechange', onVolume);
      media.addEventListener('play', onPlay);
      this.undo.push(() => {
        media.removeEventListener('volumechange', onVolume);
        media.removeEventListener('play', onPlay);
        delete media.dataset.pc;
        delete media.dataset.pcSpeed;
        media.playbackRate = 1;
      });
      const bar = document.createElement('div');
      bar.className = 'pc-bar';
      const button = (text, title, run) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.title = title;
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); run(b); });
        bar.append(b);
      };
      button('1×', 'Playback speed', (b) => {
        const speed = nextSpeed(Number(media.dataset.pcSpeed || 1));
        media.dataset.pcSpeed = String(speed);
        media.playbackRate = speed;
        b.textContent = `${speed}×`;
      });
      button('Loop', 'Play it again and again', (b) => {
        media.loop = !media.loop;
        b.classList.toggle('on', media.loop);
      });
      if (media.tagName === 'VIDEO' && document.pictureInPictureEnabled) {
        button('Pop out', 'Keep watching in a floating window', () => { media.requestPictureInPicture().catch(() => {}); });
      }
      holder.append(bar);
    }
  }

  start() {
    this.undo = [];
    BdApi.DOM.addStyle(this.meta.name, '.pc-bar{display:flex;gap:6px;margin-top:4px;justify-self:start}.pc-bar button{padding:2px 8px;border:0;border-radius:4px;background:var(--background-secondary,#2b2d31);color:var(--text-normal,#dbdee1);font-size:12px;cursor:pointer}.pc-bar button.on{background:var(--brand-500,#5865f2);color:#fff}');
    this.decorate();
    this.timer = setInterval(() => this.decorate(), 1500);
  }

  stop() {
    clearInterval(this.timer);
    for (const undo of this.undo || []) undo();
    this.undo = [];
    document.querySelectorAll('.pc-bar').forEach((el) => el.remove());
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('Videos and audio in chats get a small bar underneath: speed (click to cycle), Loop, and Pop out for videos. The volume you set is used for the next one.');
    return addFamily(box, this.meta.name);
  }
};

Object.assign(module.exports, { nextSpeed });
