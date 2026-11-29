# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro (chosen by the owner), static output, published to GitHub Pages by a GitHub Actions workflow. The site lives in
`site/` so the plugins and their tests stay untouched at the repo root.

## Users

Discord users who run BetterDiscord, or are about to, and want their favourites to work better: GIFs that load fast,
favourite videos, pictures and files, categories, backups. They arrive from a Discord chat, a GitHub link or a search,
and want to know in seconds what a plugin does and how to install it. Second, the site is a portfolio piece for the
author, CodexManvik, so the craft has to show; but it never talks about the author before the plugins.

## Product Purpose

The front page of CodexManvik's BetterDiscord plugins: one place that explains each plugin, how they fit together, how
to install them, and where to get help. Success is a visitor who installs the plugin they came for without reading a
README, and who comes away trusting it.

## Positioning

A family of small, single-purpose plugins that work together (one row in the GIF picker, shared categories, shared
backups) instead of one plugin that does everything. Each one is switched on only if wanted. They are careful by design:
the tidy-up only removes a favourite after two checks 12 hours apart, caching only runs while Discord is idle, nothing
is collected or sent anywhere, and every plugin is tested on each push.

## Operating Context

- Install flow: download a `.plugin.js` file from GitHub Releases, put it in the BetterDiscord plugins folder (User
  Settings → Plugins → Open Plugins Folder), switch it on.
- Visitors are inside Discord's world: its GIF picker, Favorites tab, star on media, right-click menus. The plugins add
  to those surfaces, so the site describes them in Discord's own terms.
- Repo: github.com/CodexManvik/discord-plugins (private for now; Pages published with GitHub Pro).

## Capabilities and Constraints

Plugins (all 1.0.0 except FastFavourites 2.0.0):

- **FastFavourites**: favourite GIFs load fast (previews at the size shown, about a fifth of the data); idle-paced
  background caching with fast/normal/slow speeds; optional careful tidy-up of dead favourites with Put back.
- **FavouriteCategories**: categories as chips under Search Favorites; right-click to sort; bigger view (Ctrl+Alt+G).
- **FavouriteVideos / FavouriteImages / FavouriteFiles**: Discord's own star on media in chats saves it; a tab under
  Favorites sends it; links renewed so they keep working.
- **FavouritesBackup**: weekly and on-demand backups to a file; merge-only import.
- **LocalTimestamps**: "8pm EST" in a message gets a badge with that time in your own zone.

Constraints: BetterDiscord is against Discord's Terms of Service, and the site says so plainly. Not affiliated with
Discord or BetterDiscord, and must not look like Discord's or BetterDiscord's own branding (no Discord logo, no
Blurple-clone identity). MIT licence.

## Brand Commitments

Author name: CodexManvik. Plugin names as above. Voice from the READMEs: plain, concrete, British spelling
("favourites"), says exactly what happens and what does not. No hype.

## Evidence on Hand

- Each plugin's README and CHANGELOG under `plugins/<Name>/`.
- Tests on every push (GitHub Actions badge).
- No screenshots yet: they will be added later and must not show the owner's personal favourites. No download counts,
  testimonials or user numbers exist; none may be invented.

## Product Principles

1. Install in a minute: every plugin page leads to the download and three install steps.
2. Say what it does in Discord's own terms, then what it never does.
3. Pick only what you want: the family is optional pieces, never a bundle.
4. Honest about risk: the ToS note and privacy facts are stated, not buried.
