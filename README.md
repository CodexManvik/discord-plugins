# Discord plugins

Free Discord plugins for [BetterDiscord](https://betterdiscord.app) by CodexManvik: favorite (favourite) GIFs, videos,
images and files.

![Tests](https://github.com/CodexManvik/discord-plugins/actions/workflows/test.yml/badge.svg)

**Website:** <https://codexmanvik.github.io/discord-plugins/>, with a download and a page for every plugin.

| Plugin | What it does |
| --- | --- |
| [FastFavourites](plugins/FastFavourites) | Favourite GIFs that load fast, and an optional tidy-up of dead ones. |
| [FavouriteCategories](plugins/FavouriteCategories) | Your own categories for favourites, with chips in the GIF picker and a bigger view. |
| [FavouriteVideos](plugins/FavouriteVideos) | Favourite videos like GIFs, in a Videos tab. |
| [FavouriteImages](plugins/FavouriteImages) | Favourite pictures like GIFs, in a Pictures tab. |
| [FavouriteFiles](plugins/FavouriteFiles) | Favourite files and sound clips, in a Files tab. |
| [FavouriteSnippets](plugins/FavouriteSnippets) | The texts you send often, on a Texts tab. |
| [ReplyReminder](plugins/ReplyReminder) | Marks the DMs you have not answered. |
| [FavouritesBackup](plugins/FavouritesBackup) | Weekly and on-demand backups of all your favourites and categories. |
| [LocalTimestamps](plugins/LocalTimestamps) | Times written in messages ("8pm EST") shown in your own time zone. |

**New to BetterDiscord?** [Start here](https://codexmanvik.github.io/discord-plugins/start/).

### Toolbox

| Plugin | What it does |
| --- | --- |
| [MediaViewer](plugins/MediaViewer) | Pictures at full size. |
| [PlayerControls](plugins/PlayerControls) | Better video and audio controls. |
| [FolderPictures](plugins/FolderPictures) | Send pictures from a folder. |
| [ReadItAll](plugins/ReadItAll) | Mark everything as read. |
| [NoTelemetry](plugins/NoTelemetry) | Stop usage tracking in the app. |
| [HideLockedEmojis](plugins/HideLockedEmojis) | Only see what you can send. |
| [SmoothDiscord](plugins/SmoothDiscord) | Soft animations. |

**One file for all of it:** [HomeBase](plugins/HomeBase) installs, updates and switches the rest. [ScreenshotMode](plugins/ScreenshotMode)
blurs who is who before you share a chat.

## Install a plugin

1. Install [BetterDiscord](https://betterdiscord.app).
2. Download the plugin's `.plugin.js` file from [the website](https://codexmanvik.github.io/discord-plugins/).
3. In Discord, open *User Settings → Plugins → Open Plugins Folder*, put the file there, and switch it on.

## Layout

- `plugins/<Name>/`: one plugin, with its file, README, changelog and tests.
- `shared/`: code the favourites plugins share. `npm run build` copies it into each plugin file, so every plugin stays
  one file. See [docs/CONTRACT.md](docs/CONTRACT.md) for how they work together.
- `site/`: the website (Astro), published to GitHub Pages by `.github/workflows/pages.yml`. Run it with
  `cd site && npm install && npm run dev`.
- `.github/workflows/test.yml`: checks every plugin file and runs every plugin's tests on each push.

Run the tests locally with `npm test`.

## Disclaimer

BetterDiscord, like any client modification, is against Discord's Terms of Service. Use these plugins at your own
discretion. Not affiliated with Discord or BetterDiscord.

## License

[MIT](LICENSE) © CodexManvik
