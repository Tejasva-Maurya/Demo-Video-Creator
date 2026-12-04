# Demo Video Studio

**Claude Code skills for making polished demo videos of your own software**: a use-case story, a feature demo and a
series teaser per tool, in a hand-drawn Excalidraw style (or Clean minimal / Dark tech), with burned-in captions,
local AI voiceover, music that ducks under the voice, 16:9 + 1:1 renders, thumbnails and LinkedIn captions.

You say *"make a demo video of my app"*; Claude checks your machine, shows what is missing (with links), lets you
pick a look, writes the scripts for your approval, records the app safely, and renders everything.

| Hand-drawn (default) | Clean minimal | Dark tech |
|---|---|---|
| ![](skills/demo-design/previews/hand-drawn-story.jpg) | ![](skills/demo-design/previews/clean-minimal-story.jpg) | ![](skills/demo-design/previews/dark-tech-story.jpg) |
| ![](skills/demo-design/previews/hand-drawn-feature.jpg) | ![](skills/demo-design/previews/clean-minimal-feature.jpg) | ![](skills/demo-design/previews/dark-tech-feature.jpg) |
| ![](skills/demo-design/previews/hand-drawn-thumbnail.jpg) | ![](skills/demo-design/previews/clean-minimal-thumbnail.jpg) | ![](skills/demo-design/previews/dark-tech-thumbnail.jpg) |

## Quick start (no plugin needed)
1. Copy the seven folders in [`skills/`](skills) into your Claude skills folder:
   - all projects: `~/.claude/skills/` - one project: `<project>/.claude/skills/`
2. Start Claude Code and type **`/make-demo`** (or just ask for a demo video).

Optional, as a plugin from GitHub (Claude Code 2.1.275+):
```
/plugin install demo-video-studio --marketplace <your-github-user>/demo-video-studio
```

Full instructions for every route (copy, zip, public or private GitHub, optional plugin): [docs/INSTALL.md](docs/INSTALL.md).

## The skills
| Skill | What it does |
|---|---|
| `make-demo` | Entry point. Runs the phases with an approval checkpoint at each step. |
| `demo-setup` | Requirements check with links, "I fetch / you fetch", `demo.config.json`, workspace scaffold. Holds the shared **kit**. |
| `demo-design` | The three design templates with previews; brand colours; doodle characters. |
| `demo-script` | Story / feature / teaser narration scripts with word budgets and honesty rules; REVIEW.md. |
| `demo-capture` | Sandboxed, scripted app recordings; AI-feature apps via a local Claude bridge; MCP/CLI output replay. |
| `demo-produce` | Remotion assembly, Kokoro voiceover, music + ducking, rendering, loudness mastering. |
| `demo-social` | Thumbnails (PNG + upload JPG) and paste-ready LinkedIn captions with a posting plan. |

The skills are sibling folders and find the shared kit at `../demo-setup/kit`, so they work wherever the seven
folders sit together. Nothing is installed into the skills folder; npm/pip packages go into your demo workspace.

## What you need
Node.js 18+, Python 3.10+, ffmpeg, Chrome or Edge - plus packages and model files the setup skill installs or links
for you (Remotion, Playwright, Kokoro; about 1.2 GB per workspace). Everything is open source or free to use, except
Remotion, which is free for individuals and companies of up to 3 people - larger companies need a
[Remotion company license](https://www.remotion.dev/license). See [docs/LICENSES.md](docs/LICENSES.md).
Works on Windows, macOS and Linux.

How it works, phase by phase: [docs/WORKFLOW.md](docs/WORKFLOW.md).

## Principles built in
- The tools you demo are never modified (sandbox copies, fictional data, `git status` checked before and after).
- No credentials are written to disk by Claude; no data is sent anywhere except Claude itself (voiceover is local).
- Claims on screen are backed by code or real output; the model used for AI features is disclosed.
- No personal details are baked into the skills; your name and links live only in your workspace's `demo.config.json`.

## License
MIT for the skills and kit code ([LICENSE](LICENSE)). Bundled fonts (SIL OFL 1.1) and doodle libraries (MIT) keep
their own licences. Remotion has its own license terms - see [docs/LICENSES.md](docs/LICENSES.md).
