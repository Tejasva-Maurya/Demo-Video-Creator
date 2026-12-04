// Finds key moments in a clip: a timestamped contact sheet + scene-change times.
// Usage: node capture/frames.mjs <clip.mp4> [--fps=1] [--cols=5] [--out=out/_plan/<name>.png] [--scene=0.08]
// Read the PNG to see what is on screen each second; use the scene-change list to set trimBefore/annotation times.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {loadConfig, detectFfmpeg, requireTool} from '../tools/lib/config.mjs';

const args = process.argv.slice(2);
const clip = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
if (!clip) {
  console.error('Usage: node capture/frames.mjs <clip.mp4> [--fps=1] [--cols=5] [--out=...] [--scene=0.08]');
  process.exit(1);
}
const {ffmpeg, ffprobe} = detectFfmpeg(loadConfig());
requireTool('ffmpeg', ffmpeg);
requireTool('ffprobe', ffprobe);

const dur = Number(spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip], {encoding: 'utf8'}).stdout);
const fps = Number(opt('fps', 1));
const cols = Number(opt('cols', 5));
const rows = Math.ceil((dur * fps) / cols);
const out = opt('out', path.join('out', '_plan', path.basename(clip, path.extname(clip)) + '_sheet.png'));
fs.mkdirSync(path.dirname(out), {recursive: true});

// drawtext needs a font file on some builds; fall back to an untimestamped sheet if it fails.
const LINUX_FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/TTF/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', '/usr/share/fonts/liberation-sans/LiberationSans-Regular.ttf'];
const font = process.platform === 'win32' ? 'C\\:/Windows/Fonts/arial.ttf' : process.platform === 'darwin' ? '/System/Library/Fonts/Helvetica.ttc'
  : LINUX_FONTS.find((f) => fs.existsSync(f)) || '';
// The timestamp sits in a strip added BELOW each tile, so it never hides what is on screen (e.g. sticky notes).
const stamp = font
  ? `,pad=iw:ih+30:0:0:white,drawtext=fontfile='${font}':text='%{pts\\:hms}':x=6:y=h-25:fontsize=20:fontcolor=black`
  : '';
let r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-i', clip, '-vf', `fps=${fps},scale=384:-1${stamp},tile=${cols}x${rows}`, '-frames:v', '1', out], {encoding: 'utf8'});
if (r.status !== 0) r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-i', clip, '-vf', `fps=${fps},scale=384:-1,tile=${cols}x${rows}`, '-frames:v', '1', out], {encoding: 'utf8'});
console.log(r.status === 0 ? `sheet: ${out} (${dur.toFixed(1)}s, ${fps} frame(s)/s, ${cols} per row)` : `sheet failed: ${r.stderr}`);

const sc = spawnSync(ffmpeg, ['-hide_banner', '-i', clip, '-vf', `select='gt(scene,${opt('scene', 0.08)})',showinfo`, '-f', 'null', '-'], {encoding: 'utf8'});
const times = [...(sc.stderr || '').matchAll(/pts_time:([0-9.]+)/g)].map((m) => Number(m[1]).toFixed(2));
console.log(`scene changes (s): ${times.join(', ') || 'none'}`);
