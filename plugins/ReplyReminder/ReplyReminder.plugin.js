/**
 * @name ReplyReminder
 * @author CodexManvik
 * @authorLink https://github.com/CodexManvik
 * @version 1.0.1
 * @description Marks the direct messages you have not answered: when they wrote last, a "reply?" mark shows on that conversation after a while. Everything stays on your computer.
 * @website https://github.com/CodexManvik/discord-plugins/tree/main/plugins/ReplyReminder
 * @source https://github.com/CodexManvik/discord-plugins/blob/main/plugins/ReplyReminder/ReplyReminder.plugin.js
 */

/*
 * Who wrote last, in one-to-one conversations with people. It learns this from messages as Discord receives them, and
 * from conversations Discord already holds in memory: it asks Discord's servers for nothing and keeps no message text,
 * only the conversation's number, whose turn it was, and when. So it knows about conversations that had a message (or
 * that you opened) since you switched it on.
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

const HOUR = 60 * 60_000;
const WAITS = [[0, 'at once'], [HOUR, 'after an hour'], [6 * HOUR, 'after 6 hours'], [24 * HOUR, 'after a day'], [72 * HOUR, 'after 3 days']];
const FORGET_MS = 60 * 24 * HOUR;
const KEEP_MAX = 500;

/* ---------- the rules (pure, tested) ---------- */

/** What a message changes: the conversation's last word is theirs or mine. An older message changes nothing. */
function noteMessage(state, { channel, mine, at, id }) {
  if (!channel || !id || !Number.isFinite(at)) return state;
  const old = state[channel];
  if (old && old.at > at) return state;
  if (old && old.id === id) return state;
  return { ...state, [channel]: { mine: Boolean(mine), at, id } };
}

/** The conversations waiting for your answer, longest waiting first. */
function waiting(state, now, after) {
  return Object.entries(state)
    .filter(([, c]) => !c.mine && !c.done && now - c.at >= after && now - c.at < FORGET_MS)
    .sort((a, b) => a[1].at - b[1].at)
    .map(([channel, c]) => ({ channel, at: c.at }));
}

/** "Not this one": quiet until they write again. */
function dismiss(state, channel) {
  return state[channel] ? { ...state, [channel]: { ...state[channel], done: true } } : state;
}

/** Old and surplus conversations forgotten, newest kept. */
function prune(state, now) {
  return Object.fromEntries(Object.entries(state).filter(([, c]) => now - c.at < FORGET_MS).sort((a, b) => b[1].at - a[1].at).slice(0, KEEP_MAX));
}

function ago(ms) {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / 60_000))} min`;
  if (ms < 48 * HOUR) return `${Math.round(ms / HOUR)} h`;
  return `${Math.round(ms / (24 * HOUR))} days`;
}

/* ---------- the plugin ---------- */

module.exports = class ReplyReminder {
  constructor(meta) {
    this.meta = meta || { name: 'ReplyReminder' };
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

  wait() {
    const after = this.load('after', HOUR);
    return WAITS.some(([ms]) => ms === after) ? after : HOUR;
  }

  store(name) {
    try { return BdApi.Webpack.getStore(name); } catch { return null; }
  }

  /** Discord's dispatcher, which every new message goes through: by its own methods first, then the stores' field. */
  findDispatcher() {
    const fits = (d) => d && typeof d.subscribe === 'function' && typeof d.unsubscribe === 'function' && typeof d.dispatch === 'function';
    let found = null;
    try { found = BdApi.Webpack.getByKeys?.('dispatch', 'subscribe', 'register'); } catch { /* the field below */ }
    if (!fits(found)) found = this.store('UserStore')?._dispatcher;
    return fits(found) ? found : null;
  }

  /** A one-to-one conversation with a person (not a group, a server channel or a bot). */
  person(channelId) {
    const channel = this.store('ChannelStore')?.getChannel?.(channelId);
    if (!channel || channel.type !== 1) return null;
    const id = channel.recipients?.[0];
    const user = id && this.store('UserStore')?.getUser?.(id);
    if (user?.bot || user?.system) return null;
    return { name: user?.globalName || user?.username || 'someone' };
  }

  /** One message, from the dispatcher or from what Discord already holds. */
  note(channelId, message) {
    if (!message?.id || message.state === 'SENDING' || !this.person(channelId)) return;
    const me = this.store('UserStore')?.getCurrentUser?.()?.id;
    if (!me || !message.author?.id) return;
    const at = new Date(message.timestamp?.valueOf?.() ?? message.timestamp).getTime();
    const next = noteMessage(this.state, { channel: channelId, mine: message.author.id === me, at, id: message.id });
    if (next !== this.state) {
      this.state = next;
      this.dirty = true;
    }
  }

  /** The last message of each conversation Discord has loaded (no request is made). */
  look() {
    const messages = this.store('MessageStore');
    const ids = this.store('PrivateChannelSortStore')?.getPrivateChannelIds?.() || [];
    for (const id of ids.slice(0, 100)) {
      const loaded = messages?.getMessages?.(id);
      // only the newest part of a conversation says who wrote last
      if (loaded && !loaded.hasMoreAfter) this.note(id, loaded.last?.());
    }
  }

  /** The marks on the list of direct messages. */
  mark() {
    const now = Date.now();
    const due = new Map(waiting(this.state, now, this.wait()).map((c) => [c.channel, c.at]));
    for (const link of document.querySelectorAll('a[href^="/channels/@me/"]')) {
      const channel = link.getAttribute('href').split('/')[3];
      let badge = link.querySelector(':scope .rr-mark');
      if (!due.has(channel)) {
        badge?.remove();
        continue;
      }
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'rr-mark';
        badge.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.state = dismiss(this.state, badge.dataset.channel);
          this.save('state', this.state);
          this.mark();
        });
        link.append(badge);
      }
      badge.dataset.channel = channel;
      badge.title = `They wrote ${ago(now - due.get(channel))} ago and you have not answered. Click to dismiss.`;
      if (badge.textContent !== 'reply?') badge.textContent = 'reply?';
    }
  }

  tick() {
    this.look();
    if (this.dirty) {
      this.state = prune(this.state, Date.now());
      this.save('state', this.state);
      this.dirty = false;
    }
    this.mark();
  }

  start() {
    this.state = this.load('state', {});
    BdApi.DOM.addStyle(this.meta.name, '.rr-mark{margin-left:auto;margin-right:4px;flex:0 0 auto;align-self:center;padding:0 6px;border-radius:8px;background:var(--status-warning,#f0b232);color:#000;font-size:11px;font-weight:700;line-height:16px;cursor:pointer;z-index:1}');
    this.onMessage = (e) => {
      if (e?.optimistic || !e?.message) return;
      this.note(e.channelId || e.message.channel_id, e.message);
    };
    this.dispatcher = this.findDispatcher();
    this.dispatcher?.subscribe('MESSAGE_CREATE', this.onMessage);
    this.tick();
    this.timer = setInterval(() => this.tick(), 3000);
  }

  stop() {
    clearInterval(this.timer);
    this.dispatcher?.unsubscribe?.('MESSAGE_CREATE', this.onMessage);
    if (this.dirty) this.save('state', this.state);
    document.querySelectorAll('.rr-mark').forEach((el) => el.remove());
    try { BdApi.DOM.removeStyle(this.meta.name); } catch { /* nothing to remove */ }
  }

  getSettingsPanel() {
    const box = document.createElement('div');
    box.style.cssText = 'color: var(--text-normal); line-height: 1.5; padding: 8px 0';
    const p = (text) => { const el = document.createElement('p'); el.textContent = text; box.append(el); return el; };
    p('A "reply?" mark shows on a direct message when they wrote last and you have not answered. Click the mark to dismiss it until they write again. No message text is kept, and nothing is asked of Discord’s servers, so it knows about conversations that had a message (or that you opened) since you switched it on.');
    const label = p('Show the mark ');
    const pick = document.createElement('select');
    pick.style.cssText = 'padding: 4px';
    for (const [ms, text] of WAITS) {
      const o = document.createElement('option');
      o.value = String(ms);
      o.textContent = text;
      o.selected = ms === this.wait();
      pick.append(o);
    }
    pick.addEventListener('change', () => {
      this.save('after', Number(pick.value));
      this.mark();
    });
    label.append(pick);
    const list = waiting(this.state || this.load('state', {}), Date.now(), this.wait());
    p(`Listening for new messages: ${this.dispatcher ? 'yes' : 'no (only conversations Discord has loaded are marked)'}.`);
    p(list.length ? `Waiting for you: ${list.slice(0, 20).map((c) => `${this.person(c.channel)?.name || 'someone'} (${ago(Date.now() - c.at)})`).join(', ')}.` : 'Nobody is waiting for you.');
    return addFamily(box, this.meta.name);
  }
};

// the rules above, for the tests (node --test); BetterDiscord only uses the class
Object.assign(module.exports, { noteMessage, waiting, dismiss, prune, ago });
