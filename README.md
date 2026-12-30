# BitShelf

A React and Vite launcher for fifteen DOS games. Source, cover art, fonts and game data are in this repository. No API, accounts, CDN or file imports are needed.

**Keep the repository and site private unless you have permission to distribute the included games.** Site visitors can download the games. A private Git repository alone does not control access to the site. For personal use, serve locally or put the host behind authentication.

## Run locally

Use Node.js 24 with npm. In the folder containing package.json run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production build use `npm run build` then `npm run preview`. Serve the contents of dist through a static HTTP server. Relative paths work at the site root and under a repository subdirectory. Opening index.html with file:// will not work.

## Self-host with Docker

```sh
docker build -t bitshelf .
docker run --rm -p 127.0.0.1:8080:80 bitshelf
```

Visit http://localhost:8080/ on that computer. For remote access use a private network or an authenticated reverse proxy.

## GitHub

Create an empty private repository. Extract this source ZIP and run these commands in its root, replacing the placeholder URL.

```sh
git init -b main
git add .
git commit -m "Add BitShelf arcade"
git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
git push -u origin main
```

For optional Pages hosting, check the site's visibility and your distribution permissions first. In Settings → Pages select GitHub Actions as the source. In Actions → Deploy BitShelf select Run workflow on main. Repeat to deploy later updates. The workflow only runs manually. No GitHub token is needed by the browser.

## Play

Select a game to launch it. The top bar shows starting controls. Open More for Mute and Full screen in every game. The launcher also has a fullscreen shortcut. Use Library to leave. If phone audio is suspended tap a game control. Volume is under More and is remembered for all games. Control size is next to it and changes the touch buttons. Turn off Joystick to use a D-pad with arrows. Turn on Pad follows finger to have the D-pad or joystick trail a finger that slides past its edge. Favourites and recent titles are stored in that browser. Leaving closes the emulator and loses unsaved progress. Use in-game passwords where supported.

## Save progress

Use the game’s own save feature first. BitShelf keeps its files in this browser. Under **More**, choose **Export save** to download a JSON backup or **Import save** to replace the current game’s saves and restart it. Export covers all slots for that title.

| Game | How to save and resume |
| --- | --- |
| Supaplex | Use the player list. Backups include the hall of fame and saved game when present. |
| Tyrian | In Full Game, choose Options → Save between levels. Choose Load Game on the title screen. |
| Prince of Persia | From level 3, use More → Save level (Ctrl+G). Use Load level (Ctrl+L) during the title sequence. |
| Secret Agent | On the island, open Menu (F1), press S to save or R to restore and choose 0–9. Pick the matching mission after import. |
| Zorro | F2 saves and F3 loads. Choose one of six slots. |

For games that use level passwords, keep the password separately. BitShelf saves DOS progress files, so exports do not capture a running emulator session.

## Contents

- Titus the Fox (second upload with 16 level files), Supaplex, Bumpy’s Arcade Fantasy, Stone Age, Volfied (joystick detection disabled) and Krypton Egg (DOS).
- Aladdin, The Lion King, Prince of Persia 1.4, The Lost Vikings, Tyrian 2.1 (four episodes), Secret Agent (three missions), Dangerous Dave in the Haunted Mansion, Manic Miner and Zorro. Zorro has no intro movies. Bust-A-Move 2 was a demo and is excluded.
- All games use game.zip. Nine share arcade.css. Include the top-level DOS folder and explicit directory entries in each ZIP. The player extracts these with js-dos before launch. Keep the filenames and directory names in DOS format. Use only trusted packages.
- In Secret Agent, choose a mission by tapping its name or pressing 1, 2 or 3. Restart to switch missions. Tyrian supports diagonal steering and keeps TYRIAN.SAV in browser storage.
- Each game loads from public/games/<id>/index.html in its own iframe, next to its game.zip, poster and any custom styles. All games share the emulator and touch controls in public/player. Each public/games/<id>.json file contains a cover image as a data URL. Only add trusted players because they run on the same origin as the app.
- Edit src/games.js for titles and startup hints. To replace a game keep its ID, folder name, cover filename and #boot button. See public/games/README.md for the settings. The game list and artwork are local. An internet connection is needed for initial npm installation unless dependencies are cached.
- Emulator credits and GPL text are in public/player/LICENSE.txt. See https://github.com/caiiiycuk/js-dos for js-dos 6.22.60. Font, React and icon notices are in public/THIRD-PARTY.txt. Game rights remain with the respective owners.
