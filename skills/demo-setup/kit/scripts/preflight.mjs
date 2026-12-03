// Demo Video Studio preflight: checks every requirement in kit/requirements.json for a workspace and prints a
// Markdown table (status · item · why · link · fix). Always exits 0 so the skill can report rather than fail.
// Usage: node <kit>/scripts/preflight.mjs [workspaceDir=cwd] [--json]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';

const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const ws = path.resolve(args.find((a) => !a.startsWith('--')) || process.cwd());
const asJson = args.includes('--json');
process.env.DEMO_WORKSPACE = ws;
const {loadConfig, resolveTools, which, detectAnt} = await import(pathToFileURL(path.join(kit, 'tools', 'lib', 'config.mjs')).href);

const cfg = loadConfig(ws);
const tools = resolveTools(cfg);
const req = JSON.parse(fs.readFileSync(path.join(kit, 'requirements.json'), 'utf8'));
const osKey = process.platform === 'win32' ? 'win' : process.platform === 'darwin' ? 'mac' : 'linux';
const scaffolded = fs.existsSync(path.join(ws, 'studio', 'package.json'));

const run = (cmd, a) => {
  try {
    return execFileSync(cmd, a, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000}).trim();
  } catch (e) {
    return (e.stdout || '') + (e.stderr || '');
  }
};
const verOk = (txt, major, minor) => {
  const m = String(txt).match(/(\d+)\.(\d+)/);
  return m ? Number(m[1]) > major || (Number(m[1]) === major && Number(m[2]) >= minor) : false;
};
// Personal, workspace and parent-project skill folders (plugin installs are not visible here - reported as optional).
const skillDirs = [path.join(os.homedir(), '.claude', 'skills'), path.join(ws, '.claude', 'skills'), path.join(ws, '..', '.claude', 'skills'),
  path.join(process.cwd(), '.claude', 'skills')];

function check(item) {
  const c = item.check;
  if (c === 'none') return {status: 'skip', detail: item.why};
  if (c === 'node') return verOk(process.version, 18, 0) ? {status: 'ok', detail: process.version} : {status: 'missing', detail: `found ${process.version}`};
  if (c === 'python') {
    if (!tools.python) return {status: 'missing', detail: 'not found'};
    const v = run(tools.python, ['--version']);
    return verOk(v, 3, 10) ? {status: 'ok', detail: `${v} (${tools.python})`} : {status: 'missing', detail: `${v} - need 3.10+`};
  }
  if (c === 'ffmpeg') return tools.ffmpeg && tools.ffprobe ? {status: 'ok', detail: tools.ffmpeg} : {status: 'missing', detail: tools.ffmpeg ? 'ffprobe not found' : 'not found'};
  if (c === 'chrome') return tools.chrome ? {status: 'ok', detail: tools.chrome} : {status: 'missing', detail: 'no Chrome/Edge found'};
  if (c === 'git' || c === 'ant') {
    const p = c === 'ant' ? detectAnt(cfg) : which(c);
    return p ? {status: 'ok', detail: p} : {status: 'missing', detail: 'not on PATH'};
  }
  if (c.startsWith('pip:')) {
    if (!tools.python) return {status: 'missing', detail: 'needs Python'};
    const out = run(tools.python, ['-c', `import ${c.slice(4)}; print('ok')`]);
    return /^ok/m.test(out) ? {status: 'ok', detail: `importable with ${tools.python}`} : {status: 'missing', detail: `not installed for ${tools.python}`};
  }
  if (c.startsWith('skill:')) {
    const hit = skillDirs.map((d) => path.join(d, c.slice(6))).find((d) => fs.existsSync(d));
    return hit ? {status: 'ok', detail: hit} : {status: 'missing', detail: 'not in your Claude skills folder'};
  }
  if (c.startsWith('dir:')) {
    const d = path.join(ws, c.slice(4));
    const files = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f)) : [];
    return files.length ? {status: 'ok', detail: `${files.length} track(s)`} : {status: 'missing', detail: 'no tracks yet'};
  }
  // file path(s) relative to the workspace, '|' separated
  const files = c.split('|');
  const missing = files.filter((f) => !fs.existsSync(path.join(ws, f)));
  if (!missing.length) return {status: 'ok', detail: 'present'};
  if (!scaffolded && (item.kind === 'npm' || item.kind === 'bundled')) return {status: 'pending', detail: 'installed when the workspace is set up'};
  return {status: 'missing', detail: `missing: ${missing.join(', ')}`};
}

const icon = {ok: '✅', missing: '❌', pending: '⏳', skip: '➖'};
const results = [];
for (const g of req.groups) {
  for (const item of g.items) {
    const r = check(item);
    const status = r.status === 'missing' && !item.required ? 'optional' : r.status;
    results.push({group: g.title, id: item.id, name: item.name, required: item.required, kind: item.kind, status, detail: r.detail, why: item.why,
      link: item.link, extraLinks: item.extraLinks || [], license: item.license, fix: item.install[osKey] || item.install.all || ''});
  }
}

if (asJson) {
  console.log(JSON.stringify({workspace: ws, scaffolded, os: osKey, design: cfg.design, results}, null, 2));
} else {
  console.log(`# Demo Video Studio - requirements check\n\nWorkspace: \`${ws}\` · OS: ${osKey} · workspace set up: ${scaffolded ? 'yes' : 'not yet'}` +
    ` · rules: ${cfg.constraints.noNewExecutables ? 'no new executables' : 'new programs allowed'}, ${cfg.constraints.localOnly ? 'local only' : 'network allowed'}\n`);
  let group = '';
  for (const r of results) {
    if (r.group !== group) {
      group = r.group;
      console.log(`\n### ${group}\n\n| | Item | Why | Link | Status / fix |\n|---|---|---|---|---|`);
    }
    const i = r.status === 'optional' ? '➖' : icon[r.status] || '❔';
    const links = [r.link, ...r.extraLinks].map((l) => `<${l}>`).join('<br>');
    const fix = r.status === 'ok' || r.status === 'skip' ? r.detail : `${r.detail} → \`${r.fix}\``;
    console.log(`| ${i} | ${r.name}${r.required ? '' : r.kind === 'not-needed' ? ' *(not needed)*' : ' *(optional)*'} | ${r.why} | ${links} | ${fix} |`);
  }
  const missing = results.filter((r) => r.status === 'missing');
  console.log(`\n**Summary:** ${results.filter((r) => r.status === 'ok').length} ready · ${missing.length} required missing · ` +
    `${results.filter((r) => r.status === 'pending').length} installed at setup · ${results.filter((r) => r.status === 'optional').length} optional not present`);
  if (missing.length) console.log(`Missing: ${missing.map((r) => r.id).join(', ')}`);
}
