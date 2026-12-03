// Writes studio/src/data/clipDurations.json (every footage clip's length). Footage scenes use it to hold the
// last frame when a scene outlasts its clip, instead of going blank. Re-run after recording new clips.
// Usage (from the workspace): node tools/clip_durations.mjs
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectFfmpeg, requireTool} from './lib/config.mjs';

const {ffprobe} = detectFfmpeg(loadConfig());
requireTool('ffprobe', ffprobe);
const pub = path.join(WORKSPACE, 'studio', 'public');
const root = path.join(pub, 'footage');
const out = {};
const walk = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(mp4|webm|mov)$/i.test(f)) {
      const d = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], {encoding: 'utf8'}).stdout;
      out[path.relative(pub, p).split(path.sep).join('/')] = Number(Number(d).toFixed(3));
    }
  }
};
walk(root);
const dest = path.join(WORKSPACE, 'studio', 'src', 'data', 'clipDurations.json');
fs.mkdirSync(path.dirname(dest), {recursive: true});
fs.writeFileSync(dest, JSON.stringify(out, null, 2) + '\n');
console.log(`${Object.keys(out).length} clips -> ${path.relative(WORKSPACE, dest)}`);
