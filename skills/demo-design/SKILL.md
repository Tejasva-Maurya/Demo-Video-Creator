---
name: demo-design
description: Shows the Demo Video Studio design templates (Hand-drawn Excalidraw style as the default, Clean minimal, Dark tech) with preview images, lets the user choose, sets it in demo.config.json, extracts each tool's brand colours into a theme, and picks doodle characters. Use when choosing or changing the look of Demo Video Studio videos and thumbnails. For a whole video from scratch, start with make-demo.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Demo design: templates, palette, characters

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit` (if this file was read by make-demo rather than loaded as a skill,
use the absolute KIT path make-demo resolved). If the kit is missing, ask the user to copy all seven skill folders together.
Previews: `${CLAUDE_SKILL_DIR}/previews/`.

## 1. Show the three templates
Show the previews (story frame, feature frame and thumbnail of each) with SendUserFile in the Claude desktop app;
elsewhere give the file paths and Read the images yourself to describe them. Then ask with
AskUserQuestion. Put **Hand-drawn first and mark it (Recommended)** - it is the default.

| Preset (`design`) | Look | Previews |
|---|---|---|
| `hand-drawn` (default) | Paper texture, Excalifont handwriting, Excalidraw doodle characters drawn stroke by stroke, Rough.js sketchy frames and arrows, rough-notation highlights and circles, sticky notes, torn-paper sketch wipe | `hand-drawn-story.jpg`, `hand-drawn-feature.jpg`, `hand-drawn-thumbnail.jpg` |
| `clean-minimal` | White background, Inter, crisp rounded browser frame, clean solid annotations, tag-style notes, doodles as clean line art, fade transitions | `clean-minimal-*.jpg` |
| `dark-tech` | Near-black background, JetBrains Mono headings, frames glowing in the tool's accent colour, clean annotations, slide transitions, doodles as light line art | `dark-tech-*.jpg` |

All three run on the same scenes and scripts; only `STYLE` (in `studio/src/style.ts`) changes.

## 2. Apply the choice
Set `"design"` in `<workspace>/demo.config.json`. The style is read at bundle time, so the next render or
Studio reload picks it up. To compare presets before any real video exists, set `design` and render the sample once
per preset (after phase 6, use real video ids instead):
```
node tools/render.mjs --stills SampleStory-16x9 "out/_plan/look-<preset>-{frame}.png" --frames=<a,b,c>   # also -1x1
```
(`node tools/scene_frames.mjs scripts/0-sample-story.json` prints good frames.)

To tweak a preset (colours, fonts, roughness, transition), edit `PRESETS` in `studio/src/style.ts`. Fields:
`headingFont`, `bodyFont`, `headingScale`, `bg`, `grain`, `tintOpacity`, `ink`, `pencil`, `marker`, `roughness`
(`null` = hand-drawn defaults, `0` = crisp), `doodleInk`, `textReveal` (`write`|`fade`), `note` (`sticky`|`tag`),
`frame` (`rough`|`clean`|`glow`), `marks` (`rough`|`clean`), `transition` (`sketch`|`fade`|`slide`), `caption`.
Note: `studio/src/style.ts` is kit-owned - `scaffold.mjs --update` would overwrite it; keep a copy of custom presets.

## 3. Per-tool palette
For each tool, read its CSS/theme files (read-only) - e.g. Tailwind config, CSS custom properties (`--primary`),
MUI/Chakra theme, logo SVG fills - and pick:
- `accent` (main brand colour), `accent2` (secondary/highlight), `dark` (deep background tone), `tint` (very light wash)

Create the theme in the video spec: `const theme = makeTheme('ToolName', '#accent', '#accent2', '#dark', '#tint');`
(from `studio/src/theme.ts`). Keep contrast readable: accent text on the paper background must stay legible. The outro
lightens `accent2` automatically if it is too dark on `dark` (4.5:1), but pick a light-ish `accent2` for dark brands.

## 4. Doodle characters (hand-drawn preset)
Four Excalidraw libraries are bundled in `studio/public/doodles/` (MIT): `simple-characters` (49 items),
`stick-figures` (9), `stick-figures-collaboration` (6), `stick-people` (7). Browse them as contact sheets
(24 per page, with names):
```
node tools/render.mjs --still DoodleSheet out/_plan/doodles.png --props='{"lib":"simple-characters","page":0}'
node tools/doodles.mjs simple-characters      # all item names as text
```
Read the PNG and pick by item name, e.g. `{lib: 'simple-characters', item: 'Frustrated'}`. Good defaults:
pain = Frustrated / Confused / Not Sure; working = Person Laptop; reveal = Idea / Wizard / Superhero; outro = Wave.
More libraries: https://github.com/excalidraw/excalidraw-libraries (MIT; copy `.excalidrawlib` files into
`studio/public/doodles/` and keep their licence note).

For the scene catalogue (which scene to use for what, with props) see [reference.md](reference.md).
