// Records the NovelForge footage (sandbox copy on :8010, running on Claude through tools/ollama_claude_bridge.py)
// into studio/public/footage/novelforge/*.mp4.   Usage: node capture/novelforge.mjs <clip> [clip ...]
// Clips run against live state, in this order: generate → review → tour → settings.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from './lib/stage.mjs';
import {startRecording} from './lib/recorder.mjs';

const BASE = process.env.NOVELFORGE_URL || 'http://127.0.0.1:8010';
const OUT = new URL('../studio/public/footage/novelforge/', import.meta.url);
fs.mkdirSync(OUT, {recursive: true});
const outPath = (name) => fileURLToPath(new URL(`${name}.mp4`, OUT));

const PLOT_BEFORE = 'Following the lantern\'s light, ';
const MENTION = 'Ari'; // typed after "@": picks the existing Aria character from the mention list
const PLOT_AFTER =
  ' slips out of the Archive and down to the Clocktower Market, where a masked thief named Kael claims the lantern ' +
  'stole his memories. Archive wardens close in, and the two must flee across the rooftops together.';

const CLIPS = {
  // Type a plot with an @-mention, press Generate, record the pipeline + streaming until the draft is ready.
  async generate(s) {
    await s.page.goto(BASE, {waitUntil: 'networkidle'});
    await s.wait(800);
    await s.move(700, 300, 10);
    const rec = await startRecording(s.page, {quality: 88});
    await s.wait(500);
    await s.click(s.page.locator('#plot-input'), {ms: 800});
    await s.type(PLOT_BEFORE, 40);
    await s.type('@' + MENTION, 110);
    await s.page.locator('#mention-list').waitFor({state: 'visible', timeout: 5000});
    await s.wait(700);
    await s.page.keyboard.press('Enter');
    await s.type(PLOT_AFTER, 18);
    await s.wait(600);
    await s.click(s.page.locator('#btn-generate'), {ms: 900});
    // Pipeline + streaming; Claude writes ~2000 words. Stop once the editable draft appears.
    await s.page.locator('#draft-panel').waitFor({state: 'visible', timeout: 10 * 60 * 1000});
    await s.wait(1500);
    await s.scroll(500, 1600);
    await s.wait(1200);
    return rec;
  },
  // Select a passage in the draft, ask for a rewrite, then approve & save.
  async review(s) {
    await s.page.goto(BASE, {waitUntil: 'networkidle'});
    await s.page.locator('#draft-panel').waitFor({state: 'visible', timeout: 15000});
    await s.page.locator('#draft-editor').scrollIntoViewIfNeeded();
    await s.wait(800);
    await s.move(700, 400, 10);
    const rec = await startRecording(s.page, {quality: 88});
    await s.wait(500);
    // Select the second paragraph (selection is set programmatically, then shown by the app's own highlight).
    await s.hover(s.page.locator('#draft-editor'), 800);
    await s.page.evaluate(() => {
      const ed = document.getElementById('draft-editor');
      const text = ed.value;
      const paras = [...text.matchAll(/[^\n]+/g)].filter((m) => m[0].length > 160);
      const p = paras[Math.min(2, paras.length - 1)];
      ed.focus();
      ed.setSelectionRange(p.index, p.index + p[0].length);
      ed.scrollTop = Math.max((p.index / text.length) * ed.scrollHeight - 80, 0); // keep the selection in sight
      ed.dispatchEvent(new Event('select', {bubbles: true}));
      ed.dispatchEvent(new KeyboardEvent('keyup', {bubbles: true}));
      ed.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
    });
    await s.wait(900);
    await s.click(s.page.locator('#draft-instruction'), {ms: 800});
    await s.type('make it more tense, with shorter sentences', 35);
    await s.wait(500);
    await s.click(s.page.locator('#btn-draft-rewrite'), {ms: 700});
    // While the rewrite runs the app disables its draft buttons; wait for Approve to go off, then on again.
    await s.page.waitForFunction(() => document.getElementById('btn-draft-approve').disabled, null, {timeout: 15000, polling: 100}).catch(() => {});
    await s.page.waitForFunction(() => !document.getElementById('btn-draft-approve').disabled, null, {timeout: 180000, polling: 300});
    await s.wait(2500);
    await s.click(s.page.locator('#btn-draft-approve'), {ms: 900});
    await s.page.locator('#draft-panel').waitFor({state: 'hidden', timeout: 5 * 60 * 1000});
    await s.wait(2500);
    return rec;
  },
  // Character profile, locations, chapter history and export.
  async tour(s) {
    await s.page.goto(BASE, {waitUntil: 'networkidle'});
    await s.wait(1000);
    await s.move(700, 300, 10);
    const rec = await startRecording(s.page, {quality: 88});
    await s.wait(600);
    const firstChar = s.page.locator('#main-cast-list .entity-card').first();
    await s.click(firstChar, {ms: 900});
    await s.page.locator('#modal-profile').waitFor({state: 'visible', timeout: 8000}).catch(() => {});
    await s.wait(2500);
    await s.scroll(400, 1400);
    await s.wait(1200);
    await s.page.keyboard.press('Escape');
    await s.wait(700);
    const pill = s.page.locator('#history-pills .chapter-pill').last(); // newest chapter
    await s.click(pill, {ms: 900});
    await s.wait(2600);
    await s.scroll(500, 1500);
    await s.wait(1000);
    await s.page.keyboard.press('Escape');
    await s.wait(700);
    await s.click(s.page.locator('#btn-export'), {ms: 900});
    await s.wait(1800);
    return rec;
  },
  // Settings: the model pickers show the Claude model served by the bridge.
  async settings(s) {
    await s.page.goto(BASE, {waitUntil: 'networkidle'});
    await s.wait(1000);
    await s.move(700, 300, 10);
    const rec = await startRecording(s.page, {quality: 88});
    await s.wait(500);
    await s.click(s.page.locator('#btn-settings'), {ms: 900});
    await s.wait(1200);
    await s.hover(s.page.locator('#meta-writer-model'), 900);
    await s.wait(2200);
    return rec;
  },
};

const names = process.argv.slice(2);
if (!names.length) {
  console.error('Usage: node capture/novelforge.mjs <generate|review|tour|settings> ...');
  process.exit(1);
}
for (const name of names) {
  const s = await launch();
  try {
    const rec = await CLIPS[name](s);
    const info = await rec.stop(outPath(name));
    console.log(`${name}: ${info.seconds.toFixed(1)}s, ${info.frames} frames`);
  } catch (e) {
    console.error(`${name}: FAILED - ${e.message}`);
  } finally {
    await s.browser.close();
  }
}
