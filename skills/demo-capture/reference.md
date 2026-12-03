# demo-capture reference

## How recording works (and why)
- Playwright's built-in `recordVideo` needs Playwright's own ffmpeg download. `lib/recorder.mjs` instead uses the
  Chrome DevTools screencast (`Page.startScreencast`, JPEG frames with timestamps) and encodes them with **your**
  ffmpeg via the concat demuxer, preserving real timing.
- A still page sends no new frames, so the recorder repeats the last frame until `stop()` - pauses keep their length.
- Output is 30 fps H.264 1920x1080 (`yuv420p`, `+faststart`), ready for Remotion. Headless Chrome streams frames at the
  CSS viewport size (1440x810) whatever the device scale, so the encoder upscales them with lanczos; the reported clip
  length includes the held last frame.
- The browser is the installed Chrome/Edge (`executablePath` from config); no browser download.

## Sandboxing patterns that worked
| App type | Sandbox | Seed |
|---|---|---|
| Python web app with a data-dir setting | `Settings(data_dir=sandbox/<tool>-data)` | call the app's own service layer (`build_services(...)`) with invented companies/people/jobs |
| Gradio / Streamlit app storing files next to itself | copy the repo to `sandbox/<tool>/` (exclude `.git`, venvs, caches), run the copy with the original venv | use its import/create functions or its UI |
| Static docs generator / viewer | generate into `sandbox/<tool>-site/` and serve with `python -m http.server --bind 127.0.0.1` | - |
| MCP server | none needed when calls are read-only; point it at a public sample repo | - |

Seed scripts must: write only inside `sandbox/`, use clearly fictional names, create enough data that lists don't
look empty (5-12 items), and include the specific records each clip needs (an overdue item, a match to highlight...).
Stop the running app before seeding if it locks its database.

## Ollama -> Claude bridge (`tools/ai/ollama_claude_bridge.py`)
- Implements `GET /api/tags` (lists the Claude model so the app's picker shows it), `POST /api/chat` (streaming and
  non-streaming, `format: "json"` -> JSON-only replies), `POST /api/generate` (model load/unload no-ops), `POST /api/pull`.
- Uses the Anthropic SDK with streaming internally; model `BRIDGE_MODEL` (default `claude-opus-5-5`), effort per request
  type (`BRIDGE_EFFORT_JSON`, `BRIDGE_EFFORT_PROSE`), server-side fallback beta enabled.
- `BRIDGE_FAKE=1` returns canned replies with no network - use it to test wiring before spending tokens.
- Extend endpoints if the app calls others (check the app's Ollama client calls with Grep first).

## Console-login auth adapter (`tools/ai/console_auth_proxy.py`)
- For apps whose Claude integration only accepts an API key. Listens on 127.0.0.1:11436, forwards to
  `https://api.anthropic.com`, swaps the placeholder key for the `ant auth print-credentials --access-token` token
  (cached a few minutes, memory only) plus the OAuth beta header, relays SSE streams as-is.
- Requires the user to have run `ant auth login` themselves. `ant` is found via `ANT` env, `paths.ant`, or PATH.
- The app must honour `ANTHROPIC_BASE_URL` (the official SDKs do).

## Credentials (`tools/ai/anthropic_auth.py`, shared by the bridges/probes)
Order: `ANTHROPIC_API_KEY` env -> `ant auth login` profile -> `~/.demo-anthropic-api-key` (saved by the user) ->
`ANTHROPIC_AUTH_TOKEN` env. Run the file directly to send one tiny test request.
- Subscription (Claude.ai / Claude Code) OAuth tokens are refused for direct API use (429/401). Do not try to make
  requests look like Claude Code to get around this.
- HTTP 400 mentioning usage limits = the Console workspace spend limit; the user raises it or picks another workspace.
- Tell the user which organization is billed before the first real call; turn on the app's spend cap if it has one.

## Capture troubleshooting
| Symptom | Fix |
|---|---|
| `click: element not visible` | element is in a collapsed panel or inner scroll area - open it / `scrollInside` first |
| Clicked the wrong element | text matched a hidden placeholder or a second instance - use `.first()`, a role, or an id |
| Label not found | it is uppercased by CSS - match `/^label$/i` |
| Page scroll does nothing | the app scrolls an inner container - `scrollInside(page, 'main', y)` |
| Blank/white first second | start recording after `waitUntil: 'networkidle'` and a short `s.wait` |
| Annotation lands off target | coordinates must be source px (1920x1080) - re-run `measure.mjs`; layout changed after a feature toggle |
| A feature toggle changed the page | re-record every clip that shows that page, then re-measure |
| Clip shorter than its scene | fine - it holds the last frame; or add a final `s.wait` |
