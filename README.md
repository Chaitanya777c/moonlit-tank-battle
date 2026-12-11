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

This game uses an offline local backend; there is no hosted account service. The
browser creates a local player ID and stores the profile, wallet, progress, inventory,
and battle history in IndexedDB, with a localStorage mirror/fallback. Wallet balance
changes and their audit entries are committed together in one IndexedDB transaction.
Settings includes the wallet ledger and JSON export/import. Importing a backup restores
its local player ID.

The local economy includes battle coins and XP, level-up coin/diamond bonuses, daily
rewards, one-time mission and achievement claims, currency exchange, skins, and HE
payload upgrades. “Free gems” is a plain offline daily drop; it is not an advertisement
reward. There are no real-money purchases or verified ad rewards in offline mode.

An offline browser game cannot provide server-side anti-cheat, verified purchases,
identity login, or cloud synchronization. A player with access to the device can alter
local game data. Reinstalling or moving to another device requires restoring an exported
backup; the local player ID alone does not recover the save.

For offline play on a phone or laptop, open the GitHub Pages site once while online so
the game files can be cached. Then use the browser's **Install app** / **Add to Home
Screen** option. The installed game and your local save work offline. Opening the files
directly also works offline on desktop, but service-worker caching and install prompts
require the HTTPS site. Private browsing may discard saves and cached files.

Separate browsers/devices have separate saves unless you transfer a backup. GitHub Pages
hosts the static game files only; it does not store player data.

## Project layout

```
index.html        page shell
css/style.css     styles
js/menu.js        main menu, shop, missions, save data
js/backend.js     offline IndexedDB profile and wallet ledger
js/game.js        battle scene
assets/menu.webp  menu art (compressed)
assets/menu-original.png  original art, not loaded by the game
```

## Hosting

GitHub Pages: Settings > Pages > branch `main`, folder `/ (root)`.
The Rubik font loads from Google Fonts; offline the game falls back to a system font.
