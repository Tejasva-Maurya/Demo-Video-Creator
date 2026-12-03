// Records the CodeAssist docs-viewer clips (eShop's generated docs, served read-only on :4173)
// into studio/public/footage/codeassist/*.mp4.  Usage: node capture/codeassist-viewer.mjs [clip ...]
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from './lib/stage.mjs';
import {startRecording} from './lib/recorder.mjs';

const V = process.env.VIEWER_URL || 'http://127.0.0.1:4173/.codeassist/viewer/';
const OUT = new URL('../studio/public/footage/codeassist/', import.meta.url);
fs.mkdirSync(OUT, {recursive: true});

/** Smoothly scroll the viewer's <main> scroll container to `y` (css px) over `ms`. */
const scrollMain = (page, y, ms = 1400) =>
  page.evaluate(
    ([target, dur]) =>
      new Promise((resolve) => {
        const el = document.querySelector('main.main') || document.scrollingElement;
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
    [y, ms],
  );

const openDoc = async (s, id, ms = 800) => {
  const link = s.page.locator(`a[href="#/${id}"]`).first();
  await link.scrollIntoViewIfNeeded(); // sidebar entries further down the list are off-screen
  await s.wait(250);
  await s.click(link, {ms});
  await s.wait(2200); // fetch + markdown + mermaid render
};

const CLIPS = {
  // Registry overview: 25 documents, 8 types, 55 story points.
  async overview(s) {
    await s.page.goto(V, {waitUntil: 'networkidle'});
    await s.wait(1200);
    await s.move(900, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(500);
    await s.hover(s.page.getByText(/^documents$/i).first(), 800);
    await s.wait(300);
    await s.hover(s.page.getByText(/^story points$/i).first(), 800);
    await s.wait(500);
    await scrollMain(s.page, 900, 2200);
    await s.wait(800);
    return rec;
  },
  // Architecture doc → container diagram → sequence diagram.
  async architecture(s) {
    await s.page.goto(V, {waitUntil: 'networkidle'});
    await s.wait(1000);
    await s.move(200, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(300);
    await openDoc(s, '005');
    await scrollMain(s.page, 700, 1300);
    await s.wait(1600);
    await scrollMain(s.page, 3420, 1800);
    await s.wait(3000);
    await scrollMain(s.page, 7880, 1800);
    await s.wait(2500);
    return rec;
  },
  // Low-level design + API spec.
  async lld(s) {
    await s.page.goto(V, {waitUntil: 'networkidle'});
    await s.wait(1000);
    await s.move(200, 400, 10);
    const rec = await startRecording(s.page);
    await s.wait(300);
    await openDoc(s, '004');
    await scrollMain(s.page, 1400, 2200);
    await s.wait(1500);
    await openDoc(s, '003');
    await scrollMain(s.page, 900, 1800);
    await s.wait(1500);
    return rec;
  },
  // BRS with its order-flow diagram.
  async brs(s) {
    await s.page.goto(`${V}#/002`, {waitUntil: 'networkidle'});
    await s.wait(2500);
    await s.move(900, 400, 10);
    const rec = await startRecording(s.page);
    await s.wait(800);
    await scrollMain(s.page, 4720, 2600);
    await s.wait(2600);
    return rec;
  },
  // Agile chain: Epic → user stories → functional story → story points with evidence.
  async agile(s) {
    await s.page.goto(V, {waitUntil: 'networkidle'});
    await s.wait(1000);
    await s.move(200, 400, 10);
    const rec = await startRecording(s.page);
    await s.wait(300);
    await openDoc(s, '006');
    await scrollMain(s.page, 500, 1200);
    await s.wait(900);
    await openDoc(s, '007');
    await s.wait(500);
    await openDoc(s, '008');
    await scrollMain(s.page, 600, 1400);
    await s.wait(900);
    await openDoc(s, '018');
    await scrollMain(s.page, 380, 1400);
    await s.wait(2600);
    return rec;
  },
};

const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(CLIPS)) {
  const s = await launch();
  try {
    const rec = await CLIPS[name](s);
    const info = await rec.stop(fileURLToPath(new URL(`${name}.mp4`, OUT)));
    console.log(`${name}: ${info.seconds.toFixed(1)}s, ${info.frames} frames`);
  } catch (e) {
    console.error(`${name}: FAILED - ${e.message}`);
  } finally {
    await s.browser.close();
  }
}
