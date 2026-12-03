import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Config} from '@remotion/cli/config';

// Always use the installed Chrome/Edge, so Remotion never downloads its own headless browser - also when you run
// `npx remotion studio|render|still` yourself. Order: DEMO_CHROME (set by tools/render.mjs and tools/thumbs.mjs) ->
// "paths.chrome" in ../demo.config.json -> the usual install locations / PATH (same list as tools/lib/config.mjs).
// Self-contained on purpose: Remotion bundles this file as CommonJS, so it cannot import the ESM helper cleanly.
type Cfg = {paths?: {chrome?: string}; constraints?: {noNewExecutables?: boolean}};
const readCfg = (): Cfg => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), '..', 'demo.config.json'), 'utf8'));
  } catch {
    return {};
  }
};
const isFile = (p?: string): p is string => {
  try {
    return Boolean(p) && fs.statSync(p as string).isFile();
  } catch {
    return false;
  }
};
const onPath = (names: string[]): string => {
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const name of names) for (const d of dirs) if (isFile(path.join(d, name))) return path.join(d, name);
  return '';
};
const detect = (cfg: Cfg): string => {
  const candidates: (string | undefined)[] = [process.env.DEMO_CHROME, cfg.paths?.chrome];
  if (process.platform === 'win32') {
    const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    candidates.push(path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else {
    candidates.push(onPath(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']));
  }
  return candidates.find(isFile) || '';
};

const cfg = readCfg();
const chrome = detect(cfg);
if (chrome) {
  Config.setBrowserExecutable(chrome);
  Config.setChromeMode('chrome-for-testing');
} else if (cfg.constraints?.noNewExecutables) {
  throw new Error('No Chrome/Edge found and constraints.noNewExecutables is set, so Remotion must not download a browser. ' +
    'Set "paths.chrome" in demo.config.json.');
}
Config.setVideoImageFormat('jpeg');
