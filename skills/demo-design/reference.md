# Scene catalogue (studio/src/components/Scenes.tsx)

Every scene takes `scene` (the timed script scene) and `theme` (from `makeTheme`). On-screen text comes from the
script's `onscreen` lines, revealed in step with the narration phrases. All scenes adapt to 16:9 and 1:1.

| Scene | Use for | Key props | Reads `onscreen` as |
|---|---|---|---|
| `WhiteboardScene` | Pain / problem, "before" moments | `character: {lib, item, color?}`, `Sketch?` (custom Rough.js drawing) | handwritten lines; the last one in the accent colour |
| `TitleScene` | "Meet X" reveal | `logo?` (`title`/`tagline` only to override) | "Meet X" -> small "meet" + big X; the next line is the tagline |
| `FootageScene` | App recordings | `clip`, `trimBefore?`, `playbackRate?`, `zooms?`, `annotations?`, `url?` | sticky notes around the frame |
| `ChatScene` | Replaying a real MCP / AI-assistant exchange | `turn: ChatTurn` (`server`, `question`, `tool{name,args,result}`, `answer[{text,cite?}]`), `timing`, `footnote?` | sticky notes |
| `TerminalScene` | Real CLI output (command types in, output prints line by line; no AI branding) | `run: TerminalRun` (`command`, `output`, `title?`, `prompt?`, `highlight?` line numbers), `timing?`, `footnote?` | sticky notes |
| `BadgesScene` | Close: 3 stamped benefits | `character?` | one line split on `·`, or one badge per line (more than 3 wrap into a grid) |
| `StatsScene` | Real numbers from real output (e.g. index statistics) | `footnote?` (say where the numbers came from) | heading + `"880 files · 352 classes"` style counters |
| `HeadlineScene` | Hooks, kinetic statements | `character?`, `dark?` | big lines with a marker underline |
| `OutroScene` | Name + call to action + links | `links` (use `LINKS` from theme; up to 4 shown, wrapped) | `{creator}` line (tool name if blank) + CTA line |

`StatsScene` is for numbers that stay true (measured output). Do not use it for counts that will go stale
(number of plans, tests, commits...).

## Footage props
- **Coordinates are source pixels of the 1920x1080 recording** (the capture viewport is 1440x810 at 4/3 scale).
  Measure with `node capture/measure.mjs <url-or-file.html> "<selector>"`; re-measure after any layout change.
- **1:1 videos show a 4:3 window** of the recording (about 33% larger UI text). Exactly: the visible source area is
  `1920 / S` x `1440 / S` px with `S = max(zoom scale, 1.33)` - i.e. 1440x1080 px up to zoom 1.33 - centred on the
  current zoom keyframe's `x`/`y` and clamped to the recording's edges. So at zoom 1 you see source x 240-1680 when
  centred, and anything wider than 1440 px can never fit (measure.mjs warns). Give every footage scene a first keyframe
  such as `{at: 0, x: 900, y: 500, scale: 1}` pointing at what matters; zooms below ~1.33 then only move the focus in
  1:1. Check a 1:1 still of each footage scene.
- `zooms: [{at, x, y, scale}]` - seconds from scene start; the frame eases between keyframes. Keep scale <= 1.6.
- `annotations`: `circle` / `box` `{x,y,w,h}`, `arrow {from:[x,y], to:[x,y], bend?}`, `label {x,y,text,size?,rotate?}`;
  each has `at` and optional `until` (seconds). A label's `x,y` is the top-left of its text, which grows to the right
  and is cut off at the window edge - keep labels well inside the window, and check the 1:1 still (smaller window).
- `trimBefore` skips the first seconds of the clip (page settle time); clips shorter than the scene hold their last
  frame (lengths come from `studio/src/data/clipDurations.json`, written by `node tools/clip_durations.mjs`).

## Building blocks for custom sketches
- `doodle/Rough.tsx`: `RoughLayer` (SVG canvas), `RoughBox`, `RoughEllipse`, `RoughLine`, `RoughArrow` - all take
  `progress` (0..1) to draw on, `seed` for stable wobble, `color`, `strokeWidth`.
- `doodle/Excalidraw.tsx`: `ExcalidrawDrawing {lib, item, height, progress?, color?}` draws a library item stroke by stroke.
- `components/Basics.tsx`: `Paper` (background), `HandText` (write-on text), `PopIn`, `StickyNote`, `useLayout()`
  (`square`, `u` = unit scale, `width`, `height`).
- `components/Marks.tsx`: `Underline`, `Highlight`, `Circle` around inline text (rough or clean per preset).

## Built-in safety nets (look for them in stills)
- Scene lengths never drop below 1.6 s; scenes without narration get 2.5 s and the outro 3.5 s.
- A scene id with no `renderScene` case renders a red "No visual for scene" card.
- A footage clip that is not in `clipDurations.json` renders a red "Missing clip" card instead of crashing the render.
- The outro fits long names, wraps up to 4 links and lightens a low-contrast `accent2`.

## Lessons from real projects
- One idea per scene; 2-3 on-screen lines max; on-screen text is a summary, not a transcript (captions carry the words).
- Characters face the content. Pain scenes: character left, sketch right. Close scenes: a friendly character (Wave).
- Annotate exactly one thing at a time and let it sit ~1.5 s before the next.
- For CLI/MCP tools with no UI, a replayed chat with the real tool output (labelled "real output · <repo>") reads
  better than terminal footage.
- Thumbnail = the strongest frame of the video + 2-line headline with one highlighted word (+ a "built with Claude"
  note only when that is true).
