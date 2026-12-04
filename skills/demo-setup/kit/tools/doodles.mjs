// Lists doodle libraries and their item names (exact names to use in specs: {lib: '<lib>', item: '<name>'}).
// Usage (from the workspace): node tools/doodles.mjs            (libraries + counts)
//                             node tools/doodles.mjs <lib>      (all item names, with the DoodleSheet page each is on)
import fs from 'node:fs';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const dir = path.join(WORKSPACE, 'studio', 'public', 'doodles');
const libs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.excalidrawlib')).map((f) => f.replace(/\.excalidrawlib$/, '')) : [];
const items = (lib) => JSON.parse(fs.readFileSync(path.join(dir, `${lib}.excalidrawlib`), 'utf8')).libraryItems.map((i) => i.name);
const want = process.argv[2];
if (!want) {
  for (const lib of libs) console.log(`${lib}: ${items(lib).length} items`);
  console.log('Names: node tools/doodles.mjs <lib>. Pictures: node tools/render.mjs --still DoodleSheet out/_plan/doodles.png --props=\'{"lib":"<lib>","page":0}\'');
  process.exit(0);
}
if (!libs.includes(want)) {
  console.error(`Unknown library "${want}". Have: ${libs.join(', ')}`);
  process.exit(1);
}
items(want).forEach((n, i) => console.log(`page ${Math.floor(i / 24)}  ${n}`));
