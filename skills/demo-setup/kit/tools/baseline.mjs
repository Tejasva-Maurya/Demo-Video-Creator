// Records and checks that a demoed tool's folder was NOT modified - including git-ignored files (venvs, data folders,
// caches), which `git status` alone cannot see the contents of.
// Usage (from the workspace):
//   node tools/baseline.mjs <tool-folder> [--name=<tool>]            -> out/_plan/baseline-<tool>.json
//   node tools/baseline.mjs <tool-folder> [--name=<tool>] --compare  -> lists added / removed / changed files, exit 1 if any
// Files larger than 50 MB are compared by size + modification time instead of content. .git/ itself is skipped, and git
// is run with --no-optional-locks so the check itself never touches the repository.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {WORKSPACE} from './lib/config.mjs';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--'));
if (!dir || !fs.existsSync(dir)) {
  console.error('Usage: node tools/baseline.mjs <tool-folder> [--name=<tool>] [--compare]');
  process.exit(1);
}
const root = path.resolve(dir);
const name = (args.find((a) => a.startsWith('--name=')) || '').slice(7) || path.basename(root);
const file = path.join(WORKSPACE, 'out', '_plan', `baseline-${name}.json`);
const BIG = 50 * 1024 * 1024;

const git = (a) => {
  try {
    return execFileSync('git', ['--no-optional-locks', '-C', root, ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch {
    return null;
  }
};

function snapshot() {
  const files = {};
  let count = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, {withFileTypes: true})) {
      if (e.name === '.git' && d === root) continue;
      const p = path.join(d, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) {
        const st = fs.statSync(p);
        const rel = path.relative(root, p).split(path.sep).join('/');
        files[rel] = st.size > BIG ? `size:${st.size}:mtime:${Math.round(st.mtimeMs)}` : createHash('sha1').update(fs.readFileSync(p)).digest('hex');
        if (++count % 5000 === 0) console.log(`  … ${count} files`);
      }
    }
  };
  walk(root);
  return {
    tool: root,
    head: git(['rev-parse', 'HEAD']),
    status: git(['status', '--porcelain', '--ignored']),
    files,
  };
}

const now = snapshot();
if (!args.includes('--compare')) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, JSON.stringify({...now, takenAt: new Date().toISOString()}, null, 1));
  console.log(`✓ baseline of ${root}: ${Object.keys(now.files).length} files, HEAD ${now.head ?? '(not a git repo)'} -> ${path.relative(WORKSPACE, file)}`);
  process.exit(0);
}
if (!fs.existsSync(file)) {
  console.error(`✗ no baseline at ${path.relative(WORKSPACE, file)} - take one first (without --compare)`);
  process.exit(1);
}
const before = JSON.parse(fs.readFileSync(file, 'utf8'));
const added = Object.keys(now.files).filter((f) => !(f in before.files));
const removed = Object.keys(before.files).filter((f) => !(f in now.files));
const changed = Object.keys(now.files).filter((f) => f in before.files && before.files[f] !== now.files[f]);
const headMoved = before.head !== now.head;
const show = (label, list) => list.length && console.log(`  ${label} (${list.length}): ${list.slice(0, 15).join(', ')}${list.length > 15 ? ', …' : ''}`);
if (!added.length && !removed.length && !changed.length && !headMoved) {
  console.log(`✓ ${name} unchanged since ${before.takenAt} (${Object.keys(now.files).length} files, including git-ignored ones)`);
  process.exit(0);
}
console.log(`✗ ${name} changed since ${before.takenAt}:`);
if (headMoved) console.log(`  HEAD ${before.head} -> ${now.head}`);
show('added', added);
show('removed', removed);
show('changed', changed);
process.exit(1);
