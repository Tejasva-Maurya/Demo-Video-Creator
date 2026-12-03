---
name: demo-produce
description: Assembles, voices and renders demo videos with Remotion - one spec per narration script using the kit's hand-drawn scene components, local Kokoro voiceover phrase by phrase, music matched by mood and ducked under the voice, silent-draft review with stills, 16:9 and 1:1 renders, and two-pass loudness mastering to -14 LUFS. Use when building, re-timing, rendering or re-rendering demo videos from approved scripts and captured footage.
license: MIT
allowed-tools: Bash Read Write Edit Glob Grep AskUserQuestion SendUserFile
metadata:
  suite: demo-video-studio
  version: 1.1.0
---

# Demo produce: assemble -> silent drafts -> voice + music -> master

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit`. Worked examples: `${CLAUDE_SKILL_DIR}/examples/videos/*.tsx`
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
  minSeconds: {dashboard: 7},              // let footage scenes play out
  music: {src: 'music/norm/<track>.mp3', startFrom: 0},
  renderScene: (scene) => { switch (scene.id) { case 'pain': return <WhiteboardScene .../>; /* one case per scene id */ } },
});
```
Register it in `studio/src/Root.tsx` (inside the `Videos` folder) twice - `<Id>-16x9` (1920x1080) and `<Id>-1x1`
(1080x1080) - using the commented template at the top of the file. The `-16x9`/`-1x1` suffixes matter, and file names
come from the id: `MyToolStory-16x9` -> `out/draft-my-tool-story-16x9.mp4` -> `out/final/my-tool-story-16x9.mp4`.
When the first real video is registered, run `node tools/remove_sample.mjs`.
Typecheck: `cd studio && npx tsc --noEmit`.

Timing is automatic: scenes last as long as their narration (+ lead/tail), at least `minSeconds[id]`; before the
voiceover exists, lengths are estimated from word count. Transitions overlap scenes by 12 frames.

## 2. Silent drafts ★
1. `node tools/clip_durations.mjs` (after any new footage).
2. Stills first: `node tools/scene_frames.mjs scripts/<id>.json '{"dashboard":7}'` prints a frame per scene, then
   `node tools/render.mjs --still <Id>-16x9 out/_plan/<id>-<scene>.png --frame=<n>` for each. Read them: text
   overflow, annotation positions, empty footage, wrong character. Check the 1:1 version of the busiest scenes too.
3. Render: `node tools/render.mjs <Id>-16x9 <Id>-1x1` -> `out/draft-<kebab-id>-16x9.mp4`, e.g. `MyToolStory-16x9` ->
   `out/draft-my-tool-story-16x9.mp4` (retries Chrome start-up timeouts).
4. Contact sheet of the whole draft: `node capture/frames.mjs out/draft-<kebab-id>-16x9.mp4 --fps=0.5`.
Show the user the drafts (with SendUserFile in the Claude desktop app; elsewhere (terminal CLI, IDE) give the file paths so they can open them, and Read the images yourself to describe them) and get approval of pacing and visuals before voice.
Silent drafts have no audio track - `master.mjs` skips them until voice/music are added.

## 3. Voiceover (local Kokoro)
```
<python> -I tools/tts.py scripts/<id>.json        # python = .venv-tts (see node tools/lib/config.mjs)
```
Writes `studio/public/vo/<id>/<scene>.wav` + `timings.json`; scene lengths and captions now follow the real narration.
Listen to one scene of each voice. Mispronounced names -> `scripts/pronunciations.json` and re-run. Changed one
script line -> re-run that script only.

## 4. Music
1. The user drops 1-4 royalty-free tracks into `studio/public/music/` (links in the setup table).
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
Final check per file (ffprobe): one video + one audio stream, expected duration, integrated loudness about -14 LUFS,
no long silent gaps except intended ones. Share 1-2 finals with the user for sign-off (file paths if SendUserFile is unavailable).

## Rules
- Labels must stay honest: if an AI feature was recorded with a different backend, show it on screen
  (`FootageScene` annotation `label`, or a sticky note line from the script).
- Never hard-code the creator's name: outros use `{creator}` from the script, links use `LINKS` from `theme.ts`.
- If footage is re-recorded, re-run `clip_durations.mjs` and re-check annotation positions before rendering.
- Close any video player holding an output file (EPERM) before re-rendering.

More detail and fixes: [reference.md](reference.md).
