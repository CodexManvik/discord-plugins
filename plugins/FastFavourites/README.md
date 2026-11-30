# FastFavourites

A [BetterDiscord](https://betterdiscord.app) plugin that makes your favourite GIFs load fast and keeps the list tidy.

![Tests](https://github.com/CodexManvik/discord-plugins/actions/workflows/test.yml/badge.svg)

<!-- screenshots: see docs/SCREENSHOTS.md for the list to capture -->

## What it does

- **Fast previews.** Discord's GIF picker asks for every favourite you uploaded at full size, often 1 to 9 MB each, and the
  Favorites tab loads dozens at once. FastFavourites asks for each one at the size it is actually shown, in its own shape.
  That is about a fifth of the data.
- **Ready before you open it.** Discord renews the links to uploaded GIFs about once a day, and a renewed link misses
  Discord's cache. The plugin quietly loads the previews whose links changed, one at a time.
  - It only does this while you are not using Discord, so chats never slow down.
  - Its pace follows your connection: *fast*, *normal* or *slow*, measured or chosen in the settings.
- **Tidy-up.** Right-click a favourite to remove it from your favourites. There is also an optional setting, off by
  default, that removes favourites whose link no longer works. It is careful about it:
  - A GIF is only removed after two checks at least 12 hours apart both find it gone.
  - Discord uploads are only checked through a fresh, signed link.
  - Unclear answers, such as no connection or rate limits, never count against a GIF.
  - A check where more than half look gone changes nothing.
  - Removed links are listed in the settings, with *Put back*.

## The rest of the family

Since 2.0, the extras are their own plugins, so you switch on only what you want:

| Plugin | What it adds |
| --- | --- |
| [FavouriteCategories](../FavouriteCategories) | Categories, chips and the bigger view (Ctrl+Alt+G). |
| [FavouriteVideos](../FavouriteVideos) | Favourite videos, in a Videos tab. |
| [FavouriteImages](../FavouriteImages) | Favourite pictures, in a Pictures tab. |
| [FavouriteFiles](../FavouriteFiles) | Favourite files and sound clips, in a Files tab. |
| [FavouritesBackup](../FavouritesBackup) | Backups of all of it. |

Coming from 1.x? Install the ones you used. Your categories and saved pictures move across on their own the first
time each one starts.

## Install

1. Install [BetterDiscord](https://betterdiscord.app).
2. Download [`FastFavourites.plugin.js`](https://codexmanvik.github.io/discord-plugins/download/FastFavourites.plugin.js).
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
- Discord's own link-renewal request, for uploads whose link has run out;
- if you switch on the tidy-up, a header-only check of each favourite's own link, once a day.

Its settings stay in the plugin's own settings file. Your favourites are only changed when you remove one, or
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
