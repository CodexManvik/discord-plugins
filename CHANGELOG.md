# Changelog

## 1.3.2

- The star on videos and pictures is Discord's own GIF star, so it looks and behaves exactly like the one on GIFs.

## 1.3.1

- The star on videos and pictures now sits in each one's top-left corner and shows when you point at it. Before, it
  could be missing on pictures or in the wrong place on videos.

## 1.3.0

- Favourite videos and pictures: a ☆ on any video or picture in a chat saves it.
- A **GIFs | Videos | Pictures** switch under *Favorites* in the GIF picker. Each kind has its own categories, search,
  sending, previews and background caching.
- Discord links are renewed with whichever of Discord's request helpers really answers. *Put back* uses this too.

## 1.2.0

- Fixed: the tidy-up could remove Discord uploads that still worked. An upload whose link has no signature answers
  "not found" even when the file is there, so uploads are now only checked through a signed, unexpired link.
- **Put back** in the settings re-adds favourites the tidy-up removed, and keeps them out of later checks.
- **Check now**, and the last check's results, in the settings.

## 1.1.1

- Right-clicking a GIF to put it in a category no longer scrolls the list back to the top.

## 1.1.0

- Background caching no longer slows your chats: it waits until you have left Discord alone for 30 seconds, or Discord
  is in the background.
- It adapts to your connection. It measures the speed of its own downloads and picks a profile:
  - **Fast:** caches even while you use Discord.
  - **Normal:** caches only while you are not using Discord.
  - **Slow:** your newest 200 favourites only, with longer pauses.

  You can also pick one yourself in the settings.
- Fixed: a favourite GIF posted in a chat could change the remembered tile size, so every cached preview was downloaded
  again.
- The settings file is written much less often.

## 1.0.0

First public release.

- Smaller previews in the GIF picker, sized and shaped for the tile they are shown in.
- Background caching of every favourite, with one timer for when the soonest link expires.
- Your own categories as chips under *Search Favorites*, with right-click menus, rename, delete, and a bigger view
  (Ctrl+Alt+G).
- *Remove from favourites* in a GIF's right-click menu.
- An optional daily tidy-up of favourites that no longer load, off by default.
