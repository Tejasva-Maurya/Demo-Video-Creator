// Prints element boxes in SOURCE pixels (the 1920x1080 recording), for placing annotations in Footage scenes.
// Usage: node capture/measure.mjs <url | file.html> "<selector or text:...>" ["..."]
//          [--click=<selector>]... [--wait=<ms>] [--scroll=<px>] [--hide="Data: "]
//   selector examples: "#btn-generate"   "text:Skill match"   "text:/^status/i"   "role:button:Open"
//   --click (repeatable, in order) clicks things first, e.g. to open a panel or reveal a result; --wait pauses after
//   the clicks (default 800 ms) so animations and AI answers can settle.
//   CAUTION: clicking an AI button sends a real (billed) request if the app is connected to a live model - measure
//   with the bridge in BRIDGE_FAKE=1 mode instead (the layout is the same).
// Re-measure whenever the page layout changes (e.g. after turning a feature on).
// In 1:1 videos only a 1440x1080 (source px) window is visible at zoom 1 - boxes wider than that can never fit.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {launch, SCALE} from './lib/stage.mjs';

const args = process.argv.slice(2);
// First argument that is an http(s)/file URL or an existing file (e.g. capture/sample-app/index.html).
const urlArg = args.find((a) => /^(https?|file):/.test(a) || (!a.startsWith('--') && fs.existsSync(a) && fs.statSync(a).isFile()));
const url = urlArg && (/^(https?|file):/.test(urlArg) ? urlArg : pathToFileURL(path.resolve(urlArg)).href);
const val = (k) => args.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3));
const scroll = Number(val('scroll')[0] || 0);
const wait = Number(val('wait')[0] || 800);
const clicks = val('click');
const hide = val('hide');
const targets = args.filter((a) => a !== urlArg && !a.startsWith('--'));
if (!url || !targets.length) {
  console.error('Usage: node capture/measure.mjs <http(s) URL | file URL | path.html> "<selector|text:...|role:...>" ... ' +
    '[--click=<selector>] [--wait=ms] [--scroll=px] [--hide=prefix]');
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
try {
  await s.page.goto(url, {waitUntil: url.startsWith('file:') ? 'load' : 'networkidle'});
  await s.wait(800);
  for (const c of clicks) {
    const loc = locate(s.page, c);
    try {
      await loc.scrollIntoViewIfNeeded({timeout: 4000});
      await loc.click({timeout: 4000});
      console.log(`clicked ${c}`);
    } catch {
      console.log(`! could not click ${c}`);
    }
  }
  if (clicks.length) await s.wait(wait);
  if (scroll) {
    await s.page.mouse.wheel(0, scroll);
    await s.wait(600);
  }
  const r = (v) => Math.round(v * SCALE);
  for (const t of targets) {
    const b = await locate(s.page, t).boundingBox({timeout: 4000}).catch(() => null);
    if (!b) {
      console.log(`${t}: not visible${clicks.length ? '' : ' (if it appears after an action, add --click=<selector>)'}`);
      continue;
    }
    const w = r(b.width);
    const note = w > 1440 ? '   ! wider than the 1:1 window (1440 px at zoom 1) - in 1:1 it will be cropped; annotate a part of it' : '';
    console.log(`${t}: x=${r(b.x)} y=${r(b.y)} w=${w} h=${r(b.height)}  centre=${r(b.x + b.width / 2)},${r(b.y + b.height / 2)}${note}`);
  }
} finally {
  await s.browser.close();
}
