# FastFavourites

A [BetterDiscord](https://betterdiscord.app) plugin that makes your favourite GIFs load fast and keeps them organised,
and lets you favourite videos and pictures too.

![Tests](https://github.com/CodexManvik/FastFavourites/actions/workflows/test.yml/badge.svg)

<!-- screenshots: see docs/SCREENSHOTS.md for the list to capture -->

## What it does

- **Fast previews.** Discord's GIF picker asks for every favourite you uploaded at full size, often 1 to 9 MB each, and the
  Favorites tab loads dozens at once. FastFavourites asks for each one at the size it is actually shown, in its own shape.
  That is about a fifth of the data.
- **Ready before you open it.** Discord renews the links to uploaded GIFs about once a day, and a renewed link misses
  Discord's cache. A few seconds after Discord starts, the plugin quietly loads the previews whose links changed, one at a
  time. A single timer then waits for the next link to expire, so only what was renewed is loaded again.
- **Your own categories.** Chips appear right under *Search Favorites*:
  - **All** is Discord's own grid.
  - **A category** shows only its GIFs, in the same place, and *Search Favorites* filters it too.
  - **Right-click** any favourite to tick its categories, or to make a new one with it in.
  - **Right-click a chip** to rename or delete it.
  - **Ctrl+Alt+G**, or the ⤢ chip, opens a bigger view for sorting a lot at once.
- **Videos and pictures too.** Point at any video or picture in a chat and click the ☆ in its corner to save it.
  - Under *Favorites* in the GIF picker, a **GIFs | Videos | Pictures** switch shows each with its own categories.
  - Click one to send it. A Discord link that has run out is renewed first.
  - Their previews are cached in the background, like your GIFs.
  - GIFs keep Discord's own star.
- **Tidy-up.** Right-click a favourite to remove it from your favourites. There is also an optional setting, off by
  default, that removes favourites whose link no longer works. It is careful about it:
  - A GIF is only removed after two checks at least 12 hours apart both find it gone.
  - Unclear answers, such as no connection or rate limits, never count against a GIF.
  - A check where more than half look gone changes nothing.
  - Removed links are listed in the settings, so you can add one back.

## Install

1. Install [BetterDiscord](https://betterdiscord.app).
2. Download [`FastFavourites.plugin.js`](https://github.com/CodexManvik/FastFavourites/releases/latest).
3. In Discord, open *User Settings → Plugins → Open Plugins Folder*, put the file there, and switch it on.

## Settings

- **Cache all favourites in the background.** On by default; about 0.5 MB per favourite, roughly once a day.
- **Only the newest N.** Limits the background cache to your newest favourites.
- **Remove favourites that no longer load.** Off by default.

The settings also show how many previews were made smaller and cached in this session, and when the next background
run is due.

## Privacy

Nothing is collected or sent anywhere. The plugin makes three kinds of request:

- the same preview requests Discord's picker would make;
- the GIFs you choose to send;
- if you switch on the tidy-up, a header-only check of each favourite's own link, once a day.

Your categories are stored in the plugin's own settings file. Your favourites are only changed when you remove one, or
when you have switched on the tidy-up.

## How it works

The interesting parts, for anyone curious:

- **Why it was slow.** I measured it. For uploaded GIFs the picker requests the whole animation converted to WebP at
  full size. Discord's media server crops to exactly the width and height it is given, and ignores
  `keep_aspect_ratio`. So each preview's size is worked out from the GIF's own dimensions, which Discord keeps in your
  favourites list.
- **Catching the request in time.** Changing an image's link after the browser has started loading it is too late: the
  full-size download is already under way. The plugin swaps the link at the moment Discord sets it. Measured before
  the fix, 190 of 209 previews missed the cache.
- **Caching by expiry.** Each signed link carries its expiry (`ex`, in hex). One timer is set for the soonest expiry plus
  a minute, and only links that actually changed are fetched again, with a full check every 6 hours as a safety net.
- **Removing dead GIFs safely.** Each check is a strike, removal needs two strikes 12 hours apart, and a run where most
  favourites look gone is treated as a network problem, not as dead GIFs.

The pure logic (links, timing, categories, the removal rules) is covered by tests: `npm test`.

## Disclaimer

BetterDiscord, like any client modification, is against Discord's Terms of Service. Use it at your own discretion.
This project is not affiliated with Discord or BetterDiscord.

## License

[MIT](LICENSE) © CodexManvik
