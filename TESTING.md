# V3.5.0 validation
- PASS: structural checker, 116 unique homepage IDs, 15 HTML pages, JavaScript/Python syntax, 12 knowledge records.
- PASS: JavaScript Tamil retrieval for all 12 records, project list, comparison, follow-up, language selection, unsupported-value guard, no-match, stale translation detection and English regression.
- PASS: three Python multilingual tests, including simulated Ollama response and Tamil prompt.
- PASS: public build includes multilingual modules, 49 public files without generated audio.
- Browser launch with system Chromium succeeded, but direct navigation was blocked by administrator policy; actual layout, microphone recognition, live model output, GPU and Safari unverified. Existing English audio not included in archive. Tamil output is text-only.

---

# V3.4.0 validation

- `python tools/test_admin.py`: three tests passed, including real local HTTP GET/POST, backup creation, cross-origin and missing token rejection, stale revision rejection, unsafe URL rejection, persisted project/skills/profile/research edits and escaped markup.
- Chromium desktop and mobile editor tests passed using an isolated document and a bridge to the real loopback HTTP API, operating on a disposable copy. Direct browser URL navigation blocked by environment policy. Save confirmed in generated knowledge.js; research navigation and no mobile horizontal overflow checked.
- `node --check tools/admin/admin.js`: passed.
- `python tools/check_release.py`: passed, 115 unique home IDs, all 15 public HTML pages and 12 knowledge records.
- `python tools/test_github_sync.py`: 2 tests passed (simulated failure is expected).
- `node tools/test_scenes.mjs`: passed, 20 exact-size finite point clouds and sequence tests.
- `python tools/build_pages.py`: passed; editor and backups excluded from public artifact.
- Actual Safari, remote deployment, microphone and neural inference not tested. Audio intentionally excluded; existing audio remains local.

---
# V3.3.0 validation
- PASS: 115 unique homepage IDs, local assets and imports, 15 HTML pages, 12 knowledge records, JS/Python syntax.
- PASS: 20 deterministic scene geometries and automatic sequence tests.
- PASS: mocked Python GitHub API pagination, deduplication, filtering private/foreign repositories, published release filtering, and release failure handling.
- PASS: JavaScript filters, topic search, sorting, language counts, fork filtering, empty results.
- PASS: isolated Chromium dashboard test with simulated API/snapshot data: load more, search, filters, sorting, live refresh, failed-refresh data retention, scheduled release preservation and mobile width.
- PASS: local build output and workflow YAML syntax parse. No Python tools included in public artifact.
- Not verified: live GitHub API, GitHub Actions execution, Pages deployment, Safari, GPU or neural inference. The snapshot was not generated against live data in this environment. No actual GitHub changes made. The archive excludes generated voice audio and snapshots. All prior project and research content retained.

## Prior validation (historical)
# V3.2.0 validation
- PASS: structural checker, 15 HTML pages, 105 unique homepage IDs, local references and fragments, JS/Python syntax, 12 knowledge records.
- PASS: existing deterministic scene-order and geometry tests (20 point clouds).
- PASS: isolated Chromium desktop/mobile research library, category filters, keyword search, empty state, conference metadata, simulated clipboard-denied fallback, no JS errors or mobile overflow on library.
- Not verified: native clipboard success, live GitHub Pages, actual Safari or GPU rendering, neural models and narration. No network deployment performed. Audio is intentionally excluded.

## Previous test reports (historical)
# V3.1.1 validation — Living particle scenes

- Passed release checker: 105 unique homepage IDs, all nine HTML pages, local assets, anchors, JS syntax and Python syntax.
- Passed Node geometry tests: 20 generated clouds (five shapes at four point counts), finite coordinates, exact sizes, six-scene automatic order and timing boundaries, restart from any scene, stable reduced-motion poses.
- Passed isolated Chromium with Canvas renderer: default automatic mode, actual first automatic advance (portrait to brain), manual selection of all five labels, Systems variant switch, auto-mode resume, reconstruct, pause, cinematic navigation, mobile width and no uncaught page errors. GitHub fetch was simulated and page assets inlined due to environment restrictions. Static screenshots were taken in reduced-motion mode for clarity.
- Not tested: normal local HTTP navigation (blocked by browser policy), actual Three.js or native GPU rendering, Safari, microphone, neural voice inference and live GitHub deployment. The existing GPU engine and audio source files were not modified. DNA and brain are illustrative geometry, not atomic coordinates or validated anatomical models.

Previous release validation follows.

# V3.1.0 validation

- Passed: existing release checker (JS syntax via Node, Python syntax, 102 homepage IDs, knowledge records, local asset imports).
- Passed: all nine HTML documents (homepage, archive, seven case studies) checked for unique IDs, relative asset/page links and valid fragment targets.
- Passed: Chromium isolated-document tests for archive category filters, combined keyword search, empty state, case study link target, individual stage toggles and expand/collapse all. All eight new pages checked at 1440px and 390px, with no horizontal overflow or JavaScript errors. CSS, images and scripts inlined for tests because browser navigation is blocked by environment policy. Screenshots are rendered from those isolated documents.
- Not verified: actual cross-page navigation on a running host, live GitHub links, Safari, GPU, microphone, Ollama or Kokoro inference. Existing home graphics/voice/assistant features retained, not fully regression-tested in this release.
- No generated audio/model weights included. Knowledge and portrait data unchanged. Architecture steps are explanatory, not executable model demos. No invented empirical performance metrics.
