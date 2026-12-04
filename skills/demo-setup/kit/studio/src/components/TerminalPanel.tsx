import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {HAND, PENCIL} from '../theme';
import {RoughBox, RoughLayer} from '../doodle/Rough';

// A terminal window replaying REAL command-line output (captured with the tool's own CLI - see demo-capture §6).
// Not a chat: no AI branding, monospace, whitespace preserved. The command types in, then the output appears line by
// line. Times are seconds from the start of the scene.

/** One recorded command: what was typed and exactly what it printed. */
export type TerminalRun = {
  title?: string; // window title, e.g. 'notesnap - zsh'
  prompt?: string; // default '$'
  command: string; // e.g. 'python notesnap.py list'
  output: string; // stdout as captured (multi-line); keep it short - 4-14 lines read well
  highlight?: number[]; // 0-based output line numbers to mark (e.g. the line the narration talks about)
};
export type TerminalTiming = {command: number; output: number; perLine: number; highlight?: number};

const MONO = "'JetBrains Mono', 'Cascadia Code', Consolas, monospace";

/** On-screen size of a run (same maths as the panel), so scenes can centre it. */
export const terminalHeight = (run: TerminalRun, width: number) => {
  const s = width / 1100;
  const n = run.output.replace(/\s+$/, '').split('\n').length;
  const font = Math.max(18, Math.min(26, 520 / Math.max(n, 1)));
  return Math.min(700, 150 + n * font * 1.45) * s;
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const TerminalPanel: React.FC<{
  run: TerminalRun;
  timing: TerminalTiming;
  width: number;
  x: number;
  y: number;
  accent?: string;
  footnote?: string; // say where the output came from, e.g. 'real output · notesnap.py list'
}> = ({run, timing, width, x, y, accent = '#2f9e44', footnote = 'real command output'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const s = width / 1100; // designed at 1100px wide
  const lines = run.output.replace(/\s+$/, '').split('\n');
  const fontSize = Math.max(18, Math.min(26, 520 / Math.max(lines.length, 1))) * s;
  const height = terminalHeight(run, width);
  const typed = Math.floor(interpolate(t, [timing.command, timing.command + run.command.length / 28], [0, run.command.length], clamp));
  const shown = t < timing.output ? 0 : Math.min(lines.length, Math.floor((t - timing.output) / timing.perLine) + 1);
  const hl = timing.highlight !== undefined ? interpolate(t, [timing.highlight, timing.highlight + 0.4], [0, 1], clamp) : 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height}}>
      <div style={{position: 'absolute', inset: 0, background: '#111418', borderRadius: 14 * s, boxShadow: '0 24px 60px rgba(0,0,0,0.28)'}} />
      <div style={{position: 'absolute', left: 22 * s, top: 16 * s, right: 22 * s, display: 'flex', alignItems: 'center', gap: 10 * s}}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
          <span key={c} style={{width: 14 * s, height: 14 * s, borderRadius: '50%', background: c, display: 'inline-block'}} />
        ))}
        <span style={{marginLeft: 14 * s, fontFamily: MONO, fontSize: 19 * s, color: '#9aa4ae', whiteSpace: 'nowrap', overflow: 'hidden',
          textOverflow: 'ellipsis'}}>{run.title ?? 'terminal'}</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 52 * s, height: 1, background: '#262b31'}} />
      <div style={{position: 'absolute', left: 30 * s, right: 30 * s, top: 74 * s, fontFamily: MONO, fontSize, lineHeight: 1.45,
        color: '#d6dde4', whiteSpace: 'pre', overflow: 'hidden'}}>
        <div>
          <span style={{color: accent}}>{run.prompt ?? '$'} </span>
          {run.command.slice(0, typed)}
          {typed < run.command.length || shown === 0 ? <span style={{opacity: frame % 16 < 8 ? 1 : 0}}>▍</span> : null}
        </div>
        {lines.slice(0, shown).map((line, i) => {
          const marked = run.highlight?.includes(i);
          return (
            <div key={i} style={{background: marked ? `rgba(250, 204, 21, ${0.28 * hl})` : 'transparent', borderRadius: 4 * s,
              outline: marked && hl > 0 ? `${2 * s}px solid rgba(250, 204, 21, ${0.8 * hl})` : 'none'}}>
              {line || ' '}
            </div>
          );
        })}
      </div>
      <RoughLayer width={width} height={height}>
        <RoughBox x={2} y={2} w={width - 4} h={height - 4} color="#1e1e1e" strokeWidth={3} seed={9} roughness={0.9} />
      </RoughLayer>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: -52 * s, textAlign: 'center', fontFamily: HAND, fontSize: 30 * s, color: PENCIL}}>
        {footnote}
      </div>
    </div>
  );
};
