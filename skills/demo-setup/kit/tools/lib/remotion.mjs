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

// eslint-disable-next-line no-control-regex
export const stripAnsi = (s) => String(s || '').replace(/\u001b\[[0-9;]*m/g, '');
const errLine = (r) => {
  const lines = stripAnsi((r.stderr || '') + (r.stdout || '')).split('\n').map((l) => l.trim()).filter(Boolean);
  const i = lines.findIndex((l) => /Error|error:/.test(l));
  return i < 0 ? `exit code ${r.status}` : lines.slice(i, i + 2).join(' ').replace(/^Error:?\s*/, '').slice(0, 300);
};

/** Environment for child processes: npm must never phone home (update notifier) from inside the kit. */
export const LOCAL_ENV = {...process.env, NPM_CONFIG_UPDATE_NOTIFIER: 'false', NO_UPDATE_NOTIFIER: '1'};

/** Run `remotion <args>` once. Browser flags are added for render/still. */
export function remotion(args, {quiet = true} = {}) {
  const chrome = preflight();
  const browserFlags = chrome && ['render', 'still'].includes(args[0]) ? [`--browser-executable=${chrome}`, '--chrome-mode=chrome-for-testing'] : [];
  return spawnSync(process.execPath, [CLI, ...args, ...browserFlags], {
    cwd: STUDIO,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: quiet ? 'pipe' : 'inherit',
    env: {...LOCAL_ENV, DEMO_CHROME: chrome || ''},
  });
}

/** Run with up to `attempts` tries; returns {ok, attempts, error}. A file that must exist afterwards can be given. */
export function remotionRetry(args, {attempts = 3, expectFile} = {}) {
  let last;
  // A stale file from an earlier run must not count as success. If it cannot be removed it is open in a player.
  if (expectFile) {
    try {
      fs.rmSync(expectFile, {force: true});
    } catch {
      return {ok: false, attempts: 0, error: `${path.basename(expectFile)} is locked (open in a video player or viewer?) - close it and re-run`};
    }
  }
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
// Fails loudly (exit 1 with the error) when the project does not bundle, instead of returning an empty list.
export function listCompositions() {
  let r;
  for (let i = 1; i <= 3; i++) {
    r = remotion(['compositions']);
    if (r.status === 0 && !/TimeoutError/.test((r.stdout || '') + (r.stderr || ''))) break;
  }
  if (r.status !== 0) {
    console.error(`✗ Remotion could not load the project: ${errLine(r)}\n  Fix it (node tools/typecheck.mjs shows TypeScript errors), then re-run.`);
    process.exit(1);
  }
  return [...stripAnsi(r.stdout).matchAll(/^(\S+-(?:16x9|1x1))\s/gm)].map((m) => m[1]);
}

/** Run a JS entry point from studio/node_modules with Node (no npx, no registry access). */
export function runLocal(entryRel, args, opts = {}) {
  const entry = path.join(STUDIO, 'node_modules', ...entryRel.split('/'));
  if (!fs.existsSync(entry)) {
    console.error(`✗ ${entryRel} is not installed in studio/node_modules - run: cd studio && npm install`);
    process.exit(1);
  }
  return spawnSync(process.execPath, [entry, ...args], {cwd: STUDIO, stdio: 'inherit', env: LOCAL_ENV, ...opts});
}
