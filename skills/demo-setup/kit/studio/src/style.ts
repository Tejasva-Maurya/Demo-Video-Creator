// Design presets. The workspace's demo.config.json "design" picks one at bundle time:
//   "hand-drawn" (default) · "clean-minimal" · "dark-tech"
// Every component reads STYLE (via theme.ts), so switching the preset restyles all videos and thumbnails.
import config from '../../demo.config.json';

export type StyleName = 'hand-drawn' | 'clean-minimal' | 'dark-tech';

export type Style = {
  name: StyleName;
  label: string;
  headingFont: string; // titles, handwritten lines, notes
  bodyFont: string; // captions, UI-ish text
  headingScale: number; // wide fonts (monospace) run smaller so headlines keep their line breaks
  bg: string; // page background
  grain: boolean; // paper texture
  tintOpacity: number; // strength of the tool-colour wash
  ink: string; // main text / stroke colour
  pencil: string; // secondary text
  marker: string; // highlight colour behind words
  roughness: number | null; // null = keep drawing's own roughness (sketchy); 0 = clean geometric strokes
  doodleInk: string | null; // recolour black doodle strokes (null = keep)
  textReveal: 'write' | 'fade'; // handwriting reveal vs fade-up
  note: 'sticky' | 'tag'; // sticky notes vs clean pill tags
  frame: 'rough' | 'clean' | 'glow'; // browser frame around footage
  marks: 'rough' | 'clean'; // underline / highlight / circle style
  transition: 'sketch' | 'fade' | 'slide';
  caption: {bg: string; color: string; dim: string};
};

export const PRESETS: Record<StyleName, Style> = {
  'hand-drawn': {
    name: 'hand-drawn',
    label: 'Hand-drawn (Excalidraw doodle)',
    headingFont: "Excalifont, 'Segoe Print', 'Comic Sans MS', sans-serif",
    bodyFont: "Excalifont, 'Segoe Print', 'Comic Sans MS', sans-serif",
    headingScale: 1,
    bg: '#fbf8f1',
    grain: true,
    tintOpacity: 1,
    ink: '#1e1e1e',
    pencil: '#5b5b5b',
    marker: 'rgba(255, 214, 10, 0.55)',
    roughness: null,
    doodleInk: null,
    textReveal: 'write',
    note: 'sticky',
    frame: 'rough',
    marks: 'rough',
    transition: 'sketch',
    caption: {bg: 'rgba(255,255,255,0.92)', color: '#1e1e1e', dim: 'rgba(30,30,30,0.35)'},
  },
  'clean-minimal': {
    name: 'clean-minimal',
    label: 'Clean minimal',
    headingFont: "'Inter', 'Segoe UI', system-ui, sans-serif",
    bodyFont: "'Inter', 'Segoe UI', system-ui, sans-serif",
    headingScale: 1,
    bg: '#ffffff',
    grain: false,
    tintOpacity: 0.6,
    ink: '#111827',
    pencil: '#6b7280',
    marker: 'rgba(250, 204, 21, 0.45)',
    roughness: 0,
    doodleInk: '#111827',
    textReveal: 'fade',
    note: 'tag',
    frame: 'clean',
    marks: 'clean',
    transition: 'fade',
    caption: {bg: 'rgba(17,24,39,0.82)', color: '#ffffff', dim: 'rgba(255,255,255,0.45)'},
  },
  'dark-tech': {
    name: 'dark-tech',
    label: 'Dark tech',
    headingFont: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
    bodyFont: "'Inter', 'Segoe UI', system-ui, sans-serif",
    headingScale: 0.8,
    bg: '#0b0f17',
    grain: false,
    tintOpacity: 0.12,
    ink: '#e6edf3',
    pencil: '#8b98a5',
    marker: 'rgba(56, 189, 248, 0.35)',
    roughness: 0,
    doodleInk: '#e6edf3',
    textReveal: 'fade',
    note: 'tag',
    frame: 'glow',
    marks: 'clean',
    transition: 'slide',
    caption: {bg: 'rgba(11,15,23,0.88)', color: '#e6edf3', dim: 'rgba(230,237,243,0.4)'},
  },
};

const chosen = ((config as {design?: string}).design ?? 'hand-drawn') as StyleName;
export const STYLE: Style = PRESETS[chosen] ?? PRESETS['hand-drawn'];
