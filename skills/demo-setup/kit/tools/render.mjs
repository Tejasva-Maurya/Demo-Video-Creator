// Renders Remotion compositions to out/draft-<id>.mp4, retrying Chrome's occasional 25 s startup timeout.
// Usage (from the workspace): node tools/render.mjs <CompositionId> [...]   |   node tools/render.mjs --all
//        node tools/render.mjs --still <StillId> <out.png>
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const STUDIO = path.join(WORKSPACE, 'studio');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const run = (args) => spawnSync(npx, ['remotion', ...args], {cwd: STUDIO, encoding: 'utf8', shell: process.platform === 'win32'});
const kebab = (id) => id.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const failed = (r) => r.status !== 0 || /TimeoutError|EPERM|Error:/.test((r.stdout || '') + (r.stderr || ''));

const args = process.argv.slice(2);
if (args[0] === '--still') {
  const r = run(['still', args[1], path.resolve(args[2]), ...args.slice(3)]);
  console.log(failed(r) ? `✗ ${args[1]}: ${(r.stderr || r.stdout).split('\n').find((l) => /Error/.test(l))}` : `✓ ${args[2]}`);
  process.exit(failed(r) ? 1 : 0);
}

let ids = args.filter((a) => !a.startsWith('--'));
if (args.includes('--all')) {
  const list = run(['compositions']);
  ids = [...(list.stdout || '').matchAll(/^(\S+-(?:16x9|1x1))\s/gm)].map((m) => m[1]);
}
if (!ids.length) {
  console.error('Usage: node tools/render.mjs <CompositionId> [...] | --all | --still <StillId> <out.png>');
  process.exit(1);
}

let bad = 0;
for (const id of ids) {
  const out = path.join(WORKSPACE, 'out', `draft-${kebab(id)}.mp4`);
  let ok = false;
  for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
    const r = run(['render', id, out, '--concurrency=4']);
    ok = !failed(r);
    const err = ((r.stderr || '') + (r.stdout || '')).split('\n').find((l) => /Error/.test(l)) || '';
    console.log(ok ? `✓ ${id} -> ${path.relative(WORKSPACE, out)} (attempt ${attempt})` : `… ${id}: attempt ${attempt} failed ${err.slice(0, 120)}`);
    // EPERM usually means the output file is open in a player: close it and re-run.
  }
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
