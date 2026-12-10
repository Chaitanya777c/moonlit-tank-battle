# Moonlit Tank Battle

A browser tank battle game. Open `index.html` to play (no build step, no dependencies).

**Mission:** destroy all three hostile tanks before the timer ends
(Deathmatch 165 s, Endurance 240 s, Blitz 90 s).

## Controls

| Action | Input |
| --- | --- |
| Move | A / D or arrow keys |
| Aim | Click or tap the field; T toggles auto-aim |
| Fire | Space, or hold FIRE |
| Abilities | 1 repair, 2 shield, 3 airstrike |
| Ammo | Q armor piercing, E high explosive |
| Pause | Esc or P (also pauses automatically when the tab is hidden) |

Touch controls appear in battle. Play in landscape.

## Offline play and local saves

All game progress stays in this browser on this device; nothing is sent to a server.
Each save has a stable local storage ID. Use Settings to copy the ID or export/import
a JSON backup to move progress between devices. Importing a backup restores its ID.

For offline play on a phone or laptop, open the GitHub Pages site once while online so
the game files can be cached. Then use the browser's **Install app** / **Add to Home
Screen** option. The installed game and your local save work offline. Opening the files
directly also works offline on desktop, but service-worker caching and install prompts
require the HTTPS site. Private browsing may discard saves and cached files.

This is local storage, not account sync: separate browsers/devices have separate saves
unless you transfer a backup.

## Project layout

```
index.html        page shell
css/style.css     styles
js/menu.js        main menu, shop, missions, save data
js/game.js        battle scene
assets/menu.webp  menu art (compressed)
assets/menu-original.png  original art, not loaded by the game
```

## Hosting

GitHub Pages: Settings > Pages > branch `main`, folder `/ (root)`.
The Rubik font loads from Google Fonts; offline the game falls back to a system font.
