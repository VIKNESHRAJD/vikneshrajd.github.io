# V2.2.0 validation

- Source JavaScript syntax checks: passed (`node --check` on app.js, graphics.js and portrait.js).
- Embedded point data: 24,000 samples, generated from the supplied photograph.
- Chromium isolated-document desktop Canvas rendering: passed; identity, genomics, reconstruction control, story navigation and local guide dialog exercised without uncaught JS errors.
- Chromium mobile Canvas rendering: passed at 390 × 844; no horizontal overflow; portrait placed above the headline.
- Direct localhost browser navigation: blocked by the environment. The test inlined the actual bundled CSS and JS (with module imports resolved) and disabled external network calls.
- Browser native WebGL attempt: fell back to Canvas. Updated shaders and Three.js rendering are not runtime-verified in V2.2.0. The optional pinned Three.js module is not bundled.
- Live GitHub API, browser speech, Safari performance and deployed GitHub Pages: not verified.
- Single-image shallow depth approximation, not a complete 3D head model.
