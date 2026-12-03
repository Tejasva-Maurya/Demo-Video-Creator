// Records the fictional sample app (capture/sample-app/index.html) into studio/public/footage/sample/dashboard.mp4.
// Used by the sample video, the design previews and the setup self-test. Usage: node capture/sample.mjs
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {launch} from './lib/stage.mjs';
import {startRecording} from './lib/recorder.mjs';

const page = pathToFileURL(new URL('./sample-app/index.html', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')).href;
const OUT = new URL('../studio/public/footage/sample/', import.meta.url);
fs.mkdirSync(OUT, {recursive: true});

const s = await launch();
try {
  await s.page.goto(page, {waitUntil: 'load'});
  await s.move(700, 300, 10);
  const rec = await startRecording(s.page);
  await s.wait(600);
  await s.hover(s.page.locator('#stat-late'), 900);
  await s.wait(500);
  await s.hover(s.page.locator('#task-late'), 800);
  await s.wait(500);
  await s.click(s.page.locator('#btn-plan'), {ms: 900});
  await s.wait(4800);
  const info = await rec.stop(new URL('dashboard.mp4', OUT).pathname.replace(/^\/(\w:)/, '$1'));
  console.log(`sample clip: ${info.seconds.toFixed(1)}s, ${info.frames} frames -> studio/public/footage/sample/dashboard.mp4`);
} finally {
  await s.browser.close();
}
