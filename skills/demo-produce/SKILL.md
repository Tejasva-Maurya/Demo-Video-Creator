---
name: demo-produce
description: Assembles, voices and renders videos in a Demo Video Studio workspace (scripts/*.json + studio/) - one spec per narration script using the kit's scene components, local Kokoro voiceover, music matched by mood and ducked under the voice, batch stills for review, 16:9 and 1:1 renders, and loudness mastering to -14 LUFS. Use when building, re-timing, rendering or re-rendering Demo Video Studio videos (for general Remotion work use the Remotion skills). For a whole video from scratch, start with make-demo.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Demo produce: assemble -> silent drafts -> voice + music -> master

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit` (if this file was read by make-demo rather than loaded as a skill,
use the absolute KIT path make-demo resolved). If the kit is missing, ask the user to copy all seven skill folders together.
Worked examples: `${CLAUDE_SKILL_DIR}/examples/videos/*.tsx`
(story + feature specs for three tools and a teaser), `examples/thumbs-specs.ts`, `examples/data-codeassist.ts`.
Start from the workspace's `studio/src/videos/sample.tsx` - it is the minimal pattern. To reuse an example, copy it into
`studio/src/videos/` and fix its imports (`data-codeassist.ts` -> `studio/src/data/codeassist.ts`; thumbnails import
`ThumbSpec` from `'../thumbs/Thumbnail'`). Scene catalogue:
`${CLAUDE_SKILL_DIR}/../demo-design/reference.md`. Run everything from the workspace.

## 1. One spec per script
Create `studio/src/videos/<tool>.tsx`:
```tsx
import scriptStory from '../../../scripts/3-mytool-story.json';
const theme = makeTheme('MyTool', '#2f5d50', '#e0a526', '#173029', '#e6f0ec');
export const MyToolStory = makeVideo({
  videoId: '3-mytool-story',               // = script file name = public/vo/<videoId>/
  script: scriptStory as Script,
  minSeconds: {dashboard: 7},              // let footage play out (or put "minSeconds" on the scene in the script)
  music: {src: 'music/norm/<track>.mp3', startFrom: 0},
  renderScene: (scene) => { switch (scene.id) { case 'pain': return <WhiteboardScene .../>; /* one case per scene id */ } },
});
```
Register it in `studio/src/Root.tsx` (inside the `Videos` folder) twice - `<Id>-16x9` (1920x1080) and `<Id>-1x1`
(1080x1080) - using the commented template at the top of the file. The `-16x9`/`-1x1` suffixes matter, and file names
come from the id: `MyToolStory-16x9` -> `out/draft-my-tool-story-16x9.mp4` -> `out/final/my-tool-story-16x9.mp4`.
When the first real video is registered, run `node tools/remove_sample.mjs`.
Typecheck: `node tools/typecheck.mjs` (no `npx`, so nothing contacts the npm registry).

Timing is automatic: scenes last as long as their narration (+ lead/tail), at least `minSeconds` (spec, else script),
and never less than 1.6 s (2.5 s without narration, 3.5 s for the outro). Before the voiceover exists, lengths are
estimated from word count. Transitions overlap scenes by 12 frames. A scene id with no `renderScene` case shows a red
"No visual for scene" card, and a clip missing from `clipDurations.json` shows a red "Missing clip" card - both are
meant to be caught in stills. `TitleScene` takes title and tagline from the script's on-screen lines.

## 2. Silent drafts ★
1. `node tools/clip_durations.mjs` (after any new footage).
2. Stills first: `node tools/scene_frames.mjs scripts/<id>.json` prints each scene's frames, when each phrase is spoken,
   and a `--frames=...` list. Render them all from one bundle (seconds each):
   `node tools/render.mjs --stills <Id>-16x9 "out/_plan/<id>-{frame}.png" --frames=<list>` and the same for `<Id>-1x1`.
   Read them: text overflow, annotation positions, empty footage, red placeholder cards, wrong character, 1:1 crops.
3. Render: `node tools/render.mjs <Id>-16x9 <Id>-1x1` -> `out/draft-<kebab-id>-16x9.mp4`, e.g. `MyToolStory-16x9` ->
   `out/draft-my-tool-story-16x9.mp4` (retries Chrome start-up timeouts).
4. Contact sheet of the whole draft: `node capture/frames.mjs out/draft-<kebab-id>-16x9.mp4 --fps=0.5`.
Show the user the drafts - with SendUserFile in the Claude desktop app, elsewhere as file paths - and get approval of
pacing and visuals before voice. (Until the voiceover exists, renders log a 404 for `vo/<id>/timings.json`; that is
expected - timings are estimated.)
Silent drafts have no audio track - `master.mjs` skips them until voice/music are added.

## 3. Voiceover (local Kokoro)
```
<python> -I tools/tts.py scripts/<id>.json        # python = .venv-tts (see node tools/lib/config.mjs)
```
Writes `studio/public/vo/<id>/<scene>.wav` + `timings.json`; scene lengths and captions now follow the real narration.
Listen to one scene of each voice. Mispronounced names -> `scripts/pronunciations.json` and re-run. Changed one
script line -> re-run that script only.
**Re-time annotations now:** `node tools/scene_frames.mjs scripts/<id>.json` prints, per scene, when each phrase starts
(scene seconds = the `at` used by `zooms`/`annotations`). Move each annotation to its phrase, then re-render the stills.

## 4. Music
1. The user drops 1-4 royalty-free tracks into `studio/public/music/` (links in the setup table). No music is fine:
   leave `music` out of the spec.
2. `node tools/music.mjs analyze` - length, loudness, brightness (spectral centroid), busyness (flux), leading silence.
3. Match: calm/dark -> stories and creative tools; mid lo-fi -> technical tools; upbeat -> feature demos;
   brightest/busiest -> teaser. Several videos may share a track; vary `startFrom` so they don't open identically;
   skip leading silence.
4. `node tools/music.mjs normalize` -> `music/norm/<short>.mp3` at -20 LUFS (the mix levels assume this).
5. Set `music: {src: 'music/norm/<short>.mp3', startFrom: <s>}` in each spec.
Ducking is built in: about -16 dB under speech, -10 dB in gaps, two-pass smoothed (hold minimum, then average) so
it never pumps, 1 s fade-in, 1.8 s fade-out.

## 5. Final render + master ★
```
node tools/render.mjs --all                       # every video (not Thumb-* stills, not the sample); or list ids
node tools/master.mjs                             # every out/draft-*.mp4 with audio -> out/final/<kebab-id>.mp4 at -14 LUFS
```
No voiceover and no music (e.g. TTS unavailable)? `node tools/master.mjs --copy-silent` copies silent drafts to
`out/final/` unchanged (captions still carry the message) - say so to the user.
Final check per file (ffprobe): one video + one audio stream, expected duration, integrated loudness about -14 LUFS,
no long silent gaps except intended ones. Share 1-2 finals with the user for sign-off (file paths if SendUserFile is unavailable).

## Rules
- Labels must stay honest: if an AI feature was recorded with a different backend, show it on screen
  (`FootageScene` annotation `label`, or a sticky note line from the script).
- Never hard-code the creator's name: outros use `{creator}` from the script, links use `LINKS` from `theme.ts`.
- If footage is re-recorded, re-run `clip_durations.mjs` and re-check annotation positions before rendering.
- Close any video player holding an output file (EPERM) before re-rendering.

More detail and fixes: [reference.md](reference.md).
