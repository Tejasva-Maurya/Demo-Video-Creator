# Installing and sharing Demo Video Studio

There are four ways to get the skills to someone. **Route 1 (copy the folders) is the main one** - every other route
ends with the same seven folders in a Claude skills folder. The plugin (route 3b) is optional; no skill depends on it.

> Requirement for every route: keep the **seven folders together** (`make-demo`, `demo-setup`, `demo-design`,
> `demo-script`, `demo-capture`, `demo-produce`, `demo-social`). They find their shared files at `../demo-setup/kit`.

---

## Route 1 - Copy the skills (recommended)

Pick where the skills should be available:
- **All your projects:** `~/.claude/skills/` (Windows: `%USERPROFILE%\.claude\skills\`)
- **One project only** (and shareable with your team through that project's git): `<project>/.claude/skills/`

**Windows (PowerShell)**, from the folder that contains `skills/`:
```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
Copy-Item -Recurse -Force .\skills\* "$HOME\.claude\skills\"
```

**macOS / Linux**:
```bash
mkdir -p ~/.claude/skills
cp -R skills/* ~/.claude/skills/
```

Then start (or restart) Claude Code and type `/make-demo`, or ask "make a demo video of <my tool>".
Check they loaded: type `/` and look for `make-demo`, `demo-setup`, ... in the list.

**Update:** copy the new folders over the old ones (same commands). In existing demo workspaces, refresh the kit
files with `node ~/.claude/skills/demo-setup/kit/scripts/scaffold.mjs <workspace> --update` (your scripts, footage,
specs and config are never overwritten).

**Uninstall:** delete the seven folders from the skills folder.

---

## Route 2 - Share as a zip or folder

1. Zip the `skills/` folder (or the whole repo).
   - Windows: `Compress-Archive -Path .\skills -DestinationPath demo-video-studio-skills.zip`
   - macOS/Linux: `zip -r demo-video-studio-skills.zip skills`
2. Send it (email, chat, shared drive).
3. The recipient unzips it and follows Route 1.

---

## Route 3 - Public GitHub repository

### Publish (once)
```bash
cd demo-video-studio
git init            # if not already a repo
git add . && git commit -m "Demo Video Studio skills"
gh repo create <your-github-user>/demo-video-studio --public --source . --push
#   or create the repo on github.com and:  git remote add origin https://github.com/<your-github-user>/demo-video-studio.git && git push -u origin main
```
Before publishing, double-check nothing personal is in the repo (your workspace and `demo.config.json` are not part of it).

### 3a. Others install by copying (no plugin)
```bash
git clone https://github.com/<your-github-user>/demo-video-studio.git
```
then Route 1. Or download the ZIP from the GitHub page (Code -> Download ZIP).

### 3b. Others install as a plugin (optional)
The repo is also a Claude Code plugin marketplace (`.claude-plugin/marketplace.json`):
```bash
claude plugin marketplace add <your-github-user>/demo-video-studio
claude plugin install demo-video-studio@demo-video-studio
```
Inside Claude Code the same works as `/plugin marketplace add ...` and `/plugin install ...`. One line does both:
`/plugin install demo-video-studio --marketplace <your-github-user>/demo-video-studio` inside Claude Code (2.1.275+), or
`claude plugin install demo-video-studio --marketplace <your-github-user>/demo-video-studio` in a terminal (2.1.292+).
With the plugin, skills are namespaced: `/demo-video-studio:make-demo` (asking in plain words works the same).

**Releasing updates:** bump `version` in `.claude-plugin/plugin.json`, commit, push. Users run
`claude plugin marketplace update demo-video-studio` (then reinstall/update the plugin), or re-copy for Route 1.

---

## Route 4 - Private GitHub repository

Same as Route 3 with `--private`:
```bash
gh repo create <your-github-user>/demo-video-studio --private --source . --push
```
Give people access: GitHub -> repo -> Settings -> Collaborators -> Add people (read access is enough), or add the repo to
a team in your organization.

Collaborators then either:
- clone it with their own GitHub access (`gh auth login` or an SSH key) and follow Route 1, or
- add it as a plugin marketplace: `claude plugin marketplace add <your-github-user>/demo-video-studio`. Claude Code runs
  git non-interactively with the machine's existing credentials, so set them up first:
  - HTTPS: `gh auth login` **and** `gh auth setup-git` (a token in `GITHUB_TOKEN` alone is not used), or
  - SSH: a key without a passphrase prompt (loaded in ssh-agent) and github.com in `known_hosts`.
  Set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` to skip the SSH attempt.

---

## Where the skills work
- **Claude Code (CLI, desktop app, IDE extensions)** on Windows, macOS or Linux: the full pipeline. It needs a
  computer because it drives Chrome, ffmpeg, Node and Python.
- **Claude apps (chat) with skills enabled:** `demo-script` and `demo-social` are useful on their own (scripts and
  captions; both have a "No workspace" section for this). Upload those two folders as skills; the recording and
  rendering skills need Claude Code.
- **Permissions:** the skills pre-approve only reading files. Every shell command (installs, recording, rendering)
  goes through your normal Claude Code permission prompts or mode.

## Troubleshooting
| Problem | Fix |
|---|---|
| `/make-demo` not listed | Folders must be directly under `skills/` (`~/.claude/skills/make-demo/SKILL.md`), not nested one level deeper. Run `/reload-skills` or start a new session. Check parsing with `claude plugin validate ~/.claude/skills`. |
| "kit not found" message | `demo-setup` is missing or not next to the other folders - copy all seven together. |
| Plugin and copied skills both installed | Remove one; otherwise you see each skill twice. |
| Corporate machine blocks new programs | Say so in the brief - the skills then use only programs already installed and ask you for their paths. |
