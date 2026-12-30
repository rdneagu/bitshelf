# BitShelf games

Each folder holds one DOS game. The matching `<id>.json` file holds its library cover. Keep them together when you update a game.

- `index.html` has the game's buttons and help text, then calls `play()` with its DOS settings and the list of files to load. The options are described in `../player/player.js`.
- `style.css` has the game's own look on top of `../player/player.css`. Krypton Egg has a different layout and only uses `../player/shared.css`.
- `game.js` is only there when a game needs extra behaviour. Supaplex has arrows that clear a tile. Bumpy answers the display setup screens.
- `poster.*` is shown before the game starts.
- Everything else is a DOS file. Names must match the `files` list exactly, including case.

## Shared and per-game buttons

The player adds what every game has: Mute, Full screen, Hide, More, Restart, Done, the settings, and the keyboard (with Esc and F1 to F12) and arrows in place of `#keyboard` and `#pad`. To change one of these for all games, edit `../player/player.js`.

A page lists only what its own game needs: the action buttons, shortcuts to often used keys in the button bar, and help text or extra keys in `#more`. These send the JavaScript key code in `data-key`. If the button bar is full, `data-more="sound full"` moves Mute and Full screen under More.

## Saves

List the DOS files a game writes in `saves` and set `id` to the folder name. The player copies them to `localStorage` under `bitshelf-save-<id>`, as an object of file names and base64 contents, and puts them back on the next start. It also adds Export save and Import save under More.

## Add a game

Copy an existing folder, change its files and settings, add a cover JSON file and list the game in `src/games.js`.

The Joystick setting swaps the D-pad for a joystick that presses the same arrow keys, one at a time. If a game reads the mouse, set `stick:'mouse'` so its joystick moves at any angle. Set the joystick colour with `--stick` in `style.css`.

The D-pad goes on the left and the action buttons on the right. Stack one or two action buttons, and place three or four in a cross.

Use `blocked` to leave a direction out of the D-pad and joystick when a button already does it. Titus blocks Up because it has a Jump button.

Set `diagonals:true` if slanting the D-pad or joystick should press two arrow keys, as in Tyrian. For three or four action buttons, add `class="cross"` to `#actions` and list them in the order top, left, right, bottom.
