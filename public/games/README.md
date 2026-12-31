# BitShelf games

Each folder holds one DOS game. The matching `<id>.json` file holds its library cover. Keep them together when you update a game.

- `index.html` has the game's buttons and help text, then calls `play()` with its DOS settings and the name of the game archive. The options are described in `../player/player.js`.
- `style.css` has the game's own look on top of `../player/player.css`. Krypton Egg has a different layout and only uses `../player/shared.css`.
- `game.js` is only there when a game needs extra behaviour. Supaplex has arrows that clear a tile. Bumpy answers the display setup screens.
- `poster.*` is shown before the game starts.
- `game.zip` contains the DOS files inside the directory set by `folder`. Include explicit directory entries and match the case of the command and save files. The player extracts the archive before restoring saves.
- The cover JSON contains a data URL matching the poster bytes. Run `node scripts/check-games.mjs` from the repository root to check the catalogue and covers.

## Shared and per-game buttons

The player adds what every game has: Mute, Full screen, Hide, More, Restart, Done, the settings, and the keyboard (with Esc, Tab and F1 to F12) and arrows in place of `#keyboard` and `#pad`. To change one of these for all games, edit `../player/player.js`.

A page lists only what its own game needs: the action buttons, shortcuts to often used keys in the button bar, and help text or extra keys in `#more`. These send the JavaScript key code in `data-key`. The shared player always places Mute and Full screen under More.

## Saves

List the DOS files a game writes in `saves` and set `id` to the folder name. The player copies them to `localStorage` under `bitshelf-save-<id>`, as an object of file names and base64 contents, and puts them back on the next start. It also adds Export save and Import save under More. For fixed-size slots, set `saveSize` to the expected byte count. Packaged files use their original size.

## Add a game

Copy an existing folder, change its files and settings, add a cover JSON file and list the game in `src/games.js`.

The Joystick setting swaps the D-pad for a joystick that presses the same arrow keys, one at a time by default. Use `diagonal:true` to allow two axes at once. If a game reads the mouse, set `stick:'mouse'` so its joystick moves at any angle. Set the joystick colour with `--stick` in `style.css`.

The D-pad goes on the left and the action buttons on the right. Stack one or two action buttons, and place three or four in a cross.

Use `blocked` to leave a direction out of the D-pad and joystick when a button already does it. Titus blocks Up because it has a Jump button.
