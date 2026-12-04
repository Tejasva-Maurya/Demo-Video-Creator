// Loudness-normalise rendered videos for social platforms (about -14 LUFS, true peak -1.5 dBTP).
// Two-pass ffmpeg loudnorm on audio only; the video stream is copied untouched.
// Usage (from the workspace): node tools/master.mjs [out/draft-*.mp4 ...]   ->   out/final/<name>.mp4
// With no arguments: every out/draft-*.mp4 except the bundled sample. Files without an audio track are skipped
// (render them again after the voiceover/music step) - or, with --copy-silent, copied to out/final/ unchanged
// (for videos that deliberately have no voiceover or music).
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectFfmpeg, requireTool} from './lib/config.mjs';

const {ffmpeg, ffprobe} = detectFfmpeg(loadConfig());
requireTool('ffmpeg', ffmpeg);
requireTool('ffprobe', ffprobe);
const copySilent = process.argv.includes('--copy-silent');
let files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!files.length) {
  const out = path.join(WORKSPACE, 'out');
  files = fs.existsSync(out)
    ? fs.readdirSync(out).filter((f) => /^draft-.*\.mp4$/.test(f) && !/^draft-sample-story-/.test(f)).map((f) => path.join(out, f))
    : [];
}
if (!files.length) {
  console.log('Nothing to master: no out/draft-*.mp4 files (render first with node tools/render.mjs).');
  process.exit(0);
}
const outDir = path.join(WORKSPACE, 'out', 'final');
fs.mkdirSync(outDir, {recursive: true});

const ff = (args) => spawnSync(ffmpeg, args, {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
const hasAudio = (file) => {
  const r = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', file], {encoding: 'utf8'});
  if (r.status !== 0 || !/video/.test(r.stdout || '')) {
    throw new Error(`unreadable video (truncated or corrupt render? re-render it): ${(r.stderr || '').trim().split('\n')[0] || 'no video stream'}`);
  }
  return /audio/.test(r.stdout);
};
const integrated = (file) => (ff(['-hide_banner', '-nostats', '-i', file, '-af', 'loudnorm=print_format=summary', '-f', 'null', '-']).stderr.match(/Input Integrated:\s*(-?[\d.]+)/) || [])[1];

let bad = 0;
for (const src of files) {
  const name = path.basename(src, '.mp4').replace(/^draft-/, '');
  try {
    if (!fs.existsSync(src)) throw new Error('file not found');
    if (!hasAudio(src)) {
      if (copySilent) {
        fs.copyFileSync(src, path.join(outDir, `${name}.mp4`));
        console.log(`✓ ${name}: no audio - copied unchanged (--copy-silent) -> ${path.relative(WORKSPACE, path.join(outDir, name + '.mp4'))}`);
      } else {
        console.log(`… ${name}: no audio track (silent draft) - skipped. Add voiceover/music and render again, or use --copy-silent.`);
      }
      continue;
    }
    const dst = path.join(outDir, `${name}.mp4`);
    const m = ff(['-hide_banner', '-nostats', '-i', src, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']).stderr || '';
    const json = m.slice(m.lastIndexOf('{'), m.lastIndexOf('}') + 1);
    if (!json) throw new Error('could not measure loudness');
    const j = JSON.parse(json);
    if (!Number.isFinite(Number(j.input_i))) throw new Error('audio is silent (loudness -inf) - check the voiceover/music');
    const filter = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}` +
      `:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
    const r = ff(['-hide_banner', '-v', 'error', '-y', '-i', src, '-c:v', 'copy', '-af', filter, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-movflags', '+faststart', dst]);
    if (r.status !== 0) throw new Error(/EPERM|EBUSY|Permission denied/i.test(r.stderr) ? 'output is open in a player - close it and re-run' : r.stderr.trim());
    console.log(`✓ ${name}: ${j.input_i} LUFS -> ${integrated(dst)} LUFS -> ${path.relative(WORKSPACE, dst)}`);
  } catch (e) {
    console.log(`✗ ${name}: ${e.message}`);
    bad++;
  }
}
process.exit(bad ? 1 : 0);
