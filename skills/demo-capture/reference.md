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
| Static docs generator / viewer | generate into `sandbox/<tool>-site/` and serve with `python3 -m http.server --bind 127.0.0.1` (Windows: `python`) | - |
| MCP server | none needed when calls are read-only; point it at a public sample repo | - |

Seed scripts must: write only inside `sandbox/`, use clearly fictional names, create enough data that lists don't
look empty (5-12 items), and include the specific records each clip needs (an overdue item, a match to highlight...).
Stop the running app before seeding if it locks its database.

## Apps that are not a local web app
- **URL only (SaaS / remote / no repo):** no repo baseline. Discover from public docs and the UI. Record only a demo or
  staging account the user confirms is safe; keep clips read-only (navigate, hover, open) unless the user confirms the
  data is a sandbox - no submit/delete/send on real data. Hide account names and emails with `hideTextPrefixes`.
- **Needs a login:** never type or show passwords. Let the user sign in once in a visible browser
  (`chromium.launch({headless: false, executablePath})` + `context.storageState({path: 'sandbox/<tool>-auth.json'})`),
  then record headless with `browser.newContext({storageState: 'sandbox/<tool>-auth.json', ...})`. Delete the state
  file at wrap-up and tell the user to sign out of other sessions if it was a real account.
- **Native desktop app:** Playwright cannot film it. Ask the user for screen recordings (OBS Studio or the OS recorder,
  1920x1080, 30 fps, no audio), copy them to `studio/public/footage/<tool>/`, run `node tools/clip_durations.mjs`, and
  use them in FootageScene like any clip (measure annotation boxes on a contact-sheet frame instead of measure.mjs).
  Electron apps can also be driven with Playwright's `_electron.launch` against a copy.

## Ollama -> Claude bridge (`tools/ai/ollama_claude_bridge.py`)
- Implements `GET /api/tags` (lists the Claude model so the app's picker shows it), `POST /api/chat` (streaming and
  non-streaming, `format: "json"` -> JSON-only replies), `POST /api/generate` (model load/unload no-ops), `POST /api/pull`.
- Uses the Anthropic SDK with streaming internally; model `BRIDGE_MODEL` (default `claude-opus-5-5`), effort per request
  type (`BRIDGE_EFFORT_JSON`, `BRIDGE_EFFORT_PROSE`), server-side fallback beta enabled.
- `BRIDGE_FAKE=1` returns a scripted reply with no network - use it to test wiring before spending tokens, or to record
  without any model: `BRIDGE_FAKE_REPLY="..."` or `BRIDGE_FAKE_FILE=<file>` (a `.json` file answers `format=json`
  requests). Label such output "scripted demo reply · no model ran".
- Spend guard: `BRIDGE_MAX_OUTPUT_TOKENS` (8000 per request), `BRIDGE_MAX_REQUESTS` (200 per run),
  `BRIDGE_MAX_TOTAL_OUTPUT_TOKENS` (400000 per run); only `BRIDGE_MODEL` is used unless `BRIDGE_ALLOW_ANY_MODEL=1`.
- Request guard (`local_guard.py`): Host must be 127.0.0.1/localhost (blocks DNS rebinding), no browser `Origin` unless
  listed in `BRIDGE_ORIGINS` (then CORS preflights are answered for it), JSON bodies only, max `BRIDGE_MAX_BODY`
  bytes (4 MB). Native apps are unaffected.
- Extend endpoints if the app calls others (check the app's Ollama client calls with Grep first).

## Console-login auth adapter (`tools/ai/console_auth_proxy.py`)
- For apps whose Claude integration only accepts an API key. Listens on 127.0.0.1:11436, forwards to
  `https://api.anthropic.com`, swaps the placeholder key for the `ant auth print-credentials --access-token` token
  (cached a few minutes, memory only) plus the OAuth beta header, relays SSE streams as-is.
- Requires the user to have run `ant auth login` themselves. `ant` is found via `ANT` env, `paths.ant`, or PATH.
- Forwards only `POST /v1/messages`, `POST /v1/messages/count_tokens` and `GET /v1/models`, and only with the per-run
  key it prints at start (`AUTH_PROXY_KEY` to fix it; port `AUTH_PROXY_PORT`, default 11436). Same request guard as the
  bridge (`AUTH_PROXY_ORIGINS`, `AUTH_PROXY_MAX_BODY`). Logs the billing organization id from the first response.
- The app must honour `ANTHROPIC_BASE_URL` (the official SDKs do).

## Credentials (`tools/ai/anthropic_auth.py`, shared by the bridges/probes)
Order: `ANTHROPIC_API_KEY` env -> `ant auth login` profile -> `~/.demo-anthropic-api-key` (saved by the user) ->
`ANTHROPIC_AUTH_TOKEN` env. Run the file directly to send one tiny test request. To save a key, the user runs this in
**their own** terminal (hidden input; never paste a key into the chat):
- PowerShell: `$s = Read-Host 'Console API key' -AsSecureString; [Net.NetworkCredential]::new('', $s).Password | Set-Content -NoNewline "$HOME\.demo-anthropic-api-key"`
- bash/zsh: `printf 'Console API key: '; read -rs k; echo; printf %s "$k" > ~/.demo-anthropic-api-key; chmod 600 ~/.demo-anthropic-api-key; unset k`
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
| Element only appears after a click | `measure.mjs ... --click="#button" --wait=2000` |
| Box wider than 1440 px | it can never fit the 1:1 window - annotate a part of it, or accept the crop in 1:1 |
| A feature toggle changed the page | re-record every clip that shows that page, then re-measure |
| Clip shorter than its scene | fine - it holds the last frame; or add a final `s.wait` |
