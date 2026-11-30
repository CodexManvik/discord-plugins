# How the plugins fit together

Each plugin works alone. Together they share one row in the GIF picker, one set of categories, one backup and one pack
format.

## Kinds

The registry is at the top of `shared/base.js` (`FX_KINDS`, `FX_ORDER`, `FX_OWNERS`, `FX_DATA_KEY`). A kind listed there
gets a tab, categories, the bigger view and (when listed in `PACK_KINDS` and in FavouritesBackup's `MEDIA`) packs and
backups.

| Kind | Owner | Saved under |
| --- | --- | --- |
| gifs | Discord's own favourites | Discord |
| videos | FavouriteVideos | `videos` |
| pictures | FavouriteImages | `pictures` |
| files | FavouriteFiles | `files` |
| snippets | FavouriteSnippets | `snippets` |

An item is `{ url, name, label, addedAt, width, height, thumb?, type?, size?, text? }`. Its **key** is a Discord upload's
file path (which survives link renewal), otherwise its `url`. A snippet's `url` is `snippet:<hash of the text>-<length>`.

## Talking to each other

No globals: `CustomEvent`s on `document`, each with `from` in its detail.

- `fx:tab` `{ kind }`: the chosen tab changed.
- `fx:items` `{ kind, added | removed | renewed }`: a saved list changed.
- `fx:filter` `{ kind }`: categories or the chosen category changed.
- `fx:menu` `{ kind, item, menu }`: a right-click menu is open; plugins add their items.

Plugins read each other's data with `BdApi.Data.load`. FavouritesBackup and share packs also write other plugins' lists,
only adding, and then fire `fx:items`. HomeBase writes FastFavourites' `speedProfile`.

The picker row is `.fx-row`, made by whichever plugin gets there first; each plugin marks its parts `data-by="<name>"`.

## Packs

`<name>.favpack.json`: `{ open_with, app: "FavouritePack", format: 1, name, kind, items }`, at most 500 items and 1 MB.
A pack is untrusted input: links must be `https` on the hosts in `PACK_HOSTS`, every field is checked, and its words are
only ever set as text. A change to the shape raises `format`.

## Rules

- Shared code lives in `shared/` and `npm run build` copies it into each plugin, so every plugin stays one file.
- A new plugin goes in `FAMILY` (`shared/family.js`) and `site/src/data/plugins.ts`.
- Any change to a plugin file needs a new `@version` (a test checks it): HomeBase carries each file's fingerprint, and
  cannot update itself.
- Nothing downloads, installs or updates without a click. Nothing is sent as a message except the item you click.
- Stopping a plugin removes every DOM change, listener, timer and style.
