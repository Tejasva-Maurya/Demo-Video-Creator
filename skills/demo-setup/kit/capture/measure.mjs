// Prints element boxes in SOURCE pixels (the 1920x1080 recording), for placing annotations in Footage scenes.
// Usage: node capture/measure.mjs <url> "<selector or text:...>" ["..."] [--scroll=<px>] [--hide="Data: "]
//   selector examples: "#btn-generate"   "text:Skill match"   "text:/^status/i"   "role:button:Open"
// Re-measure whenever the page layout changes (e.g. after turning a feature on).
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch, SCALE} from './lib/stage.mjs';

const args = process.argv.slice(2);
// First argument that is an http(s)/file URL or an existing file (e.g. capture/sample-app/index.html).
const urlArg = args.find((a) => /^(https?|file):/.test(a) || (!a.startsWith('--') && fs.existsSync(a) && fs.statSync(a).isFile()));
const url = urlArg && (/^(https?|file):/.test(urlArg) ? urlArg : pathToFileURL(path.resolve(urlArg)).href);
const scroll = Number((args.find((a) => a.startsWith('--scroll=')) || '').split('=')[1] || 0);
const hide = args.filter((a) => a.startsWith('--hide=')).map((a) => a.slice(7));
const targets = args.filter((a) => a !== urlArg && !a.startsWith('--'));
if (!url || !targets.length) {
  console.error('Usage: node capture/measure.mjs <http(s) URL | file URL | path.html> "<selector|text:...|role:...>" ... [--scroll=px] [--hide=prefix]');
  process.exit(1);
}

const locate = (page, t) => {
  if (t.startsWith('text:')) {
    const v = t.slice(5);
    const m = v.match(/^\/(.*)\/([a-z]*)$/);
    return page.getByText(m ? new RegExp(m[1], m[2]) : v).first();
  }
  if (t.startsWith('role:')) {
    const [, role, ...rest] = t.split(':');
    const name = rest.join(':');
    return page.getByRole(role, {name: new RegExp(name, 'i')}).first();
  }
  return page.locator(t).first();
};

const s = await launch({hideTextPrefixes: hide});
await s.page.goto(url, {waitUntil: url.startsWith('file:') ? 'load' : 'networkidle'});
await s.wait(800);
if (scroll) {
  await s.page.mouse.wheel(0, scroll);
  await s.wait(600);
}
const r = (v) => Math.round(v * SCALE);
for (const t of targets) {
  const b = await locate(s.page, t).boundingBox({timeout: 4000}).catch(() => null);
  console.log(b ? `${t}: x=${r(b.x)} y=${r(b.y)} w=${r(b.width)} h=${r(b.height)}` : `${t}: not visible`);
}
await s.browser.close();
