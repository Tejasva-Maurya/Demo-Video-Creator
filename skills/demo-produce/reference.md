# demo-produce reference

## Engine (studio/src/engine)
- `timing.ts` turns a script into `TimedScene`s: per scene `durationInFrames`, phrase start/end (from
  `public/vo/<id>/timings.json` when present, else ~150 wpm estimate), the audio file, and `onscreen` lines with
  `{creator}` replaced by "Built by <name>" (dropped when the name is blank). `VO_LEAD_S` = 0.35 s before narration.
- `ScriptVideo.tsx` `makeVideo(spec)` returns `{Component, calculateMetadata}`. It lays scenes in a `TransitionSeries`
  (12-frame transitions per the preset: sketch wipe / fade / slide), adds captions and per-scene VO, and the ducked music bed.
- Transition overlap: total = sum(scene frames) - 12 x (scenes - 1). `scene_frames.mjs` uses the same math.

## Captions
Captions show the current phrase with words lighting up as they are spoken (timed within the phrase). Keep phrases
<= ~14 words so a caption fits on two lines in 1:1.

## Voices (Kokoro v1.0)
Good English voices: `af_heart` (warm, stories), `am_michael` (clear, feature demos), `af_bella`, `af_nicole`,
`am_adam`, `bf_emma`, `bm_george`. `speed` 0.9-1.1 in the script; 1.0 sounds most natural.
- Fix: kokoro-onnx 0.4.x passes `speed` as int32 to models expecting float -> `tts.py` casts inputs to the model's dtypes.
- Acronyms/names: `SAY` defaults in `tts.py` plus `scripts/pronunciations.json` overrides; captions keep the original text.

## Music analysis -> choice (example from a real project)
| Track character | Centroid | Flux | Used for |
|---|---|---|---|
| calm, warm piano/lo-fi | low | low | use-case stories, creative tool |
| steady lo-fi beat | mid | mid | technical tool (MCP server) |
| upbeat corporate | mid-high | high | feature demos |
| brightest, busiest | high | high | 20 s teaser |

`music.mjs normalize` names each file after the original, lower-cased, without the stock site's id number (a duplicate
gets `-2`); the table from `analyze` shows each track's `norm/` name.

Normalise all to -20 LUFS first; the gains `MUSIC_UNDER_VOICE` 0.16 and `MUSIC_IN_GAPS` 0.3 in `ScriptVideo.tsx`
assume it. If music still feels loud on phone speakers, lower `MUSIC_UNDER_VOICE` to 0.12.

## Rendering
- `tools/render.mjs`: runs `studio/node_modules/@remotion/cli` with Node (no shell, no registry downloads):
  `render <id> out/draft-<kebab-id>.mp4 --concurrency=4`, 3 attempts. `--all` renders every `*-16x9`/`*-1x1` video
  except `Thumb-*` stills and the sample (`--include-sample` to keep it). `--still <id> <out.png> [--frame=n] [--props=json]`
  also retries.
- Remotion uses the installed Chrome via `remotion.config.ts`; JPEG frames; H.264 output.
- Studio for live preview: `node tools/studio.mjs` (local web UI; no npx).
- `--stills <Id> <out-{frame}.png> --frames=a,b,c` bundles once and renders every frame with one browser (about 10 s
  each instead of about 60 s per `--still`).

## Mastering
Two-pass `loudnorm` (I=-14, TP=-1.5, LRA=11, linear) on audio only, AAC 192k 48 kHz, video stream copied, faststart.
Files without an audio track are skipped with a note; one failing file does not stop the others. Linear mode may land
a few tenths off -14 when the true-peak limit applies - that is fine.
-14 LUFS suits LinkedIn, YouTube and Instagram. The output name drops the `draft-` prefix.

## Re-render discipline
- Script text changed -> re-run `tts.py` for that script -> re-render its two compositions -> re-master.
- Footage changed -> `clip_durations.mjs` -> re-check stills of that scene -> re-render.
- Design preset changed -> everything (and thumbnails).
- 1:1 footage looks off-centre -> adjust that scene's first zoom keyframe `x/y` (the 1:1 window follows it).
- Say exactly what was re-rendered when reporting back.
