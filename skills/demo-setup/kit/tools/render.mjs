// Renders Remotion videos to out/draft-<kebab-id>.mp4 (e.g. MyToolStory-16x9 -> out/draft-my-tool-story-16x9.mp4)
// and stills to any path, retrying Chrome's occasional start-up timeout.
// Usage (from the workspace):
//   node tools/render.mjs <CompositionId> [...]          e.g. MyToolStory-16x9 MyToolStory-1x1
//   node tools/render.mjs --all [--include-sample]       every video (Thumb-* stills and the bundled sample excluded)
//   node tools/render.mjs --still <Id> <out.png> [--frame=<n>] [--props=<json>]
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';
import {isSample, kebab, listCompositions, remotionRetry} from './lib/remotion.mjs';

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const plain = args.filter((a) => !a.startsWith('--'));

if (args[0] === '--still') {
  const [id, out] = plain;
  if (!id || !out) {
    console.error('Usage: node tools/render.mjs --still <Id> <out.png> [--frame=<n>] [--props=<json>]');
    process.exit(1);
  }
  const abs = path.resolve(out);
  const extra = flags.filter((f) => f !== '--still');
  const r = remotionRetry(['still', id, abs, ...extra], {expectFile: abs});
  console.log(r.ok ? `✓ ${path.relative(WORKSPACE, abs)}` : `✗ ${id}: ${r.error}`);
  process.exit(r.ok ? 0 : 1);
}

let ids = plain;
if (flags.includes('--all')) {
  ids = listCompositions().filter((id) => !id.startsWith('Thumb-') && (flags.includes('--include-sample') || !isSample(id)));
  if (!ids.length) console.log('No videos registered yet (besides the sample). Add them in studio/src/Root.tsx.');
}
if (!ids.length && !flags.includes('--all')) {
  console.error('Usage: node tools/render.mjs <CompositionId> [...] | --all [--include-sample] | --still <Id> <out.png> [--frame=n]');
  process.exit(1);
}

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
