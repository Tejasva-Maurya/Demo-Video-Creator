# Narration scripts — for review

Edit the JSON files (or tell me changes). Lengths are estimates at ~150 words/min; real timings come from the voiceover.
Voices: `am_michael` (male) / `af_heart` (female), both local Kokoro voices; easy to swap per video.

## CodeAssist — use-case story

*Audience:* Tech leads, architects, BAs and QA inheriting legacy code · *Voice:* `am_michael` · *Narration:* 90 words ≈ 36 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `pain` | Legacy code. No docs. / Tokens burning / Answers… made up? | Inherited a legacy codebase that nobody documented? Burning AI tokens just to make the model read it… …and still getting answers it made up? | Whiteboard doodle: tired developer under a tower of code files; a token meter spinning into the red; an AI bot's speech bubble with a made-up fact crossed out. |
| `meet` | Meet CodeAssist | Meet CodeAssist. It indexes your repository once, into a code graph your AI can query. | Sketchy wipe into the CodeAssist title card (hand-drawn underline), then the eShop docs viewer opens. |
| `ask` | Ask anything / Every claim cited | Ask anything about the code, and every answer comes with citations from the source. | Animated Claude Code chat: question, CodeAssist tool calls, answer with file and line citations circled in rough marker. |
| `docs` | Architecture → LLD → API specs | From high-level architecture… to low-level design and API specs. | Docs viewer: Architecture doc with a C4 / Mermaid diagram drawing in; quick flips to LLD and API spec. |
| `agile` | BRS → Epics → Jira-ready stories / Story points with evidence | From business requirements… to epics and Jira-ready stories, with story points backed by evidence. | Viewer: BRS → Epic → user stories → story points; hand-drawn arrows link them; a 'CSV → Jira' doodle. |
| `close` | Fewer tokens / Every claim cited / Near-zero hallucination | Fewer tokens. Every claim cited. Near-zero hallucination. | Three stamped badges drop in: Fewer tokens · Every claim cited · Near-zero hallucination. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Want this for your codebase? Let's talk. | Outro card with LinkedIn / GitHub. |

## CodeAssist — feature demo

*Audience:* Engineers and clients evaluating AI-assisted reverse engineering · *Voice:* `am_michael` · *Narration:* 164 words ≈ 66 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `hook` | Understand any codebase — without reading all of it | What if your AI could understand a huge codebase, without reading every file? | Kinetic headline over a blurred, huge code tree. |
| `title` | CodeAssist / An MCP server for Claude | This is CodeAssist, an MCP server that plugs straight into Claude. | Title card: CodeAssist · An MCP server for Claude. |
| `index` | 1 · Index once / C#, Java, TypeScript, SQL, JSON, XML… | Step one: index the repository once. It parses the code into a graph of classes, methods and dependencies, plus a searchable store of comments and docs. | Animated terminal: indexer run → doodle diagram: files → code graph + vector store. |
| `tokens` | Targeted queries, not whole files / = fewer tokens | Instead of pasting whole files into the chat, Claude asks the graph exactly what it needs. That saves tokens on every question. | Split doodle: left 'read every file' (token meter maxed); right 'targeted graph queries' (meter low). |
| `blast` | Blast-radius analysis / Cited from source | Ask what breaks if you change a service, and get the full blast radius, with every result traced back to the code. | Animated chat: 'What breaks if I change the basket service?' → find_affected_nodes → impacted list, citations circled. |
| `docs` | Architecture · LLD · API specs | Generate architecture documents with diagrams, low-level designs and API specs, using standard templates. | Docs viewer: Architecture with a C4 diagram drawing in → LLD → API spec. |
| `agile` | BRS → Epics → Stories → Story points / Jira / Azure DevOps CSV | Turn it into a business requirements spec, epics, user stories and story points, ready to import into Jira or Azure DevOps. | Viewer: BRS → Epic → user stories → functional story → story points (55 points stat). |
| `trust` | No citation, no claim | Every conclusion must cite the graph or the source, so hallucinations drop to near zero. | Rough-marker callout on a citation; stamp 'Near-zero hallucination'. |
| `built` | Built with Claude / planned · built · tested | And yes, I built it with Claude, plan by plan, test by test. | Montage: skills folder, numbered plans, test files; words pop in: planned · built · tested. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Have a legacy system to untangle? Let's talk. | Outro card. |

## Hirestead — use-case story

*Audience:* Job seekers juggling many applications · *Voice:* `af_heart` · *Narration:* 97 words ≈ 39 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `pain` | Applications in Excel? / Missed follow-ups? | Still tracking job applications in a messy Excel sheet? Forgot which company you applied to… or when to follow up? | Whiteboard doodle: job seeker drowning in a giant messy spreadsheet; sticky notes flying; a missed date circled. |
| `meet` | Meet Hirestead | Meet Hirestead, built to fix exactly that. | The spreadsheet crumples into a ball → Hirestead dashboard. |
| `track` | Target companies → every application tracked | From your list of target companies and roles… to every application, status and interview, in one place. | Companies watchlist + 'Due to check' → Jobs list with statuses; doodle arrows. |
| `profile` | One profile → a tailored CV for every role | Keep one career profile, and get a tailored CV for every role, with a skill match on each job. | Career profile → master CV; then a job's skill match '7 of 9 · missing Kafka, Terraform' circled. |
| `ai` | Cover letters & LinkedIn notes / Invented facts get flagged | Write cover letters and LinkedIn notes from your real experience. Anything invented gets flagged. | Write with AI: cover letter appears; the fact-check flag is highlighted in rough marker. |
| `never-miss` | Never miss a follow-up | And never miss a follow-up or an interview again. | Dashboard: follow-ups due, upcoming interviews, 'Add to calendar' click. |
| `close` | Private · Local · Open source | Private. Local. Open source. | Badges: Private · Local · Open source. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Built with AI, for your job hunt. | Outro card. |

## Hirestead — feature demo

*Audience:* Job seekers, recruiters, potential clients · *Voice:* `af_heart` · *Narration:* 138 words ≈ 55 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `hook` | Your whole job search. One private app. | Your whole job search, in one private app. | Kinetic headline. |
| `title` | Hirestead | This is Hirestead. | Title card: Hirestead · local job-search tracker. |
| `dashboard` | Today at a glance | The dashboard shows today at a glance: your pipeline, follow-ups due, and upcoming interviews. | Dashboard tour: pipeline counts, due to check, follow-ups, upcoming interviews. |
| `jobs` | Skill match on every job / 7 of 9 · missing: Kafka, Terraform | Every job gets a skill match against your profile: seven of nine skills, missing Kafka and Terraform. | Jobs table → open Senior Python Engineer; skill match 7 of 9, missing Kafka & Terraform circled. |
| `timeline` | Timeline + calendar invites | Status changes are logged automatically, and interviews go straight to your calendar. | Job timeline: status history, interview, 'Add to calendar' (.ics). |
| `ai` | Write with AI / Written only from your profile | Write with AI drafts a tailored CV, cover letter or LinkedIn note, using only facts from your profile. If a number is invented, it's flagged. | Write with AI → cover letter generated with Claude; fact-check flag; 'Show prompt'. |
| `profile` | Career profile / Import from LinkedIn → master CV | Import your LinkedIn data to fill your career profile in seconds, and print a polished master CV. | Career profile: experience, years used per skill; LinkedIn import; master CV preview. |
| `watch` | Watchlist · Contacts · Excel export | Watch careers pages, keep recruiter contacts, and export everything to Excel. | Companies watchlist with check-every-N-days; contacts with one-click LinkedIn search; Excel export. |
| `private` | Your data stays on your PC | Your data stays on your PC. AI is off until you turn it on. | Doodle lock around a laptop: 'One SQLite file on your PC'. |
| `built` | Built with Claude / designed · built · tested | Designed and built with Claude, from architecture decisions to tests. | Montage: CLAUDE.md, decision records, plans, tests; words pop in: designed · built · tested. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Need a tool like this? Let's talk. | Outro card. |

## NovelForge AI — use-case story

*Audience:* Light-novel readers and aspiring writers · *Voice:* `af_heart` · *Narration:* 83 words ≈ 33 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `pain` | Read every light novel? / Your own story… blank page? | Read so many light novels you want to write your own? But you don't know where to start? | Whiteboard doodle: reader surrounded by stacks of light novels; thought bubble with their own story; a blank page with a blinking cursor. |
| `meet` | Meet NovelForge AI | Meet NovelForge AI. | The blank page morphs into NovelForge AI (purple/gold). |
| `plot` | Give it a rough plot… | Give it a rough idea for the chapter… | Typing a rough one-line plot with an @mention. |
| `write` | …it writes the chapter | …and it writes the whole chapter for you: scenes, dialogue, emotion, and a hook at the end. | Generate → pipeline steps light up → chapter streams in word by word. |
| `world` | Characters · Locations · World / Created & kept consistent | New characters, locations and world rules are created for you, and kept consistent from chapter to chapter. | Character and location cards appear in the side panels; world settings panel. |
| `polish` | Rewrite any passage / Every version saved · Export | Rewrite any passage, keep every version, and export your novel. | Select a passage → AI rewrite; history list; export. |
| `close` | Your story, written with you. | Your story, written with you. | Open-book doodle with sparkles; small honest note: 'Recorded with Claude · also runs offline with Ollama'. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Built with AI, for storytellers. | Outro card. |

## NovelForge AI — feature demo

*Audience:* Writers, AI enthusiasts, potential clients · *Voice:* `af_heart` · *Narration:* 129 words ≈ 52 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `hook` | From a one-line plot to a full chapter | From a one-line plot, to a full light-novel chapter. | Kinetic headline over a purple glow. |
| `title` | NovelForge AI | This is NovelForge AI. | Title card: NovelForge AI. |
| `plot` | @ mentions keep names exact | Describe the chapter, and use at-mentions so the AI uses your characters exactly. | Plot Writing tab: type a plot; the @ mention picker inserts a character. |
| `pipeline` | 7-step AI pipeline | A seven-step pipeline analyses the plot, finds characters and places, builds their profiles, and prepares the context. | Generate → doodle overlay numbers the 7 pipeline steps as they happen. |
| `stream` | Live streaming | Then you watch the chapter write itself, word by word. | Chapter streams in live, word by word. |
| `profiles` | Auto-built character & location profiles | New characters and locations get their own profiles automatically, with backstory and relationships. | Character and location side panels fill; open a character card. |
| `review` | Draft review + AI rewrite | Review the draft, select any passage, and let the AI rewrite it the way you want. | Draft review: select a passage → 'make it more tense' → replaced; approve. |
| `history` | History · Versions · Export | Every chapter keeps its prompt and older versions, and the whole novel exports in one click. | History: chapter list, the prompt used, regenerate, versions; Export menu. |
| `models` | Runs on local or cloud models | This demo runs on Claude, and the same app runs fully offline with local models. | Settings: model list showing claude-opus-5-5; note 'Recorded with Claude · also runs fully offline with Ollama'. |
| `built` | Built with Claude / planned · written · tested | Built with Claude, iteration by iteration. | Montage: CLAUDE.md, hooks, numbered plans, CI; words pop in: planned · written · tested. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Have an idea for an AI tool? Let's build it. | Outro card. |

## Series teaser — 3 tools I built with AI

*Audience:* LinkedIn network; portfolio opener · *Voice:* `am_michael` · *Narration:* 27 words ≈ 11 s (plus visual-only beats)

| Scene | On screen | Voiceover | Visual |
|---|---|---|---|
| `hook` | 3 tools. Built with AI. | Three tools. All built with AI. | A hand-drawn '3' scribbles in. |
| `codeassist` | CodeAssist — understand any codebase | CodeAssist, to understand any codebase. | Quick flash: CodeAssist diagram + citation callout. |
| `hirestead` | Hirestead — run your job search | Hirestead, to run your job search. | Quick flash: Hirestead dashboard + skill match. |
| `novelforge` | NovelForge AI — write your own novel | NovelForge, to write your own novel. | Quick flash: NovelForge streaming chapter. |
| `outro` | {creator} / I build AI-powered tools — let's talk | Let's build something together. | Outro card. |
