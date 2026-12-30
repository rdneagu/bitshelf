# BitShelf games

Each folder holds one DOS game. The matching `<id>.json` file holds its library cover. Keep them together when you update a game.

- `index.html` has the game's buttons and help text, then calls `play()` with its DOS settings and the list of files to load. The options are described in `../player/player.js`.
- `style.css` has the game's own look on top of `../player/player.css`. Krypton Egg has a different layout and does not use the shared styles.
- `game.js` is only there when a game needs extra behaviour. Supaplex has arrows that clear a tile. Bumpy answers the display setup screens.
- `poster.*` is shown before the game starts.
- Everything else is a DOS file. Names must match the `files` list exactly, including case.

## Shared and per-game buttons

The player adds what every game has: Mute, Full screen, Hide, More, Restart, Done, the settings, and the keyboard and arrows in place of `#keyboard` and `#pad`. To change one of these for all games, edit `../player/player.js`.

A page lists only what its own game needs: the action buttons, keys such as Esc or F1 in the button bar, and help text or extra keys in `#more`. These send the JavaScript key code in `data-key`. If the button bar is full, `data-more="sound full"` moves Mute and Full screen under More.

## Saves

List the DOS files a game writes in `saves` and set `id` to the folder name. The player copies them to `localStorage` under `bitshelf-save-<id>`, as an object of file names and base64 contents, and puts them back on the next start. It also adds Export save and Import save under More.

## Add a game

Copy an existing folder, change its files and settings, add a cover JSON file and list the game in `src/games.js`.

A game that can move at any angle can use a joystick in place of the D-pad. Load `../../player/stick.css` and set `stick` to `'mouse'` or `'keys'`, depending on what the game reads.

The D-pad goes on the left and the action buttons on the right. Stack one or two action buttons, and place three or four in a cross.
