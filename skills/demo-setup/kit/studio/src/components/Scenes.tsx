import React from 'react';
import {Highlight, Underline} from './Marks';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {ExcalidrawDrawing} from '../doodle/Excalidraw';
import {phraseFrame, type TimedScene} from '../engine/timing';
import {HAND, INK, MARKER_YELLOW, PENCIL, type ToolTheme} from '../theme';
import {HandText, Paper, PopIn, StickyNote, useLayout} from './Basics';
import {Footage, type Annotation, type Zoom} from './Footage';
import {ChatPanel, type ChatTiming, type ChatTurn} from './ChatPanel';
import {TerminalPanel, terminalHeight, type TerminalRun, type TerminalTiming} from './TerminalPanel';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Frame at which on-screen line i appears: with the phrase of the same index (or the last phrase). */
const lineAt = (scene: TimedScene, i: number, fps: number) => phraseFrame(scene, Math.min(i, scene.phrases.length - 1), fps);

// ---------------------------------------------------------------------------------------------------------------
export type Doodle = {lib: string; item: string; color?: string};

/** Whiteboard scene: a doodle character drawing itself + scene-specific sketches + handwritten lines. */
export const WhiteboardScene: React.FC<{
  scene: TimedScene;
  theme: ToolTheme;
  character: Doodle;
  Sketch?: React.FC<{u: number; square: boolean}>; // scene-specific props drawn on the board
}> = ({scene, theme, character, Sketch}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {square, u, width} = useLayout();
  const drawP = interpolate(frame, [0, 1.2 * fps], [0, 1], {...clamp, easing: Easing.bezier(0.3, 0, 0.3, 1)});
  return (
    <Paper tint={theme.tint}>
      <div style={{position: 'absolute', left: square ? 90 * u : 150 * u, top: square ? 120 * u : 200 * u}}>
        <ExcalidrawDrawing lib={character.lib} item={character.item} height={(square ? 430 : 600) * u} progress={drawP} color={character.color} />
      </div>
      {Sketch ? <Sketch u={u} square={square} /> : null}
      <div
        style={{
          position: 'absolute',
          left: square ? 70 * u : 820 * u,
          top: square ? 600 * u : 230 * u,
          width: square ? width - 140 * u : 1000 * u,
          display: 'flex',
          flexDirection: 'column',
          gap: 26 * u,
        }}
      >
        {scene.onscreen.map((line, i) => (
          <HandText key={i} at={lineAt(scene, i, fps)} size={(square ? 66 : scene.onscreen.length > 2 ? 70 : 84) * u} color={i === scene.onscreen.length - 1 ? theme.accent : INK}>
            {line}
          </HandText>
        ))}
      </div>
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** "Meet X" title card. */
// title/tagline default to the script's on-screen lines ("Meet X" -> title X; the next line -> tagline), so the text
// lives in one place; pass them only to override.
export const TitleScene: React.FC<{scene: TimedScene; theme: ToolTheme; title?: string; tagline?: string; logo?: React.ReactNode}> = ({
  scene,
  theme,
  title: titleProp,
  tagline: taglineProp,
  logo,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {square, u} = useLayout();
  const meet = scene.onscreen[0]?.toLowerCase().startsWith('meet');
  const lines = meet ? [scene.onscreen[0].replace(/^meet\s+/i, ''), ...scene.onscreen.slice(1)] : scene.onscreen;
  const title = titleProp ?? lines[0] ?? theme.name;
  const tagline = taglineProp ?? lines[1];
  const titleSize = Math.min(square ? 128 : 170, ((square ? 960 : 1700) / Math.max(title.length, 1)) * 1.9);
  return (
    <Paper tint={theme.tint} style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 * u, marginTop: -60 * u}}>
        {meet ? <HandText at={4} size={(square ? 54 : 60) * u} color={PENCIL}>meet</HandText> : null}
        <div style={{display: 'flex', alignItems: 'center', gap: 30 * u}}>
          {logo ? <PopIn at={10}>{logo}</PopIn> : null}
          <div style={{fontFamily: HAND, fontSize: titleSize * u, color: theme.accent, lineHeight: 1, whiteSpace: 'nowrap'}}>
            <Underline color={theme.accent2} strokeWidth={8 * u} iterations={2}
              progress={interpolate(frame, [0.5 * fps, 1.1 * fps], [0, 1], clamp)}>
              {title}
            </Underline>
          </div>
        </div>
        {tagline ? (
          <HandText at={Math.round(1.0 * fps)} size={(square ? 46 : 54) * u} color={INK} style={{marginTop: 20 * u, textAlign: 'center'}}>
            {tagline}
          </HandText>
        ) : null}
      </div>
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** Screen recording in a sketchy browser frame + sticky-note labels for the on-screen text. */
export const FootageScene: React.FC<{
  scene: TimedScene;
  theme: ToolTheme;
  clip: string;
  trimBefore?: number;
  playbackRate?: number;
  zooms?: Zoom[];
  annotations?: Annotation[];
  url?: string;
}> = ({scene, theme, clip, trimBefore, playbackRate, zooms, annotations, url}) => {
  const {fps} = useVideoConfig();
  const {square, u, width} = useLayout();
  // 1:1: a 4:3 window (crop around the zoom focus, ~33% larger UI) uses the square's height; set a zoom keyframe's x/y to
  // choose what it shows. 16:9: the whole recording.
  const fw = (square ? 920 : 1320) * u; // 1:1: leaves room for two caption lines under the window
  const fx = (width - fw) / 2;
  const fy = (square ? 178 : 70) * u;
  const notes = ['#ffe873', '#b8f2c9', '#ffd0e0', '#c9e4ff'];
  return (
    <Paper tint={theme.tint}>
      <Footage clip={clip} trimBefore={trimBefore} playbackRate={playbackRate} width={fw} x={fx} y={fy} zooms={zooms}
        annotations={annotations} url={url} accent={theme.accent} aspect={square ? 4 / 3 : 16 / 9} />
      {scene.onscreen.map((text, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            ...(square
              ? i % 2 === 0
                ? {left: 30 * u, top: (22 + Math.floor(i / 2) * 76) * u}
                : {right: 30 * u, top: (60 + Math.floor(i / 2) * 76) * u}
              : i % 2 === 0
                ? {left: 40 * u, top: (30 + i * 46) * u}
                : {right: 40 * u, top: (40 + i * 30) * u}),
          }}
        >
          <StickyNote text={text} at={lineAt(scene, i, fps)} color={notes[i % notes.length]} rotate={i % 2 ? 2.5 : -3}
            size={(square ? (scene.onscreen.length > 2 ? 34 : 40) : 46) * u} />
        </div>
      ))}
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** Stamped badges (one per on-screen line), dropping in one after another. */
export const BadgesScene: React.FC<{scene: TimedScene; theme: ToolTheme; character?: Doodle}> = ({scene, theme, character}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {square, u} = useLayout();
  const items = scene.onscreen.length === 1 ? scene.onscreen[0].split('·').map((s) => s.trim()) : scene.onscreen;
  const step = Math.max(Math.round((scene.voDuration * fps) / (items.length + 0.5)), 10);
  const sumLen = items.reduce((a, b) => a + b.length, 0);
  const maxLen = Math.max(...items.map((b) => b.length));
  // 1-3 badges: one column (1:1) or one row (16:9). More: two columns (1:1) or wrapped rows (16:9) - 3 read best.
  const grid = items.length > 3;
  const perRow = square ? (grid ? 2 : 1) : grid ? Math.ceil(items.length / 2) : items.length;
  const rowLen = grid ? maxLen * perRow : sumLen;
  const badgeSize = square
    ? Math.min(grid ? 46 : 64, (grid ? 400 : 820) / (maxLen * 0.5))
    : Math.min(70, (1700 - perRow * 80 - (perRow - 1) * 50) / (rowLen * 0.5));
  return (
    <Paper tint={theme.tint} style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{display: 'flex', flexDirection: square && !grid ? 'column' : 'row', flexWrap: 'wrap', justifyContent: 'center',
        gap: (square ? 30 : 46) * u, alignItems: 'center', marginTop: -40 * u, maxWidth: (square ? 980 : 1760) * u}}>
        {items.map((b, i) => (
          <PopIn key={b} at={8 + i * step} rotate={[-4, 3, -2, 4][i % 4]}>
            <div style={{fontFamily: HAND, fontSize: badgeSize * u, color: theme.accent, border: `${6 * u}px solid ${theme.accent}`,
              borderRadius: 18 * u, padding: `${14 * u}px ${34 * u}px`, background: 'rgba(255,255,255,0.75)', whiteSpace: 'nowrap'}}>
              {b}
            </div>
          </PopIn>
        ))}
      </div>
      {character ? (
        <div style={{position: 'absolute', right: 90 * u, bottom: 150 * u, opacity: interpolate(frame, [0, 10], [0, 1], clamp)}}>
          <ExcalidrawDrawing lib={character.lib} item={character.item} height={(square ? 260 : 340) * u}
            progress={interpolate(frame, [4, 4 + fps], [0, 1], clamp)} />
        </div>
      ) : null}
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** Stats scene: heading + counters parsed from a line like "880 files · 352 classes" (use measured, stable numbers only). */
export const StatsScene: React.FC<{scene: TimedScene; theme: ToolTheme; footnote?: string}> = ({scene, theme, footnote}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {square, u} = useLayout();
  const [heading, statLine = ''] = scene.onscreen;
  const stats = statLine.split('·').map((s) => {
    const m = s.trim().match(/^(\d+)\s+(.*)$/);
    return m ? {n: Number(m[1]), label: m[2]} : {n: null, label: s.trim()};
  });
  return (
    <Paper tint={theme.tint} style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: HAND, fontSize: (square ? 92 : 110) * u, color: INK, marginTop: -80 * u}}>
        <Highlight color={MARKER_YELLOW} progress={interpolate(frame, [6, 22], [0, 1], clamp)}>{heading}</Highlight>
      </div>
      <div style={{display: 'flex', flexDirection: square ? 'column' : 'row', gap: (square ? 20 : 80) * u, marginTop: 60 * u}}>
        {stats.map((s, i) => {
          const at = 14 + i * 10;
          const n = s.n === null ? null : Math.round(interpolate(frame, [at, at + 0.9 * fps], [0, s.n], {...clamp, easing: Easing.bezier(0.2, 0, 0.2, 1)}));
          return (
            <PopIn key={s.label} at={at}>
              <div style={{display: 'flex', alignItems: 'baseline', gap: 14 * u, fontFamily: HAND, color: theme.accent}}>
                {n === null ? (
                  <span style={{fontSize: (square ? 80 : 96) * u}}>{s.label}</span>
                ) : (
                  <>
                    <span style={{fontSize: (square ? 96 : 120) * u}}>{n}</span>
                    <span style={{fontSize: (square ? 44 : 50) * u, color: INK}}>{s.label}</span>
                  </>
                )}
              </div>
            </PopIn>
          );
        })}
      </div>
      {footnote ? (
        <div style={{position: 'absolute', bottom: 170 * u, fontFamily: HAND, fontSize: 34 * u, color: PENCIL}}>{footnote}</div>
      ) : null}
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** Outro card: name + CTA + links. */
export const OutroScene: React.FC<{scene: TimedScene; theme: ToolTheme; links?: string[]}> = ({scene, theme, links = []}) => {
  const frame = useCurrentFrame();
  const {square, u} = useLayout();
  // With no creator name configured, the first line is the call to action.
  const [creatorLine, cta] = scene.onscreen.length > 1 ? scene.onscreen : ['', scene.onscreen[0] ?? ''];
  // No creator configured: the tool's name heads the card so it never looks empty.
  const name = creatorLine || theme.name;
  const maxW = (square ? 960 : 1640) * u;
  const nameSize = Math.min(square ? 84 : 100, ((square ? 960 : 1640) / Math.max(name.length, 1)) * 1.85);
  const ctaColor = readableOn(theme.accent2, theme.dark);
  const shown = links.slice(0, 4);
  return (
    <AbsoluteFill style={{backgroundColor: theme.dark, alignItems: 'center', justifyContent: 'center', color: '#fff'}}>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 * u, marginTop: -70 * u, maxWidth: maxW, textAlign: 'center'}}>
        {name ? <HandText at={4} size={nameSize * u} color="#fff" style={{textAlign: 'center'}}>{name}</HandText> : null}
        <HandText at={18} size={(square ? 48 : 56) * u} color={ctaColor} style={{textAlign: 'center'}}>{cta}</HandText>
        <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 40 * u, rowGap: 10 * u, marginTop: 24 * u,
          maxWidth: maxW, opacity: interpolate(frame, [30, 40], [0, 1], clamp)}}>
          {shown.map((l) => (
            <div key={l} style={{fontFamily: HAND, fontSize: (shown.length > 2 || square ? 28 : 34) * u, color: '#d9d9d9', whiteSpace: 'nowrap'}}>{l}</div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** Kinetic headline (hook): big handwritten line(s), optional doodle character and a marker underline. */
export const HeadlineScene: React.FC<{scene: TimedScene; theme: ToolTheme; character?: Doodle; dark?: boolean}> = ({
  scene,
  theme,
  character,
  dark,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {square, u} = useLayout();
  const ink = dark ? '#fff' : INK;
  const content = (
    <>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 * u, marginTop: -60 * u,
        padding: character ? (square ? `0 ${60 * u}px ${260 * u}px` : `0 ${80 * u}px 0 ${520 * u}px`) : `0 ${80 * u}px`}}>
        {scene.onscreen.map((line, i) => {
          // Text never runs under the character: less width when one is shown (left in 16:9, bottom-left in 1:1).
          const avail = square ? 900 : character ? 1260 : 1700;
          const size = Math.min(square ? 92 : 112, avail / (line.length * 0.5));
          return (
          <div key={i} style={{fontFamily: HAND, fontSize: size * u, color: ink, textAlign: 'center', lineHeight: 1.12, whiteSpace: 'nowrap'}}>
            <HandText at={4 + i * 14} durationInFrames={22} size={size * u} color={ink}>
              <Underline color={theme.accent2} strokeWidth={7 * u} progress={interpolate(frame, [26 + i * 14, 40 + i * 14], [0, 1], clamp)}>
                {line}
              </Underline>
            </HandText>
          </div>
          );
        })}
      </div>
      {character ? (
        <div style={{position: 'absolute', left: (square ? 60 : 110) * u, bottom: (square ? 150 : 140) * u}}>
          <ExcalidrawDrawing lib={character.lib} item={character.item} height={(square ? 240 : 330) * u}
            progress={interpolate(frame, [0, fps], [0, 1], clamp)} color={dark ? '#fff' : undefined} />
        </div>
      ) : null}
    </>
  );
  return dark ? (
    <AbsoluteFill style={{backgroundColor: theme.dark, alignItems: 'center', justifyContent: 'center'}}>{content}</AbsoluteFill>
  ) : (
    <Paper tint={theme.tint} style={{alignItems: 'center', justifyContent: 'center'}}>{content}</Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** A real MCP / tool exchange replayed in a chat window, with sticky notes for the on-screen text. */
export const ChatScene: React.FC<{scene: TimedScene; theme: ToolTheme; turn: ChatTurn; timing: ChatTiming; footnote?: string}> = ({scene, theme, turn, timing, footnote}) => {
  const {fps} = useVideoConfig();
  const {square, u, width} = useLayout();
  const w = (square ? 960 : 1180) * u;
  return (
    <Paper tint={theme.tint}>
      <ChatPanel turn={turn} timing={timing} width={w} x={(width - w) / 2} y={(square ? 250 : 120) * u} accent="#d97757" footnote={footnote} />
      {scene.onscreen.map((text, i) => (
        <div key={i} style={{position: 'absolute', ...(square ? (i % 2 === 0 ? {left: 30 * u, top: (40 + Math.floor(i / 2) * 76) * u} : {right: 30 * u, top: (110 + Math.floor(i / 2) * 76) * u}) : i % 2 === 0 ? {left: 40 * u, top: 40 * u} : {right: 40 * u, top: 70 * u})}}>
          <StickyNote text={text} at={lineAt(scene, i, fps)} color={['#ffe873', '#b8f2c9'][i % 2]} rotate={i % 2 ? 2.5 : -3} size={(square ? 40 : 46) * u} />
        </div>
      ))}
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** Real CLI output replayed in a terminal window (command types in, output appears line by line), with sticky notes. */
export const TerminalScene: React.FC<{scene: TimedScene; theme: ToolTheme; run: TerminalRun; timing?: Partial<TerminalTiming>; footnote?: string}> = ({
  scene,
  theme,
  run,
  timing = {},
  footnote,
}) => {
  const {fps} = useVideoConfig();
  const {square, u, width, height} = useLayout();
  const w = (square ? 960 : 1180) * u;
  // Defaults follow the narration: type during the first phrase, print while it is spoken.
  const t: TerminalTiming = {command: 0.4, output: 1.6, perLine: 0.12, ...timing};
  return (
    <Paper tint={theme.tint}>
      {/* centred in the space between the sticky notes and the captions */}
      <TerminalPanel run={run} timing={t} width={w} x={(width - w) / 2}
        y={Math.max((square ? 220 : 130) * u, (height - terminalHeight(run, w)) / 2 - (square ? 0 : 20) * u)} accent={readableOn(theme.accent, '#111418')}
        footnote={footnote ?? `real output · ${run.command}`} />
      {scene.onscreen.map((text, i) => (
        <div key={i} style={{position: 'absolute', ...(square ? (i % 2 === 0 ? {left: 30 * u, top: (40 + Math.floor(i / 2) * 76) * u} : {right: 30 * u, top: (110 + Math.floor(i / 2) * 76) * u}) : i % 2 === 0 ? {left: 40 * u, top: 40 * u} : {right: 40 * u, top: 70 * u})}}>
          <StickyNote text={text} at={lineAt(scene, i, fps)} color={['#ffe873', '#b8f2c9'][i % 2]} rotate={i % 2 ? 2.5 : -3} size={(square ? 40 : 46) * u} />
        </div>
      ))}
    </Paper>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** `color` if it has at least 4.5:1 contrast on `bg`, else a light tint that does (keeps brand colours readable). */
const lum = (hex: string) => {
  const h = hex.replace('#', '');
  const v = (h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6)).match(/../g)!.map((x) => parseInt(x, 16) / 255);
  const [r, g, b] = v.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
export const readableOn = (color: string, bg: string): string => {
  try {
    if (contrast(color, bg) >= 4.5) return color;
    const h = color.replace('#', '');
    const rgb = (h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6)).match(/../g)!.map((x) => parseInt(x, 16));
    for (let t = 0.2; t <= 1; t += 0.1) {
      const mix = '#' + rgb.map((c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')).join('');
      if (contrast(mix, bg) >= 4.5) return mix;
    }
  } catch {
    /* not a hex colour */
  }
  return '#ffffff';
};
