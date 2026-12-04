---
name: demo-script
description: Writes narration scripts for software demo videos - use-case story (45-60 s), feature demo (60-90 s) and series teaser (~20 s) - as scene-by-scene JSON (visual, on-screen text, spoken phrases, voice) with word budgets, honest evidence-backed claims and a REVIEW.md for approval. Use when planning or rewriting what a software product's demo or explainer video says (not for videos on non-software topics). For a whole video from scratch, start with make-demo.
license: MIT
allowed-tools: Read Glob Grep
metadata:
  suite: demo-video-studio
  version: 1.2.0
---

# Demo scripts: story, feature demo, teaser

Worked examples (a real 7-video project): `examples/scripts/*.json` and its `REVIEW.md` in this skill's folder.
Read one story and one feature script before writing.

**No workspace (e.g. Claude chat, or scripts only):** produce the JSON files as text/files and write REVIEW.md yourself
in the same table format (Scene · On screen · Voiceover · Visual, plus words and estimated seconds per video). Keep
`{creator}` in outros; it is filled in later. Everything else below applies unchanged.

## Inputs you need
- A **feature inventory** per tool with evidence (file paths, routes, real output) - from the Discover phase.
- Audience (clients? engineers? recruiters?), the tool's one-line value, and 2-3 concrete use cases.
- What can actually be recorded (UI flows, CLI/MCP output) - only script what you can show.

## Formats and budgets (~150 spoken words per minute)

| Kind | Length | Words | Beats |
|---|---|---|---|
| **Use-case story** | 45-60 s | 90-130 | `pain` (relatable problem, a person) -> `meet` ("Meet X") -> 3-4 benefit beats shown on real footage -> `close` (3 badges) -> `outro` |
| **Feature demo** | 60-90 s | 130-210 | `hook` (one bold line) -> `title` (name + what it is) -> 3-5 feature beats (one feature each, numbered "1 · ...") -> `built` (only if the user confirmed it was built with Claude) -> `outro` |
| **Series teaser** | ~20 s | 40-55 | hook -> one beat per tool (name + one line + best frame) -> outro. A separate video. |

Story = why it matters (person, pain, relief). Feature demo = what it does (show, name, prove).
Budgets scale with what is real: a small tool gets fewer beats and a shorter video - **never pad**. Lengths include
visual-only time (scene minimums: 2.5 s for a scene without narration, 3.5 s for the outro).

## File format: `scripts/<n>-<tool>-<kind>.json`
```json
{
  "title": "TaskPilot: use-case story",
  "audience": "Busy professionals juggling tasks",
  "voice": "af_heart",
  "speed": 1.0,
  "scenes": [
    {"id": "pain", "visual": "Whiteboard: frustrated character, messy to-do list, overdue circled.",
     "onscreen": ["Too many tasks?", "Deadlines slipping?"],
     "phrases": ["Too many tasks, and deadlines quietly slipping?"]}
  ]
}
```
- `id`: short, unique; the video spec switches on it. `visual`: what the viewer sees (which scene type, which clip).
- `minSeconds` (optional): keep the scene on screen at least this long - e.g. `"minSeconds": 7` to let a clip play out.
- `onscreen`: 1-3 short lines (aim for 3-6 words, at most ~40 characters) - a summary, not the transcript (captions
  show the words).
- `phrases`: the narration, split into natural breath groups of 4-14 words (review warns above 16). Each phrase becomes one caption and one
  TTS call, so timings are exact. `[]` = a visual-only beat (shown 2.5 s unless `minSeconds`).
- Write numbers and symbols as spoken: "fifty percent", "about a thousand euros", "version two" - not `50%`, `~€1k`,
  `v2`. No emoji in phrases (fine in on-screen text).
- `voice`: Kokoro voice. If omitted, `tts.py` uses `demo.config.json` `voices` by file name (`-story`, `-features`,
  `-teaser`): stories `af_heart` (warm), feature demos and teaser `am_michael` (clear). Others: `af_bella`, `af_nicole`,
  `am_adam`, `bf_emma`, `bm_george`. (Some example scripts override the default on purpose.)
- The **outro** scene uses `"onscreen": ["{creator}", "<call to action>"]`. `{creator}` becomes "Built by <name>"
  from `demo.config.json`; if the name is blank the tool's name heads the card instead. Pick a CTA that fits who is
  posting ("I build AI-powered tools — let's talk" for a builder; "Try it: <tool>.dev" for a product).
- Number files per tool (`1-...`, `2-...`, story before features); the teaser gets the last number. The posting
  order is decided in demo-social (teaser first).

## Writing rules (from real reviews)
1. **Every claim is backed** by code you read or output you captured. No invented numbers, customers or benchmarks.
   If you cannot show it, cut it.
2. **No counts that go stale** (number of plans, tests, skills, commits) - say what it does instead.
3. **Model honesty:** if the app normally runs on a local model but you recorded it with Claude, the on-screen
   label says so ("recorded with Claude · runs offline with Ollama"). Don't imply features the user doesn't have.
4. **No "coming this week" / "stay tuned" lines** unless the user asks for them.
5. Speak to one person ("you"), short sentences, active verbs. One idea per scene.
6. Names the phonemizer will mangle: add spoken forms to `scripts/pronunciations.json`, e.g.
   `{"TaskPilot": "Task Pilot", "Jira": "JEE-ruh", "LLD": "L L D"}` (audio only - captions keep the spelling).
   Common acronyms (API, MCP, SDK, CSV, UI...) are covered by default.
7. "Built with Claude" beats only when the user confirmed it: describe how Claude helped honestly (designed, coded,
   tested with), no counts. Otherwise end the feature list with a closing benefit instead.

## Review loop
```
node tools/review.mjs        # -> scripts/REVIEW.md + word counts / estimated seconds per video (sample skipped)
```
`review.mjs` also lists what to fix: phrases over 16 words, symbols or number ranges the voice may misread, on-screen
lines over 40 characters, more than 3 on-screen lines or 4 badges, and videos over budget (or more than 10 s under
it). Fix those first, then send `scripts/REVIEW.md` to the user and ask for approval or edits. Apply edits in the
JSON (single source of truth) and rebuild REVIEW.md. Do not start capture until scripts are approved - the
script decides which clips to record.

## Checks before handing off
- Durations within budget (`review.mjs` output). Each feature beat has a clip or a real-output replay planned.
- `onscreen` lines fit: <= 3 lines, <= ~40 characters per line (review.mjs warns above 40, 44 for the outro).
- Every outro uses `{creator}`; no personal names hard-coded in scripts.
