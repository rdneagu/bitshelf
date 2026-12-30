# BitShelf games

The matching `<id>.json` file holds each game's library cover. Keep it with the game when you update it.

## Standalone games

Each HTML file contains a playable DOS game with its own copy of the emulator.

## Games in the shared player

`../player/player.html?game=<id>` runs the game in the `<id>` folder. The ID must be listed in `shared` in `src/games.js`. The folder holds

- `game.json` with the title, help text, touch buttons and DOS settings. `folder` is the DOS directory, `command` starts the game, `cycles` sets the emulator speed and `files` lists every file to load. Button `key` values are JavaScript key codes.
- `poster.png`, shown before the game starts.
- The DOS files, with names matching `files` exactly, including case.
