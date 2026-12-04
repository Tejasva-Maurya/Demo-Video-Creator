// EXAMPLE from a real project (3 AI-built tools). Paths assume it lives in studio/src/videos/ of a workspace,
// with its scripts in <workspace>/scripts/ and its clips in studio/public/footage/<tool>/.
import {BLAST_RADIUS} from '../data/codeassist'; // = examples/data-codeassist.ts copied to studio/src/data/codeassist.ts
import {THEMES, makeTheme} from '../theme';
import type {ThumbSpec} from '../thumbs/Thumbnail';

// One thumbnail per video (rendered at 1920x1080 and 1080x1080). Footage moments are seconds into each clip.

const ARCH = {clip: 'footage/codeassist/architecture.mp4', at: 10.5, zoom: {x: 850, y: 410, scale: 1.45}};
const SKILL = {clip: 'footage/hirestead/ai.mp4', at: 3, zoom: {x: 1620, y: 880, scale: 1.6},
  annotations: [{kind: 'circle' as const, at: -1, x: 1790, y: 871, w: 66, h: 37}]};
const STREAM = {clip: 'footage/novelforge/generate.mp4', at: 80};

export const THUMBS: Record<string, ThumbSpec> = {
  CodeAssistStory: {
    theme: makeTheme('CodeAssist', '#6d4aff', '#1f7ae0', '#151827', '#efeaff'),
    tool: 'CodeAssist',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['Legacy code?', 'No docs? No problem.'],
    highlight: 'No problem.',
    sub: 'Ask your codebase. Every answer cited.',
    media: {kind: 'footage', footage: ARCH},
    character: {lib: 'simple-characters', item: 'Frustrated'},
  },
  CodeAssistFeatures: {
    theme: makeTheme('CodeAssist', '#6d4aff', '#1f7ae0', '#151827', '#efeaff'),
    tool: 'CodeAssist',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['Understand any', 'codebase'],
    highlight: 'any',
    sub: 'MCP server for Claude · C4 docs · blast radius · Jira-ready stories',
    media: {kind: 'chat', turn: BLAST_RADIUS},
    character: {lib: 'simple-characters', item: 'Thinking'},
  },
  HiresteadStory: {
    theme: makeTheme('Hirestead', '#2f5d50', '#e0a526', '#173029', '#e6f0ec'),
    tool: 'Hirestead',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['Ditch the job-hunt', 'spreadsheet'],
    highlight: 'spreadsheet',
    sub: 'Track every application. Never miss a follow-up.',
    media: {kind: 'footage', footage: {clip: 'footage/hirestead/dashboard.mp4', at: 1.0,
      annotations: [{kind: 'circle', at: -1, x: 869, y: 352, w: 157, h: 28}]}},
    character: {lib: 'simple-characters', item: 'Confused'},
  },
  HiresteadFeatures: {
    theme: makeTheme('Hirestead', '#2f5d50', '#e0a526', '#173029', '#e6f0ec'),
    tool: 'Hirestead',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['Your job search.', 'One private app.'],
    highlight: 'private',
    sub: 'Skill match · AI cover letters · follow-ups · all local',
    media: {kind: 'footage', footage: SKILL},
    character: {lib: 'simple-characters', item: 'Making a point'},
  },
  NovelForgeStory: {
    theme: makeTheme('NovelForge AI', '#8a4fff', '#f5c842', '#080b14', '#f1eaff'),
    tool: 'NovelForge AI',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['Write your own', 'light novel'],
    highlight: 'light novel',
    sub: 'Give it a rough plot. It writes the chapter.',
    media: {kind: 'footage', footage: STREAM},
    character: {lib: 'simple-characters', item: 'Wizard'},
    dark: true,
  },
  NovelForgeFeatures: {
    theme: makeTheme('NovelForge AI', '#8a4fff', '#f5c842', '#080b14', '#f1eaff'),
    tool: 'NovelForge AI',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['One-line plot →', 'full chapter'],
    highlight: 'full chapter',
    sub: '7-step AI pipeline · live streaming · consistent characters',
    media: {kind: 'footage', footage: {clip: 'footage/novelforge/generate.mp4', at: 32, zoom: {x: 1000, y: 860, scale: 1.6}}},
    character: {lib: 'simple-characters', item: 'Idea'},
    dark: true,
  },
  SeriesTeaser: {
    theme: THEMES.series,
    tool: 'Built with AI',
    badge: 'built with Claude ✦', // true for these example tools
    headline: ['3 tools.', 'Built with AI.'],
    highlight: 'AI.',
    sub: 'CodeAssist · Hirestead · NovelForge AI',
    media: {kind: 'trio', clips: [ARCH, SKILL, STREAM]},
    character: {lib: 'simple-characters', item: 'Presenting'},
  },
};
