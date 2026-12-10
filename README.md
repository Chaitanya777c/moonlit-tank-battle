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

## Progress and saving

Coins, gems, paint, upgrades and best runs are stored in your browser's `localStorage`
(key `moonlitTankSave`). Nothing is sent anywhere. In private browsing the game still
works but progress is not kept.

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
