# Beyond the Known — Vikneshraj D

**Version 2.2.0 — Digital particle portrait.**
An original immersive portfolio inspired by cinematic particle storytelling. Builds on V2.1.0; retains project content, education, conference entries, skills, public GitHub integration, browser narration and the local FAQ guide.

## Run locally (macOS / Linux)

Extract the ZIP into an empty directory and open a terminal in that directory:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. Stop the server with Ctrl+C. Use a local server (not a file:// URL) because JavaScript uses ES modules.

## What's new

- Desktop: 24,000 morphing points; mobile: 9,000. Five selectable forms: identity (photo-derived portrait), intelligence (abstract brain), genomics (DNA), systems (network) and discovery (sphere). Identity is the default. Reconstruct scatters and reassembles the portrait; Auto morph enables continuous cycling.
- Custom GLSL vertex shader interpolates buffered source and target coordinates, computes perspective, motion and point sizes. Fragment shader generates luminous cores, halos and depth-dependent color. Portrait samples preserve photographic shading and use an approximate shallow relief, not true multi-view 3D reconstruction. Tone is interpolated by the shaders; Canvas uses the same photo-derived points.
- Three.js `WebGLRenderer`, `BufferGeometry`, `RawShaderMaterial`, `Points` and `LineSegments`; shared native WebGL renderer starts immediately and attempts to upgrade after Three.js loads. The hero, story and constellation use the shader pipeline; project thumbnails remain Canvas 2D.
- Drag-to-rotate constellation, pointer-responsive hero, pause/resume, reduced-motion support, capped pixel ratio and visibility-based rendering. Project filters disconnect previous ResizeObservers.
- Render mode displayed in the hero. No API keys or build tooling.

## Renderer options

Default: http://localhost:8000/ — uses WebGL if available, loads the pinned Three.js 0.160.1 module from jsDelivr, and attempts to upgrade the renderer when it loads. If the CDN or Three.js initialization fails, the native WebGL path remains available. If WebGL cannot initialize, the Canvas 2D fallback is used.

- http://localhost:8000/?renderer=native — force native WebGL, falling back to Canvas if unavailable.
- http://localhost:8000/?renderer=canvas — force Canvas 2D.
- To use a local Three.js copy, download the pinned module and its license (requires Internet):

```sh
curl -L --fail 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js' -o vendor/three.module.js
curl -L --fail 'https://cdn.jsdelivr.net/npm/three@0.160.1/LICENSE' -o vendor/LICENSE
```

Then open http://localhost:8000/?three=local. The third-party module is not bundled in this ZIP because the creation environment could not download it. Check the hero renderer status: `Three.js / WebGL`, `Native WebGL / GLSL`, or `Canvas 2D fallback`.

## Deploy / version on GitHub Pages

For an existing portfolio repository, back up your current work before replacing the files. Copy the contents of this ZIP to its root, including `.nojekyll` and `vendor/`. Commit and push. In Settings → Pages, select Deploy from a branch, `main`, `/ (root)`.

```sh
git add .
git commit -m "v2.2.0: photo-derived particle portrait"
git tag -a v2.2.0 -m "Digital particle portrait"
git push origin main
git push origin v2.2.0
```

Use the tag only if it does not already exist. A GitHub Release can be published from this tag manually. No repository was changed by the authoring environment.

## Files

- `portrait.js`: 24,000 embedded photo-derived coordinates, seeds and tones.
- `tools/generate_portrait.py`: optional offline generator (Python, Pillow, NumPy, SciPy), crop tuned to the supplied photo.
- `graphics.js`: shared vertex and fragment shaders, rendering backends, particle transitions and library loader.
- `app.js`: project content, story, interactions, particle geometry, fallback, GitHub and guide.
- `style.css`: responsive interface, typography and controls.
- `index.html`: page structure and personal content.
- `vendor/README.md`: optional local library notes.
- `TESTING.md`: actual validation and limitations.

The guide remains a local keyword-based FAQ, not a live LLM. Voice uses browser speech synthesis, not the owner's recording. GitHub data may be limited by API availability. Conference entries are as supplied; DOI/publication status not independently verified.

## Portrait privacy and regeneration

The original photo is not bundled. The portrait point data preserves a recognizable likeness and is accessible to anyone who can access a publicly deployed site. Publish only if you are comfortable with that. The depth is estimated from a frontal image, not a full 3D scan. To regenerate with the original photograph, install Pillow, NumPy and SciPy in a Python environment and run `python tools/generate_portrait.py /path/to/photo.png`. Crop and depth parameters may require adjustment for different photographs.
