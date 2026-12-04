---
name: demo-capture
description: Records repeatable 1920x1080 app footage for Demo Video Studio videos without modifying the app - sandboxed copies or data folders, fictional seed data, scripted Playwright clips in the installed Chrome/Edge with a visible cursor, annotation measurement, contact sheets - plus AI-feature apps via a guarded local Claude bridge or auth adapter, and MCP servers or CLIs via real read-only output replayed in a chat or terminal panel. Use when capturing screen recordings or tool output for a demo video. For a whole video from scratch, start with make-demo.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Demo capture: sandbox, seed, record, measure

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit` (if this file was read by make-demo rather than loaded as a skill,
use the absolute KIT path make-demo resolved). If the kit is missing, ask the user to copy all seven skill folders together. The workspace already has copies of `capture/` and `tools/`.
Worked examples: `${CLAUDE_SKILL_DIR}/examples/` - `capture/*.mjs` (clip scripts for a web app, a Gradio-style app
and a docs viewer) and `tools/*.py` (seeding through the app's own services, turning on an AI feature, probing an
MCP server). Read the closest one before writing yours.

## 0. Safety first (non-negotiable)
- **Do not modify the tool's repo.** Before anything (make-demo phase 2 normally did this):
  `node tools/baseline.mjs <tool-folder>` (HEAD, `git status --ignored` and a hash of every file, git-ignored ones
  included). Check at the end with `--compare`; any difference must be explained (and is usually your bug).
- Run the app **from a copy** (`sandbox/<tool>/`) or with **its own data-folder setting** pointed at `sandbox/<tool>-data`.
  Prefer the data-folder route when the app supports it (env var, `--data-dir`, settings object).
- Set `PYTHONDONTWRITEBYTECODE=1` for Python apps and CLIs so no `__pycache__` lands in the repo (the kit's own
  helpers already never write one); use the app's own venv
  read-only (never `pip install` into it - the kit's AI extras go into a separate venv).
- **Fictional data only**, seeded through the app's own API/services (not raw SQL), so it looks real and stays valid.
- Hide machine-specific text (paths, emails, usernames) with `hideTextPrefixes`, never by editing the app.
- Start servers on 127.0.0.1 only; note every process you start so wrap-up can stop it.

## 1. Plan the clips from the approved scripts
For each footage scene, write down: page/route, actions (hover, click, type, scroll), what must be visible, and the
target length (scene length + ~1 s). One clip per scene beat is easier to retime than one long take.

## 2. Write `capture/<tool>.mjs` from the template
```
cp capture/clips.template.mjs capture/<tool>.mjs
```
Edit `TOOL`, `BASE` (or `APP_URL`), `HIDE`, and add one async function per clip. Stage helpers (`s.*` from `lib/stage.mjs`):
`s.page` (Playwright page), `s.move(x, y, ms)` (glide the visible cursor, viewport px), `s.hover(locator, ms)`,
`s.click(locator, {ms, pause})`, `s.type(text, delay)` (types into the focused field - click it first), `s.scroll(dy, ms)`
(smooth wheel scroll by dy px), `s.wait(ms)`; `scrollInside(page, 'main', y)` for inner scroll containers.
Start recording with `const rec = await startRecording(s.page)` after the page has loaded and return `rec` from the clip.
Viewport is 1440x810 at device scale 4/3: UI text is larger (readable on phones) and the recorder writes 1920x1080 files
(headless Chrome streams 1440x810 frames; they are upscaled with lanczos).

Run: `node capture/<tool>.mjs` (all clips) or `node capture/<tool>.mjs dashboard search` (some). Output:
`studio/public/footage/<tool>/<clip>.mp4`. Each clip retries once; the script exits non-zero and lists any clip that
still failed. Build file paths with `fileURLToPath(new URL(...))` (as the template does) so folders with spaces work.

Timing: `s.hover`/`s.click` glide at real speed and take roughly 1.4x their `ms` in practice - check clip lengths in
the contact sheet rather than adding up `ms` values.

Selector rules that save re-takes: `s.click`/`s.hover` scroll into view first; prefer ids/roles; CSS-uppercased labels
need case-insensitive regex (`getByText(/^status$/i)`); avoid hidden placeholder text; doc viewers often scroll an
inner `<main>`, not the window.

## 3. Check what you recorded
```
node capture/frames.mjs studio/public/footage/<tool>/<clip>.mp4      # contact sheet (1 fps, timestamps) + scene changes
```
Read the PNG (each tile has its timestamp in the strip below it). Look for: loading spinners, empty states, cut-off
toasts, the cursor parked on something important, personal data. Re-record rather than hide problems in the edit.
Use the timestamps to pick `trimBefore` (skip the settle time), zoom/annotation `at` values (scene time = clip time -
trimBefore) and a thumbnail `at` (the clearest moment).
Then `node tools/clip_durations.mjs` (footage scenes hold the last frame if a scene outlasts its clip).

## 4. Measure annotation targets
```
node capture/measure.mjs http://127.0.0.1:8000/jobs "#btn-generate" "text:Skill match" "role:button:Open" [--scroll=400]
node capture/measure.mjs capture/sample-app/index.html "#stat-late"          # local files / file:// URLs work too
node capture/measure.mjs http://127.0.0.1:8000/jobs "#ai-result" --click="#btn-generate" --wait=3000   # after an action
```
Prints boxes in **source pixels** (1920x1080) for `annotations`/`zooms` in the video spec. Re-measure after any layout
change (turning a feature on, different data, window size).

## 5. Apps with AI features
Pick the route that leaves the app unmodified (details and code in [reference.md](reference.md)):
- **App talks to Ollama** -> run the bridge with the `.venv-ai` python (`.venv-ai\Scripts\python` on Windows, `.venv-ai/bin/python` on macOS/Linux):
  `<venv-ai python> -I tools/ai/ollama_claude_bridge.py`, then start the app with OLLAMA_HOST set - bash/zsh
  `OLLAMA_HOST=http://127.0.0.1:11435 <start app>`, PowerShell `$env:OLLAMA_HOST='http://127.0.0.1:11435'; <start app>`.
  It caps output tokens per request and requests per run (spend guard) and logs a running token total. The app's own
  model picker lists the Claude model. Label the video honestly ("recorded with Claude · runs offline with Ollama").
- **No model at all (offline / scripted):** `BRIDGE_FAKE=1` plus `BRIDGE_FAKE_REPLY="<the answer to show>"` (or
  `BRIDGE_FAKE_FILE=reply.txt`) makes the bridge answer with your text and call nothing. Write a reply the app could
  really produce, and label it on screen: "scripted demo reply · no model ran". No account is billed.
- **App needs an Anthropic API key** -> either the user sets `ANTHROPIC_API_KEY` themselves, or run
  `<venv-ai python> -I tools/ai/console_auth_proxy.py` (uses the user's `ant auth login` Console session; token stays in
  memory). It prints a per-run local key; start the app with `ANTHROPIC_BASE_URL=http://127.0.0.1:11436` and
  `ANTHROPIC_API_KEY=<that key>` (PowerShell: `$env:ANTHROPIC_BASE_URL=...; $env:ANTHROPIC_API_KEY=...`). It logs the
  billing organization id on the first call - show it to the user.
- **Rules:** never write keys/tokens to disk for the user; never make requests look like Claude Code; tell the user which
  Console organization/workspace will be billed and get a yes before the first real call; set the app's own spend cap
  if it has one; test with `BRIDGE_FAKE=1` first, and measure with `--click` only in FAKE mode (a click on an AI button
  is a real, billed request otherwise). Both servers only accept requests from local apps; a browser-based app needs
  its origin in `BRIDGE_ORIGINS` / `AUTH_PROXY_ORIGINS` (CORS is then answered).

## 6. MCP servers and CLIs (no UI to film)
- **CLI:** run the real command (read-only, against sandbox data) and keep exactly what it printed:
  `PYTHONDONTWRITEBYTECODE=1 <tool's python> <tool>/cli.py list --data sandbox/<tool>-data > studio/public/data/<tool>/list.txt`.
  In the video use `TerminalScene` with `run={{command: '<exactly what you ran>', output: <that text>, highlight: [n]}}`
  - a terminal window (monospace, whitespace kept), not a chat. Trim to 4-14 lines; never edit the output itself.
- **MCP server:** call the tool's **own functions** read-only against a real target repo (see
  `examples/tools/codeassist_probe.py`: import the server module, call each tool function, save raw JSON to
  `studio/public/data/<tool>/*.json`).
- Choose 2-4 exchanges that show the value (question -> tool call -> answer with citations). Copy the real numbers,
  file names and line numbers into a `data-<tool>.ts` as `ChatTurn`s (`server`, `question`, `tool`, `answer`) - only the
  answer phrasing is written by you.
- In the video use `ChatScene` (an AI-assistant window) with `footnote="real <tool> output · <target repo>"`.
- If the tool generates documents/sites, record its viewer like a web app (example: `codeassist-viewer.mjs`).

## Done when
Every footage scene in the approved scripts has a clip that passes the contact-sheet check, `clipDurations.json` is
current, annotation boxes are measured, and `node tools/baseline.mjs <tool-folder> --compare` reports no changes.
