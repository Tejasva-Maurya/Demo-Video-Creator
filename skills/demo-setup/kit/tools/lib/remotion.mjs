// Runs the workspace's own Remotion CLI (studio/node_modules) through Node - no shell, so arguments with spaces or
// JSON survive on every OS, and nothing is ever fetched from the npm registry. Retries Chrome's occasional start-up
// timeout. Passes the detected browser explicitly, so Remotion never downloads its own.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {WORKSPACE, loadConfig, detectChrome} from './config.mjs';

export const STUDIO = path.join(WORKSPACE, 'studio');
const CLI = path.join(STUDIO, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');

/** Composition ids of the bundled sample (skipped by --all / thumbs unless asked for). */
export const isSample = (id) => /^(Thumb-)?SampleStory-/.test(id);
export const kebab = (id) => id.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

function preflight() {
  if (!fs.existsSync(CLI)) {
    console.error(`✗ Remotion is not installed in ${path.relative(WORKSPACE, STUDIO) || 'studio'}/ - run: cd studio && npm install`);
    process.exit(1);
  }
  const cfg = loadConfig();
  const chrome = detectChrome(cfg);
  if (!chrome && cfg.constraints.noNewExecutables) {
    console.error('✗ No Chrome/Edge found and constraints.noNewExecutables is set, so Remotion may not download its own browser.\n' +
      '  Set "paths.chrome" in demo.config.json to an installed Chrome, Edge or Chromium.');
    process.exit(1);
  }
  return chrome;
}

const errLine = (r) => ((r.stderr || '') + (r.stdout || '')).split('\n').find((l) => /Error|error:/.test(l))?.trim().slice(0, 200) || `exit code ${r.status}`;

/** Run `remotion <args>` once. Browser flags are added for render/still. */
export function remotion(args, {quiet = true} = {}) {
  const chrome = preflight();
  const browserFlags = chrome && ['render', 'still'].includes(args[0]) ? [`--browser-executable=${chrome}`, '--chrome-mode=chrome-for-testing'] : [];
  return spawnSync(process.execPath, [CLI, ...args, ...browserFlags], {
    cwd: STUDIO,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: quiet ? 'pipe' : 'inherit',
    env: {...process.env, DEMO_CHROME: chrome || ''},
  });
}

/** Run with up to `attempts` tries; returns {ok, attempts, error}. A file that must exist afterwards can be given. */
export function remotionRetry(args, {attempts = 3, expectFile} = {}) {
  let last;
  for (let i = 1; i <= attempts; i++) {
    last = remotion(args);
    const out = (last.stdout || '') + (last.stderr || '');
    const ok = last.status === 0 && !/TimeoutError/.test(out) && (!expectFile || fs.existsSync(expectFile));
    if (ok) return {ok: true, attempts: i};
    // EPERM almost always means the output file is open in a video player.
    if (/EPERM|EBUSY/.test(out)) return {ok: false, attempts: i, error: 'output file is locked - close it in your video player and re-run'};
  }
  return {ok: false, attempts, error: errLine(last)};
}

/** All composition ids registered in studio/src/Root.tsx. */
export function listCompositions() {
  const r = remotion(['compositions']);
  return [...(r.stdout || '').matchAll(/^(\S+-(?:16x9|1x1))\s/gm)].map((m) => m[1]);
}
