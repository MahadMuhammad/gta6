# Architecture and stage contracts

## Runtime

The browser owns one session, a single input listener set and one requestAnimationFrame loop. The menu loads without initializing Rapier or creating an audio device. Start requests Web Audio, loads the shared mesh and maps and tries a WebGL 2 context. A CPU triangle rasterizer in software.ts uses the same camera and poses if WebGL creation fails. It draws a lower-resolution Canvas 2D image with a depth buffer and simplified shading. It is a recovery option, with no dynamic shadows or reflected geometry. A failed required asset or lost context offers reload.

main.ts feeds a fixed 60 Hz accumulator, clamped to 200 ms per render. A pause clears held keys, suspends sound and discards elapsed time on resume. Pointer lock can fail without disabling keyboard or drag. During a puzzle only the line queue advances. Game owns player pose, inventory as stage progress, timers, people and vehicles. All objectives are resolved in the simulation. View interpolates Rae or the driven car, updates joint rotations and shortens a camera boom against expanded map obstacles. It shares a bounded model pool and keeps visited scene groups for reuse. Zone maps are separate spaces connected by interactions. All required models are present before the first frame.

physics.ts uses Rapier capsule movement against static colliders. The driving controller integrates throttle, drag, reverse, braking and yaw. Three expanded samples approximate the car footprint on a flat district. The simulation has no random gameplay outcomes. Facades use a fixed seed. Rain and audio noise are cosmetic. No cross-browser determinism guarantee.

people.ts owns actor records, perception, timed memory, bump responses, obstacle-corner path search and separation. Staggered perception starts around seven updates per second. game.ts handles intent, encounter timing, movement and consequences. Patrols receive an initial terminal or restored-power report. Sight and impacts update memory. Damage requires current line of sight. A tail retains a last observation for four seconds. Civilians have simple work, social, avoidance and evacuation tasks. They cannot block actions. The game has limited steering and no city-wide behavior simulation.

The high path uses PBR, normal and roughness maps, a 512 × 288 distorted reflection pass, one shadow-casting directional light, local light pools and instanced scenery. Low drops reflections, dynamic shadows and environment mapping, uses Lambert shading, reduces visible population range and caps width. Audio uses two synchronized loop stems, gain, filtering, stereo pan and event tones. Music starts once per session. The subtitle queue uses simulation time. No inference calls.

## Flow

| Stage | Entry and owned state | Accepted actions and exit | Cleanup and retry |
|---|---|---|---|
| BOOT | Title, options, loader | Start or resume after required resources load | Errors offer reload |
| BRIEFING | Street, offer, Rae and two cars | Walk, help Jo, drive. Move the objective to approach two seconds into the moving call | Call continues, retry from opening |
| APPROACH | Same actors and street | Reach laundry on foot and interact | Swap crowd, drop vehicle control, save ENTRY |
| ENTRY | Laundry staff and two doors | Complete shift colors or force loading, then use console, match symbols and choose actual weights | Replace laundry staff with hall. Retry at laundry |
| TRANSFER | Save route flag, own console, progress, breaker, two three-person groups | Copy for 45 active seconds, manually restore power at half and clear both groups | Remove opponents from play when tagged out. Retry at transfer start |
| REVEAL | Signed record and call | Hear or advance permission and choose a response | Preserve choice and drive. Retry from transfer |
| ESCAPE | Save, reset hero and spare near laundry, start tail | Follow five approach radii in order, lose tail, return on foot through club entrance | Clear car control and swap crowd. Retry by laundry |
| HANDOFF | Club crowd and Miles | Approach Miles, interact, advance dialogue, allow or skip his exit | Remove Miles before enabling combat. Retry from escape |
| CLUB_ENCOUNTER | Save, three guards, fleeing guests, one party switch | Optional seven-second interruption. Resolve encounter, reach case and interact | No more spawns. Retry at club |
| REWARD | Cash, backup and closing dialogue | Finish lines and explicitly confirm | Apply one local reward and completion together. Retry at club until confirmed |
| COMPLETE | Receipt and replay menu | Replay with paid flag retained or return to menu | No simulation or additional payment |

In all active stages R or the pause menu rebuilds the latest checkpoint. Zero health or loss of both cars freezes simulation and offers retry. Returning to the menu suspends the session. Restore frees the old physics world, replaces transient records, resets the dialogue queue, clears effects and reuses the one renderer, input set and audio graph. Repeated restores do not add actors or schedule delayed callbacks. Browser storage uses only neon-debt:1. A v1 checkpoint contains the stage name and four flags for quiet entry, trust, help and payment. It never serializes transforms, active timers or engine objects. The single-record payment is idempotent within one valid save. Clearing storage, losing write access or starting on a different origin breaks continuity. No claim of tamper resistance or coordination across tabs.

## Scope decisions

The pressure comes from movement, line of sight, a finite number of targets and one power interruption. Security is tagged with an abstract pulse. The direct loading route accelerates that first encounter. The approach does not add a third fight. Optional relationships change banter, with no branching city economy. A small loop and reusable set of assets keep the download manageable. Characters are procedural rigid-joint models. Articulated legs use travel-driven steps and a two-link knee calculation. Hand contact, facial acting, cloth and independent finger poses remain approximate or absent.
