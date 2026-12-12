# Distribution manifest

All runtime files are self-hosted. Font and code license texts are in public/licenses and embedded in the portable edition. No Rockstar files, celebrity likenesses, paid downloads, cloned voices, real AI weights or credentials are distributed.

| Files | Creator and source | Terms and modifications |
|---|---|---|
| public/meridian.png | Original AI-generated title illustration made for this game with OpenAI ImageGen | Included unchanged as project artwork. No third-party stock license asserted. The title illustration is separate from live gameplay |
| public/cast.glb | Supporting cast base and unused original prototypes, built in art/build.mjs | Project-authored geometry, pivot hierarchy and materials. Meshopt compression via glTF Transform. Reuse with the project. Crowd palette and poses applied at runtime |
| public/coupe.glb | Original Meridian S7 fastback, built in Blender 4.3.2 with art/car.py and compressed with art/pack-car.mjs | Run `blender -b -t 2 -P art/car.py` then `node art/pack-car.mjs`. Hinged doors, rolling wheels and seats, headrests, dashboard, steering wheel, console and cabin trim. No external models |
| public/rae.glb | Original articulated driver, built with art/rae.mjs and art/rae_patch.py | Run `node art/rae.mjs` with Python, Pillow, NumPy and DejaVu Sans Bold available. The embroidered lettering is rasterized. No additional font distributed |
| public/asphalt_02_*.jpg | Rob Tuytel, [Asphalt 02](https://polyhaven.com/a/asphalt_02) | [CC0](https://polyhaven.com/license), redistribution permitted, attribution optional. Unmodified 1K diffuse, OpenGL normal and roughness maps, tiled and tinted in shader |
| public/cracked_concrete_*.jpg | Dimitrios Savva, [Cracked Concrete](https://polyhaven.com/a/cracked_concrete) | CC0, same three 1K maps and terms |
| public/night.hdr | Greg Zaal, [Shanghai Bund](https://polyhaven.com/a/shanghai_bund) | CC0. Renamed 1K environment for specular lighting |
| public/after-hours.ogg and public/overdrive.ogg | Original project composition, synthesis and stereo mix in art/score.py | 112 BPM, F sharp minor, two synchronized 16-bar stems. No external samples. Included for use with the game |
| src/audio.ts | Project synthesis | Door filtering, impacts, pulses, footfalls, electric motor, ventilation, ambience and cues. No external recordings |
| src/street.ts, src/south.ts, src/radar.ts, src/scenery.ts, src/view.ts, src/rain.ts, src/interiors.ts, src/lens.ts, src/pose.ts, src/crowd-mesh.ts, src/software.ts | Project code | Procedural cartography, market stalls, garage and terminal facades, signs, architecture, palms, washer and rack panels, upholstery, clothing patch, lighting, rain and animation. Three.js Reflector used under MIT |
| @fontsource/anton, barlow-condensed, ibm-plex-mono | Anton Project Authors, Barlow Project Authors, IBM Corp. via [Fontsource](https://fontsource.org/) | OFL 1.1. Latin web fonts, unmodified. Preserve notices on redistribution |
| @fontsource/permanent-marker | Font Diner via [Fontsource](https://fontsource.org/fonts/permanent-marker) | Apache 2.0 per bundled license. Latin web fonts, unmodified |
| three, MeshoptDecoder, @dimforge/rapier3d-compat | Three.js contributors, Arseny Kapoulkine, Dimforge | MIT, MIT and Apache 2.0 respectively. Bundled and minified with notices included |

The original project materials accompany this build. No separate open-source grant for the entire project is assumed. To regenerate the models use `node art/build.mjs` after pnpm install --frozen-lockfile. The optional score source needs Python with NumPy 2.3.5, SciPy 1.17.0 and FFmpeg with libvorbis. Run `python art/score.py` from the project root. Neither generator is needed to play.

## Dialogue

The exported manifest in src/data.ts derives stable trigger and sequence IDs, speaker, subtitle, duration in seconds and interruption policy. Every voice asset is deliberately null. All mission lines are subtitled, serialized, skippable and reset with the checkpoint. Short situational barks appear as separate notices. There is no recorded acting or lip sync.

## Official trailer

The 40-second cut uses in-engine 3D with scripted cameras, separately composed story cards, color grading, a letterboxed 1920 × 840 active picture, and a full-frame illustrated title card. The MP4 is 1920 × 1080 at 30 fps. The original score “Notice of Default” and sound effects are synthesized for this trailer, with no sampled recordings. The licensed fonts and original key art above also appear in the trailer. The optional web video is served only on the trailer page.
