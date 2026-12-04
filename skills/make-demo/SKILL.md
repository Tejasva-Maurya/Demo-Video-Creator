---
name: make-demo
description: Make polished demo videos of software tools (use-case story, feature demo, series teaser) with a hand-drawn Excalidraw look, captions, local AI voiceover, ducked music, thumbnails and LinkedIn captions. Use when the user asks for a demo video, product video, promo or LinkedIn video of their app, CLI or MCP server, or says "make a demo of my tool". The entry point of Demo Video Studio - it runs the demo-setup, demo-design, demo-script, demo-capture, demo-produce and demo-social skills with approval checkpoints.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Make a demo video (orchestrator)

You run a phased pipeline that turns one or more software tools into short, honest, good-looking demo videos.
The detailed how-to for each phase lives in sibling skills.

## Step 0 - find the kit and the sibling skills (always first)

This skill is one of seven sibling folders (`make-demo`, `demo-setup`, `demo-design`, `demo-script`, `demo-capture`,
`demo-produce`, `demo-social`). Run:
```
node -e "const p=require('path'),f=require('fs');const k=p.resolve(process.argv[1],'..','demo-setup','kit');console.log(f.existsSync(p.join(k,'requirements.json'))?'KIT='+k:'MISSING')" "${CLAUDE_SKILL_DIR}"
```
- It prints `KIT=<absolute path>`: **remember that path as KIT** for the whole session.
- It prints `MISSING`: stop and tell the user:
  > The Demo Video Studio skills must be installed together. Copy **all seven** folders from the repo's `skills/`
  > directory into the same skills folder (`~/.claude/skills/` or `<project>/.claude/skills/`), then try again.
  > (If you installed the plugin, run `/demo-video-studio:make-demo` instead.)

**Loading a phase skill:** invoke it with the Skill tool (`demo-setup`, or `demo-video-studio:demo-setup` when the
plugin is used) so its paths are filled in. If you read a sibling's SKILL.md as a file instead, its
`${CLAUDE_SKILL_DIR}` is NOT substituted: replace `${CLAUDE_SKILL_DIR}/kit` and `${CLAUDE_SKILL_DIR}/../demo-setup/kit`
with the KIT path above, and `${CLAUDE_SKILL_DIR}` with that sibling's folder (next to KIT's parent).

## Ground rules (apply in every phase - repeat them to sub-agents)

1. **Never modify the tools being demoed.** Read their repos; run them from a copy or with a separate data folder.
   Baseline each tool folder at the start with `node tools/baseline.mjs <tool-folder>` (HEAD, `status --ignored` and a
   hash of every file, git-ignored ones included) and check it at the end with `--compare`. Ignored folders - venvs,
   data, caches - are exactly where accidental changes land, and `git status` cannot see changes inside them.
2. **Fictional data only** - seed demo data through the app's own API/services; no real people, clients or secrets.
   Placeholder URLs use `example.com`.
3. **Never write credentials to disk** for the user. If an API key is needed, the user stores it themselves, in their own
   terminal (commands in demo-capture/reference.md).
4. **Honest claims.** Every on-screen claim must be backed by the code or by real output you captured. If a feature
   was recorded with a different model/backend than it normally uses, say so on screen
   (e.g. "recorded with Claude · runs offline with Ollama"). Say "built with Claude" (thumbnail badge, outro beat) only
   if the user confirms the tool was built with Claude.
5. **No counts that go stale** (number of plans, tests, skills...) and no "coming this week" lines unless asked.
6. **Respect machine rules** from the brief: with "no new executables", do not download or run new programs; with
   "local only", send nothing to any service except Claude itself. Use the kit's `node tools/...` commands (they never
   call the npm registry), not `npx`.
7. **Verify before rendering everything:** stills and contact sheets first, then full videos; re-render only what changed.
8. **No personal details in shared files.** The creator's name and links come only from `demo.config.json`.
9. **Ask before spending money.** Before the first real AI call through the bridge/adapter, say which account is
   billed and get a yes.

## Phases (stop for approval at each ★)

Keep a task list with one item per phase. All commands run from the workspace unless stated.

| # | Phase | What you do | Skill |
|---|---|---|---|
| 0 | Brief | See "The brief" below. | - |
| 1 | Setup ★ | Requirements table **with links**, "I fetch / you fetch / skip", config, scaffold. Mention: Remotion is free for individuals and companies of up to 3 people, larger companies need its company license. | `demo-setup` |
| 2 | Discover | **Baseline each tool folder first** (rule 1). Then read README, routes, CLI/MCP surface and features (read-only) and write `out/_plan/features-<tool>.md` with file references as evidence. | - |
| 3 | Design ★ | 3 design previews (hand-drawn preselected); each tool's colours; doodle characters. | `demo-design` |
| 4 | Scripts ★ | `scripts/<n>-<tool>-<kind>.json`, `node tools/review.mjs`, fix what it flags, get approval of REVIEW.md. | `demo-script` |
| 5 | Capture (★ if AI features) | Sandbox, fictional data, record clips, measure. Stop for a yes before the first real AI call. | `demo-capture` |
| 6 | Silent drafts ★ | One spec per script, batch stills of every scene (16:9 and 1:1), silent drafts. | `demo-produce` |
| 7 | Voice + music ★ | Kokoro voiceover, re-time annotations, music, final render, master to -14 LUFS. | `demo-produce` |
| 8 | Social pack | Thumbnails (1:1 + 16:9, upload JPGs) and `linkedin/LINKEDIN_CAPTIONS.md`. | `demo-social` |
| 9 | Wrap-up | `node tools/baseline.mjs <tool-folder> --compare` for every tool; stop servers you started; delete saved login states; list leftovers (sandbox copies, keys to revoke). | - |

### The brief (phase 0)
1. In plain text, ask for: the tool(s) - local repo path, or URL if there is no repo; anything special (login needed,
   desktop app, CLI/MCP only); the creator name and links for outros (optional - blank shows the tool name instead).
2. Then one AskUserQuestion round (max 4 questions, 2-4 options each), e.g.:
   - **Lineup** (multiSelect): use-case story · feature demo · series teaser (offer the teaser only for 2+ tools)
   - **Formats**: 16:9 + 1:1 (Recommended) · 1:1 only · 16:9 only
   - **Built with Claude?** Yes (say so in the videos) · No / partly (don't claim it)
   - **Machine rules** (multiSelect): no new executables · local only (nothing sent anywhere except Claude) · none
3. Audience: ask in the same plain-text message, or infer from the tool and confirm.

### Default lineup
- Per tool: **use-case story** (45-60 s) and **feature demo** (60-90 s; shorter is fine for a small tool - never pad).
- 2+ tools: one **series teaser** (~20 s) as a separate video.
- Formats: **16:9** (1920x1080) and **1:1** (1080x1080).

### Not a local web app? (details in demo-capture/reference.md)
- **URL only / remote / SaaS:** skip the repo baseline; discover from public docs and the UI; record only a demo or
  staging account the user confirms; read-only clicks unless the user confirms the data is a sandbox.
- **Needs a login:** the user signs in themselves in the recording browser; the session is saved under `sandbox/` and
  deleted at wrap-up; never type or show passwords.
- **Desktop app:** Playwright cannot record it - ask the user for screen recordings (e.g. OBS) and use them as footage.
- **CLI / MCP server:** replay real output in a chat panel (demo-capture §6).

### Checkpoint etiquette
- At each ★ show the artefact (table, preview images, REVIEW.md, stills). Send files with SendUserFile when that tool
  exists (Claude desktop app); otherwise list the file paths for the user to open. Then ask one clear question.
- Approval of one phase is not approval of the next.
- If the user changes something already produced, redo only the affected pieces and say what you re-rendered.
- If a step fails (render, TTS, music), say what failed and offer the fallback: render without music, captions-only
  silent final (`node tools/master.mjs --copy-silent`), or fix and retry.

## Final deliverables (tell the user where they are)
- `out/final/<video>-16x9.mp4`, `out/final/<video>-1x1.mp4` (mastered)
- `out/thumbnails/upload/<video>-<ratio>.jpg` (under 2 MB) and PNG originals in `out/thumbnails/`
- `linkedin/LINKEDIN_CAPTIONS.md` (posts, first comments, posting order)
- `scripts/REVIEW.md` (the approved narration)

## Quick paths
- "Just try it" / first run: after setup, `node capture/sample.mjs`, `node tools/clip_durations.mjs`,
  `node tools/render.mjs SampleStory-16x9`. Remove the sample with `node tools/remove_sample.mjs` once a real video exists.
- Script or captions only (no recording): use `demo-script` / `demo-social` directly.
- Change the look later: `demo-design` (edit `design` in `demo.config.json`, re-render).
- Time and disk: first setup downloads about 340 MB of voice models and about 860 MB of npm packages; a 60 s video
  renders in roughly 5-8 minutes per format on a laptop (a still takes seconds with `--stills`).
