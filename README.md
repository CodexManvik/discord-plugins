# Discord plugins

[BetterDiscord](https://betterdiscord.app) plugins by CodexManvik.

![Tests](https://github.com/CodexManvik/discord-plugins/actions/workflows/test.yml/badge.svg)

| Plugin | What it does |
| --- | --- |
| [FastFavourites](plugins/FastFavourites) | Favourite GIFs that load fast and stay organised, plus favourite videos and pictures, each with their own categories. |

## Install a plugin

1. Install [BetterDiscord](https://betterdiscord.app).
2. Download the plugin's `.plugin.js` file from [Releases](https://github.com/CodexManvik/discord-plugins/releases).
3. In Discord, open *User Settings → Plugins → Open Plugins Folder*, put the file there, and switch it on.

## Layout

- `plugins/<Name>/`: one plugin, with its file, README, changelog and tests.
- `.github/workflows/test.yml`: checks every plugin file and runs every plugin's tests on each push.

Run the tests locally with `npm test`.

## Disclaimer

BetterDiscord, like any client modification, is against Discord's Terms of Service. Use these plugins at your own
discretion. Not affiliated with Discord or BetterDiscord.

## License

[MIT](LICENSE) © CodexManvik
