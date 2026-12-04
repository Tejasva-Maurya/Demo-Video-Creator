---
name: demo-setup
description: Checks a machine and folder for everything Demo Video Studio needs (Node, Python, ffmpeg, Chrome/Edge, Remotion, Playwright, Kokoro voice models, fonts, doodle libraries, music), prints a requirements table with GitHub/download links, offers to fetch missing items or lets the user fetch them, writes demo.config.json and scaffolds the demo workspace. Use before making demo videos with Demo Video Studio, when the user asks what Demo Video Studio needs, or when one of its commands fails because a tool is missing. For a whole video from scratch, start with make-demo.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Demo setup: requirements check, fetch, config, scaffold

**KIT = `${CLAUDE_SKILL_DIR}/kit`** - templates, scripts, fonts and doodles shared by all Demo Video Studio skills.
(If make-demo read this file instead of loading it as a skill, use the absolute KIT path it resolved.)
If `${CLAUDE_SKILL_DIR}/kit/requirements.json` is missing, the install is incomplete: tell the user to copy all seven
`skills/*` folders from the repo together, and stop.

Works on Windows, macOS and Linux. All kit scripts are plain Node (no shell scripts); use `node`, not `sh`.

## 1. Pick the workspace
Ask where the demo workspace should live. Default: a **sibling** of the tool, e.g. `../<tool>-demo-studio` (or
`~/demo-studio` for several tools). It holds scripts, footage, renders, the Remotion project and about 1.2 GB of
packages and models, so it must **not** be inside a tool repo being demoed - `scaffold.mjs` refuses a folder inside
a git repository unless `--allow-in-repo` is passed (only for a repo that exists just for demos).

## 2. Run the preflight and show the table
```
node "${CLAUDE_SKILL_DIR}/kit/scripts/preflight.mjs" <workspace>
```
It prints a Markdown table grouped as System tools / npm packages / Local voiceover / Design assets / Music /
AI-feature extras / Not needed, with ✅ present, ❌ missing (required), ➖ optional, ⏳ installed at setup.
**Every row has its GitHub or download link** - show the table to the user as-is (do not drop the links column).
Use `--json` if you need to reason over the results. It always exits 0.

Then summarise in two lines: what is missing and required, and what is optional.

## 3. Ask how to fetch what is missing
For each group with missing items, ask with AskUserQuestion (one question per group, max 4 per round):
- **"I'll fetch it"** - you do it (rules below)
- **"I'll fetch it myself"** - give the exact link(s) and the target folder, then wait and re-run the preflight
- **"Skip"** - only for optional items (music can also be added later)

Rules when you fetch:
- **Repos**: clone into a new empty folder `<workspace>/vendor/<name>` (never into a tool repo). Repos are references
  only; nothing in them is executed. Exception: the optional Remotion agent skills - after cloning to `vendor/`, copy only
  its `skills/*` folders into the user's Claude skills folder, and only if they agree.
- **Kokoro model files** (data, not programs), from the kokoro-onnx `model-files-v1.0` release:
  `https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx` and
  `.../voices-v1.0.bin` into `<workspace>/assets/kokoro/` (about 340 MB total; tell the user the size first).
- **Python packages** (after step 5 has created the workspace): create `<workspace>/.venv-tts` with the Python the preflight found and install `kokoro-onnx soundfile`
  there - Windows: `<python> -m venv .venv-tts` then `.venv-tts\Scripts\pip install kokoro-onnx soundfile`;
  macOS/Linux: `python3 -m venv .venv-tts` then `.venv-tts/bin/pip install kokoro-onnx soundfile`.
- **npm packages** (after step 5 has created `<workspace>/studio`): in `<workspace>/studio`, with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` set (the kit uses the installed
  Chrome/Edge; no browser download): PowerShell `$env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1; npm install`, bash/zsh
  `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install` (about 860 MB, a few minutes). After this, use the kit's
  `node tools/...` commands (`render`, `typecheck`, `studio`) - they run the local install with Node and never contact
  the npm registry, unlike `npx`. If `studio/node_modules` is missing they say so.
- **Programs** (ffmpeg, Node, Python, the optional `ant` CLI): prefer the OS package manager command from the
  table. **If the brief says "no new executables", do not download or install any program** - ask the user for
  the path of an existing one and put it in `demo.config.json` `paths`. For a downloaded program, verify its
  checksum against the publisher's checksum file before running it.
- Never run scripts that came inside a downloaded archive or cloned repo.
- The AI-feature extras (`anthropic`, `httpx`) go into a **separate** venv `<workspace>/.venv-ai`, never the demoed
  app's own venv: Windows `python -m venv .venv-ai; .venv-ai\Scripts\pip install anthropic httpx`, macOS/Linux
  `python3 -m venv .venv-ai && .venv-ai/bin/pip install anthropic httpx`. Run the AI helpers with that venv's python
  (`-I` hides packages installed in a user site folder, a venv's packages are kept). Only needed for real AI calls -
  the bridge's offline mode (`BRIDGE_FAKE=1`) imports nothing.

## 4. Write the config
Ask (if not already known from the brief):
- creator **name** and **links** for outros/thumbnails (optional; blank shows the tool's name on the outro - there is
  no default name)
- **design**: don't ask here - scaffold with `hand-drawn`; the user picks from previews in `demo-design` (phase 3)
- machine rules: `noNewExecutables`, `localOnly`

Paths left empty are auto-detected each run (PATH, common install folders, `.venv-tts`). Fill `paths.*` only for
tools that are not detected (e.g. an ffmpeg folder that is not on PATH - the binary, its `bin` folder or the folder
above `bin` all work). In JSON write Windows paths with forward slashes (`C:/tools/ffmpeg/bin`) or doubled backslashes.

## 5. Scaffold the workspace
```
node "${CLAUDE_SKILL_DIR}/kit/scripts/scaffold.mjs" <workspace> --design=hand-drawn --name="<name or empty>" --links="<a,b>" \
  [--no-new-executables] [--local-only]
```
- Creates `studio/` (Remotion project), `capture/`, `tools/`, `scripts/`, `sandbox/`, `assets/kokoro/`,
  `studio/public/{music,footage,vo}`, `out/{final,thumbnails/upload,_plan}`, `linkedin/`, `demo.config.json`, `.gitignore`.
- Never overwrites the user's scripts, video specs, footage or config. `--update` refreshes kit-owned files only
  (components, engine, tools, `style.ts`) - use it after updating the skills; it never re-adds files the user deleted,
  and keeps a `.bak-<date>` copy of any `tools/ai/*.py` you edited (tracked in `.demo-kit.json`).
- `--no-new-executables` / `--local-only` record the machine rules in `constraints`. With `noNewExecutables` the render
  tools refuse to let Remotion download a browser and stop with a clear message instead.
- Then run the installs from step 3 (npm, venv) and re-run the preflight: everything required should be ✅.

## 6. Self-test (recommended on a new machine)
```
node tools/lib/config.mjs                 # resolved ffmpeg / ffprobe / browser / python
node capture/sample.mjs                   # records the fictional TaskPilot sample app
node tools/clip_durations.mjs
node tools/render.mjs SampleStory-16x9    # -> out/draft-sample-story-16x9.mp4 (silent; about 2 min on a laptop)
node tools/typecheck.mjs                 # TypeScript check without npx
```
Optional voice test: `.venv-tts\Scripts\python -I tools/tts.py scripts/0-sample-story.json` (macOS/Linux:
`.venv-tts/bin/python ...`), then render again.
The sample (TaskPilot, a fictional app) is skipped by `review.mjs`, `render.mjs --all`, `thumbs.mjs` and `master.mjs`;
remove it for good with `node tools/remove_sample.mjs` once real videos exist.
If a step fails, see [reference.md](reference.md).

## Config reference (`<workspace>/demo.config.json`)
```json
{
  "creator": {"name": "", "links": []},
  "design": "hand-drawn",
  "voices": {"story": "af_heart", "features": "am_michael", "teaser": "am_michael"},
  "constraints": {"noNewExecutables": false, "localOnly": false},
  "paths": {"ffmpeg": "", "ffprobe": "", "chrome": "", "python": "", "ant": ""}
}
```
- `voices` is the fallback when a script has no `"voice"` (picked by file name: `-story`, `-features`, `-teaser`).
- Video is always 30 fps (compositions and timing math assume it).
- `DEMO_WORKSPACE` overrides the workspace location for the Node tools and `tts.py` (the studio always uses `../`).
