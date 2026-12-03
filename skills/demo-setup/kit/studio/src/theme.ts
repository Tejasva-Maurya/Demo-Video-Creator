import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import config from '../../demo.config.json';
import {STYLE} from './style';

// Bundled fonts (all SIL OFL 1.1; licences in public/fonts/): Excalifont + Virgil (hand-drawn),
// Inter (clean minimal), JetBrains Mono (dark tech).
export const fontsReady = Promise.all([
  loadFont({family: 'Excalifont', url: staticFile('fonts/Excalifont-Latin.woff2')}),
  loadFont({family: 'Excalifont', url: staticFile('fonts/Excalifont-LatinExt.woff2')}),
  loadFont({family: 'Virgil', url: staticFile('fonts/Virgil.woff2')}),
  loadFont({family: 'Inter', url: staticFile('fonts/InterVariable.woff2'), weight: '100 900'}),
  loadFont({family: 'JetBrains Mono', url: staticFile('fonts/JetBrainsMono-Latin.woff2')}),
]);

// Style-driven tokens (kept under their original names so components and specs stay simple).
export const HAND = STYLE.headingFont;
export const SANS = STYLE.bodyFont;
export const PAPER = STYLE.bg;
export const INK = STYLE.ink;
export const PENCIL = STYLE.pencil;
export const MARKER_YELLOW = STYLE.marker;

// Creator shown on outros and thumbnails: from demo.config.json (blank = hidden). No defaults.
type Cfg = {creator?: {name?: string; links?: string[]}};
export const CREATOR_NAME = (config as Cfg).creator?.name?.trim() ?? '';
export const LINKS: string[] = (config as Cfg).creator?.links ?? [];
export const OUTRO_LINE = CREATOR_NAME ? `Built by ${CREATOR_NAME}` : '';

export type ToolTheme = {
  name: string;
  accent: string; // main brand colour of the tool (take it from the tool's own CSS/theme)
  accent2: string; // secondary colour
  dark: string; // dark background for outro cards
  tint: string; // light wash for paper scenes
};

/** Build a tool theme from its brand colours. */
export const makeTheme = (name: string, accent: string, accent2: string, dark = '#151827', tint = '#f1eef9'): ToolTheme => ({
  name,
  accent,
  accent2,
  dark,
  tint,
});

// Example themes (replace/extend per project). Accents come from each tool's UI.
export const THEMES = {
  example: makeTheme('My Tool', '#6d4aff', '#1f7ae0', '#151827', '#efeaff'),
  green: makeTheme('Green tool', '#2f5d50', '#e0a526', '#173029', '#e6f0ec'),
  purple: makeTheme('Purple tool', '#8a4fff', '#f5c842', '#080b14', '#f1eaff'),
  series: makeTheme('Built with AI', '#d97757', '#6d4aff', '#1a1a1a', '#fbeee8'),
};
