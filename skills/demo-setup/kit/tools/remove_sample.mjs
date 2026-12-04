// Removes the bundled TaskPilot sample from a workspace once real videos exist:
//   - the SAMPLE lines/block in studio/src/Root.tsx
//   - studio/src/videos/sample.tsx, scripts/0-sample-story.json, studio/public/vo/0-sample-story/, out/*sample-story*
// The sample footage (studio/public/footage/sample/) stays: the design previews and the self-test use it.
// Usage (from the workspace): node tools/remove_sample.mjs
import fs from 'node:fs';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const rel = (p) => path.relative(WORKSPACE, p);
const root = path.join(WORKSPACE, 'studio', 'src', 'Root.tsx');
if (fs.existsSync(root)) {
  const raw = fs.readFileSync(root, 'utf8');
  const nl = raw.includes('\r\n') ? '\r\n' : '\n';
  let s = raw.replace(/\r\n/g, '\n');
  s = s.replace(/^[ \t]*\{\/\* SAMPLE:start \*\/\}[\s\S]*?\{\/\* SAMPLE:end \*\/\}[ \t]*\n/m, '');
  s = s.split('\n').filter((l) => !/\/\/ SAMPLE\b/.test(l)).join('\n');
  // v1.0 workspaces: no markers - drop the sample import, the <Composition>/<Still> elements and an emptied Sample folder.
  s = s.replace(/^.*from '\.\/videos\/sample';[ \t]*\n/m, '');
  s = s.replace(/^[ \t]*<(Composition|Still) id="(Thumb-)?SampleStory-[^"]*"[\s\S]*?\/>[ \t]*\n/gm, '');
  s = s.replace(/^[ \t]*<Folder name="[^"]*">\s*<\/Folder>[ \t]*\n/gm, ''); // folders the removal left empty
  if (/SampleStory|SAMPLE_THUMB/.test(s)) {
    console.log(`! ${rel(root)} still mentions the sample (edited by hand?) - remove those lines yourself, then re-run.`);
    process.exit(1);
  }
  if (s !== raw.replace(/\r\n/g, '\n')) {
    fs.writeFileSync(root, s.replace(/\n/g, nl));
    console.log(`✓ removed the sample from ${rel(root)}`);
  }
}
const gone = [
  path.join(WORKSPACE, 'studio', 'src', 'videos', 'sample.tsx'),
  path.join(WORKSPACE, 'scripts', '0-sample-story.json'),
  path.join(WORKSPACE, 'studio', 'public', 'vo', '0-sample-story'),
];
const out = path.join(WORKSPACE, 'out');
for (const dir of [out, path.join(out, 'final'), path.join(out, 'thumbnails'), path.join(out, 'thumbnails', 'upload')]) {
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/sample-story/.test(f)) gone.push(path.join(dir, f));
}
for (const p of gone) {
  if (fs.existsSync(p)) {
    fs.rmSync(p, {recursive: true, force: true});
    console.log(`✓ deleted ${rel(p)}`);
  }
}
// Remember the choice so `scaffold.mjs --update` never brings the sample back.
const cfgPath = path.join(WORKSPACE, 'demo.config.json');
if (fs.existsSync(cfgPath)) {
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  cfg.sampleRemoved = true;
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
}
console.log('Sample removed. Typecheck: node tools/typecheck.mjs');
