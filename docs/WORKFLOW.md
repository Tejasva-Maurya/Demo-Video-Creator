# How Demo Video Studio works

`/make-demo` runs ten phases. It stops for your approval at every ★, and you can jump into any phase directly with
its own skill (e.g. `/demo-script` to rewrite narration; with the plugin the names are prefixed:
`/demo-video-studio:make-demo`, `/demo-video-studio:demo-script`).

```
Brief -> Setup★ -> Discover -> Design★ -> Scripts★ -> Capture -> Silent drafts★ -> Voice+music★ -> Social pack -> Wrap-up
```

| Phase | You get | Skill |
|---|---|---|
| **0 Brief** | Questions about tools, audience, lineup, formats, your name/links (optional), machine rules | `make-demo` |
| **1 Setup ★** | A requirements table: every item with why it's needed, its GitHub/download link and the fix. For missing items: "I'll fetch it / you fetch it / skip". Then `demo.config.json` and a workspace | `demo-setup` |
| **2 Discover** | A feature inventory per tool with file references as evidence; a `git status` baseline of each tool repo | `make-demo` |
| **3 Design ★** | The three looks as preview images (hand-drawn preselected); each tool's colours; doodle characters | `demo-design` |
| **4 Scripts ★** | `scripts/*.json` (scene by scene: visual, on-screen text, narration) and `scripts/REVIEW.md` with word counts | `demo-script` |
| **5 Capture** (★ if AI features) | Clips recorded from sandboxed copies with fictional data, contact sheets, measured annotation boxes | `demo-capture` |
| **6 Silent drafts ★** | Stills of every scene, then silent 16:9 + 1:1 drafts for pacing review | `demo-produce` |
| **7 Voice + music ★** | Local Kokoro narration, music chosen per video and ducked under the voice, final renders mastered to -14 LUFS | `demo-produce` |
| **8 Social pack** | Thumbnails (PNG + upload JPG < 2 MB) and `linkedin/LINKEDIN_CAPTIONS.md` with posting order | `demo-social` |
| **9 Wrap-up** | `git status` of every tool repo compared with the baseline; servers stopped; leftovers listed | `make-demo` |

## The workspace
```
<workspace>/
├── demo.config.json        your name/links (optional), design, voices, machine rules, tool paths
├── scripts/                narration JSON + REVIEW.md + pronunciations.json
├── capture/                clip scripts (one per tool) + recorder/stage helpers, measure, frames
├── tools/                  tts.py, music, render, master, thumbs, clip durations, AI bridges
├── studio/                 the Remotion project (scenes, engine, video specs, thumbnails)
│   └── public/             footage/, vo/, music/, fonts/, doodles/
├── sandbox/                copies / data folders of the apps being recorded (fictional data)
├── assets/kokoro/          voice model files
├── out/                    drafts, final/, thumbnails/, _plan/ (stills, contact sheets)
└── linkedin/               LINKEDIN_CAPTIONS.md
```

## Video formats
- **Use-case story** 45-60 s - pain -> meet the tool -> 3-4 benefits on real footage -> close -> outro.
- **Feature demo** 60-90 s - hook -> title -> 3-5 features -> built with Claude (only if true) -> outro. Shorter is fine for a small tool.
- **Series teaser** ~20 s - one beat per tool, separate video.
Each renders at 1920x1080 (16:9) and 1080x1080 (1:1); in 1:1, app footage is shown through a 4:3 window so UI text stays
readable on phones.

## A first run
After `/demo-setup` has created the workspace and the installs are done (about 15-30 minutes the first time,
mostly downloading about 1.2 GB of packages and voice models):
```
node capture/sample.mjs                 # records the fictional TaskPilot sample app
node tools/clip_durations.mjs
node tools/render.mjs SampleStory-16x9  # -> out/draft-sample-story-16x9.mp4
```
That proves the toolchain before you point it at a real tool. When your first real video is registered, run
`node tools/remove_sample.mjs`.

## Safety model
- Tool folders are read, never written - `node tools/baseline.mjs` proves it, git-ignored files included. Apps run from copies or with their own data-folder setting; data is fictional.
- Only Claude is contacted over the network (and only if an app's AI feature is recorded). Voiceover, music
  analysis, rendering and mastering are local.
- No programs are downloaded if you say "no new executables"; the skills ask for paths of tools you already have.
- Credentials are never written by Claude; you store keys yourself, or use `ant auth login`.
