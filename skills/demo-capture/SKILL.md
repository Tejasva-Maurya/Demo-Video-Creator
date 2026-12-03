---
name: demo-capture
description: Records repeatable 1920x1080 app footage for demo videos without modifying the app - sandboxed copies or data folders, fictional seed data, scripted Playwright clips in the installed Chrome/Edge with a visible cursor, annotation measurement, contact sheets - plus AI-feature apps via a local Claude bridge or auth adapter, and MCP/CLI tools via real read-only output replayed in a chat panel. Use when capturing screen recordings or tool output for a demo video.
license: MIT
allowed-tools: Bash Read Write Edit Glob Grep AskUserQuestion
metadata:
  suite: demo-video-studio
  version: 1.1.0
---

# Demo capture: sandbox, seed, record, measure

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit` (the workspace already has copies of `capture/` and `tools/`).
Worked examples: `${CLAUDE_SKILL_DIR}/examples/` - `capture/*.mjs` (clip scripts for a web app, a Gradio-style app
and a docs viewer) and `tools/*.py` (seeding through the app's own services, turning on an AI feature, probing an
MCP server). Read the closest one before writing yours.

## 0. Safety first (non-negotiable)
- **Do not modify the tool's repo.** Before anything: `git -C <tool> status --porcelain > out/_plan/baseline-<tool>.txt`.
  Compare at the end; any difference must be explained (and is usually your bug).
- Run the app **from a copy** (`sandbox/<tool>/`) or with **its own data-folder setting** pointed at `sandbox/<tool>-data`.
  Prefer the data-folder route when the app supports it (env var, `--data-dir`, settings object).
- Set `PYTHONDONTWRITEBYTECODE=1` for Python apps so no `__pycache__` lands in the repo; use the app's own venv read-only.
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

Selector rules that save re-takes: `s.click`/`s.hover` scroll into view first; prefer ids/roles; CSS-uppercased labels
need case-insensitive regex (`getByText(/^status$/i)`); avoid hidden placeholder text; doc viewers often scroll an
inner `<main>`, not the window.

## 3. Check what you recorded
```
node capture/frames.mjs studio/public/footage/<tool>/<clip>.mp4      # contact sheet (1 fps, timestamps) + scene changes
```
Read the PNG. Look for: loading spinners, empty states, cut-off toasts, the cursor parked on something important,
personal data. Re-record rather than hide problems in the edit.
Then `node tools/clip_durations.mjs` (footage scenes hold the last frame if a scene outlasts its clip).

## 4. Measure annotation targets
```
node capture/measure.mjs http://127.0.0.1:8000/jobs "#btn-generate" "text:Skill match" "role:button:Open" [--scroll=400]
node capture/measure.mjs capture/sample-app/index.html "#stat-late"          # local files / file:// URLs work too
```
Prints boxes in **source pixels** (1920x1080) for `annotations`/`zooms` in the video spec. Re-measure after any layout
change (turning a feature on, different data, window size).

## 5. Apps with AI features
Pick the route that leaves the app unmodified (details and code in [reference.md](reference.md)):
- **App talks to Ollama** -> run `tools/ai/ollama_claude_bridge.py` and start the app with `OLLAMA_HOST=http://127.0.0.1:11435`.
  The app's own model picker lists the Claude model. Label the video honestly ("recorded with Claude · runs offline with Ollama").
- **App needs an Anthropic API key** -> either the user sets `ANTHROPIC_API_KEY` themselves, or run
  `tools/ai/console_auth_proxy.py` (uses the user's `ant auth login` Console session; token stays in memory) and start the app with
  `ANTHROPIC_BASE_URL=http://127.0.0.1:11436 ANTHROPIC_API_KEY=console-login`.
- **Rules:** never write keys/tokens to disk for the user; never make requests look like Claude Code; tell the user which
  Console organization/workspace will be billed; set the app's own spend cap if it has one; test with `BRIDGE_FAKE=1` first.

## 6. MCP servers and CLIs (no UI to film)
- Call the tool's **own functions** read-only against a real target repo (see `examples/tools/codeassist_probe.py`:
  import the server module, call each tool function, save raw JSON to `studio/public/data/<tool>/*.json`).
- Choose 2-4 exchanges that show the value (question -> tool call -> answer with citations). Copy the real numbers,
  file names and line numbers into a `data-<tool>.ts` as `ChatTurn`s (`server`, `question`, `tool`, `answer`) - only the
  answer phrasing is written by you.
- In the video use `ChatScene` with `footnote="real <tool> output · <target repo>"`.
- If the tool generates documents/sites, record its viewer like a web app (example: `codeassist-viewer.mjs`).

## Done when
Every footage scene in the approved scripts has a clip that passes the contact-sheet check, `clipDurations.json` is
current, annotation boxes are measured, and `git status` of each tool repo matches its baseline.
