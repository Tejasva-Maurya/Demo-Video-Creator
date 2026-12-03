// Builds scripts/REVIEW.md from every scripts/*.json narration file (for the user's approval) and prints word counts.
// Usage (from the workspace): node tools/review.mjs
import fs from 'node:fs';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const WPM = 150; // narration pace used for estimates (real timings come from the voiceover)
const dir = path.join(WORKSPACE, 'scripts');
// 0-sample-story.json (the bundled sample) is left out; pass --include-sample to keep it.
const withSample = process.argv.includes('--include-sample');
const files = fs.readdirSync(dir).filter((f) => /^\d+-.*\.json$/.test(f) && (withSample || !f.startsWith('0-sample-'))).sort();
if (!files.length) {
  console.log('No narration scripts yet in scripts/ (besides the sample). Write scripts/<n>-<tool>-<kind>.json first.');
  process.exit(0);
}
const md = ['# Narration scripts: for review', '',
  'Edit the JSON files (or ask Claude for changes). Lengths are estimates at ~150 words/min; real timings come from the voiceover.', ''];
for (const f of files) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const words = s.scenes.reduce((a, sc) => a + sc.phrases.join(' ').split(/\s+/).filter(Boolean).length, 0);
  md.push(`## ${s.title}`, '', `*Audience:* ${s.audience || '-'} · *Voice:* \`${s.voice}\` · *Narration:* ${words} words ≈ ${Math.round((words / WPM) * 60)} s (plus visual-only beats)`, '',
    '| Scene | On screen | Voiceover | Visual |', '|---|---|---|---|');
  for (const sc of s.scenes) md.push(`| \`${sc.id}\` | ${sc.onscreen.join(' / ')} | ${sc.phrases.join(' ')} | ${sc.visual} |`);
  md.push('');
  console.log(`${f}: ${s.scenes.length} scenes, ${words} words ≈ ${Math.round((words / WPM) * 60)} s`);
}
fs.writeFileSync(path.join(dir, 'REVIEW.md'), md.join('\n'));
console.log(`-> scripts/REVIEW.md`);
