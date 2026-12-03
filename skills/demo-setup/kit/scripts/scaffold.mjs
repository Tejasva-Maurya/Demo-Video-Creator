// Creates (or updates) a Demo Video Studio workspace from the kit.
// Usage: node <kit>/scripts/scaffold.mjs <workspaceDir> [--design=hand-drawn|clean-minimal|dark-tech]
//        [--name="Creator Name"] [--links="linkedin.com/in/x,github.com/x"] [--no-new-executables] [--local-only] [--update]
// Never overwrites the user's scripts, footage, config or video specs; --update refreshes kit-owned files only.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const ws = path.resolve(args.find((a) => !a.startsWith('--')) || '');
const opt = (k) => {
  const a = args.find((x) => x.startsWith(`--${k}=`));
  return a ? a.slice(k.length + 3).replace(/^"|"$/g, '') : undefined;
};
const update = args.includes('--update');
if (!args.find((a) => !a.startsWith('--'))) {
  console.error('Usage: node scaffold.mjs <workspaceDir> [--design=...] [--name=...] [--links=a,b] [--update]');
  process.exit(1);
}

// Kit-owned paths (refreshed with --update) vs user-owned paths (created once, never overwritten).
const KIT_OWNED = ['studio/src/components', 'studio/src/doodle', 'studio/src/engine', 'studio/src/thumbs', 'studio/src/dev', 'studio/src/style.ts',
  'studio/src/theme.ts', 'studio/src/index.ts', 'studio/remotion.config.ts', 'studio/tsconfig.json', 'studio/package.json', 'studio/public/fonts',
  'studio/public/doodles', 'studio/public/footage/sample', 'capture/lib', 'capture/measure.mjs', 'capture/frames.mjs', 'capture/sample.mjs',
  'capture/sample-app', 'capture/clips.template.mjs', 'tools'];
const USER_OWNED = [['studio/src/Root.tsx', 'studio/src/Root.tsx'], ['studio/src/videos', 'studio/src/videos'], ['studio/src/data', 'studio/src/data'],
  ['scripts-template', 'scripts']];

const copy = (src, dst, overwrite) => {
  if (!fs.existsSync(src)) return 0;
  if (fs.statSync(src).isDirectory()) {
    fs.mkdirSync(dst, {recursive: true});
    return fs.readdirSync(src).reduce((n, f) => n + (f === 'node_modules' ? 0 : copy(path.join(src, f), path.join(dst, f), overwrite)), 0);
  }
  if (!overwrite && fs.existsSync(dst)) return 0;
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  fs.copyFileSync(src, dst);
  return 1;
};

let n = 0;
for (const rel of KIT_OWNED) n += copy(path.join(kit, rel), path.join(ws, rel), update || !fs.existsSync(path.join(ws, rel)));
// User-owned files are created on the first scaffold only: --update never re-adds files the user deleted
// (e.g. after tools/remove_sample.mjs).
const cfgFile = path.join(ws, 'demo.config.json');
const sampleRemoved = fs.existsSync(cfgFile) && JSON.parse(fs.readFileSync(cfgFile, 'utf8')).sampleRemoved;
if (!update) {
  for (const [from, to] of USER_OWNED) n += copy(path.join(kit, from), path.join(ws, to), false);
  if (sampleRemoved) for (const f of ['scripts/0-sample-story.json', 'studio/src/videos/sample.tsx']) fs.rmSync(path.join(ws, f), {force: true});
}
for (const d of ['assets/kokoro', 'studio/public/music', 'studio/public/footage', 'studio/public/vo', 'sandbox', 'out/final', 'out/thumbnails/upload',
  'out/_plan', 'linkedin']) fs.mkdirSync(path.join(ws, d), {recursive: true});

// demo.config.json: created once from the example; flags fill in creator/design.
const cfgPath = path.join(ws, 'demo.config.json');
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, 'utf8')) : JSON.parse(fs.readFileSync(path.join(kit, 'demo.config.example.json'), 'utf8'));
if (opt('design')) cfg.design = opt('design');
if (opt('name') !== undefined) cfg.creator.name = opt('name');
if (opt('links') !== undefined) cfg.creator.links = opt('links').split(',').map((s) => s.trim()).filter(Boolean);
cfg.constraints = {noNewExecutables: false, localOnly: false, ...(cfg.constraints || {})};
if (args.includes('--no-new-executables')) cfg.constraints.noNewExecutables = true;
if (args.includes('--local-only')) cfg.constraints.localOnly = true;
delete cfg.fps; // fixed at 30 fps; older configs may still carry the key
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');

// Keep the workspace's own git (if any) from picking up heavy/generated folders.
const gi = path.join(ws, '.gitignore');
if (!fs.existsSync(gi)) fs.writeFileSync(gi, ['node_modules/', '.venv-tts/', 'assets/kokoro/', 'sandbox/', 'vendor/', 'out/', 'studio/public/vo/', ''].join('\n'));

console.log(`Workspace ready: ${ws} (${n} files copied, design: ${cfg.design})`);
console.log('Next:');
console.log(process.platform === 'win32'
  ? '  1. cd studio; $env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1; npm install      (PowerShell)'
  : '  1. cd studio && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install');
console.log(process.platform === 'win32'
  ? '  2. python -m venv .venv-tts  &&  .venv-tts\\Scripts\\pip install kokoro-onnx soundfile'
  : '  2. python3 -m venv .venv-tts  &&  .venv-tts/bin/pip install kokoro-onnx soundfile');
console.log('  3. put kokoro-v1.0.onnx + voices-v1.0.bin in assets/kokoro/');
console.log('  4. node tools/lib/config.mjs              (shows the detected ffmpeg / browser / python)');
