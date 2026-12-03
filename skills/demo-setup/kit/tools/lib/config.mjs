// Shared config + tool detection for a Demo Video Studio workspace (Windows, macOS, Linux).
// Reads <workspace>/demo.config.json; any empty path is auto-detected. No dependencies beyond Node.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// import.meta.url is empty when Remotion bundles remotion.config.ts as CommonJS; then the cwd is <workspace>/studio.
const selfUrl = import.meta.url;
const here = selfUrl ? path.dirname(fileURLToPath(selfUrl)) : path.join(process.cwd(), '..', 'tools', 'lib');
export const WORKSPACE = process.env.DEMO_WORKSPACE || path.resolve(here, '..', '..');
export const IS_WIN = process.platform === 'win32';
export const IS_MAC = process.platform === 'darwin';
const EXE = IS_WIN ? '.exe' : '';

export const DEFAULT_CONFIG = {
  creator: {name: '', links: []},
  paths: {ffmpeg: '', ffprobe: '', chrome: '', python: ''},
  constraints: {noNewExecutables: false, localOnly: false},
  design: 'hand-drawn',
  voices: {story: 'af_heart', features: 'am_michael', teaser: 'am_michael'},
};

export function loadConfig(workspace = WORKSPACE) {
  const file = path.join(workspace, 'demo.config.json');
  let user = {};
  if (fs.existsSync(file)) {
    try {
      user = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      console.error(`✗ ${file} is not valid JSON: ${e.message}\n` +
        '  Tip: write Windows paths with forward slashes (C:/tools/ffmpeg/bin) or doubled backslashes (C:\\\\tools\\\\ffmpeg).');
      process.exit(1);
    }
  }
  return {
    ...DEFAULT_CONFIG,
    ...user,
    creator: {...DEFAULT_CONFIG.creator, ...(user.creator || {})},
    paths: {...DEFAULT_CONFIG.paths, ...(user.paths || {})},
    constraints: {...DEFAULT_CONFIG.constraints, ...(user.constraints || {})},
    voices: {...DEFAULT_CONFIG.voices, ...(user.voices || {})},
  };
}

const exists = (p) => {
  try {
    return Boolean(p) && fs.statSync(p).isFile();
  } catch {
    return false;
  }
};

/** Every match of `name` on PATH (where / which -a), in order. */
export function whichAll(name) {
  try {
    const out = execFileSync(IS_WIN ? 'where' : 'which', IS_WIN ? [name] : ['-a', name], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
    return [...new Set(out.split(/\r?\n/).map((s) => s.trim()).filter(exists))];
  } catch {
    return [];
  }
}

/** First match of `name` on PATH, or ''. */
export const which = (name) => whichAll(name)[0] || '';

const firstExisting = (cands) => cands.find(exists) || '';

const isDir = (p) => {
  try {
    return Boolean(p) && fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};

export function detectFfmpeg(cfg = loadConfig()) {
  const pick = (tool) => {
    const fromCfg = cfg.paths[tool];
    if (exists(fromCfg)) return fromCfg;
    // paths.ffmpeg may be the binary, its folder, or the folder that contains bin/ - ffprobe is looked up next to it.
    const base = cfg.paths.ffmpeg;
    const dirs = isDir(base) ? [base, path.join(base, 'bin')] : base ? [path.dirname(base)] : [];
    const sibling = dirs.map((d) => path.join(d, tool + EXE)).find(exists);
    if (sibling) return sibling;
    const local = process.env.LOCALAPPDATA || '';
    return (
      which(tool) ||
      firstExisting(
        IS_WIN
          ? [`C:\\ffmpeg\\bin\\${tool}.exe`, path.join(local, 'Microsoft', 'WinGet', 'Links', `${tool}.exe`),
             path.join(os.homedir(), 'scoop', 'shims', `${tool}.exe`), `C:\\ProgramData\\chocolatey\\bin\\${tool}.exe`]
          : IS_MAC
            ? [`/opt/homebrew/bin/${tool}`, `/usr/local/bin/${tool}`]
            : [`/usr/bin/${tool}`, `/usr/local/bin/${tool}`, `/snap/bin/${tool}`],
      )
    );
  };
  return {ffmpeg: pick('ffmpeg'), ffprobe: pick('ffprobe')};
}

export function detectChrome(cfg = loadConfig()) {
  if (exists(cfg.paths.chrome)) return cfg.paths.chrome;
  const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || '';
  const cands = IS_WIN
    ? [path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
       path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
       path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')]
    : IS_MAC
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
         '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : [];
  return firstExisting(cands) || (IS_WIN ? '' : which('google-chrome') || which('google-chrome-stable') || which('chromium') ||
    which('chromium-browser') || which('microsoft-edge'));
}

/** Playwright launch channel for the detected browser ('chrome' | 'msedge'), so no browser download is needed. */
export const browserChannel = (chromePath) => (/edge/i.test(chromePath || '') ? 'msedge' : 'chrome');

export function detectPython(cfg = loadConfig()) {
  if (exists(cfg.paths.python)) return cfg.paths.python;
  const venv = path.join(WORKSPACE, '.venv-tts', IS_WIN ? 'Scripts' : 'bin', 'python' + EXE);
  if (exists(venv)) return venv;
  for (const name of IS_WIN ? ['python', 'python3'] : ['python3', 'python']) {
    const p = whichAll(name).find((c) => !/WindowsApps/i.test(c)); // skip the Microsoft Store stub
    if (p) return p;
  }
  if (IS_WIN) {
    // The python.org installer does not add Python to PATH by default: ask the py launcher, then look in the usual folders.
    try {
      const p = execFileSync('py', ['-3', '-c', 'import sys; print(sys.executable)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000}).trim();
      if (exists(p)) return p;
    } catch {
      /* no py launcher */
    }
    const roots = [path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python'), process.env.ProgramFiles || 'C:\\Program Files'];
    for (const root of roots) {
      let dirs = [];
      try {
        dirs = fs.readdirSync(root).filter((d) => /^Python3\d+$/i.test(d)).sort((a, b) => Number(b.slice(7)) - Number(a.slice(7)));
      } catch {
        /* folder missing */
      }
      const hit = dirs.map((d) => path.join(root, d, 'python.exe')).find(exists);
      if (hit) return hit;
    }
  }
  return '';
}

/** The optional Anthropic CLI: ANT env var -> paths.ant -> PATH. */
export const detectAnt = (cfg = loadConfig()) => [process.env.ANT, cfg.paths.ant].find(exists) || which('ant');

export function resolveTools(cfg = loadConfig()) {
  const {ffmpeg, ffprobe} = detectFfmpeg(cfg);
  const chrome = detectChrome(cfg);
  return {ffmpeg, ffprobe, chrome, channel: browserChannel(chrome), python: detectPython(cfg)};
}

export function requireTool(name, value) {
  if (!value) {
    console.error(`✗ ${name} not found. Set "paths.${name}" in demo.config.json or install it (run the demo-setup preflight).`);
    process.exit(1);
  }
  return value;
}

// CLI: `node tools/lib/config.mjs` prints the resolved config and tools.
if (selfUrl && process.argv[1] && fileURLToPath(selfUrl) === path.resolve(process.argv[1])) {
  const cfg = loadConfig();
  console.log(JSON.stringify({workspace: WORKSPACE, design: cfg.design, creator: cfg.creator, tools: resolveTools(cfg)}, null, 2));
}
