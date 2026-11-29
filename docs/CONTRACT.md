# How the favourites plugins fit together

FastFavourites is being split into four plugins. Each one works alone, and they combine without getting in each other's
way. This file is the agreement between them.

| Plugin | Owns |
| --- | --- |
| **FastFavourites** | Fast GIF previews (smaller picker requests), background caching, speed profiles, and the dead-GIF tidy-up (auto-remove, *Check now*, *Put back*). |
| **FavouriteVideos** | The star on videos in chats, the saved videos list, the **Videos** tab in the picker, sending, link renewal, and caching video stills. |
| **FavouriteImages** | The same for pictures: star, saved list, **Pictures** tab, sending, renewal, caching. |
| **FavouriteCategories** | Category chips under *Search Favorites* for whichever kinds are present (GIFs always; Videos and Pictures when their plugin is on), plus the right-click category menu. |

## The picker row

- The row sits under *Search Favorites* in Discord's Favorites view.
- Whichever plugin starts first and finds no row creates it, marked `data-owner="<plugin name>"`. The others add their
  own parts to the existing row.
- When the owner stops, it hands the row to the next plugin still running by firing `ff:row-orphaned`.
- **Tabs**: GIFs (Discord's own grid) is always first. FavouriteVideos adds *Videos* and FavouriteImages adds
  *Pictures*. Each media plugin draws its own grid over Discord's while its tab is selected.
- **Chips**: FavouriteCategories adds chips after the tabs for the selected tab's kind. Without it, there are no chips
  and each tab shows everything.

## Talking to each other

- **No globals.** Everything goes through `CustomEvent`s on `document`:
  - `ff:tab-changed` `{ kind }`: the selected tab changed.
  - `ff:items-changed` `{ kind }`: something was saved, removed or renewed.
  - `ff:filter` `{ kind, keys | null }`: Categories asks the current tab's grid to show only these keys (`null` means
    all).
  - `ff:menu` `{ kind, item, menu }`: a tile's right-click menu is open, so plugins add their own items.
- **Reading another plugin's data**: through `BdApi.Data.load('<plugin>', '<key>')`, read-only, with these shapes:
  - `FavouriteVideos` → `videos`: `[{ url, name, label, addedAt, width, height, thumb? }]`
  - `FavouriteImages` → `pictures`: the same shape.
  - `FavouriteCategories` → `categories.gifs` / `categories.videos` / `categories.pictures`: `[{ id, name, items: [key] }]`
- **The key of an item**: a Discord upload's file path (`/attachments/...`, which stays the same when the link's
  signature is renewed), otherwise its full link.

## Rules every plugin keeps

- **Shared code.** It lives in `shared/` and a build step copies it into each plugin file. There are no remote
  libraries, no minifying, and the plugin's header stays first.
- **Its own CSS prefix**: `ff-` (FastFavourites), `fv-` (Videos), `fi-` (Images), `fc-` (Categories).
- **Clean stop.** On stop, every DOM change, listener, timer and style is removed.
- **No auto-update.** At most a notice linking to the release page.
- **Migration from the single plugin.** On first start, each plugin imports its own keys from `FastFavourites` 1.x
  settings (categories, saved videos, pictures, cache and tidy-up state). If the old all-in-one FastFavourites is still
  on, the new plugins show a notice and do not start, so the GIF picker is never changed twice.

## Private (not in this repo)

- **A small add-on** in the owner's own setup copies FavouriteVideos' saves into another app's list. The public plugins
  know nothing about it.
