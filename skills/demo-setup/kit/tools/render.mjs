// Renders Remotion videos to out/draft-<kebab-id>.mp4 (e.g. MyToolStory-16x9 -> out/draft-my-tool-story-16x9.mp4)
// and stills, retrying Chrome's occasional start-up timeout.
// Usage (from the workspace):
//   node tools/render.mjs <CompositionId> [...]            e.g. MyToolStory-16x9 MyToolStory-1x1
//   node tools/render.mjs --all [--include-sample]         every video (Thumb-* stills and the bundled sample excluded)
//   node tools/render.mjs --still <Id> <out.png> [remotion still flags, e.g. --frame=120 --props='{"a":1}']
//   node tools/render.mjs --stills <Id> out/_plan/<name>-{frame}.png --frames=30,120,240 [--props=<json>]
//       several stills from ONE bundle (a few seconds each instead of ~60 s) - use it for scene checks.
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';
import {isSample, kebab, listCompositions, remotionRetry} from './lib/remotion.mjs';

const args = process.argv.slice(2);
const usage = () => {
  console.error('Usage: node tools/render.mjs <CompositionId> [...] | --all [--include-sample]\n' +
    '       node tools/render.mjs --still <Id> <out.png> [--frame=<n>] [--props=<json>]\n' +
    '       node tools/render.mjs --stills <Id> <out-{frame}.png> --frames=<a,b,c> [--props=<json>]');
  process.exit(1);
};
// Read "--name=value" or "--name value".
const flagValue = (list, name) => {
  const i = list.findIndex((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (i < 0) return undefined;
  return list[i].includes('=') ? list[i].slice(name.length + 3) : list[i + 1];
};

if (args[0] === '--still') {
  // Everything after <Id> <out> goes to Remotion unchanged, so both --frame=120 and --frame 120 work.
  const [id, out, ...extra] = args.slice(1);
  if (!id || !out || id.startsWith('--') || out.startsWith('--')) usage();
  const abs = path.resolve(out);
  const r = remotionRetry(['still', id, abs, ...extra], {expectFile: abs});
  console.log(r.ok ? `✓ ${path.relative(WORKSPACE, abs)}` : `✗ ${id}: ${r.error}`);
  process.exit(r.ok ? 0 : 1);
}

if (args[0] === '--stills') {
  const [id, pattern, ...extra] = args.slice(1);
  const rawFrames = String(flagValue(extra, 'frames') || '').split(',').map((f) => f.trim()).filter((f) => f !== '');
  const frames = rawFrames.map(Number);
  if (rawFrames.some((f, i) => !/^\d+$/.test(f) || !Number.isInteger(frames[i]))) {
    console.error(`✗ --frames must be a comma-separated list of frame numbers, got "${rawFrames.join(',')}"`);
    process.exit(1);
  }
  if (!id || !pattern || !pattern.includes('{frame}') || !frames.length) usage();
  const propsRaw = flagValue(extra, 'props');
  let props = {};
  try {
    props = propsRaw ? JSON.parse(propsRaw) : {};
  } catch (e) {
    console.error(`✗ --props is not valid JSON: ${e.message}`);
    process.exit(1);
  }
  const {renderStills} = await import('./lib/stills.mjs');
  try {
    const {failed} = await renderStills({id, frames, outPattern: pattern, props});
    process.exit(failed.length ? 1 : 0);
  } catch (e) {
    console.error(`✗ ${id}: ${String(e.message || e).split('\n')[0]}`);
    process.exit(1);
  }
}

const flags = args.filter((a) => a.startsWith('--'));
let ids = args.filter((a) => !a.startsWith('--'));
if (flags.includes('--all')) {
  ids = listCompositions().filter((id) => !id.startsWith('Thumb-') && (flags.includes('--include-sample') || !isSample(id)));
  if (!ids.length) {
    console.log('No videos registered yet (besides the sample). Add them to the Videos folder in studio/src/Root.tsx.');
    process.exit(0);
  }
}
if (!ids.length) usage();

let bad = 0;
for (const id of ids) {
  if (id.startsWith('Thumb-')) {
    console.log(`… ${id} is a thumbnail still - use node tools/thumbs.mjs`);
    continue;
  }
  const out = path.join(WORKSPACE, 'out', `draft-${kebab(id)}.mp4`);
  const r = remotionRetry(['render', id, out, '--concurrency=4'], {expectFile: out});
  console.log(r.ok ? `✓ ${id} -> ${path.relative(WORKSPACE, out)}${r.attempts > 1 ? ` (attempt ${r.attempts})` : ''}` : `✗ ${id}: ${r.error}`);
  if (!r.ok) bad++;
}
process.exit(bad ? 1 : 0);
