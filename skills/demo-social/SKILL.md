---
name: demo-social
description: Creates the social pack for videos made with Demo Video Studio - thumbnails in the chosen design (16:9 and 1:1 PNG plus upload-ready JPGs under 2 MB named like the videos) and a LINKEDIN_CAPTIONS.md with paste-ready posts, first comments with links and a posting-order table. Use for thumbnails, LinkedIn captions or a posting plan for those demo videos - not for general LinkedIn posts. For a whole video from scratch, start with make-demo.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Demo social pack: thumbnails + LinkedIn captions

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit` (if this file was read by make-demo rather than loaded as a skill,
use the absolute KIT path make-demo resolved). If the kit is missing, ask the user to copy all seven skill folders together.
Examples: `examples/LINKEDIN_CAPTIONS.md` in this skill's folder (7 posts from a real project) and
`../demo-produce/examples/thumbs-specs.ts`.

**No workspace (e.g. Claude chat, captions only):** skip section 1; write the captions from the scripts or the user's
description, use `<video file>` / `<thumbnail>` placeholders in the posting table and `<link>` placeholders in first
comments.

## 1. Thumbnails
One `ThumbSpec` per video (put them next to the video specs, e.g. in `studio/src/videos/<tool>.tsx`):
```tsx
export const MYTOOL_STORY_THUMB: ThumbSpec = {
  theme,                                   // same makeTheme(...) as the video
  tool: 'MyTool',
  headline: ['Your job search,', 'finally organised'],   // 2 lines, <= ~18 chars each
  highlight: 'organised',                  // one word gets the marker highlight
  sub: 'Local · private · no spreadsheets',   // <= ~45 chars, or it wraps
  media: {kind: 'footage', footage: {clip: 'footage/mytool/dashboard.mp4', at: 4.5, zoom: {x: 960, y: 500, scale: 1.2}}},
  // or media: {kind: 'chat', turn: SOME_CHAT_TURN} for MCP tools, {kind: 'terminal', run: SOME_RUN} for CLIs
  // or media: {kind: 'trio', clips: [a, b, c]} for a series teaser (one frame per tool)
  character: {lib: 'simple-characters', item: 'Idea'},
  // badge: 'built with Claude ✦' - ONLY if the user confirmed it (no badge by default) · dark: true for dark brands
};
```
Register each twice in `studio/src/Root.tsx` inside the Thumbnails folder:
`<Still id="Thumb-MyToolStory-16x9" component={Thumbnail} width={1920} height={1080} defaultProps={...} />` and the
`-1x1` at 1080x1080. Use the **same base id as the video** (`MyToolStory`) so file names match.

Render all:
```
node tools/thumbs.mjs          # -> out/thumbnails/<video>-<ratio>.png + out/thumbnails/upload/<video>-<ratio>.jpg (< 2 MB)
```
Honesty applies to thumbnails too: if the frame shows AI output, label it like the video does (a `label` annotation,
e.g. "recorded with Claude" or "scripted demo reply"). Long `sub` lines shrink to fit, but stay under ~45 characters.
Pick the frame (`at`) from the video's strongest moment (use `capture/frames.mjs` on the clip). Check: headline
readable at phone size, nothing important under the "built with Claude" note, the name (from config) not clashing.
Share the 16:9 and 1:1 of one video for approval before rendering the rest (SendUserFile in the desktop app, file paths
elsewhere). The bundled sample's thumbnails are skipped unless `--include-sample`.

## 2. LinkedIn captions -> `linkedin/LINKEDIN_CAPTIONS.md`
Structure (follow the example file):
1. Intro: how to paste (each post is in a ```text block), which file to upload (1:1 for the feed, 16:9 elsewhere),
   how to set the custom thumbnail.
2. **Posting order table**: # · post · video file (`out/final/...`) · thumbnail (`out/thumbnails/upload/...`). Teaser first,
   then story before features for each tool, 2-3 days apart.
3. One section per video: the post in a ```text block + a **first comment** block with links.

Rules for each post:
- **Hook in the first ~200 characters** (that is all that shows before "...see more"): a question or a sharp claim.
- Short paragraphs, emoji bullets (one emoji per line, relevant, not decorative spam), plain text only (LinkedIn
  shows no Markdown - no `**bold**`, no `#` headings inside posts).
- 900-1,600 characters total; a clear call to action or question at the end.
- 4-5 hashtags on the last line (mix broad #AI with specific #MCP / #DeveloperTools).
- Same honesty rules as the scripts: no invented numbers, no stale counts, say which model was used if relevant.
- Links (repos, profile) go in the first comment, using the creator links from `demo.config.json`. If none are
  set, leave a `<link>` placeholder and tell the user. Never insert names or links that are not in the config.

## 3. Check before handing over
- Count characters per post (must be under LinkedIn's 3,000 limit; aim for the range above) and confirm each hook
  fits in ~200 characters.
- Every table row's files exist (`ls out/final out/thumbnails/upload`).
- JPGs are under 2 MB (`thumbs.mjs` reports sizes).
- Tell the user where everything is and suggest posting the teaser first.
