# BitShelf games

Each folder holds one DOS game. The matching `<id>.json` file holds its library cover. Keep them together when you update a game.

- `index.html` has the game's buttons and help text, then calls `play()` with its DOS settings and the list of files to load. The options are described in `../player/player.js`.
- `style.css` has the game's own look on top of `../player/player.css`. Krypton Egg has a different layout and does not use the shared styles.
- `game.js` is only there when a game needs extra behaviour. Supaplex saves its player list and has arrows that clear a tile. Bumpy answers the display setup screens.
- `poster.*` is shown before the game starts.
- Everything else is a DOS file. Names must match the `files` list exactly, including case.

Buttons send the JavaScript key code in `data-key`. The player fills in `#pad` and, if present, `#keyboard`.

## Add a game

Copy an existing folder, change its files and settings, add a cover JSON file and list the game in `src/games.js`.
