// Builds scripts/REVIEW.md from every scripts/*.json narration file (for the user's approval), prints word counts and
// warns about things that render or sound badly (checked here so they are fixed in the script, not found in renders).
// Usage (from the workspace): node tools/review.mjs [--include-sample]
import fs from 'node:fs';
import path from 'node:path';
import {WORKSPACE} from './lib/config.mjs';

const WPM = 150; // narration pace used for estimates (real timings come from the voiceover)
// Target lengths in seconds per kind (from the file name suffix). Small tools may be shorter - never pad.
const BUDGET = {story: [45, 60], features: [60, 90], teaser: [15, 25]};
const dir = path.join(WORKSPACE, 'scripts');
const withSample = process.argv.includes('--include-sample');
const files = fs.readdirSync(dir).filter((f) => /^\d+-.*\.json$/.test(f) && (withSample || !f.startsWith('0-sample-'))).sort();
if (!files.length) {
  console.log('No narration scripts yet in scripts/ (besides the sample). Write scripts/<n>-<tool>-<kind>.json first.');
  process.exit(0);
}
// Characters the voice reads out oddly or spells (write numbers and symbols the way they are spoken).
const ODD = /[→←↔≈≠≤≥×÷±%$€£¥&@#*/\\|<>~^_=+{}[\]]|\p{Extended_Pictographic}|\d[\d,.]*\s*[kKmM]\b|\b\d{1,2}(am|pm)\b|\bv\d|\d\s*[–—]\s*\d/u;
const words = (t) => t.split(/\s+/).filter(Boolean).length;

const md = ['# Narration scripts: for review', '',
  'Edit the JSON files (or ask Claude for changes). Lengths are estimates at ~150 words/min plus scene minimums; real timings come from the voiceover.', ''];
let warnings = 0;
for (const f of files) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const kind = (f.match(/-(story|features|teaser)\.json$/) || [])[1];
  const total = s.scenes.reduce((a, sc) => a + words(sc.phrases.join(' ')), 0);
  // same floors as the engine: 2.5 s for scenes without narration, 3.5 s outro, minSeconds where given
  const secs = s.scenes.reduce((a, sc) => {
    const vo = (words(sc.phrases.join(' ')) / WPM) * 60 + 0.9;
    const floor = sc.id === 'outro' ? 3.5 : sc.phrases.length ? 1.6 : 2.5;
    return a + Math.max(vo, sc.minSeconds || 0, floor) - 0.4;
  }, 0);
  const warn = [];
  for (const sc of s.scenes) {
    sc.phrases.forEach((p) => {
      if (words(p) > 16) warn.push(`\`${sc.id}\`: phrase of ${words(p)} words - split it (captions run past 2 lines in 1:1 above ~16 words)`);
      if (ODD.test(p)) warn.push(`\`${sc.id}\`: "${p.slice(0, 50)}" has symbols/digits the voice may read oddly - write it as spoken (e.g. "fifty percent")`);
    });
    const maxLen = sc.id === 'outro' ? 44 : 40; // outro lines are centred on their own card and may run longer
    sc.onscreen.filter((l) => l !== '{creator}').forEach((l) => {
      if (l.length > maxLen && !l.includes('·')) warn.push(`\`${sc.id}\`: on-screen line of ${l.length} chars - shorten it (sticky notes and 1:1 layouts crowd above ~40)`);
    });
    if (sc.onscreen.length > 3) warn.push(`\`${sc.id}\`: ${sc.onscreen.length} on-screen lines - use at most 3`);
    const badges = sc.onscreen.length === 1 && sc.onscreen[0].includes('·') ? sc.onscreen[0].split('·').length : 0;
    if (badges > 4) warn.push(`\`${sc.id}\`: ${badges} badges - 3 read best, more than 4 crowd the screen`);
  }
  if (kind && BUDGET[kind]) {
    const [lo, hi] = BUDGET[kind];
    if (secs > hi + 5) warn.push(`about ${Math.round(secs)} s - over the ${lo}-${hi} s ${kind} budget; cut beats`);
    // Under-budget is only mentioned when clearly short (10 s below the range): short is fine for a small tool.
    if (secs < lo - 10) warn.push(`about ${Math.round(secs)} s - under the ${lo}-${hi} s ${kind} budget; fine if the tool is small (do not pad)`);
  }
  warnings += warn.length;
  md.push(`## ${s.title}`, '', `*Audience:* ${s.audience || '-'} · *Voice:* \`${s.voice || '(default for the kind)'}\` · *Narration:* ${total} words · *Length:* about ${Math.round(secs)} s`, '');
  if (warn.length) md.push('**To check:**', ...warn.map((w) => `- ${w}`), '');
  md.push('| Scene | On screen | Voiceover | Visual |', '|---|---|---|---|');
  for (const sc of s.scenes) md.push(`| \`${sc.id}\` | ${sc.onscreen.join(' / ')} | ${sc.phrases.join(' ') || '*(no narration)*'} | ${sc.visual} |`);
  md.push('');
  console.log(`${f}: ${s.scenes.length} scenes, ${total} words, about ${Math.round(secs)} s${warn.length ? ` - ${warn.length} to check:` : ''}`);
  warn.forEach((w) => console.log(`   ! ${w.replace(/`/g, '')}`));
}
fs.writeFileSync(path.join(dir, 'REVIEW.md'), md.join('\n'));
console.log(`-> scripts/REVIEW.md${warnings ? ` (${warnings} item(s) to check, listed in the file too)` : ''}`);
