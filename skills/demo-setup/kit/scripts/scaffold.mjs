// Creates (or updates) a Demo Video Studio workspace from the kit.
// Usage: node <kit>/scripts/scaffold.mjs <workspaceDir> [--design=hand-drawn|clean-minimal|dark-tech]
//        [--name="Creator Name"] [--links="linkedin.com/in/x,github.com/x"] [--no-new-executables] [--local-only] [--update]
//        [--allow-in-repo]   (by default it refuses a folder inside a git repository - e.g. the tool you are demoing)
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
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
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
    return fs.readdirSync(src).reduce((n, f) => n + (['node_modules', '__pycache__', '.DS_Store'].includes(f) || f.endsWith('.pyc')
      ? 0 : copy(path.join(src, f), path.join(dst, f), overwrite)), 0);
  }
  if (!overwrite && fs.existsSync(dst)) return 0;
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  fs.copyFileSync(src, dst);
  return 1;
};

// Refuse a workspace inside a git repository (most often: the tool being demoed) unless --allow-in-repo.
const insideRepo = (() => {
  let dir = ws;
  while (!fs.existsSync(dir)) dir = path.dirname(dir);
  try {
    return execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch {
    return '';
  }
})();
if (insideRepo && !args.includes('--allow-in-repo') && !fs.existsSync(path.join(ws, 'demo.config.json'))) {
  console.error(`✗ ${ws} is inside the git repository ${insideRepo}.\n` +
    '  Demo workspaces hold large generated files and must not live inside a tool you are demoing.\n' +
    `  Use a sibling folder instead, e.g. ${path.join(path.dirname(insideRepo), path.basename(insideRepo) + '-demo-studio')}\n` +
    '  (or pass --allow-in-repo if this repository is only for your demos).');
  process.exit(1);
}

// --update overwrites kit files. The AI helpers (tools/ai/*.py) are often extended locally, so before overwriting,
// any helper that differs from what the kit installed last time (hashes in .demo-kit.json) is kept as a .bak copy.
const manifestPath = path.join(ws, '.demo-kit.json');
const sha = (file) => createHash('sha1').update(fs.readFileSync(file)).digest('hex');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null;
if (update) {
  const aiDir = path.join(ws, 'tools', 'ai');
  if (fs.existsSync(aiDir)) {
    for (const f of fs.readdirSync(aiDir).filter((x) => x.endsWith('.py'))) {
      const mine = path.join(aiDir, f);
      const theirs = path.join(kit, 'tools', 'ai', f);
      if (!fs.existsSync(theirs) || fs.readFileSync(mine).equals(fs.readFileSync(theirs))) continue;
      const installed = manifest?.files?.[`tools/ai/${f}`];
      if (installed && installed === sha(mine)) continue; // unchanged since installed: a plain kit upgrade
      const bak = `${mine}.bak-${new Date().toISOString().slice(0, 10)}`;
      fs.copyFileSync(mine, bak);
      console.log(`  kept ${installed ? 'your edited' : 'a copy of (could not tell if you edited it)'} ${path.relative(ws, mine)} as ${path.relative(ws, bak)}`);
    }
  }
}

let n = 0;
for (const rel of KIT_OWNED) n += copy(path.join(kit, rel), path.join(ws, rel), update || !fs.existsSync(path.join(ws, rel)));
{
  // Record what the KIT installed: a helper's hash is (re)recorded only when it equals the kit's copy, so a local edit
  // made between runs is never mistaken for "kit-installed" (and is backed up before the next --update overwrites it).
  const files = {...(manifest?.files || {})};
  const aiDir = path.join(ws, 'tools', 'ai');
  if (fs.existsSync(aiDir)) {
    for (const f of fs.readdirSync(aiDir).filter((x) => x.endsWith('.py'))) {
      const mine = path.join(aiDir, f);
      const theirs = path.join(kit, 'tools', 'ai', f);
      if (fs.existsSync(theirs) && fs.readFileSync(mine).equals(fs.readFileSync(theirs))) files[`tools/ai/${f}`] = sha(mine);
    }
  }
  fs.writeFileSync(manifestPath, JSON.stringify({kit: '1.2.0', files}, null, 2) + '\n');
}
// User-owned files: created when missing, never overwritten. Once tools/remove_sample.mjs has run (sampleRemoved in
// demo.config.json), the sample's files are not brought back.
const cfgFile = path.join(ws, 'demo.config.json');
const sampleRemoved = fs.existsSync(cfgFile) && JSON.parse(fs.readFileSync(cfgFile, 'utf8')).sampleRemoved;
const SAMPLE_FILES = new Set(['scripts/0-sample-story.json', 'studio/src/videos/sample.tsx'].map((f) => path.join(ws, f)));
const copyUser = (src, dst) => {
  if (!fs.existsSync(src)) return 0;
  if (fs.statSync(src).isDirectory()) {
    fs.mkdirSync(dst, {recursive: true});
    return fs.readdirSync(src).reduce((k, f) => k + copyUser(path.join(src, f), path.join(dst, f)), 0);
  }
  if (fs.existsSync(dst) || (sampleRemoved && SAMPLE_FILES.has(dst))) return 0;
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  fs.copyFileSync(src, dst);
  return 1;
};
for (const [from, to] of USER_OWNED) n += copyUser(path.join(kit, from), path.join(ws, to));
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
// Music stays out of git: stock-music licences usually forbid redistributing the tracks.
const IGNORE = ['node_modules/', '.venv-tts/', 'assets/kokoro/', 'sandbox/', 'vendor/', 'out/', 'studio/public/vo/', 'studio/public/music/',
  'tools/ai/*.bak-*'];
if (!fs.existsSync(gi)) fs.writeFileSync(gi, IGNORE.join('\n') + '\n');
else {
  const have = fs.readFileSync(gi, 'utf8').split(/\r?\n/);
  const add = IGNORE.filter((l) => !have.includes(l));
  if (add.length) fs.appendFileSync(gi, (have.at(-1) === '' ? '' : '\n') + add.join('\n') + '\n');
}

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
