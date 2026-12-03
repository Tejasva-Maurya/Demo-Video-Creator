import React from 'react';
import {Circle} from './Marks';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
/** One recorded exchange: a question, the tool call it triggered (real output), and the answer lines with citations. */
export type ChatTurn = {
  server?: string; // the MCP server / tool name shown in the window, e.g. 'TaskPilot' (default 'MCP tool')
  question: string;
  tool: {name: string; args: string; result: string};
  answer: {text: string; cite?: string}[];
};
import {HAND, PENCIL} from '../theme';
import {RoughBox, RoughLayer} from '../doodle/Rough';

// An AI-assistant chat window (generic styling, not a copy of any product UI) replaying one real MCP / tool
// exchange: the question types in, the MCP tool call runs, then the answer streams with citations that get
// circled in red marker. Times are seconds from the start of the scene.

const MONO = "'Cascadia Code', Consolas, 'JetBrains Mono', monospace";
const SANS = "'Segoe UI', system-ui, sans-serif";
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export type ChatTiming = {question: number; tool: number; toolDone: number; answer: number; perLine: number; circleCite?: number};

export const ChatPanel: React.FC<{
  turn: ChatTurn;
  timing: ChatTiming;
  width: number;
  x: number;
  y: number;
  accent?: string;
  footnote?: string; // say where the output came from, e.g. 'real <tool> output · <repo>'
}> = ({turn, timing, width, x, y, accent = '#d97757', footnote = 'real tool output'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const s = width / 1100; // design scale (designed at 1100px wide)
  const qChars = Math.floor(interpolate(t, [timing.question, timing.question + turn.question.length / 32], [0, turn.question.length], clamp));
  const toolOn = t >= timing.tool;
  const toolDone = t >= timing.toolDone;
  const spin = (frame * 12) % 360;
  const height = 640 * s;

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height}}>
      <div style={{position: 'absolute', inset: 0, background: '#1d1c1a', borderRadius: 18 * s, boxShadow: '0 24px 60px rgba(0,0,0,0.28)'}} />
      {/* title bar */}
      <div style={{position: 'absolute', left: 28 * s, top: 18 * s, right: 28 * s, display: 'flex', alignItems: 'center', gap: 12 * s,
        fontFamily: SANS, fontSize: 22 * s, color: '#bdb8b0'}}>
        <span style={{width: 14 * s, height: 14 * s, borderRadius: '50%', background: accent, display: 'inline-block'}} />
        <span style={{color: '#f0ece6', fontWeight: 600}}>AI assistant</span>
        <span style={{marginLeft: 'auto', fontSize: 19 * s, color: '#8fd19e'}}>● {turn.server ?? 'MCP tool'} connected</span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 62 * s, height: 1, background: '#34322f'}} />

      <div style={{position: 'absolute', left: 36 * s, right: 36 * s, top: 92 * s, display: 'flex', flexDirection: 'column', gap: 20 * s}}>
        {/* user question */}
        <div style={{alignSelf: 'flex-end', background: '#3a3835', color: '#f0ece6', fontFamily: SANS, fontSize: 30 * s,
          padding: `${14 * s}px ${22 * s}px`, borderRadius: 16 * s, maxWidth: '85%', opacity: t >= timing.question ? 1 : 0}}>
          {turn.question.slice(0, qChars)}
          {qChars < turn.question.length && t >= timing.question ? <span style={{opacity: frame % 16 < 8 ? 1 : 0}}>▍</span> : null}
        </div>

        {/* tool call */}
        {toolOn ? (
          <div style={{fontFamily: MONO, fontSize: 22 * s, color: '#cfc9c0', background: '#262522', border: '1px solid #3d3b37',
            borderRadius: 12 * s, padding: `${12 * s}px ${18 * s}px`, opacity: interpolate(t, [timing.tool, timing.tool + 0.2], [0, 1], clamp)}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 12 * s}}>
              {toolDone ? (
                <span style={{color: '#8fd19e'}}>✓</span>
              ) : (
                <span style={{display: 'inline-block', rotate: `${spin}deg`, color: accent}}>◐</span>
              )}
              <span style={{color: accent}}>{turn.server ?? 'tool'}</span>
              <span>·</span>
              <span style={{color: '#f0ece6'}}>{turn.tool.name}</span>
              <span style={{color: '#8a857d', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis'}}>({turn.tool.args})</span>
            </div>
            {toolDone ? <div style={{marginTop: 6 * s, color: '#8fd19e', paddingLeft: 30 * s}}>↳ {turn.tool.result}</div> : null}
          </div>
        ) : null}

        {/* answer lines */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 12 * s}}>
          {turn.answer.map((line, i) => {
            const start = timing.answer + i * timing.perLine;
            if (t < start) return null;
            const full = line.text + (line.cite ? ' ' : '');
            const chars = Math.floor(interpolate(t, [start, start + timing.perLine * 0.6], [0, full.length], clamp));
            const citeP = interpolate(t, [start + timing.perLine * 0.6, start + timing.perLine * 0.8], [0, 1], clamp);
            const circleAt = timing.circleCite !== undefined && i === 1 ? timing.circleCite : undefined;
            return (
              <div key={i} style={{fontFamily: SANS, fontSize: 28 * s, color: '#f0ece6', lineHeight: 1.35}}>
                <span>{full.slice(0, chars)}</span>
                {line.cite ? (
                  <span style={{fontFamily: MONO, fontSize: 21 * s, color: '#e9b07c', background: 'rgba(217,119,87,0.14)', borderRadius: 6 * s,
                    padding: `${2 * s}px ${8 * s}px`, opacity: citeP, whiteSpace: 'nowrap'}}>
                    {circleAt !== undefined ? (
                      <Circle color="#ff5a5a" strokeWidth={3 * s} progress={interpolate(t, [circleAt, circleAt + 0.6], [0, 1], clamp)}>
                        {line.cite}
                      </Circle>
                    ) : (
                      line.cite
                    )}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <RoughLayer width={width} height={height}>
        <RoughBox x={2} y={2} w={width - 4} h={height - 4} color="#1e1e1e" strokeWidth={3} seed={8} roughness={0.9} />
      </RoughLayer>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: -52 * s, textAlign: 'center', fontFamily: HAND, fontSize: 30 * s, color: PENCIL}}>
        {footnote}
      </div>
    </div>
  );
};
