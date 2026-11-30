# FavouritesBackup

A [BetterDiscord](https://betterdiscord.app) plugin. Keeps a copy of your favourites, so a lost account, a wiped Discord or a mistake costs nothing.

## What it does

- **Back up now** in the plugin's settings writes one file to *Downloads/Discord favourites backups*. It holds:
  - every favourite GIF;
  - the videos, pictures and files you saved with the other plugins;
  - your categories.
- **Automatic backups** (on by default) are made once a week. The newest 8 are kept, in the folder's *automatic*
  subfolder.
- **Import a backup…** shows what the file has that you do not, then adds only that. Nothing you have is removed or
  changed. Categories with the same name are merged.

## Install

1. Install [BetterDiscord](https://betterdiscord.app).
2. Download [`FavouritesBackup.plugin.js`](https://codexmanvik.github.io/discord-plugins/download/FavouritesBackup.plugin.js).
3. In Discord, open *User Settings → Plugins → Open Plugins Folder*, put the file there, and switch it on.

## License

[MIT](../../LICENSE) © CodexManvik. Not affiliated with Discord or BetterDiscord.
