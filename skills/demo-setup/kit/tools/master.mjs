// Loudness-normalise rendered videos for social platforms (about -14 LUFS, true peak -1.5 dBTP).
// Two-pass ffmpeg loudnorm on audio only; the video stream is copied untouched.
// Usage (from the workspace): node tools/master.mjs out/draft-*.mp4   ->   out/final/<name>.mp4
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectFfmpeg, requireTool} from './lib/config.mjs';

const {ffmpeg} = detectFfmpeg(loadConfig());
requireTool('ffmpeg', ffmpeg);
let files = process.argv.slice(2);
if (!files.length) files = fs.readdirSync(path.join(WORKSPACE, 'out')).filter((f) => /^draft-.*\.mp4$/.test(f)).map((f) => path.join('out', f));
const outDir = path.join(WORKSPACE, 'out', 'final');
fs.mkdirSync(outDir, {recursive: true});

const ff = (args) => spawnSync(ffmpeg, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
const integrated = (file) => (ff(['-hide_banner', '-nostats', '-i', file, '-af', 'loudnorm=print_format=summary', '-f', 'null', '-']).stderr.match(/Input Integrated:\s*(-?[\d.]+)/) || [])[1];

for (const src of files) {
  const name = path.basename(src, '.mp4').replace(/^draft-/, '');
  const dst = path.join(outDir, `${name}.mp4`);
  const m = ff(['-hide_banner', '-nostats', '-i', src, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']).stderr;
  const j = JSON.parse(m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1));
  const filter = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}` +
    `:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  const r = ff(['-hide_banner', '-v', 'error', '-y', '-i', src, '-c:v', 'copy', '-af', filter, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', dst]);
  console.log(r.status === 0 ? `${name}: ${j.input_i} LUFS -> ${integrated(dst)} LUFS` : `✗ ${name}: ${r.stderr}`);
}
