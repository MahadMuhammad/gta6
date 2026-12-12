# Decisions checked 12 December 2026 (Asia/Karachi)

* [Rockstar official page](https://www.rockstargames.com/VI) describes Jason and Lucia, an easy score gone wrong and a criminal conspiracy across Leonida. Official image descriptions include a car with palms and a distant skyline, sunset and a neon tattoo storefront. These are reference cues only. The rainy port, garage debt, founder, researcher conflict, fictional data and story are our interpretation of the supplied brief. No separate mod files were present.
* [Three WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) requires WebGL 2 since r163. [WebGPU guide](https://threejs.org/manual/pages/webgpurenderer) describes asynchronous initialization and node materials. Use one WebGL pipeline. [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) needs its extension decoders set explicitly. Use Meshopt for geometry, local JPEG texture maps. [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html) needs transcoder files and renderer support detection. Defer until texture memory warrants another decoder.
* [Rapier JS controllers](https://rapier.rs/docs/user_guides/javascript/character_controller/) support kinematic sliding and raycast wheels. Use the former on flat floors and an arcade driving model for forgiving turns.
* [MDN Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) recommends starting or resuming on a gesture. [MDN Pointer Lock](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API) describes asynchronous change/error events, possible non-Promise implementations and relative mouse deltas. Keep keyboard steering and drag available.
* [Poly Haven license](https://polyhaven.com/license) applies CC0 to assets. Only individual material maps and the Shanghai Bund lighting environment are bundled.

## Direct dependencies (exact)
* @dimforge/rapier3d-compat 0.21.0
* @fontsource/anton 5.3.1
* @fontsource/barlow-condensed 5.3.1
* @fontsource/ibm-plex-mono 5.3.2
* @fontsource/permanent-marker 5.3.1
* three 0.187.0
* @gltf-transform/core 4.5.1
* @gltf-transform/extensions 4.5.1
* @types/three 0.187.0
* meshoptimizer 1.3.0
* playwright 1.66.0
* prettier 3.10.2
* typescript 7.0.2
* vite 8.4.2
* https://www.rockstargames.com/VI/_next/static/media/Jason_Duval_Video_Clip.10.gc09c9y-j9.mp4
* https://www.rockstargames.com/VI/_next/static/media/Lucia_Caminos_Video_Clip.0g8.3fx84ixw..mp4

## Motion and lighting references, 12 December 2026

Searched the [Rockstar media catalogue](https://www.rockstargames.com/VI/media). Sampled the two short character clips above at 10 fps. The shoulders and gaze change at different moments, and headlights and pink storefronts create separate pools of light. Neither short excerpt shows a complete gait. I also sampled 28 keyframes across the following three official videos, selecting random sync samples without replacement with Python seed 89. Used HTTP byte ranges for the video indexes and selected frames to avoid downloading 14 GB for one reference. These materials stayed outside the project.

* https://media-rockstargames-com.akamaized.net/VI/downloads/videos/GTAVI_An_Extended_Look/GTAVI_An_Extended_Look.mp4
* https://media-rockstargames-com.akamaized.net/VI/downloads/videos/GTAVI_Launch_Trailer/GTAVI_Launch_Trailer.mp4
* https://media-rockstargames-com.akamaized.net/VI/downloads/videos/GTAVI_Out_Now/GTAVI_Out_Now.mp4

An Extended Look showed tight behind-the-shoulder indoor views, a higher centered driving view and bright edges in a dark club. Launch Trailer included backlit fabric and isolated vehicle lights at night. Out Now included a silhouetted pedestrian between buildings. I used these cues for the shoulder offset, camera boom, directional lighting, material highlights and music transitions. Inspection cannot establish the underlying animation algorithms. The game uses its own joint curves, knee solution and camera collision math.

The supplied YouTube watch link https://www.youtube.com/watch?v=rQLEb0W7REo returned HTTP 403 from the connection proxy on retry. No frames or titles from that source were verified. No footage, artwork or extracted game data from Rockstar is embedded.
