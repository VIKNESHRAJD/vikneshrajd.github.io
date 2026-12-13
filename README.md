<!-- VR-SINGLE-HOME -->
# Single-home portfolio

The standalone showcase, career résumé downloads and its separate interactive demos are retired. The original cinematic homepage, Neural Universe, project and research pages, immersive lab, original AI assistant, contact system and private VR OS remain. Earlier release notes below are historical. Rebuild with `python3 tools/check_release.py && python3 tools/build_pages.py`. If present, `visual.css` is retained for its existing homepage styling.

---

<!-- VR-RESEARCH-ONLY -->
# Research-only portfolio update

The public résumé, résumé downloads and separate career evidence assistant have been retired at the owner’s request. Previous release notes below are historical, not current instructions. Research evidence, interactive demonstrations, the original cinematic AI assistant and private VR OS remain. Run `python3 tools/test_showcase.py`, `node --test tools/test_showcase.mjs` and, if installed, the visual tests before rebuilding Pages.

---

<!-- VR-VISUAL-650 -->
# V6.5.0 — Cinematic Visual Experience

Original procedural mathematical art, a natural-scroll research journey, sticky visual chapters on desktop, progress indication, larger typography, dark purple surfaces, and an independent motion pause. No remote graphics library, tracking, or private data access. The original cinematic experience remains on `index.html`; the richer new design is on `showcase.html`. Existing public résumé and demos are preserved. Reference principles: Apple product storytelling, Linear information hierarchy, Lusion interactive visual storytelling, and Chrome's motion/accessibility guidance. No third-party artwork or site code is copied.

Requires V6.4.1. Run `python3 /path/to/install_visual.py .` from the Git-connected portfolio directory. Run `python3 tools/test_visual.py`, `node --test tools/test_visual.mjs`, and previous release validations. Verify keyboard navigation, reduced motion, print, and mobile Safari before publishing. The new animation is mathematical art, not live research predictions. Pause controls affect the new showcase motion only; existing cinematic controls remain separate.


---

<!-- VR-CAREER-641 -->
# V6.4.1 — Professional Résumé & Career Intelligence

The public showcase now includes an expanded résumé profile, one-page downloadable PDF, editable text, career focus guides, and local evidence search for education, internship, skills, courses, conferences and projects. The original résumé supplied by the owner is the basis for qualifications; MBA specialization is corrected to Systems. Degree dates, GPA and conference records are retained as supplied, not independently verified. New project entries use the existing portfolio's stated research/development statuses. No unverified numerical model results or publication DOI are claimed. The public résumé omits the personal phone number. Keep the separate application résumé outside the repository. Existing public and private features are unchanged by this release.

Visit `/showcase.html#resume` for the career profile and `/showcase.html#assistant` for the evidence search. Run `python3 tools/test_career.py`, the existing showcase tests, release validation and public build before deployment.


---

<!-- VR-SHOWCASE-640 -->
# Beyond the Known · V6.4.0

**Vikneshraj Durairaj — AI, data science, research and intelligent systems.**

- [Professional showcase](https://vikneshrajd.github.io/showcase.html): fast evidence-first profile, research cards, browser-based educational experiments, engineering journal, résumé and collaboration links.
- [Cinematic portfolio](https://vikneshrajd.github.io/): original interactive neural universe, cinematic narration and portfolio assistant.
- [Projects](https://vikneshrajd.github.io/projects/) and [research](https://vikneshrajd.github.io/research/): full existing archives.

## Public evidence and privacy

The showcase distinguishes proposed research, source availability and portfolio-listed conference records from independently validated numerical results. Its interactive experiments are synthetic/reference calculations, not trained research models. The public career assistant is deterministic evidence lookup. The original public AI assistant is separate. The owner-only VR workspace remains localhost-only, with its existing authentication, encryption, synchronization and approvals. No private records or keys belong in Git or the published site.

## Local validation

```bash
python3 tools/check_release.py
python3 tools/test_showcase.py
node --test tools/test_showcase.mjs
python3 tools/build_pages.py
python3 -m http.server 8043 --bind 127.0.0.1 --directory _site
```

Open `/showcase.html` for the lightweight experience and `/` for the original cinematic experience. Use the existing owner Studio instructions below for private workspaces. The résumé is a one-page downloadable PDF, editable text and a résumé-only print view. The existing contact form is unchanged.

**Research evidence:** CERT is synthetic ([CMU SEI](https://www.sei.cmu.edu/library/insider-threat-test-dataset/)); the other project and conference statements follow existing portfolio records. The VR engineering modules are documented in the repository. Do not add scores or acceptance claims without evidence. Review unpublished research content with collaborators before deployment.


---

# Beyond the Known — V3.5.0 | Multilingual Assistant

Extract into the existing Git-connected portfolio after backing up edits. Existing generated audio is not included or overwritten. The full archive contains the original V3.4 content; custom edits to overwritten source files must be merged or restored from Git.

Choose Ask me, then Auto, English or தமிழ். Auto detects Tamil script in typed questions; choose தமிழ் explicitly before using the microphone for Tamil recognition. Public GitHub Pages supports curated Tamil and English knowledge retrieval. This is not unrestricted machine translation; Tanglish transliteration is not supported reliably. Tamil text covers the 12 existing portfolio records. Mixed technical English names are supported. The existing male Kokoro English voice is unchanged. Tamil responses are text-only; no robotic fallback or unsupported Tamil synthesis is attempted. Browser speech recognition can use an external provider and is browser-dependent.

Local generative mode: `.venv-voice/bin/python tools/serve_ai.py --model qwen2.5:3b --voice am_puck --speed 0.92 --port 8037`; open http://127.0.0.1:8037 and connect local AI. Ollama must already be running and the model downloaded. Tamil output quality depends on the model. Public hosting remains static. If Portfolio Studio edits a record, stale Tamil translations display an explicit notice and current English evidence until tamil-data.js is reviewed and updated (including its original field). Restart the server after content edits.

Public-only preview: `python3 tools/build_pages.py` then `python3 -m http.server 8037 --bind 127.0.0.1 --directory _site`. Tests: `python3 tools/check_release.py`, `python3 tools/test_multilingual.py`, `node --experimental-default-type=module tools/test_multilingual.mjs` (Node 22). No new package installation for text retrieval. Existing V3.3 GitHub Actions deployment remains supported.

---

# Beyond the Known — V3.4.0 | Portfolio Studio

## Private administration dashboard
This upgrade provides a loopback-only visual content editor for the seven existing projects, five research records and six skill groups, plus the homepage tagline, about text, education summary and collaboration message. It writes actual static files, not only browser storage. Edits update the corresponding archive, case study, homepage, universe data and existing assistant records where applicable. The assistant does not automatically ingest new article bodies. Cinematic narration, personal name, education badges, emails, project slugs, conference dates/classification and particle assets are unchanged. Creation/deletion of project or research records is not available in this release.

1. Commit or back up your current files, then extract V3.4.0 into your existing Git-connected folder. Generated audio and models are excluded from the archive.
2. Create an isolated editor environment: `python3 -m venv .venv-admin`.
3. Install the one editor dependency: `.venv-admin/bin/python -m pip install -r tools/admin-requirements.txt`.
4. Test: `.venv-admin/bin/python tools/test_admin.py`.
5. Launch: `.venv-admin/bin/python tools/serve_admin.py --port 8035` and open `http://127.0.0.1:8035/`.
6. Choose a section, edit, then Save changes. Nothing is pushed automatically. Reload reads current files and rejects stale concurrent saves. Backups of changed files live in `.admin-backups/<timestamp>/`; to restore, inspect the backup and copy its contents over the project root (commit or back up your current work first). Git is also available for version history.
7. In a second terminal, from the project folder, `python3 tools/check_release.py && python3 tools/build_pages.py`, then `python3 -m http.server 8036 --bind 127.0.0.1 --directory _site`. Open `http://127.0.0.1:8036/`. Rebuild `_site` after edits. This serves the public-only build, not your workspace or backups.
8. Review `git status` and `git diff`; commit and push to main when satisfied. Keep the V3.3 GitHub Actions Pages publishing source. The allowlisted Pages build excludes tools, editor, backups, model weights and virtual environments. Editor source can be in your public Git repository; this does not provide a remote admin login. Never expose the local server via a tunnel or public network.

If assistant knowledge changes, previously generated voice clips for modified text will not match. The assistant uses text rather than playing an outdated clip; regenerate assistant clips with your existing `.venv-voice/bin/python tools/generate_assistant_voice.py --voice am_puck --speed 0.92` when desired. Restart the local AI server after edits to reload knowledge. Cinematic WAV files are not touched; edit their script and regenerate separately if your biography has changed. The local AI server's static file allowlist now covers the current public project/research pages and particle/GitHub modules.

## Validation
See TESTING.md. The browser UI was exercised in an isolated Chromium document bridged to the real loopback API because direct local navigation is blocked in the test environment. Safari and actual GitHub deployment remain unverified. No audio or model generation was performed for this release.

---

## Previous release documentation (V3.3.0 and earlier)
# Beyond the Known — V3.3.0 | Automatic GitHub synchronization

## Upgrade
Back up or commit your local files first. Extract this archive into the existing Git-connected portfolio folder. The male narration, portrait, six-scene geometry, research articles and project pages are retained. Generated WAV files, model weights, snapshots and virtual environments are intentionally excluded.

## Run locally
- `python3 tools/check_release.py`
- `python3 tools/test_github_sync.py`
- Optional: `node tools/test_github_sync.mjs` and `node tools/test_scenes.mjs`
- Optional: `python3 tools/sync_github.py` (requires GitHub API network access; no token required for public data)
- `python3 -m http.server 8034`, then open `http://localhost:8034/#github`.
- Without a snapshot the dashboard fetches public repositories directly. The Refresh live button updates repositories and profile metrics; release records remain timestamped from the last snapshot. Language counts are counts of repositories by primary language, not code volume. No fabricated contribution totals are shown.

## Scheduled GitHub Pages deployment (one-time setup)
1. Commit and push the upgrade to `main` including `.github/workflows/portfolio-pages.yml`. Review `git diff --cached --stat`, and never commit tokens, virtual environments or private files. Existing generated audio must be committed if public playback is desired.
2. In repository Settings > Pages > Build and deployment, choose **GitHub Actions** (replaces Deploy from a branch). Disable any competing custom Pages deployment workflow if present.
3. In Actions > Portfolio sync and deploy > Run workflow, choose main and run it. Verify the build and deploy jobs complete. The website is still `https://vikneshrajd.github.io/`.
4. The workflow runs on pushes to main, on manual dispatch and approximately every six hours (UTC minute 23); GitHub may delay or disable inactive scheduled workflows. The built snapshot is included in the Pages artifact, not committed back into the repository. No additional personal access token is required for the workflow; it uses the ephemeral GITHUB_TOKEN. Never expose that token in frontend code. If your Git credential lacks workflow permission, authorize the update through GitHub Desktop or an appropriately scoped credential.
5. The workflow publishes an allowlisted static site, not Python backend files or models. If the profile/repository sync fails, the build fails and the previous successful deployment remains live. Release lookup failures are tracked separately and the snapshot labels its coverage. The collector follows up to 20 pages of 100 public repositories and scans up to 5 releases each for the 20 most recently pushed non-fork, non-archived repositories. Drafts are excluded. No private repository synchronization.

## Rollback
If desired, change Pages source back to Deploy from a branch / main / root and disable the custom workflow. The dashboard still has a browser-based public API fallback. Release history requires a generated snapshot. To avoid deploying local files that were not intended for the public site, keep private files outside the repository.

Official reference: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

## Previous versions (historical documentation)
# Beyond the Known — V3.2.0 | Research library & scientific blog

## Upgrade instructions
Commit or back up existing changes. Extract the complete ZIP into your existing Git-connected portfolio directory. Audio clips, model weights and virtual environments are not included; existing files remain intact. If the local folder was deleted, restore it from Trash or clone the GitHub repository before extracting. Run `python3 tools/check_release.py` and optionally `node tools/test_scenes.mjs`, then `python3 -m http.server 8033`. Open `/research/` for the new library. Node is optional for ordinary hosting.

## Research library
- Two résumé-listed conference records (ICRTEM 2025 and NCRACE 2024).
- Three draft methodological notes: gene-disjoint validation, audio recording splits and reproducible AI workflows. Review these before publishing; they are not peer-reviewed papers or measured findings.
- Search and category filters; five dedicated reading pages, linked project showcases, downloadable plain-text reference metadata and accessible clipboard fallback.
- Research pages added to sitemap. No DOI, proceedings, author ordering or full text has been invented. The previous 12-record assistant knowledge base is unchanged to preserve audio compatibility.
- Existing six-scene automatic particle cycle and voice features are unchanged.

## Previous versions (historical documentation)
# Beyond the Known — V3.1.1 | Living particle scenes

Automatic morphing is enabled on first load. Six physical scenes follow the five existing mode labels: Identity → Intelligence (human brain) → Genomics (B-DNA model) → Systems (1984-inspired Macintosh, then vintage tape-drive mainframe data centre) → Discovery (spiral galaxy) → Identity. Each scene lasts nine seconds of active hero animation, including a roughly 1.65-second GPU transition. The cycle pauses while the hero is off-screen, a dialog is open, or motion is paused. Reduced-motion settings start with motion paused. Clicking any mode locks the selected shape; Auto morph resumes from that scene. The Systems subscene button selects either computing scene. Reconstruct returns to the portrait. The cinematic film retains its five audio chapters; its engineering chapter switches from Macintosh to mainframe at the midpoint.

The new `scene-geometry.js` builds seeded 3D point clouds. The DNA model has 23 discrete base pairs, right-handed double-helical backbones, about 10.5 base pairs per turn, approximately 0.34 nm rise per pair and unequal grooves (reference: https://www.ncbi.nlm.nih.gov/books/NBK6545/). It is an idealized visual model, not a specific DNA sequence, atomic coordinate dataset or chemical simulation. Brain geometry is a stylized cerebral silhouette, sulcal folds, cerebellum and stem, not an MRI-derived anatomy mesh. Both computing shapes are original period-inspired models, not exact historical replicas. Discovery is a stylized spiral galaxy.

## Upgrade (same Git-connected folder)

Commit or back up local changes. Extract the V3.1.1 archive into your existing portfolio folder. It does not include generated audio, model weights or virtual environments. `portrait.js`, `knowledge.js`, voice scripts, project showcases and the GLSL rendering engine remain unchanged. Run:

```sh
python3 tools/check_release.py
node tools/test_scenes.mjs # optional: requires Node
python3 -m http.server 8032
```

Open http://localhost:8032/ and observe the automatic transition. Use `?renderer=canvas` for fallback comparison or `?renderer=native` to force native WebGL. The Three.js CDN remains optional. See TESTING.md for verified scope. GitHub Pages is supported; existing WAVs should be kept.

```sh
git status
git add .
git diff --cached --stat
git commit -m "v3.1.1: Automatic particle scenes and vintage computing visuals"
git tag -a v3.1.1 -m "Living particle scenes"
git push origin main
git push origin v3.1.1
```

---

Previous release documentation follows for reference.

# Beyond the Known — V3.1.0

## Interactive Project Showcases

Seven dedicated static case studies and a searchable project archive at `projects/index.html`. Each case study includes a project question, conceptual architecture, expandable stages, proposed evaluation criteria and limitations. Original SVG particle artwork is bundled. No accuracy figures or publication claims have been invented. Repository URLs are carried forward from V3.0.0 and were not live-verified in this upgrade.

### Upgrade

Commit or back up your current Git-connected folder, then extract the V3.1.0 ZIP over that same folder. Existing audio WAVs, the assistant manifest, model weights and virtual environments are not in this archive and are not replaced. The existing knowledge and portrait files are byte-identical to V3.0.0. Run `python3 tools/check_release.py` and `python3 -m http.server 8031` from the project root, and visit http://localhost:8031/projects/index.html. The homepage project detail dialogs also link to the case studies. To run local AI, use your previous `tools/serve_ai.py` invocation with port 8031. GitHub Pages needs no extra setup.

```sh
git status
git add .
git diff --cached --stat
git commit -m "v3.1.0: Interactive project showcases"
git tag -a v3.1.0 -m "Interactive project showcases"
git push origin main
git push origin v3.1.0
```

See TESTING.md for validation. Previous documentation below is retained for existing components; use the V3.1.0 commands above for this release.

---

# Beyond the Known — Vikneshraj D

**Version 3.0.0 — Intelligent Digital Identity.**

## V3.0.0 — Production-oriented portfolio consolidation

The complete existing portfolio plus the redesigned launch cards, accessible mobile navigation, scroll progress, active navigation, saved quality/reduced-motion settings, deferred public GitHub requests with retry, searchable static project descriptions, favicon, social preview image, canonical URL, structured person metadata, robots and sitemap. The public knowledge records are unchanged, so your existing generated male audio still matches them. No original photograph, audio WAVs, model files, or environment are included. No automatic public LLM deployment is implied.

### Upgrade safely

Commit or back up your current Git-connected folder first. Extract this archive over that same folder, preserving `audio/` and `.venv-voice/`. Review changes before committing. Run `python3 tools/check_release.py` for offline structure checks. Static test: `python3 -m http.server 8030`; local generative AI and voice:

```sh
.venv-voice/bin/python tools/serve_ai.py --model qwen2.5:3b --voice am_puck --speed 0.92 --port 8030
```

Open http://127.0.0.1:8030/. Keep the server bound to loopback. For the static site choose GitHub Pages main / root. The canonical and social URLs assume `https://vikneshrajd.github.io/`; update these if the deployment location changes. Confirm all five chapter WAVs, assistant manifest/WAVs, renderer, and microphone on the Mac. Browser local storage is used only for experience preferences. Public speech recognition may use a browser provider. No paid API or public inference backend is bundled. See TESTING.md for the scope of verification.

```sh
git status
git add .
git diff --cached --stat
git commit -m "v3.0.0: Intelligent Digital Identity"
git tag -a v3.0.0 -m "Intelligent Digital Identity"
git push origin main
git push origin v3.0.0
```

The sections below document earlier components retained in V3.0.0. Use the new version tag above, not earlier release tags.

## V2.6.0 — Speak to the portfolio

This release adds a voice console to Ask my mind, with opt-in microphone recognition, editable transcripts, optional automatic sending, per-answer Listen controls, automatic narration, and a state-/audio-reactive particle orb. It uses the existing Kokoro male voice (`am_puck`, speed `.92` by default), not browser speech synthesis. No continuous microphone listening; pressing Speak starts a single recognition session. Closing the dialog, stopping audio, or hiding the page stops the active session. The microphone feature requires a compatible browser and permission; browser speech recognition may send audio to its provider. Text chat remains available.

### Upgrade in your existing Git repository

Commit/back up existing changes first, then extract the ZIP over the existing folder. No chapter WAVs, generated assistant WAVs, model files, or virtual environments are included, so your existing voice files are not overwritten. The original photograph is not included. Use your existing `.venv-voice` environment (Python 3.12) with `kokoro-onnx` and `soundfile`. If missing, follow the voice installation instructions further below.

### Generate the public male narration clips (one time)

```bash
.venv-voice/bin/python tools/generate_assistant_voice.py --voice am_puck --speed 0.92
```

If you previously chose another male voice, use that same voice ID and speed. This generates 15 knowledge-answer clips and `audio/assistant/manifest.json`; comparison responses play the corresponding clips sequentially. These files are intended for public hosting and contain only public portfolio information. Regenerate when knowledge records change. No external keys are required. No existing cinematic audio is changed. Without these clips, the public assistant still works in text mode. There is deliberately no robotic speech fallback.

Test public behavior using `python3 -m http.server 8028`; open `http://localhost:8028/`. Use **Ask me → Voice on → Speak** or type a question. Enable automatic sending only if desired. Use the Listen button below a reply to hear it manually.

### Local live generative conversation + voice

Start Ollama if necessary and ensure `qwen2.5:3b` (or your chosen installed model) is available. Run the server using the voice environment, not the system Python:

```bash
.venv-voice/bin/python tools/serve_ai.py --model qwen2.5:3b --voice am_puck --speed 0.92 --port 8028
```

Open `http://127.0.0.1:8028/`, choose **Ask me → Connect local AI → Voice on**. The server lazily loads the cached Kokoro model, synthesizes arbitrary supported answer text through `/api/speak`, and returns WAV audio. The endpoint is loopback-only, same-origin, bounded in text size, and serializes voice requests. If the model is absent, run the public clip generation command first. Local TTS errors fall back to visible text. Actual neural audio generation and physical microphone recognition must be tested on your Mac.

### Hosting distinction

GitHub Pages supports static text knowledge retrieval, browser microphone recognition (when supported), and the prepared narration clips. Live LLM and arbitrary neural voice generation require the separate local server or a separately hosted secured backend. Do not expose the loopback development server directly to the internet. The animated orb reflects voice states and uses playback amplitude where Web Audio is available; it is not a lip-synced human avatar.


An original immersive portfolio inspired by cinematic particle storytelling. Builds on V2.3.1 and the locally generated V2.3.2 narration; retains project content, education, conference entries, skills, public GitHub integration, cinematic narration and the cinematic narration. The previous FAQ is replaced by a ranked knowledge retriever and optional local generative AI.

## Upgrade from V2.4.0 — keep your male voice

Extract over the existing Git-connected portfolio folder, **not into a new repository**. This archive contains no chapter WAV files and does not delete anything in `audio/`; the five WAV files you generated remain unchanged. Do not delete the old folder or run the voice generator again unless you want a different narration. Check `git status` and commit or back up your current work first. Example:

```sh
cd ~/Downloads/Portfolio-Face-V2.2
unzip -o ~/Downloads/Vikneshraj-Portfolio-V2.6.0.zip -d .
ls -lh audio/chapter-*.wav
python3 -m http.server 8027
```

## V2.5.0 — Portfolio intelligence

Open **Ask me** to use the redesigned assistant. Knowledge mode runs entirely in the browser and uses twelve public portfolio records with weighted lexical retrieval, source links, basic follow-up context, suggested questions and project comparisons. It is not an LLM, vector search or fine-tuning. Questions about unverified personal details and performance numbers are handled conservatively. This mode works on GitHub Pages without an API key or inference server. It does not retain chat across page reloads. The knowledge records are public, and must not contain secrets.

### Optional real generative AI on your Mac

You already have Ollama installed. In Terminal, check `ollama list`. If necessary, download the default model (`ollama pull qwen2.5:3b`). Make sure the Ollama application is running; if it is not, run `ollama serve` in a separate terminal. Do not start another Ollama server if port 11434 is already in use.

From the portfolio folder, stop any existing local web server and run:

```sh
python3 tools/serve_ai.py --model qwen2.5:3b --port 8027
```

Visit http://127.0.0.1:8027, open **Ask me**, and click **Connect local AI**. The status changes only when the selected model is available. The backend retrieves relevant knowledge server-side, sends the question, evidence and up to four prior messages to Ollama's local `/api/chat` endpoint, and returns the generated answer with evidence links. If the model fails, the browser falls back to knowledge retrieval. You may choose another installed Ollama model using `--model MODEL:TAG`.

This is a lightweight lexical RAG implementation, not a trained custom model or embedding index. The Python server binds only to 127.0.0.1, restricts static files, accepts same-origin JSON requests and limits request size and concurrent generation. It is for local development, not a production public service; do not expose it to the Internet. The UI offers no cloud key input and stores no chat history persistently. The backend does not log questions. Prompts are not a perfect guarantee against hallucinations, so users should check the cited evidence.

GitHub Pages cannot run the Python server. Public visitors receive the browser-only mode; to make LLM generation available publicly you would need a separately deployed authenticated, rate-limited HTTPS inference backend or a separately tested in-browser model. Neither is included in this release. Ollama API: https://docs.ollama.com/api/chat.

The original portrait and five audio WAV files are not included or overwritten; the existing generated portrait point cloud is retained. Do not run the voice generator again if you like your current voice.

## V2.4.0 — Interactive Neural Universe

The former Mind section is replaced with a dedicated explorer containing eleven existing portfolio topics. Select a glowing node or use the searchable directory. Camera rotation and zoom ease into the selected node, and the side panel displays its description, tags, repository links and nearby topics. Filter by Identity, AI Engineering, Research, Deep Learning or Engineering. Use drag, +/- zoom, Orbit, Reset, Expand, or keyboard arrows, +/-, Home and Escape. On small screens, overlapping labels are hidden; the directory always offers all matching topics. The graph links represent portfolio navigation (category/geometry-based), not a trained neural network, research citation graph or causal analysis. The shared Three.js/native WebGL engine draws the star field when available; Canvas renders the semantic overlay and is also the compatibility fallback. Existing portrait, cinematic narration, project cards and GitHub integration are preserved.

## Run locally (macOS / Linux)

Extract the ZIP into an empty directory and open a terminal in that directory:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. Stop the server with Ctrl+C. Use a local server (not a file:// URL) because JavaScript uses ES modules.

## Neural narration — only generate if needed

The browser speech synthesizer has been removed. The film uses five pre-rendered WAV clips with one consistent narrator. The default is Kokoro `am_puck` (male US English), with slightly relaxed pacing (0.92x). Listen to a sample and choose a different voice if desired. The model is not included, and the WAV files must be generated before deployment. Missing audio is handled using timed captions, never a robotic fallback.

On your Mac, use Homebrew and uv to create a separate Python 3.12 environment (your existing Python remains unchanged):

```sh
brew install uv
uv venv --python 3.12 .venv-voice
uv pip install --python .venv-voice/bin/python kokoro-onnx soundfile
.venv-voice/bin/python tools/generate_narration.py --sample
.venv-voice/bin/python tools/generate_narration.py
```

The sample command prints the path to a WAV you can audition. The generator downloads the ONNX model and voice pack into your home cache on first run; Internet access is needed for setup. To audition another voice, append `--voice am_michael` or `--voice am_liam` to the sample command. Use that same flag for the full generation if preferred. The generator writes `audio/chapter-01.wav` through `audio/chapter-05.wav`; commit those files, not the model or Python environment. For a human voiceover, record the five texts in `tools/narration.json` and save with the same WAV filenames instead.

Model documentation: https://github.com/thewh1teagle/kokoro-onnx and https://huggingface.co/hexgrad/Kokoro-82M .

Click **Play the cinematic intro**. Narration is enabled by default only when you click play. Visitors can turn it off. Progress is tied to the audio timeline, and automatic chapter transitions wait for narration to finish. Pausing, replaying, switching chapters, and closing the film control the associated audio. Silent mode uses the original timed captions. No API key or inference server is required after generating the files.

Use the chapter buttons, Previous/Next, Pause/Resume, Replay and Auto controls. Left/right arrows navigate; Space toggles playback when not on a button; Escape exits. Reduced-motion preference disables automatic progression and cinematic movement by default. The final chapter stops until the visitor chooses Explore the mind or exits. The original homepage, research, projects, guide and GitHub integration remain available.

## Earlier features retained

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
git commit -m "v3.0.0: Intelligent Digital Identity"
git tag -a v3.0.0 -m "Intelligent Digital Identity"
git push origin main
git push origin v3.0.0
```

Use the tag only if it does not already exist. A GitHub Release can be published from this tag manually. No repository was changed by the authoring environment.

## Files

- `portrait.js`: 24,000 embedded photo-derived coordinates, seeds and tones.
- `tools/generate_portrait.py`: optional offline generator (Python, Pillow, NumPy, SciPy), crop tuned to the supplied photo.
- `graphics.js`: shared vertex and fragment shaders, rendering backends, particle transitions and library loader.
- `app.js`: project content, story, interactions, particle geometry, fallback and GitHub.
- `assistant.js`: conversation UI, ranked retrieval and local AI client.
- `knowledge.js`: shared public portfolio knowledge records.
- `tools/serve_ai.py`: loopback-only Python RAG endpoint and static server.
- `universe.js`: project constellation, camera travel, filters, search, related topics, accessible controls and full-window explorer.
- `style.css`: responsive interface, typography and controls.
- `index.html`: page structure and personal content.
- `vendor/README.md`: optional local library notes.
- `TESTING.md`: actual validation and limitations.

The public website uses ranked lexical retrieval, not live generation. The optional loopback-only Python server provides Ollama-backed generation. Voice uses static audio files, not the owner's recording unless you supply your own. GitHub data may be limited by API availability. Conference entries are as supplied; DOI/publication status not independently verified.

## Portrait privacy and regeneration

The original photo is not bundled. The portrait point data preserves a recognizable likeness and is accessible to anyone who can access a publicly deployed site. Publish only if you are comfortable with that. The depth is estimated from a frontal image, not a full 3D scan. To regenerate with the original photograph, install Pillow, NumPy and SciPy in a Python environment and run `python tools/generate_portrait.py /path/to/photo.png`. Crop and depth parameters may require adjustment for different photographs.
