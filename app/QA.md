# QA report • 12 December 2026, Asia/Karachi

**Last working milestone** — complete playable seven-beat mission with real-time 3D, two entry paths, two finite encounters, a replayable ending and checkpoints. Gates A–C passed scripted checks. Gate D is a stylized art and sound pass. Gate E has passing automation, partial manual coverage and unresolved hardware and pacing targets.

## Environment

Debian GNU/Linux 13.7 x86-64 cloud VM. lscpu reported AMD EPYC 9V45 96-Core Processor, five visible logical CPUs and a four-CPU quota. Memory cgroup limit 16 GiB. No /dev/dri. Node 24.22.3, npm 11.19.1. Browser tests used installed Debian Chromium 156.0.8078.79 and Playwright 1.66.0. The shared desktop Chrome instance had WebGL disabled and was also exercised by live keyboard control. Its exact version was not independently measured. No hardware inference from user-agent data.

## South Quay and Free Drive

[Map with directions](qa/route-v4.jpg) · [Night Market, scripted camera without HUD](qa/market-v4.jpg)

The Pages build, TypeScript and 39 Node tests passed. The street centerlines in district.ts total 1,176 m, up from 388 m measured between the original four junctions. Length counts each section once and excludes building area. The original road loop remains open. Tests drove each straight section with the controller, checked all 30 ordered landmark pairs against building collisions and drove a full seven-stop trial using scripted steering. They also covered a trapped turn beside a wall, a tight gap between vehicles, light scrapes, short steering taps and an obstructed route by the seawall.

Chromium automation on the production preview passed with `URL=http://127.0.0.1:3287 node tests/drive.mjs`. It starts with a saved laundry checkpoint, opens Free Drive, sets routes by button and canvas, accelerates, pauses a timed run, restarts, resumes the original story and checks that explicitly choosing New Mission survives reload. The development browser suite in tests/browser.mjs verified both getaway options, switched route via the map, finished the badge and five-gate path in 149.07 simulated seconds and the loading door and nine-gate path in 183.62 seconds. The saves credited 1,000,000 and 0 respectively. Pointer release, unavailable storage, missing model, software fallback and renderer failure checks passed. The browser suites write screenshots to qa/ in the working directory.

These are automated tests with scripted placement and dialogue skips. The three new South Quay storefronts are exterior stops. No new hardware frame-rate test or independent human playthrough was performed. The older timings below are for earlier versions.

## Mission guidance, movement and rendering revision

Rebuilt with the pinned lockfile via the Pages build script. TypeScript and 27 Node tests passed, including collision, disabled-car recovery, lane coverage, pose, route and contextual help cases. Chromium automation passed with both choices of entry and dialogue. Scripted completion times were 148.93 s and 149.18 s with dialogue skipped. The second run after reload left the one-time payment unchanged. Help opened and returned to a badge puzzle, identified the power switch during the outage and restored three guards on club retry. The first screenshot review exposed a clipped canvas map. Fixed its height initialization and added a browser assertion. Also tested pointer release, missing assets, unavailable storage, WebGL fallback and renderer failure. This run used accelerated simulation and dev placements. The exact point at which the player previously got stuck is unknown. There was no new unassisted human playthrough.

[Street • WebGL high, no HUD](qa/meridian-v3.jpg) · [Outage • Performance](qa/outage-v3.jpg) · [Club • Performance](qa/club-v3.jpg) · [Raw measurements](qa/render-v3.json)

The street test uses Chromium SwiftShader on the CPU-only VM described above. It draws the same opening view at 2.1 seconds with a 1280 × 720 viewport and DPR 1, excludes gameplay and UI, discards five warmup frames and forces completion via a one-pixel readback. Small samples, especially the high maximum, are sensitive to other VM activity. Run `URL=http://127.0.0.1:3000 PREFIX=/tmp/scene node tests/scene-bench.mjs` against a local Vite dev server. Timings measure synchronous render cost and should not be compared with the animation-frame intervals below.

| Street render | Buffer | Samples | Calls per frame | p50 ms | p95 ms |
|---|---|---:|---:|---:|---:|
| a79bbb7 Performance | 768 × 432 | 20 | 354 | 95.2 | 103.7 |
| Revised Performance | 768 × 432 | 20 | 198 | 79.1 | 93.7 |
| a79bbb7 high | 1280 × 720 | 8 | 931 | 554.8 | 695.6 |
| Revised high | 1280 × 720 | 8 | 458 | 572.3 | 616.1 |

Fewer draw calls did not translate into faster median rendering on high here. New shading and postprocessing have a pixel cost. The display test verified 1080p, 1440p and 4K buffers, switching back to Performance and seeking the 1080p trailer. The 4K software readout was 0.3 FPS. 30, 60 and 120 FPS remain unverified on hardware. The art is stylized. A short GPU-profiled street with a fully skinned character, captured locomotion and richer face and fabric materials is the next quality test. The 0.66-second vehicle transition can still look abrupt from behind.

## Earlier graphics pass

The new coupe was authored in Blender 4.3.2. Chromium with SwiftShader loaded the new driver and car and reported a 3840 × 2160 WebGL drawing buffer in a 1280 × 720 viewport. The settings test also checked 2560 × 1440, 1920 × 1080 and 768 × 432 buffers. Software 4K was below one frame per second during concurrent capture. Treat this as a functional check only. Frame limiter tests use virtual timestamps at 60, 120 and 144 Hz. No 4K throughput claim is supported. Re-profile on a physical GPU before setting defaults higher. Previous timing samples and screenshots below predate the new assets.

## Original performance measurements

Desktop targets remain provisional at 16.7 ms for normal 1080p and 33.3 ms for low mode. No discrete or integrated GPU measurements. These observations are headless animation-frame intervals outside the club with a stationary player. They include the simulation, UI and renderer. They do not represent all locations, actual input latency or a long soak test.

| Mode | Viewport | Drawing buffer | DPR | Samples | Median ms | p95 ms | p99 ms |
|---|---|---|---|---|---|---|---|
| WebGL 2 high, ANGLE Vulkan SwiftShader | 1920 × 1080 | 1920 × 1080 | 1 | 24 | 850 | 883.3 | 916.6 |
| WebGL 2 low, SwiftShader | 1920 × 1080 | 768 × 432 | 1 | 24 | 83.4 | 100 | 100.1 |
| Canvas software fallback, WebGL forced unavailable | 1280 × 720 | 640 × 360 | 1 | 120 | 33.3 | 50 | 50.1 |

Raw samples in [qa/frames.json](qa/frames.json) and [qa/software.json](qa/software.json). The high and low captures discard the initial five frames. The fallback discards ten. The earliest low experiment used a 900 × 506 buffer with a 250 ms median, recorded in [qa/before.json](qa/before.json). Reducing lighting cost, removing MSAA, limiting distant characters and reducing resolution helped. Neither WebGL target was met here. The simpler CPU path also misses steady 30 fps. Live remote Chrome responded much more slowly than these headless Canvas samples. Hardware-accelerated testing is the next priority.

Production dist was 15,847,276 bytes uncompressed on disk and 11,937,395 bytes if each file is individually gzipped. This is a conservative whole-distribution size estimate, including alternate font files and notices, not an observed network transfer. The single HTML edition was 19,429,517 bytes including base64 overhead. Vite warns about the 5.05 MB minified JS chunk containing Rapier's inlined WASM. A single main bundle supports the offline edition. No deferred model packs.

Decoded CPU estimates include about 24 MiB for six RGBA8 1024-square maps, 6 MiB for the title at 1672 × 941, 4 MiB for the half-float HDR and roughly 18.5 MiB for two decoded stereo 44.1 kHz loops. Browser resampling can change this. GPU estimates for the same six maps are 32 MiB with mip levels, plus the HDR, a filtered environment, signage textures, geometry, a 1024-square shadow map, a 512 × 288 reflection target and display buffers. These are component estimates. Total heap and GPU residency have not been measured.

## Tests performed

* Gate A — clean project, pinned dependencies, production build, input by click, running audio context, GLB decoding with Meshopt and presence of named pivots. First fixture rendered one person, coupe, mapped ground and colored doorway in Chromium. The opening street supersedes that fixture.
* Gate B — movement into a valet reaction, entry, driving, braking and use of laundry reader through simulation controls. Early braking initially stopped outside the interaction radius. The game now displays a braking cue near the entrance.
* Gate C — nine Node tests pass. Both scripted routes use movement, steering, in-range E actions, choices and pulse targeting. The switch is required at 50 percent. Completion requires both groups of three. A hidden guard initially returned to an empty corner. The second group now receives the restored breaker as its initial report. Tail speed was tuned after a test brought it all the way to the handoff. Tests include death, bounded progress, disabled car and replacement, bad choices, version rejection, two retries of each saved encounter, no debug deposits and payment idempotency.
* Gate D — visually inspected captures, updated framing, floor reflections, animation and cover. Fixed a clipped end-card tagline. Verified decoded music buffers and audio context state, without an independent listening test. All voiced dialogue is absent by design in this version. Subtitles function with null audio.
* Gate E — npm run qa passed in Chromium. Browser automation exercises keyboard menus, movement, pause during dialogue and transfer, puzzle buttons, rejected selection, power stop, failure retry, pointer release, checkpoint reload, replay and storage denial. A missing GLB displays recovery. Denied WebGL starts the CPU path. Denying both contexts displays recovery. The suite includes direct test placement, practice jumps and accelerated simulation on the actual game object. The final runs used tests/run.mjs inside the browser without practice jumps. First completion credited $1,000,000. After reload the other approach credited $0. The two routes with skips took 148.50 and 148.75 simulated seconds. No claim of two manual real-time finishes or a measured 15–20 minute experience.
* Production desktop check — opening the normal build exposed a disabled GL context. After adding the fallback, walked to the coupe, entered, accelerated, braked, exited, bumped Hana, entered Clean Data, completed the badge route to the terminal, paused, retried twice, took the loading entrance, observed suspicion and verified the server hall. Reload showed Continue. Did not manually complete both fights or pursuit, exercise every car failure or perform the later retries twice by hand. Those checks used automation.
* Portable edition — the environment's Chromium policy blocked file URLs. Served the standalone file as the only HTTP response, switched the browser offline, started the 3D game, walked, entered the car and verified development hooks were absent. Direct disk opening remains unverified. Rebuild and test commands are in README.

## Acceptance scenarios

| Scenario | Expected result | Evidence |
|---|---|---|
| One bump, separation, another bump | Pause or complaint, then avoidance or reporting depending on temperament | Node state assertions plus a live first bump. Full crowd choreography still needs review |
| Sound behind cover or outside hearing distance | Nearby observer remembers sound only, distant observer has no identity | Node perception assertions. No simulated conversation network |
| Guard loses sight at rack | Last point persists temporarily. No damage through that wall, then patrol | Memory and visibility assertions, damage gate inspected |
| Unreachable navigation goal | Finite search returns the start point and stuck state can reset | Node blocked-route case. Dense crowd recovery needs longer testing |
| Assist Jo, return at handoff | Help flag carried to club, Jo acknowledges | Flag tested and callback inspected, no live end-to-end confirmation |
| Interrupt transfer or repeat a checkpoint | Power pause is sticky, retries reset queues and actors without duplicates | Node and browser checks |
| Disabled coupe | Exit, take spare or retry with the drive still present | Node replacement and collision case |

## Captures

[Title](qa/title.jpg) • [street high](qa/street-high.jpg) • [street low](qa/street.jpg) • [software street](qa/software.jpg) • [laundry](qa/laundry.jpg) • [server hall](qa/hall.jpg) • [outage](qa/outage.jpg) • [escape](qa/escape.jpg) • [waterfront](qa/waterfront.jpg) • [club](qa/club.jpg) • [ending](qa/ending.jpg)

These are real browser captures. Stage captures include practice setups and shortened transitions, so an old subtitle can still be visible. The title uses separate original key art.

## Open issues

* The mission is compact. No evidence establishes 15–20 minutes or the intended 20 seconds for the symbol puzzle. Validate pacing with players before expanding it.
* Procedural joint rigs, repeating facades, approximate car doors, occasional foot sliding, coarse tag effects and flat interiors fall short of photorealism. No voice acting, separate moving traffic network, wheel suspension, slopes or stairs. Sidewalk details, other vehicles and pedestrians can intersect. Camera rays cover structural collision geometry, excluding decorative trim. NPC sensing is intentionally local and simple.
* The game uses a fixed set of locations with door transitions. The getaway resets both vehicles to a usable staging position. The route's construction barrier blocks the suggested turn. There is no separate explorable road beyond it.
* No other browser engines, mobile, gamepads, physical GPU profiling, multi-tab save races or lengthy endurance sessions tested.
