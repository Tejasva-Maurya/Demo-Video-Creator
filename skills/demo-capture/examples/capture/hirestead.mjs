// Records the Hirestead footage clips into studio/public/footage/hirestead/*.mp4 (fictional sandbox data).
// Usage: node capture/hirestead.mjs [clipName ...]   (no args = all clips)
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from './lib/stage.mjs';
import {startRecording} from './lib/recorder.mjs';

const BASE = process.env.HIRESTEAD_URL || 'http://127.0.0.1:8770';
const OUT = new URL('../studio/public/footage/hirestead/', import.meta.url);
fs.mkdirSync(OUT, {recursive: true});

const CLIPS = {
  // Dashboard tour: pipeline counts → due to check → follow-ups → upcoming interviews.
  async dashboard(s) {
    await s.page.goto(`${BASE}/`, {waitUntil: 'networkidle'});
    await s.move(700, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(500);
    await s.hover(s.page.getByText('Active jobs').first(), 900);
    await s.wait(400);
    await s.hover(s.page.getByText('Offer', {exact: true}).first(), 900);
    await s.wait(500);
    await s.hover(s.page.getByText(/Due to check/).first(), 800);
    await s.wait(400);
    await s.hover(s.page.getByText(/Follow-ups due/).first(), 800);
    await s.wait(500);
    await s.scroll(380, 1100);
    await s.wait(300);
    await s.hover(s.page.getByText(/Upcoming interviews/).first(), 800);
    await s.wait(900);
    return rec;
  },
  // Companies watchlist, then the jobs list with statuses and match %.
  async companies(s) {
    await s.page.goto(`${BASE}/companies`, {waitUntil: 'networkidle'});
    await s.move(600, 250, 10);
    const rec = await startRecording(s.page);
    await s.wait(600);
    await s.hover(s.page.getByText('Lumen Robotics').first(), 900);
    await s.wait(500);
    await s.hover(s.page.getByText('Atlas Mobility').first(), 700);
    await s.wait(500);
    await s.click(s.page.getByText('Jobs', {exact: true}).first(), {ms: 800});
    await s.page.waitForLoadState('networkidle');
    await s.wait(700);
    await s.hover(s.page.getByText('Offer', {exact: true}).first(), 800);
    await s.wait(400);
    await s.hover(s.page.getByText('100 %').first(), 900);
    await s.wait(900);
    return rec;
  },
  // Jobs list → open "Senior Python Engineer" → skill match card → missing skills.
  async skillmatch(s) {
    await s.page.goto(`${BASE}/jobs`, {waitUntil: 'networkidle'});
    await s.move(900, 500, 10);
    const rec = await startRecording(s.page);
    await s.wait(500);
    const row = s.page.getByText('Senior Python Engineer').first();
    await s.hover(row, 900);
    await s.wait(300);
    await s.click(row, {ms: 200, pause: 100}); // select the row…
    await s.wait(400);
    await s.click(s.page.getByRole('button', {name: /open$/i}).first(), {ms: 800}); // …then OPEN
    await s.page.waitForURL(/\/job\//, {timeout: 5000}).catch(() => {});
    await s.page.waitForLoadState('networkidle');
    await s.wait(900);
    await s.hover(s.page.getByText('Skill match').first(), 1000);
    await s.wait(500);
    await s.hover(s.page.getByText('78 %').first(), 600);
    await s.wait(500);
    await s.hover(s.page.getByText('Kafka').last(), 800);
    await s.wait(400);
    await s.hover(s.page.getByText('Terraform').last(), 500);
    await s.wait(1000);
    return rec;
  },
  // Job timeline: interview, status history, add-to-calendar button.
  async timeline(s) {
    await s.page.goto(`${BASE}/job/1`, {waitUntil: 'networkidle'});
    await s.move(800, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(500);
    await s.hover(s.page.getByText(/Round 2/).first(), 900);
    await s.wait(500);
    await s.hover(s.page.getByText('Interviewing', {exact: true}).last(), 700);
    await s.wait(400);
    await s.hover(s.page.getByText(/Recruiter call/).first(), 700);
    await s.wait(400);
    await s.hover(s.page.getByText(/NEXT ACTION/i).first(), 800);
    await s.wait(1000);
    return rec;
  },
  // Career profile, then the printable master CV.
  async profile(s) {
    await s.page.goto(`${BASE}/profile`, {waitUntil: 'networkidle'});
    await s.move(800, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(700);
    await s.scroll(420, 1400);
    await s.wait(600);
    await s.scroll(420, 1400);
    await s.wait(500);
    await s.page.goto(`${BASE}/profile/cv`, {waitUntil: 'networkidle'});
    await s.wait(900);
    await s.scroll(380, 1500);
    await s.wait(900);
    return rec;
  },
  // Write with AI (Claude via the Console login): cover letter → cost & "show prompt" → draft with fact check.
  async ai(s) {
    await s.page.goto(`${BASE}/job/1`, {waitUntil: 'networkidle'});
    await s.wait(800);
    await s.move(900, 400, 10);
    const rec = await startRecording(s.page);
    await s.wait(500);
    await s.hover(s.page.getByText('Write with AI').first(), 900);
    await s.wait(500);
    await s.click(s.page.getByRole('button', {name: /cover letter/i}).first(), {ms: 800});
    await s.page.locator('[data-test="ai-go"]').waitFor({state: 'visible', timeout: 15000});
    await s.wait(1400);
    await s.click(s.page.getByText(/Show prompt/).first(), {ms: 800});
    await s.wait(1800);
    await s.click(s.page.getByText(/Show prompt/).first(), {ms: 500});
    await s.wait(500);
    await s.click(s.page.locator('[data-test="ai-go"]'), {ms: 800});
    // Claude writes the draft; the editor dialog opens with the text and the fact check.
    await s.page.locator('[data-test="ai-save"]').waitFor({state: 'visible', timeout: 180000});
    await s.wait(2500);
    await s.scroll(350, 1400);
    await s.wait(2500);
    return rec;
  },
  // Contacts with LinkedIn search links, then the Export menu.
  async contacts(s) {
    await s.page.goto(`${BASE}/contacts`, {waitUntil: 'networkidle'});
    await s.move(700, 300, 10);
    const rec = await startRecording(s.page);
    await s.wait(600);
    await s.hover(s.page.getByText('Priya Raman').first(), 900);
    await s.wait(500);
    await s.hover(s.page.getByText('Arjun Mehta').first(), 700);
    await s.wait(500);
    await s.click(s.page.getByText('Export', {exact: true}).first(), {ms: 900});
    await s.wait(1500);
    return rec;
  },
};

const wanted = process.argv.slice(2);
const names = wanted.length ? wanted : Object.keys(CLIPS);
for (const name of names) {
  const s = await launch({hideTextPrefixes: ['Data: ']});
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
