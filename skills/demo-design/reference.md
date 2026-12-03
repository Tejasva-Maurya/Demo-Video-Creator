# Scene catalogue (studio/src/components/Scenes.tsx)

Every scene takes `scene` (the timed script scene) and `theme` (from `makeTheme`). On-screen text comes from the
script's `onscreen` lines, revealed in step with the narration phrases. All scenes adapt to 16:9 and 1:1.

| Scene | Use for | Key props | Reads `onscreen` as |
|---|---|---|---|
| `WhiteboardScene` | Pain / problem, "before" moments | `character: {lib, item, color?}`, `Sketch?` (custom Rough.js drawing) | handwritten lines; the last one in the accent colour |
| `TitleScene` | "Meet X" reveal | `title`, `tagline?`, `logo?` | first line starting "Meet" shows as a small lead-in |
| `FootageScene` | App recordings | `clip`, `trimBefore?`, `playbackRate?`, `zooms?`, `annotations?`, `url?` | sticky notes around the frame |
| `ChatScene` | Replaying a real MCP/CLI exchange | `turn: ChatTurn` (`server`, `question`, `tool{name,args,result}`, `answer[{text,cite?}]`), `timing`, `footnote?` | sticky notes |
| `BadgesScene` | Close: 3 stamped benefits | `character?` | one line split on `·`, or one badge per line |
| `StatsScene` | Real numbers from real output (e.g. index statistics) | `footnote?` (say where the numbers came from) | heading + `"880 files · 352 classes"` style counters |
| `HeadlineScene` | Hooks, kinetic statements | `character?`, `dark?` | big lines with a marker underline |
| `OutroScene` | Name + call to action + links | `links` (use `LINKS` from theme) | `{creator}` line + CTA line |

`StatsScene` is for numbers that stay true (measured output). Do not use it for counts that will go stale
(number of plans, tests, commits...).

## Footage props
- **Coordinates are source pixels of the 1920x1080 recording** (the capture viewport is 1440x810 at 4/3 scale).
  Measure with `node capture/measure.mjs <url-or-file.html> "<selector>"`; re-measure after any layout change.
- **1:1 videos show a 4:3 window** of the recording (about 33% larger UI text), centred on the current zoom focus.
  Give every footage scene a first keyframe such as `{at: 0, x: 900, y: 500, scale: 1}` pointing at what matters;
  in 1:1, zooms below ~1.33 change only the focus, larger ones zoom further. Check a 1:1 still of each footage scene.
- `zooms: [{at, x, y, scale}]` - seconds from scene start; the frame eases between keyframes. Keep scale <= 1.6.
- `annotations`: `circle` / `box` `{x,y,w,h}`, `arrow {from:[x,y], to:[x,y], bend?}`, `label {x,y,text,size?,rotate?}`;
  each has `at` and optional `until` (seconds).
- `trimBefore` skips the first seconds of the clip (page settle time); clips shorter than the scene hold their last
  frame (lengths come from `studio/src/data/clipDurations.json`, written by `node tools/clip_durations.mjs`).

## Building blocks for custom sketches
- `doodle/Rough.tsx`: `RoughLayer` (SVG canvas), `RoughBox`, `RoughEllipse`, `RoughLine`, `RoughArrow` - all take
  `progress` (0..1) to draw on, `seed` for stable wobble, `color`, `strokeWidth`.
- `doodle/Excalidraw.tsx`: `ExcalidrawDrawing {lib, item, height, progress?, color?}` draws a library item stroke by stroke.
- `components/Basics.tsx`: `Paper` (background), `HandText` (write-on text), `PopIn`, `StickyNote`, `useLayout()`
  (`square`, `u` = unit scale, `width`, `height`).
- `components/Marks.tsx`: `Underline`, `Highlight`, `Circle` around inline text (rough or clean per preset).

## Lessons from real projects
- One idea per scene; 2-3 on-screen lines max; on-screen text is a summary, not a transcript (captions carry the words).
- Characters face the content. Pain scenes: character left, sketch right. Close scenes: a friendly character (Wave).
- Annotate exactly one thing at a time and let it sit ~1.5 s before the next.
- For CLI/MCP tools with no UI, a replayed chat with the real tool output (labelled "real output · <repo>") reads
  better than terminal footage.
- Thumbnail = the strongest frame of the video + 2-line headline with one highlighted word + "built with Claude" note.
