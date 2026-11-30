# LocalTimestamps

A [BetterDiscord](https://betterdiscord.app) plugin. Shows times that people write in messages in your own time zone.

## What it does

- When a message says "8pm EST", "20:00 UTC", "3:30 PM PST" or "9am GMT+5:30", a small badge right after it shows
  that time where you are.
- The time is read on the day the message was sent. The badge names the weekday when that falls on another day for you.
- Times already in your zone, code blocks and links are left alone. A bare number such as "5 EST" is not treated as a
  time.
- IST is read as India, CST as US Central and BST as British Summer Time.

## Install

1. Install [BetterDiscord](https://betterdiscord.app).
2. Download [`LocalTimestamps.plugin.js`](https://codexmanvik.github.io/discord-plugins/download/LocalTimestamps.plugin.js).
3. In Discord, open *User Settings → Plugins → Open Plugins Folder*, put the file there, and switch it on.

## License

[MIT](../../LICENSE) © CodexManvik. Not affiliated with Discord or BetterDiscord.
