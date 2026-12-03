---
name: demo-script
description: Writes narration scripts for software demo videos - use-case story (45-60 s), feature demo (75-90 s) and series teaser (~20 s) - as scene-by-scene JSON (visual, on-screen text, spoken phrases, voice) with word budgets, honest evidence-backed claims and a REVIEW.md for approval. Use when planning or rewriting what a demo, explainer or LinkedIn product video says.
license: MIT
allowed-tools: Bash Read Write Edit Glob Grep AskUserQuestion
metadata:
  suite: demo-video-studio
  version: 1.1.0
---

# Demo scripts: story, feature demo, teaser

KIT = `${CLAUDE_SKILL_DIR}/../demo-setup/kit`. Worked examples (a real 7-video project):
`${CLAUDE_SKILL_DIR}/examples/scripts/*.json` and its `REVIEW.md`. Read one story and one feature script before writing.

Works without the rest of the pipeline too (e.g. in Claude chat): the output is just JSON + Markdown.

## Inputs you need
- A **feature inventory** per tool with evidence (file paths, routes, real output) - from the Discover phase.
- Audience (clients? engineers? recruiters?), the tool's one-line value, and 2-3 concrete use cases.
- What can actually be recorded (UI flows, CLI/MCP output) - only script what you can show.

## Formats and budgets (~150 spoken words per minute)

| Kind | Length | Words | Beats |
|---|---|---|---|
| **Use-case story** | 45-60 s | 90-130 | `pain` (relatable problem, a person) -> `meet` ("Meet X") -> 3-4 benefit beats shown on real footage -> `close` (3 badges) -> `outro` |
| **Feature demo** | 75-90 s | 160-210 | `hook` (one bold line) -> `title` (name + what it is) -> 4-5 feature beats (one feature each, numbered "1 · ...") -> `built` (built with Claude, honest) -> `outro` |
| **Series teaser** | ~20 s | 40-55 | hook -> one beat per tool (name + one line + best frame) -> outro. A separate video. |

Story = why it matters (person, pain, relief). Feature demo = what it does (show, name, prove).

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
- `onscreen`: 1-3 short lines (<= 6 words each) - a summary, not the transcript (captions show the words).
- `phrases`: the narration, split into natural breath groups of 4-14 words. Each phrase becomes one caption and one
  TTS call, so timings are exact.
- `voice`: Kokoro voice. If omitted, `tts.py` uses `demo.config.json` `voices` by file name (`-story`, `-features`,
  `-teaser`): stories `af_heart` (warm), feature demos and teaser `am_michael` (clear). Others: `af_bella`, `af_nicole`,
  `am_adam`, `bf_emma`, `bm_george`. (Some example scripts override the default on purpose.)
- The **outro** scene uses `"onscreen": ["{creator}", "I build AI-powered tools — let's talk"]`. `{creator}` becomes
  "Built by <name>" from `demo.config.json`; if the name is blank the line is dropped.
- Number files in posting order (`1-...`, `2-...`); the teaser last.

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
7. "Built with Claude" beats: describe how Claude helped honestly (designed, coded, tested with), no counts.

## Review loop
```
node tools/review.mjs        # -> scripts/REVIEW.md + word counts / estimated seconds per video (sample skipped)
```
Send `scripts/REVIEW.md` to the user, flag any video over budget, and ask for approval or edits. Apply edits in
the JSON (single source of truth) and rebuild REVIEW.md. Do not start capture until scripts are approved - the
script decides which clips to record.

## Checks before handing off
- Durations within budget (`review.mjs` output). Each feature beat has a clip or a real-output replay planned.
- `onscreen` lines fit: <= 3 lines, <= ~28 characters per line for 1:1.
- Every outro uses `{creator}`; no personal names hard-coded in scripts.
