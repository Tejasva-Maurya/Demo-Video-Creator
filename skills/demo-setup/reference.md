# demo-setup reference: troubleshooting and the hard-won fixes

## Tool detection
`tools/lib/config.mjs` resolves each tool in this order: `demo.config.json` `paths.*` -> PATH -> common install
folders (WinGet links, Scoop, Chocolatey, `C:\ffmpeg\bin`; Homebrew; `/usr/bin`, `/snap/bin`). A configured
`paths.ffmpeg` also locates `ffprobe` in the same folder. The `ant` CLI: `ANT` env var -> `paths.ant` -> PATH.
- **Windows:** Chrome in `Program Files`/`LocalAppData`, then Edge (`msedge.exe`, always present on Windows 10/11).
  The `WindowsApps\python.exe` Store stub is skipped (it opens the Store instead of running Python).
- **macOS:** `/Applications/Google Chrome.app`, `/Applications/Microsoft Edge.app`, Homebrew ffmpeg in
  `/opt/homebrew/bin` or `/usr/local/bin`.
- **Linux:** `google-chrome`, `chromium`, `chromium-browser`, `microsoft-edge` on PATH.
- Python: `paths.python` -> `<workspace>/.venv-tts` (it has kokoro-onnx) -> every `python3`/`python` on PATH except the
  Windows Store stub -> Windows `py -3` launcher -> `%LOCALAPPDATA%\Programs\Python\Python3*` and `Program Files\Python3*`.

Print what was found: `node tools/lib/config.mjs`.

## Rendering (Remotion)
- `remotion.config.ts` points Remotion at the installed browser (`Config.setBrowserExecutable` +
  `setChromeMode('chrome-for-testing')`), so no headless-shell download happens. If no browser is found, Remotion
  would download one; with `constraints.noNewExecutables` the kit's render tools stop instead - set `paths.chrome`.
- Chrome occasionally times out at startup (~25 s) under load. `tools/render.mjs` retries 3 times; if it keeps
  failing, close other Chrome-heavy apps and lower `--concurrency`.
- `EPERM` on render/master: the output file is open in a video player. Close it and re-run.
- `tools/render.mjs` / `thumbs.mjs` run the workspace's own Remotion CLI with Node directly (no shell, so paths with
  spaces and `--props` JSON work on Windows) and pass the detected browser with `--browser-executable`. Running
  Remotion yourself is safe for the browser too: `remotion.config.ts` detects the installed browser on its own,
  and with `noNewExecutables` it stops rather than let Remotion download one. Prefer `node tools/studio.mjs` and
  `node tools/typecheck.mjs` over `npx ...`: npx runs npm, whose update check contacts the registry.
- Remotion's license: free for individuals and companies of up to 3 people; larger companies need a company
  license (https://www.remotion.dev/license). make-demo mentions it once in phase 1 (setup) - one sentence, no more.
- Music analysis (`music.mjs analyze`) needs ffmpeg 5.1+ for brightness/busyness (`aspectralstats`); older builds show `?`.

## Capture (Playwright)
- Playwright's `recordVideo` needs a downloaded ffmpeg build. The kit records with the Chrome DevTools screencast
  (`Page.startScreencast`) and encodes with **your** ffmpeg instead.
- A still page sends no screencast frames. The recorder holds the last frame until stop, so clips keep real time.
- `npm install` with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` avoids downloading browsers.
- Headless Chrome's screencast delivers frames at the CSS viewport size (1440x810) regardless of device scale; the
  recorder upscales them with lanczos to a true 1920x1080 file. Keep zooms <= 1.6 so text stays crisp.
- npm may warn about `allow-scripts` for esbuild's postinstall. The kit works without approving it; approve only
  if the user is comfortable (`npm approve-scripts esbuild`).

## Voiceover (Kokoro)
- kokoro-onnx 0.4.x sends `speed` as int32 to models that expect float; `tools/tts.py` casts it (`_match_input_types`).
- Python started with `-I` ignores `PYTHONIOENCODING`; `tts.py` reconfigures stdout/stderr to UTF-8 itself (Windows consoles).
- If `import kokoro_onnx` fails, the venv was created with a different Python than the one detected; set
  `paths.python` to `<workspace>/.venv-tts/Scripts/python.exe` (Windows) or `.venv-tts/bin/python`.

## Shell gotchas (Git Bash on Windows)
- Backslashes get mangled in heredocs and quoted Windows paths; write Python/Node helper files instead of inline
  scripts, and build backslashes with `chr(92)` when needed.
- Workspace paths with spaces or non-ASCII characters (OneDrive, `C:\Users\Jane Doe`) are supported: the kit converts
  file URLs with `fileURLToPath` and never routes arguments through a shell. Keep that pattern in new clip scripts.
- Guard destructive clean-ups: `rm -rf "${dir:?}"/...`.

## Credentials (only for apps with AI features)
- Claude **subscription** OAuth tokens are refused by the API (HTTP 429/401). Use a Console API key or the
  `ant auth login` Console session.
- A workspace spend limit shows up as HTTP 400 ("usage limits"); raise it in the Console or use another workspace.
- Never write a key or token to disk for the user, and never ask them to paste it into the chat. They run one of these
  in **their own** terminal (input stays hidden):
  - PowerShell: `$s = Read-Host 'Console API key' -AsSecureString; [Net.NetworkCredential]::new('', $s).Password | Set-Content -NoNewline "$HOME\.demo-anthropic-api-key"`
  - bash/zsh: `printf 'Console API key: '; read -rs k; echo; printf %s "$k" > ~/.demo-anthropic-api-key; chmod 600 ~/.demo-anthropic-api-key; unset k`
  or set `ANTHROPIC_API_KEY` in their shell profile.
