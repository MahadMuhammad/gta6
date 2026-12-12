# Grand Theft Model — Neon Debt

A short, original 3D crime mission set on the rain-soaked streets of Port Meridian. Rae has a single evening to save the family garage. Pick an entrance, keep a transfer alive through a blackout, escape by the waterfront and settle up at Meridian.

## Play

Use a desktop browser with WebGL 2, a keyboard and a mouse. Headphones help. Use the separate **Neon-Debt.html** for a one-file edition. Open it in a browser that allows local HTML, or serve its containing folder over localhost. The bundled code, art and music require no external requests. If your browser restricts local storage for files, use localhost for reliable checkpoints.

### Source build

Run in the extracted project directory with Node 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm run dev -- --host 127.0.0.1 --port 3000
```

Visit [localhost on port 3000](http://localhost:3000/). Use these commands for a release build and local preview.

```sh
pnpm run build
pnpm run preview -- --host 127.0.0.1 --port 4173
```

Visit [localhost on port 4173](http://localhost:4173/). Serve dist at the web root. Run `pnpm run portable` to rebuild the standalone HTML. All formats run locally. Each origin has separate browser storage. No accounts, keys, analytics, live AI or backend.

## South Quay

Choose **Free Drive** to start in the coupe outside Mercer Auto. Press **M** to pause and preview directions to six destinations. Select a name on the map or use the buttons. Every destination is an exterior stop. To repair a damaged car, stop by the garage and press E. Choose **Start night run** to reset at the garage and race through seven stops. Your best time lasts for the current Free Drive session. R restarts the run or returns a roaming driver to the garage. Free Drive leaves your story checkpoint and payment alone.

In the heist, use **M → Route via South Quay** during the escape for a longer drive and a free repair on the way back to the club. The original five-gate pier route is still available. R restarts the pursuit on the short route.

[District map](qa/route-v4.jpg) · [Night Market](qa/market-v4.jpg)

## Video settings

Select **Settings** on the title screen or while paused. Auto fits the viewport up to 1920 × 1080 and selects Performance for detected software rendering. Choose HD, QHD or 4K UHD for a fixed pixel budget up to 3840 × 2160. Smaller windows can supersample and non-widescreen windows keep their aspect. The Canvas fallback has a separate 896-pixel width ceiling.

The frame limit follows display refresh by default. You can cap rendering at 30, 60 or 120 fps. The game simulates at 60 Hz with interpolated player positions. Browser scheduling, panel refresh and graphics hardware determine actual throughput. Turn on **Show FPS and render size** to see current measurements. If performance drops, pause and change to Auto or Performance. Video preferences are stored separately from the mission.

## Controls

| Input | Action |
|---|---|
| W A S D | Move relative to camera. In a car use W to accelerate, S to brake or reverse, A/D to steer |
| Mouse or left/right arrows | Look around. Drag with the right button if pointer lock is unavailable |
| Left Shift | Sprint on foot |
| E | Perform the highlighted action. Brake to a crawl before getting out |
| Space | Brake in a car. Advance one subtitle or skip Miles' exit on foot |
| Hold F or left click | Tag security in the forward arc. Face a visible guard and use cover to break contact |
| 1–3, Tab or up/down and Enter | Use a panel or choose a response |
| Esc or P | Pause. Settings include volume, music, subtitle size, waypoints, reduced flashes, camera shake and low resolution |
| M | Open or close the district map or interior floor plan. The simulation pauses while it is open |
| H | Pause and show help for the current step. H again resumes, including inside puzzles |
| R | Restore the latest checkpoint. Use this if stranded or both cars are damaged |

The north-up map shows your heading in white, the current objective in mint, optional actions in gold and security in red. The minimap follows Rae on foot and in a car, and shows the floor plan indoors. Waypoint guidance in Settings controls both the map and floating objective markers.

Walk toward the red coupe. Stop next to the right-hand laundry sign about 84 m up the street. Inside, try the staff reader or force the loading door. In the server hall, use the aisles between cabinets to reach the power panel. After the transfer, finish the conversation before interacting. Follow each diamond through the waterfront bends. Keep moving to break contact. At the club, the party switch is beside the left bar. Look for the cash at the far booth.

Continue restores the last stage entrance. New mission starts over, preserving the one-time payment flag. A warning means storage is unavailable or invalid. The mission remains playable in memory. The normal build has no stage selector. In development F8 enters practice without saves, F9 toggles the state log and F10 returns to the last normal checkpoint.

[Current street](qa/meridian-v3.jpg) · [Power outage and map](qa/outage-v3.jpg) · [Performance measurements and known limitations](QA.md)

## Verification

```sh
pnpm test
pnpm run portable
node tests/portable.mjs
```

Run these in a second shell with the dev server running on port 3000.

```sh
pnpm run qa
pnpm run profile
node tests/software.mjs
```

Browser tests default to /usr/bin/chromium. Set BROWSER to another compatible Chromium executable. The test harness enables SwiftShader for local test content. This is separate from the normal app. See [QA](QA.md), [architecture and stage ownership](ARCHITECTURE.md), [asset credits](ASSETS.md) and [research](RESEARCH.md). Dialogue and mission data live in [src/data.ts](src/data.ts) and [src/map.ts](src/map.ts).

### Trailer

Open [/trailer/](https://gta6.mmahad.com/trailer/) to watch the cinematic trailer and download the web MP4. The game has a separate **Watch trailer** link. The portable HTML excludes the online player. Vite joins the numbered parts under `media/`, verifies their SHA-256, and writes the video under `public/trailer/`. This keeps each source object within the repository connector's upload limits. The generated MP4 is ignored by Git.
