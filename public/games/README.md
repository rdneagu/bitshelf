# BitShelf games

Each folder holds one DOS game. The matching `<id>.json` file holds its library cover. Keep them together when you update a game.

- `index.html` has the game's buttons and help text, then calls `play()` with its DOS settings and the list of files to load. The options are described in `../player/player.js`.
- `style.css` has the game's own look on top of `../player/player.css`. Krypton Egg has a different layout and does not use the shared styles.
- `game.js` is only there when a game needs extra behaviour. Supaplex has arrows that clear a tile. Bumpy answers the display setup screens.
- `poster.*` is shown before the game starts.
- Everything else is a DOS file. Names must match the `files` list exactly, including case.

Buttons send the JavaScript key code in `data-key`. The player fills in `#pad` and, if present, `#keyboard`.

## Saves

List the DOS files a game writes in `saves` and set `id` to the folder name. The player copies them to `localStorage` under `bitshelf-save-<id>`, as an object of file names and base64 contents, and puts them back on the next start. Add buttons with the IDs `export` and `import` to let players move their save.

## Add a game

Copy an existing folder, change its files and settings, add a cover JSON file and list the game in `src/games.js`.

A game that can move at any angle can use a joystick in place of the D-pad. Load `../../player/stick.css` and set `stick` to `'mouse'` or `'keys'`, depending on what the game reads.

The D-pad goes on the left and the action buttons on the right. Stack one or two action buttons, and place three or four in a cross.
