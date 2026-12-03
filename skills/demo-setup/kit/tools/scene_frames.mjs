// Prints one frame number inside each scene (default 70% through), for rendering check stills.
// Uses real voiceover timings when studio/public/vo/<id>/timings.json exists, else the same estimate as engine/timing.ts.
// Usage: node tools/scene_frames.mjs scripts/<id>.json '{"sceneId": minSeconds, ...}' [ratio=0.7]
import fs from 'node:fs';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const [scriptPath, minJson = '{}', ratio = '0.7'] = process.argv.slice(2);
if (!scriptPath) {
  console.error("Usage: node tools/scene_frames.mjs scripts/<id>.json '{\"meet\":3}' [0.7]");
  process.exit(1);
}
const FPS = 30;
const TRANSITION = 12;
const id = path.basename(scriptPath, '.json');
const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const min = JSON.parse(minJson);
const tPath = path.join(WORKSPACE, 'studio', 'public', 'vo', id, 'timings.json');
const timings = fs.existsSync(tPath) ? JSON.parse(fs.readFileSync(tPath, 'utf8')) : null;
let f = 0;
const out = [];
for (const sc of script.scenes) {
  const real = timings?.scenes.find((s) => s.id === sc.id);
  const vo = real ? real.duration : sc.phrases.reduce((a, p) => a + Math.max(p.split(/\s+/).length / 2.55, 0.9) + 0.18, 0);
  const d = Math.round(Math.max(0.35 + vo + 0.55, min[sc.id] || 0) * FPS);
  out.push(`${sc.id}:${f + Math.round(d * Number(ratio))}`);
  f += d - TRANSITION;
}
console.log(out.join(' '));
