// Renders every Thumb-* still and makes upload-ready JPGs named like the final videos.
//   Thumb-SampleStory-16x9  ->  out/thumbnails/sample-story-16x9.png  +  out/thumbnails/upload/sample-story-16x9.jpg
// JPGs stay under 2 MB (LinkedIn's custom-thumbnail limit) by stepping the quality down if needed.
// Usage (from the workspace): node tools/thumbs.mjs            (all)   |   node tools/thumbs.mjs Thumb-SampleStory-16x9 [...]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectFfmpeg, requireTool} from './lib/config.mjs';

const FFMPEG = requireTool('ffmpeg', detectFfmpeg(loadConfig()).ffmpeg);
const STUDIO = path.join(WORKSPACE, 'studio');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const remotion = (args) => spawnSync(npx, ['remotion', ...args], {cwd: STUDIO, encoding: 'utf8', shell: process.platform === 'win32'});
const kebab = (id) => id.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const MAX = 2 * 1024 * 1024;

let ids = process.argv.slice(2);
if (!ids.length) ids = [...(remotion(['compositions']).stdout || '').matchAll(/^(Thumb-\S+)\s/gm)].map((m) => m[1]);
if (!ids.length) {
  console.error('No Thumb-* compositions found in studio/src/Root.tsx');
  process.exit(1);
}
const outDir = path.join(WORKSPACE, 'out', 'thumbnails');
fs.mkdirSync(path.join(outDir, 'upload'), {recursive: true});

let bad = 0;
for (const id of ids) {
  const name = kebab(id.replace(/^Thumb-/, ''));
  const png = path.join(outDir, `${name}.png`);
  let ok = false;
  for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
    const r = remotion(['still', id, png]);
    ok = r.status === 0 && fs.existsSync(png);
  }
  if (!ok) {
    console.log(`✗ ${id}: render failed (run: cd studio && npx remotion still ${id} out.png to see the error)`);
    bad++;
    continue;
  }
  const jpg = path.join(outDir, 'upload', `${name}.jpg`);
  for (const q of [2, 3, 5, 8]) {
    spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', png, '-q:v', String(q), jpg]);
    if (fs.existsSync(jpg) && fs.statSync(jpg).size < MAX) break;
  }
  const kb = Math.round(fs.statSync(jpg).size / 1024);
  console.log(`${kb * 1024 < MAX ? '✓' : '✗ (over 2 MB)'} ${id} -> out/thumbnails/upload/${name}.jpg (${kb} KB)`);
}
process.exit(bad ? 1 : 0);
