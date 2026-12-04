// Prints, per scene: its frame range in the video, one check frame (default 70% through) and when each phrase is
// spoken (scene-relative seconds = what FootageScene `zooms`/`annotations` `at` values use).
// Uses real voiceover timings when studio/public/vo/<id>/timings.json exists, else the same estimate as engine/timing.ts.
// Scene minimums come from the script ("minSeconds" on a scene); a JSON argument overrides them like spec.minSeconds.
// Usage: node tools/scene_frames.mjs scripts/<id>.json ['{"sceneId": minSeconds}'] [ratio=0.7]
//        (prints a ready-made --frames=... list for: node tools/render.mjs --stills <Id> out/_plan/<id>-{frame}.png)
import fs from 'node:fs';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const args = process.argv.slice(2);
const scriptPath = args[0];
if (!scriptPath) {
  console.error("Usage: node tools/scene_frames.mjs scripts/<id>.json ['{\"meet\":3}'] [0.7]");
  process.exit(1);
}
const minJson = args.find((a, i) => i > 0 && a.trim().startsWith('{')) || '{}';
const ratio = Number(args.find((a, i) => i > 0 && /^0?\.\d+$|^1$/.test(a)) || 0.7);
// Keep in sync with studio/src/engine/timing.ts and ScriptVideo.tsx.
const FPS = 30;
const TRANSITION = 12;
const VO_LEAD_S = 0.35;
const TAIL_S = 0.55;
const WPS = 2.55;
const GAP_S = 0.18;
const MIN_SILENT_S = 2.5;
const MIN_OUTRO_S = 3.5;
const MIN_ANY_S = 1.6;

const id = path.basename(scriptPath, '.json');
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const min = JSON.parse(minJson);
const tPath = path.join(WORKSPACE, 'studio', 'public', 'vo', id, 'timings.json');
const timings = fs.existsSync(tPath) ? JSON.parse(fs.readFileSync(tPath, 'utf8')) : null;
console.log(`${id}: ${timings ? 'real voiceover timings' : 'ESTIMATED timings (run tts.py for real ones)'}`);
let f = 0;
const frames = [];
for (const sc of script.scenes) {
  const real = timings?.scenes.find((s) => s.id === sc.id);
  let phrases;
  let vo;
  if (real) {
    phrases = real.phrases;
    vo = real.duration;
  } else {
    let t = 0;
    phrases = sc.phrases.map((text) => {
      const dur = Math.max(text.split(/\s+/).length / WPS, 0.9);
      const p = {text, start: t, end: t + dur};
      t += dur + GAP_S;
      return p;
    });
    vo = t;
  }
  const floor = sc.id === 'outro' ? MIN_OUTRO_S : sc.phrases.length === 0 ? MIN_SILENT_S : MIN_ANY_S;
  const d = Math.round(Math.max(VO_LEAD_S + vo + TAIL_S, min[sc.id] ?? sc.minSeconds ?? 0, floor) * FPS);
  const check = f + Math.round(d * ratio);
  frames.push(check);
  // Footage/annotation timing errors show up at phrase boundaries, so also check the moment each phrase ends.
  for (const p of phrases.slice(0, -1)) {
    const at = f + Math.round((VO_LEAD_S + p.end) * FPS);
    if (at > f && at < f + d - 1 && !frames.includes(at)) frames.push(at);
  }
  console.log(`  ${sc.id.padEnd(12)} frames ${f}-${f + d - 1} (${(d / FPS).toFixed(1)} s)  check ${check}`);
  for (const p of phrases) {
    const at = VO_LEAD_S + p.start;
    console.log(`      at ${at.toFixed(2)} s  "${p.text.length > 60 ? p.text.slice(0, 57) + '...' : p.text}"`);
  }
  f += d - TRANSITION;
}
console.log(`--frames=${[...new Set(frames)].sort((a, b) => a - b).join(',')}`);
