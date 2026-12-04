// Renders every Thumb-* still (all from ONE bundle) and makes upload-ready JPGs named like the final videos.
//   Thumb-MyToolStory-16x9  ->  out/thumbnails/my-tool-story-16x9.png  +  out/thumbnails/upload/my-tool-story-16x9.jpg
// JPGs stay under 2 MB (LinkedIn's custom-thumbnail limit) by stepping the quality down if needed.
// Usage (from the workspace): node tools/thumbs.mjs [--include-sample]   |   node tools/thumbs.mjs Thumb-MyToolStory-16x9 [...]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectFfmpeg, requireTool} from './lib/config.mjs';
import {isSample, kebab, listCompositions} from './lib/remotion.mjs';
import {renderStillJobs} from './lib/stills.mjs';

const FFMPEG = requireTool('ffmpeg', detectFfmpeg(loadConfig()).ffmpeg);
const MAX = 2 * 1024 * 1024;
const args = process.argv.slice(2);

let ids = args.filter((a) => !a.startsWith('--'));
if (!ids.length) ids = listCompositions().filter((id) => id.startsWith('Thumb-') && (args.includes('--include-sample') || !isSample(id)));
if (!ids.length) {
  console.error('No Thumb-* stills registered in studio/src/Root.tsx (the sample is skipped unless --include-sample).');
  process.exit(1);
}
const outDir = path.join(WORKSPACE, 'out', 'thumbnails');
fs.mkdirSync(path.join(outDir, 'upload'), {recursive: true});

const jobs = ids.map((id) => ({id, frame: 0, output: path.join(outDir, `${kebab(id.replace(/^Thumb-/, ''))}.png`)}));
let bad = 0;
let result;
try {
  result = await renderStillJobs(jobs, {quiet: true});
} catch (e) {
  console.error(`✗ thumbnails: ${String(e.message || e).split('\n')[0]}`);
  process.exit(1);
}
for (const {id, output: png} of jobs) {
  const name = path.basename(png, '.png');
  const fail = result.failed.find((f) => f.job.id === id);
  if (fail || !fs.existsSync(png)) {
    console.log(`✗ ${id}: ${fail?.error || 'not rendered'}`);
    bad++;
    continue;
  }
  const jpg = path.join(outDir, 'upload', `${name}.jpg`);
  for (const q of [2, 3, 5, 8]) {
    spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', png, '-q:v', String(q), jpg]);
    if (fs.existsSync(jpg) && fs.statSync(jpg).size < MAX) break;
  }
  const size = fs.existsSync(jpg) ? fs.statSync(jpg).size : 0;
  if (!size || size >= MAX) bad++;
  console.log(`${size && size < MAX ? '✓' : '✗ (missing or over 2 MB)'} ${id} -> out/thumbnails/upload/${name}.jpg (${Math.round(size / 1024)} KB)`);
}
process.exit(bad ? 1 : 0);
