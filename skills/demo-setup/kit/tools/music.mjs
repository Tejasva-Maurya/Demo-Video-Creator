// Music bed helper.
//   node tools/music.mjs analyze      -> table of every track in studio/public/music: length, loudness, brightness
//                                         (spectral centroid), busyness (spectral flux), leading silence
//   node tools/music.mjs normalize    -> studio/public/music/norm/<short-name>.mp3 at -20 LUFS (the mix levels assume this)
// Matching guide: calm/dark (low centroid + flux) -> stories and creative tools; mid lo-fi -> technical tools;
// upbeat loopable -> feature demos; brightest/busiest -> teasers. Start a track after any leading silence.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectFfmpeg, requireTool} from './lib/config.mjs';

const {ffmpeg, ffprobe} = detectFfmpeg(loadConfig());
requireTool('ffmpeg', ffmpeg);
const dir = path.join(WORKSPACE, 'studio', 'public', 'music');
const tracks = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f)) : [];
if (!tracks.length) {
  console.log(`No tracks in ${path.relative(WORKSPACE, dir)} - download royalty-free music there first (see demo-produce).`);
  process.exit(0);
}
const ff = (args) => spawnSync(ffmpeg, args, {encoding: 'utf8', maxBuffer: 256 * 1024 * 1024});
// Short, stable names for music/norm/: lower-case, stock-site id numbers dropped, max 40 chars; duplicates get -2, -3...
const cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/-[^-]*$/, '')); // whole words only
const baseName = (f) => cut(path.basename(f, path.extname(f)).toLowerCase().replace(/-?\d{5,}$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), 40) || 'track';
const SHORT = new Map();
for (const f of tracks) {
  let name = baseName(f);
  for (let i = 2; [...SHORT.values()].includes(name); i++) name = `${baseName(f)}-${i}`;
  SHORT.set(f, name);
}
const short = (f) => SHORT.get(f);

if (process.argv[2] === 'normalize') {
  fs.mkdirSync(path.join(dir, 'norm'), {recursive: true});
  for (const f of tracks) {
    const dst = path.join(dir, 'norm', `${short(f)}.mp3`);
    const r = ff(['-hide_banner', '-v', 'error', '-y', '-i', path.join(dir, f), '-af', 'loudnorm=I=-20:TP=-2:LRA=11', '-ar', '48000',
      '-c:a', 'libmp3lame', '-b:a', '192k', dst]);
    console.log(r.status === 0 ? `✓ music/norm/${short(f)}.mp3` : `✗ ${f}: ${r.stderr}`);
  }
} else {
  console.log('| Track | Length | Loudness | Brightness | Busyness | Leading silence |\n|---|---|---|---|---|---|');
  for (const f of tracks) {
    const p = path.join(dir, f);
    const len = Number(spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], {encoding: 'utf8'}).stdout);
    const lufs = (ff(['-hide_banner', '-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-']).stderr.match(/I:\s+(-?[\d.]+) LUFS\s*\n\s*Threshold/) || [])[1];
    // aspectralstats needs ffmpeg 5.1+; older builds (e.g. Ubuntu 22.04's 4.4) show '?' for brightness/busyness.
    const stats = ff(['-hide_banner', '-nostats', '-i', p, '-af', 'aspectralstats=measure=centroid+flux,ametadata=print:file=-', '-f', 'null', '-']).stdout || '';
    const avg = (key) => {
      const v = [...stats.matchAll(new RegExp(`${key}=([\\d.]+)`, 'g'))].map((m) => Number(m[1]));
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;
    };
    const sil = (ff(['-hide_banner', '-t', '8', '-i', p, '-af', 'silencedetect=n=-45dB:d=0.3', '-f', 'null', '-']).stderr.match(/silence_start: 0\b[\s\S]*?silence_end: ([\d.]+)/) || [])[1];
        const fmt = (v, d, unit = '') => (Number.isFinite(v) ? `${v.toFixed(d)}${unit}` : '? (ffmpeg 5.1+ needed)');
    console.log(`| ${f} -> norm/${short(f)}.mp3 | ${len.toFixed(0)} s | ${lufs ?? '?'} LUFS | ${fmt(avg('centroid'), 0, ' Hz')} | ${fmt(avg('flux'), 3)} | ${sil ? `${Number(sil).toFixed(2)} s` : 'none'} |`);
  }
}
