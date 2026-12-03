---
name: make-demo
description: Make polished demo videos of software tools (use-case story, feature demo, series teaser) with a hand-drawn Excalidraw look, captions, local AI voiceover, ducked music, thumbnails and LinkedIn captions. Use when the user asks for a demo video, product video, explainer, promo or LinkedIn video of an app, CLI or MCP server, or says "make a demo of <tool>". Orchestrates the demo-setup, demo-design, demo-script, demo-capture, demo-produce and demo-social skills with approval checkpoints.
license: MIT
metadata:
  suite: demo-video-studio
  version: 1.1.0
---

# Make a demo video (orchestrator)

You run a phased pipeline that turns one or more software tools into short, honest, good-looking demo videos.
The detailed how-to for each phase lives in sibling skills; read each one's SKILL.md when you reach its phase.

## Step 0 - find the kit (always first)

This skill is one of seven sibling folders (`make-demo`, `demo-setup`, `demo-design`, `demo-script`,
`demo-capture`, `demo-produce`, `demo-social`). All shared files live in **KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit`**.

Check it exists (`ls "${CLAUDE_SKILL_DIR}/../demo-setup/kit/requirements.json"`). If it does not, stop and tell the user:

> The Demo Video Studio skills must be installed together. Copy **all seven** folders from the repo's `skills/`
> directory into the same skills folder (`~/.claude/skills/` or `<project>/.claude/skills/`), then try again.

Also check which sibling skills are present; name any missing ones the same way.

## Ground rules (apply in every phase - repeat them to sub-agents)

1. **Never modify the tools being demoed.** Read their repos; run them from a copy or with a separate data folder.
   Record `git status --porcelain` for each tool repo at the start and compare at the end.
2. **Fictional data only** - seed demo data through the app's own API/services; no real people, clients or secrets.
3. **Never write credentials to disk** for the user. If an API key is needed, the user stores it themselves.
4. **Honest claims.** Every on-screen claim must be backed by the code or by real output you captured. If a feature
   was recorded with a different model/backend than it normally uses, say so on screen
   (e.g. "recorded with Claude · runs offline with Ollama").
5. **No counts that go stale** (number of plans, tests, skills...) and no "coming this week" lines unless asked.
6. **Respect machine rules** from the brief: if the user says no new executables, do not download or run programs;
   if they say local only, send nothing to any service except Claude itself.
7. **Verify before rendering everything:** render stills/contact sheets first, then full videos; re-render only what changed.
8. **No personal details in shared files.** The creator's name and links come only from `demo.config.json`.

## Phases (stop for approval at each ★)

Keep a task list with one item per phase. Work inside a **workspace folder** (ask; default `./demo-studio`).
All commands below run from the workspace unless stated.

| # | Phase | What you do | Read |
|---|---|---|---|
| 0 | Brief | Ask (one AskUserQuestion round): tools to demo (paths/URLs), audience, lineup, formats, creator name + links for outros (optional - blank hides the line), machine rules (no new executables? local only?). | - |
| 1 | Setup ★ | Requirements check, show the table **with links**, offer "I fetch / you fetch / skip", write config, scaffold the workspace. | `demo-setup` |
| 2 | Discover | Read each tool's README, routes, CLI/MCP surface and features (read-only). Record git baselines. Write a feature inventory to `out/_plan/features-<tool>.md` with file references as evidence. | - |
| 3 | Design ★ | Show the 3 design previews, hand-drawn preselected; extract each tool's colours; pick doodle characters. | `demo-design` |
| 4 | Scripts ★ | Write `scripts/<n>-<tool>-<kind>.json`, build `scripts/REVIEW.md`, get approval. | `demo-script` |
| 5 | Capture | Sandbox each app, seed fictional data, record clips, measure annotation boxes. | `demo-capture` |
| 6 | Silent drafts ★ | Write one video spec per script, check stills/contact sheets, render silent drafts. | `demo-produce` |
| 7 | Voice + music ★ | Kokoro voiceover, pick/normalise music, render, master to -14 LUFS. | `demo-produce` |
| 8 | Social pack | Thumbnails (1:1 + 16:9, upload JPGs) and `linkedin/LINKEDIN_CAPTIONS.md`. | `demo-social` |
| 9 | Wrap-up | Compare every tool repo's `git status` with the baseline; stop servers you started; list leftovers (sandbox copies, tokens to revoke, temp files). | - |

### Default lineup (offer it in the brief)
- Per tool: a **use-case story** (45-60 s: pain -> meet the tool -> 3-4 benefits -> close) and a **feature demo**
  (75-90 s: hook -> title -> 4-5 features -> "built with Claude" -> outro).
- Across tools: one **series teaser** (~20 s) as a separate video.
- Formats: **16:9** (1920x1080) and **1:1** (1080x1080) of every video.

### Checkpoint etiquette
- At each ★ show the artefact (table, preview images, REVIEW.md, stills) - send files with SendUserFile when that tool exists
  (Claude desktop app); otherwise list the file paths for the user to open - then ask one clear question.
- Approval of one phase is not approval of the next.
- If the user changes something already produced, redo only the affected pieces and say what you re-rendered.

## Final deliverables (tell the user where they are)
- `out/final/<video>-16x9.mp4`, `out/final/<video>-1x1.mp4` (mastered)
- `out/thumbnails/upload/<video>-<ratio>.jpg` (under 2 MB) and PNG originals in `out/thumbnails/`
- `linkedin/LINKEDIN_CAPTIONS.md` (posts, first comments, posting order)
- `scripts/REVIEW.md` (the approved narration)

## Quick paths
- "Just try it" / first run: after setup, run the sample (`node capture/sample.mjs`, then
  `node tools/render.mjs SampleStory-16x9`) to prove the toolchain works before touching real tools.
  Once the first real video is registered, remove the sample with `node tools/remove_sample.mjs`.
- Script or captions only (no recording): use `demo-script` / `demo-social` directly.
- Change the look later: `demo-design` (edit `design` in `demo.config.json`, re-render).
