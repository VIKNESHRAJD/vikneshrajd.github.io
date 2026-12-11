# V2.6.0 validation

- JavaScript syntax checks (`node --check --input-type=module`) and Python compilation: passed.
- Desktop (1440×1000) and mobile (390×844) isolated Chromium document: passed editable microphone transcript, manual send, optional automatic send, knowledge-mode reply, recorded WAV playback, stop, mocked local AI + voice response, reset, close, and horizontal overflow checks. Browser navigation to localhost was blocked by the environment; modules were assembled into an isolated document with Canvas rendering. Microphone results were simulated and playback used a test tone WAV, not generated neural narration.
- HTTP handler on loopback: passed simulated Ollama health/chat, WAV synthesis response with simulated engine, cross-origin rejection, request-size limit, rejection of private paths, and unavailable-voice fallback.
- Prepared public narration: 15 text/file mappings produced by the generator; model downloads and real Kokoro generation not tested. Audio not included; generate on Mac using the existing voice environment. Existing chapter WAVs preserved when extracting.
- Physical microphone, browser provider availability, actual Ollama/Kokoro inference, Safari, GPU rendering, live public GitHub deployment: not verified. No GitHub upload performed.
