# VEILFALL

[![Download for Windows](https://img.shields.io/badge/download-Windows%20installer-c9a25a?style=for-the-badge&logo=windows&logoColor=eadfc8)](https://github.com/miller-0509/veilfall/releases/latest)

A dark fantasy platformer built with **Phaser 4**, **Remix** and **Electron**.

![VEILFALL main menu](public/media/preview.png)

Descend into **Sector I — The Neon District**, slip past the patrolling wraiths, gather the data shards and reach the gate before the dark claims you. Beneath the neon sky sits an old grimoire of bone lettering, antique gold, burgundy stone and drifting embers.

Everything is generated at runtime:

- **Art:** skyline, parallax layers, neon sun, grid, player, wraiths, shards, portals, platforms and particles are drawn with the Canvas 2D API (`app/game/gfx/textures.ts`).
- **Interface:** gothic panels, frames, rules, seals and runic sigils are drawn with Phaser Graphics (`app/game/gfx/ornament.ts`).
- **Audio:** the music loop and every sound effect are synthesized with the Web Audio API (`app/game/audio/Synth.ts`). There are no image or audio assets to download.

## Web and desktop

The project has two faces:

| Surface | Route | What it shows |
| --- | --- | --- |
| Web | `/` | Landing page with the Windows installer download |
| Web | `/play` | Desktop-only gate (explains the game lives in the app) |
| Desktop | `/play` inside Electron | The playable game |

The game is **desktop-only**. The web build ships the landing page and links its download button to the latest GitHub Release (`releases/latest/download/veilfall-setup.exe`); it never mounts Phaser. Electron loads `/play` with its own user agent, so the play route knows it may start the game. `npm run dist` builds the installer, and `gh release create` (or the GitHub UI) publishes it so the web button always points at the newest build.

## Controls

| Action | Keys |
| --- | --- |
| Move | `←` `→` / `A` `D` |
| Jump / double jump | `Space` / `W` / `↑` |
| Dash | `Shift` |
| Pause | `Esc` / `P` |
| Mute | `M` (or the on-screen button) |
| Start | `Enter` / `Space` / click the menu prompt |
| Restart / retry | `R` / `Enter` on the results screen |
| Main menu | `Esc` on the results screen |

## Game loop

1. Collect the 14 **data shards** scattered through the district (optional, but they determine your rank).
2. Avoid the **wraiths** — floating patrollers that kill on contact — and the red plasma spikes. Don't fall into the gaps.
3. Reach the gate at the end of the sector.
4. Rank is based on how many shards you collected: `S`, `A`, `B`, `C` or `D`.
5. Restart the run and try to beat your score and time.

## Requirements

- [Node.js](https://nodejs.org) 20 or newer.
- npm.

## Web commands

| Command | Description |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Start the development server on `http://localhost:8080` (installer page) |
| `npm run build` | Create a production build in the `build` folder |
| `npm run typecheck` | Run the TypeScript compiler |
| `npm run lint` | Run ESLint |

The dev server serves the installer page at `/`. To test the game in development, use `npm run desktop:dev` (see below); opening `/play` in a browser shows the desktop-only gate.

## Desktop

The game ships with an Electron shell. The Remix app is already built as a static SPA (`ssr: false`), so the desktop build serves `build/client` on a loopback port and points a frameless-ish, menu-less window at it.

| Command | Description |
| --- | --- |
| `npm run desktop` | Build the web bundle and launch the desktop app |
| `npm run desktop:dev` | Launch the desktop app against the running dev server (`http://localhost:8080`) |
| `npm run desktop:smoke` | Build, boot the app, verify it loads and quit (CI check) |
| `npm run dist` | Build a Windows installer in `release/` with electron-builder |

Desktop notes:

- The Windows installer is written to `release/VEILFALL Setup 0.1.0.exe` (~79 MB); the unpacked build lives in `release/win-unpacked/`.
- `electron/main.cjs` contains the whole shell: window creation, single-instance lock, static server and external-link handling. It always loads `/play`.
- Assets use Vite's absolute paths, which is why the shell serves the bundle over `http://127.0.0.1:<port>` instead of `file://`.
- The React header sits above the canvas (the game container is inset), so it never covers the HUD.
- `desktop:smoke` exits with a non-zero code if the page fails to load, so it can guard a release.
- `electron electron/main.cjs --prod --screenshot=shot.png` boots the app, captures the menu and quits — handy for docs and CI.
- The installer configuration lives in the `build` field of `package.json` (`appId`, `productName`, NSIS target, `release/` output). The package only ships `electron/` and `build/client`; `node_modules` is excluded.

## Project structure

```text
app/
  app.client.tsx            Game shell: brand, sound and fullscreen controls
  PhaserGame.tsx            React ↔ Phaser bridge
  root.tsx                  Document, fonts and global meta
  routes/_index.tsx         Web landing page with the installer download
  routes/play.tsx           Gameplay route (desktop-only; used by Electron)
  game/
    main.ts                 Phaser config, scale mode and scene list
    theme.ts                Neon + dark fantasy palettes, fonts, playfield size
    EventBus.ts             React ↔ Phaser event bus
    audio/Synth.ts          Procedural music + SFX
    gfx/textures.ts         Runtime-generated artwork (player, wraith, shards…)
    gfx/ornament.ts         Gothic panels, frames, rules and runic sigils
    gfx/Backdrop.ts         Parallax city, sun, grid, vignette, scanlines
    gfx/text.ts             Shared display/serif text helper
    level/levelOne.ts       Data-driven level layout (platforms, hazards, enemies)
    scenes/Boot.ts          Generates textures and waits for the fonts
    scenes/Preloader.ts     Ritual loading screen
    scenes/MainMenu.ts      Title screen, arch, altar and braziers
    scenes/Game.ts          Platforming, physics, wraiths, HUD and outcomes
    scenes/GameOver.ts      Results panel, rank, time and restart flow
electron/
  main.cjs                  Electron shell and static server
public/
  media/preview.png         Landing-page screenshot
  styles/globals.css        Page chrome, landing, gate and dark fantasy UI styling
```

## Customizing it

- **Colors and fonts:** `app/game/theme.ts`. `COLORS` / `HEX` drive the neon world; `UI` / `UI_HEX` drive the interface.
- **Level design:** edit `app/game/level/levelOne.ts`. Platforms, moving platforms, spikes, shards, enemies, spawn and gate are plain data. Coordinates are world-space centres.
- **Enemies:** each `EnemySpec` has a patrol band (`minX`/`maxX`), a `speed` and an optional `phase`. They float, bob and kill on contact.
- **Music and SFX:** `app/game/audio/Synth.ts`. Change `BPM`, the bass/arp patterns, instruments or the SFX envelopes.
- **Art:** `app/game/gfx/textures.ts`. Every texture is drawn with Canvas 2D; tweak gradients, glow strengths, skyline seeds, window density, etc.
- **Interface:** `app/game/gfx/ornament.ts` for in-game chrome and `public/styles/globals.css` for the React header, buttons and hint bar.

## Roadmap

VEILFALL is a first release focused on atmosphere and a tight playable core. Natural next steps:

- More enemy types (ranged wraiths, shielded knights) and a combat verb.
- More sectors, checkpoints and a boss gate.
- Persistent best score and settings.
- Controller support and remappable keys.
- Signed installers, auto-update and platform icons.

## Credits

Built with Phaser 4, Remix and Electron. The interface uses Cinzel and EB Garamond from Google Fonts. Art, audio and level design are generated and written for VEILFALL.
