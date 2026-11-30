/**
 * @name NoTelemetry
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Stops Discord’s own usage tracking calls inside the app, and says whether it managed to.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/NoTelemetry
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/NoTelemetry/NoTelemetry.plugin.js
 */

/*
 * Discord reports what you click and see to its analytics. This replaces the functions that send those reports with
 * ones that do nothing, and counts what it stopped. Its settings say which of them it found: when Discord renames them,
 * you can see that it is no longer working instead of assuming it is.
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

module.exports = class NoTelemetry {
  constructor(meta) {
    this.meta = meta || { name: 'NoTelemetry' };
    this.stopped = 0;
    this.found = [];
  }

  /** Replaces `method` on `target` with nothing; true when there was something to replace. */
  silence(target, method, label) {
    if (typeof target?.[method] !== 'function') return false;
    BdApi.Patcher.instead(this.meta.name, target, method, () => {
      this.stopped += 1;
      return Promise.resolve();
    });
    this.found.push(label);
    return true;
  }

  start() {
    this.stopped = 0;
    this.found = [];
    const W = BdApi.Webpack;
    const attempt = (run) => { try { run(); } catch { /* not in this build */ } };
    attempt(() => this.silence(W.getByKeys?.('AnalyticEventConfigs')?.default, 'track', 'analytics events'));
    attempt(() => this.silence(W.getByKeys?.('track', 'trackMaker'), 'track', 'tracked actions'));
    attempt(() => this.silence(W.getByKeys?.('submitLiveCrashReport'), 'submitLiveCrashReport', 'crash reports'));
  }

  stop() {
    BdApi.Patcher.unpatchAll(this.meta.name);
    this.found = [];
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p(this.found.length ? `Stopping: ${this.found.join(', ')}. ${this.stopped} calls stopped since Discord started.` : 'Not working on this version of Discord: none of the tracking functions it knows were found.');
    p('This only covers what these functions send from the app. Discord still knows everything that goes through its servers, such as your messages.');
    return addFamily(box, this.meta.name);
  }
};
