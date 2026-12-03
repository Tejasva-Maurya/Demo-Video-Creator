// TEMPLATE: copy to capture/<tool>.mjs and write one function per clip.
// Records into studio/public/footage/<tool>/<clip>.mp4 using the installed browser and your ffmpeg.
// Usage: node capture/<tool>.mjs [clipName ...]   (no args = all clips)
//
// Rules that save re-takes:
//  - Start recording AFTER the page has loaded; end on a short pause (the recorder holds the last frame).
//  - Use s.click / s.hover (they scroll the element into view first). Prefer stable selectors (#ids, roles).
//  - CSS-uppercased labels: match case-insensitively (getByText(/^status$/i)). Avoid hidden placeholders.
//  - Doc viewers often scroll an inner container (e.g. <main>), not the window: see scrollInside() below.
//  - Hide machine-specific text (data paths, emails) with hideTextPrefixes - never edit the app itself.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from './lib/stage.mjs';
import {startRecording} from './lib/recorder.mjs';

const TOOL = 'mytool'; // folder name under studio/public/footage/
const BASE = process.env.APP_URL || 'http://127.0.0.1:8000';
const HIDE = []; // e.g. ['Data: ', 'user@']
const OUT = new URL(`../studio/public/footage/${TOOL}/`, import.meta.url);
fs.mkdirSync(OUT, {recursive: true});
const outPath = (name) => fileURLToPath(new URL(`${name}.mp4`, OUT));

/** Smoothly scroll an inner scroll container (e.g. 'main') to y px. */
export const scrollInside = (page, selector, y, ms = 1400) =>
  page.evaluate(
    ([sel, target, dur]) =>
      new Promise((resolve) => {
        const el = document.querySelector(sel) || document.scrollingElement;
        const start = el.scrollTop;
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const step = (now) => {
          const p = Math.min((now - t0) / dur, 1);
          el.scrollTop = start + (target - start) * ease(p);
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    [selector, y, ms],
  );

const CLIPS = {
  // Example: dashboard tour.
  async dashboard(s) {
    await s.page.goto(`${BASE}/`, {waitUntil: 'networkidle'});
    await s.move(700, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(500);
    // await s.hover(s.page.getByText('Active jobs').first(), 900);
    // await s.click(s.page.getByRole('button', {name: /open$/i}).first(), {ms: 800});
    // await s.scroll(380, 1100);
    await s.wait(900);
    return rec;
  },
};

const wanted = process.argv.slice(2);
const failed = [];
for (const name of wanted.length ? wanted : Object.keys(CLIPS)) {
  if (!CLIPS[name]) {
    console.error(`${name}: no such clip (have: ${Object.keys(CLIPS).join(', ')})`);
    failed.push(name);
    continue;
  }
  let done = false;
  for (let attempt = 1; attempt <= 2 && !done; attempt++) {
    const s = await launch({hideTextPrefixes: HIDE});
    try {
      const rec = await CLIPS[name](s);
      const info = await rec.stop(outPath(name));
      console.log(`✓ ${name}: ${info.seconds.toFixed(1)}s, ${info.frames} frames -> ${outPath(name)}`);
      done = true;
    } catch (e) {
      console.error(`${name}: attempt ${attempt} failed - ${e.message}`);
    } finally {
      await s.browser.close();
    }
  }
  if (!done) failed.push(name);
}
if (failed.length) {
  console.error(`✗ failed: ${failed.join(', ')}`);
  process.exit(1);
}
