# Gobble & Gone — The Great Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dengzy1998/turkey-great-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dengzy1998/turkey-great-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A complete, original turkey escape game for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01). You are a turkey escaping becoming Thanksgiving dinner: outrun Farmer Jed through the farmyard, dodge the barn's rolling barrels, survive Chef Marge and the Great Oven in the kitchen, and burst through the window to freedom.

**What is inside:** 3 stages (Farmyard → Barn & Orchard → The Kitchen) · 2 bosses (Farmer Jed's tractor, Chef Marge & the Great Oven) · 6 relics (Feather Boots, Wishbone Charm, Corn Magnet, Gobble Dash, Hay Camo, Pumpkin Shield) · 12 obstacles · 3 permanent upgrades bought with banked wishbones · title screen, HUD gameplay, caught and escaped end screens with restart.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules, all art drawn on canvas and all sound synthesised with Web Audio.

- **Space / click** — jump (double-jump with Feather Boots)
- **Shift** — dash away from the farmer
- **↓** — hide in a haystack when the farmer closes in
- **P** — pause · **M** — mute · **R** — restart after an ending

## Layout

- `game/` — the playable game: `index.html` and `src/` (one file per job: `config`, `random`, `audio`, `input`, `sprites`, `world`, `bosses`, `relics`, `render`, `shots`, `autopilot`, `main`)
- `screenshots/` — four real renders of the game (title, busy play, oven boss, escaped ending)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — tiny local static server for play-testing

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
