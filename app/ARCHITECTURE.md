# Architecture and stage contracts

## Runtime

The browser owns one session, a single input listener set and one requestAnimationFrame loop. The menu loads without initializing Rapier or creating an audio device. Start requests Web Audio, loads the shared mesh and maps and tries a WebGL 2 context. A CPU triangle rasterizer in software.ts uses the same camera and poses if WebGL creation fails. It draws a lower-resolution Canvas 2D image with a depth buffer and simplified shading. It is a recovery option, with no dynamic shadows or reflected geometry. A failed required asset or lost context offers reload.

main.ts feeds a fixed 60 Hz accumulator, clamped to 200 ms per render. A pause clears held keys, suspends sound and discards elapsed time on resume. Pointer lock can fail without disabling keyboard or drag. During a puzzle only the line queue advances. Game owns player pose, inventory as stage progress, timers, people and vehicles. All objectives are resolved in the simulation. View interpolates Rae or the driven car, updates joint rotations and shortens a camera boom against expanded map obstacles. It shares a bounded model pool and keeps visited scene groups for reuse. Zone maps are separate spaces connected by interactions. All required models are present before the first frame.

physics.ts uses Rapier capsule movement against static colliders. The driving controller integrates throttle, drag, reverse, braking and yaw. An oriented rectangle uses the separating axis test against walls and other vehicles. A glancing collision retains tangential movement. Entry and exit use the same vehicle footprint and gate input during the door animation. The simulation has no random gameplay outcomes. Facades use a fixed seed. Rain and audio noise are cosmetic. No cross-browser determinism guarantee.

people.ts owns actor records, perception, timed memory, bump responses, obstacle-corner path search and separation. Staggered perception starts around seven updates per second. game.ts handles intent, encounter timing, movement and consequences. Patrols receive an initial terminal or restored-power report. Sight and impacts update memory. Damage requires current line of sight. A tail retains a last observation for four seconds. Civilians have simple work, social, avoidance and evacuation tasks. They cannot block actions. The game has limited steering and no city-wide behavior simulation.

The high path uses PBR, normal and roughness maps, a 512 × 288 distorted reflection pass, one shadow-casting directional light, local light pools and instanced scenery. Low drops reflections, dynamic shadows and environment mapping, uses Lambert shading, reduces visible population range and caps width. Audio uses two synchronized loop stems, gain, filtering, stereo pan and event tones. Music starts once per session. The subtitle queue uses simulation time. No inference calls.

## Performance and engine decisions

The web build already instantiates Rapier's WebAssembly package for capsule movement. Meshopt decodes the compressed models on load. Blender is an offline asset tool. Keeping Three.js preserves the current renderer, save format and browser controls. A rewrite of the mission logic would still leave the GPU to shade the same pixels. Profile simulation, render submission and GPU time separately on target hardware before moving another system to WebAssembly.

On WebGL, crowd-mesh.ts binds each person's rigid pieces to animated joints in one draw. street.ts batches geometry by block and material and packs signs into a shared atlas. people.ts bounds street path planning to nearby obstacles. The high path uses rain ripples and a display-space highlight pass in lens.ts with a quarter-width and quarter-height intermediate. Its two RGBA8 buffers use roughly 8.4 MiB at 1080p or 33.6 MiB at UHD, excluding driver overhead. Performance mode releases these buffers and omits this pass. pose.ts derives stride from distance travelled. The follow camera interpolates through vehicle entry and retracts immediately at walls.

guidance.ts derives help, map destinations and route markers from current mission state. radar.ts updates a local map at most about 14 times per second during stable play. It intentionally shows players the positions of all active guards as an accessibility aid. NPCs receive no information from it. Opening help pauses the simulation and preserves pending choices.

## Port Meridian navigation and side mode

The main loop is joined to four southern blocks at Pier Avenue. district.ts declares seven street centerlines and six named stops. A small shortest-path search connects the driver and destination through junctions that share a road corridor and a clear line of sight. This is static navigation. Moving or parked cars can require the player to steer around them. The local map tracks the player and the paused map fits the whole area.

Escape paths share the first four gates. Switching back to the shorter route after the split keeps only those shared gates. Reaching the club still requires the final approach and losing the tail. A Free Drive session uses the outdoor controller and an isolated Cruise instance. It skips the briefing, disallows story entry prompts and never writes a story checkpoint. The seven-stop trial uses simulation time, which stops in menus and can slow down when a frame exceeds the simulation catch-up limit. Times are local to the session.

## Flow

| Stage | Entry and owned state | Accepted actions and exit | Cleanup and retry |
|---|---|---|---|
| BOOT | Title, options, loader | Start or resume after required resources load | Errors offer reload |
| BRIEFING | Street, offer, Rae and two cars | Walk, help Jo, drive. Move the objective to approach two seconds into the moving call | Call continues, retry from opening |
| APPROACH | Same actors and street | Reach laundry on foot and interact | Swap crowd, drop vehicle control, save ENTRY |
| ENTRY | Laundry staff and two doors | Complete shift colors or force loading, then use console, match symbols and choose actual weights | Replace laundry staff with hall. Retry at laundry |
| TRANSFER | Save route flag, own console, progress, breaker, two three-person groups | Copy for 45 active seconds, manually restore power at half and clear both groups | Remove opponents from play when tagged out. Retry at transfer start |
| REVEAL | Signed record and call | Hear or advance permission and choose a response | Preserve choice and drive. Retry from transfer |
| ESCAPE | Save, reset hero and spare near laundry, start tail | Follow five pier gates or nine South Quay gates in order, lose tail, return on foot through club entrance | Clear car control and swap crowd. Retry by laundry |
| HANDOFF | Club crowd and Miles | Approach Miles, interact, advance dialogue, allow or skip his exit | Remove Miles before enabling combat. Retry from escape |
| CLUB_ENCOUNTER | Save, three guards, fleeing guests, one party switch | Optional seven-second interruption. Resolve encounter, reach case and interact | No more spawns. Retry at club |
| REWARD | Cash, backup and closing dialogue | Finish lines and explicitly confirm | Apply one local reward and completion together. Retry at club until confirmed |
| COMPLETE | Receipt and replay menu | Replay with paid flag retained or return to menu | No simulation or additional payment |

In all active stages R or the pause menu rebuilds the latest checkpoint. Zero health or loss of both cars freezes simulation and offers retry. Returning to the menu suspends the session. Restore frees the old physics world, replaces transient records, resets the dialogue queue, clears effects and reuses the one renderer, input set and audio graph. Repeated restores do not add actors or schedule delayed callbacks. Browser storage uses only neon-debt:1. A v1 checkpoint contains the stage name and four flags for quiet entry, trust, help and payment. It never serializes transforms, active timers or engine objects. The single-record payment is idempotent within one valid save. Clearing storage, losing write access or starting on a different origin breaks continuity. No claim of tamper resistance or coordination across tabs.

## Scope decisions

The pressure comes from movement, line of sight, a finite number of targets and one power interruption. Security is tagged with an abstract pulse. The direct loading route accelerates that first encounter. The approach does not add a third fight. Optional relationships change banter, with no branching city economy. A small loop and reusable set of assets keep the download manageable. Characters are procedural rigid-joint models. Articulated legs use travel-driven steps and a two-link knee calculation. Hand contact, facial acting, cloth and independent finger poses remain approximate or absent.
