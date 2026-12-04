import React from 'react';
import {Highlight, Underline} from '../components/Marks';
import {AbsoluteFill} from 'remotion';
import {Paper, StickyNote, useLayout} from '../components/Basics';
import {ChatPanel, type ChatTurn} from '../components/ChatPanel';
import {TerminalPanel, type TerminalRun} from '../components/TerminalPanel';
import {Footage, type Annotation} from '../components/Footage';
import {ExcalidrawDrawing} from '../doodle/Excalidraw';
import {RoughArrow, RoughLayer} from '../doodle/Rough';
import {STYLE} from '../style';
import {CREATOR_NAME, HAND, INK, MARKER_YELLOW, PENCIL, type ToolTheme} from '../theme';

// Video thumbnails (stills) in the same hand-drawn style as the videos: tool name, big handwritten hook, a real
// frame of footage (or a replayed tool chat), a doodle character and a "built with Claude" note.
// Everything is drawn in its final state (annotations at t<0, chat fully answered).

export type ThumbFootage = {clip: string; at: number; zoom?: {x: number; y: number; scale: number}; annotations?: Annotation[]};

export type ThumbSpec = {
  theme: ToolTheme;
  tool: string; // the tool name, e.g. "TaskPilot"
  headline: string[]; // 1-2 short lines
  highlight?: string; // a word in the headline to marker-highlight
  sub: string;
  media: {kind: 'footage'; footage: ThumbFootage} | {kind: 'chat'; turn: ChatTurn} | {kind: 'terminal'; run: TerminalRun}
    | {kind: 'trio'; clips: ThumbFootage[]};
  character: {lib: string; item: string};
  dark?: boolean;
  badge?: string; // sticky-note text, e.g. 'built with Claude ✦' - ONLY if the tool really was; omitted = no note
};

const DONE_CHAT = {question: -10, tool: -9, toolDone: -8.5, answer: -8, perLine: 0.01, circleCite: -2};

const Headline: React.FC<{lines: string[]; highlight?: string; size: number; color: string}> = ({lines, highlight, size, color}) => (
  <div style={{fontFamily: HAND, fontSize: size * STYLE.headingScale, color, lineHeight: 1.08}}>
    {lines.map((line, i) => {
      if (!highlight || !line.includes(highlight)) return <div key={i}>{line}</div>;
      const [a, b] = line.split(highlight);
      return (
        <div key={i}>
          {a}
          <Highlight color={MARKER_YELLOW} progress={1}>{highlight}</Highlight>
          {b}
        </div>
      );
    })}
  </div>
);

export const Thumbnail: React.FC<ThumbSpec> = ({theme, tool, headline, highlight, sub, media, character, dark, badge}) => {
  const {square, u, width, height} = useLayout();
  const ink = dark ? '#fff' : INK;

  // Media box
  const mw = (square ? 860 : 900) * u;
  const mx = square ? (width - mw) / 2 : width - mw - 60 * u; // 16:9: x >= 960, right of the text column
  const my = (square ? 480 : 300) * u;

  const longest = Math.max(...headline.map((l) => l.length));
  const headSize = Math.min(square ? 96 : 116, (square ? 820 : 820) / (longest * 0.55)) * u; // one line per entry

  const mediaEl =
    media.kind === 'chat' ? (
      <ChatPanel turn={media.turn} timing={DONE_CHAT} width={mw} x={mx} y={my} />
    ) : media.kind === 'terminal' ? (
      <TerminalPanel run={media.run} timing={{command: -10, output: -9, perLine: 0, highlight: -5}} width={mw} x={mx} y={my} footnote="" />
    ) : media.kind === 'footage' ? (
      <Footage clip={media.footage.clip} trimBefore={media.footage.at} width={mw} x={mx} y={my}
        zooms={media.footage.zoom ? [{at: 0, ...media.footage.zoom}] : []} annotations={media.footage.annotations} />
    ) : (
      <>
        {media.clips.map((c, i) => {
          const w = (square ? 560 : 600) * u;
          const pos = square
            ? [{x: 60, y: 480}, {x: 470, y: 600}, {x: 260, y: 760}][i]
            : [{x: 1000, y: 90}, {x: 1270, y: 380}, {x: 960, y: 650}][i];
          return (
            <div key={i} style={{position: 'absolute', inset: 0, rotate: `${[-3, 2.5, -1.5][i]}deg`}}>
              <Footage clip={c.clip} trimBefore={c.at} width={w} x={pos.x * u} y={pos.y * u}
                zooms={c.zoom ? [{at: 0, ...c.zoom}] : []} annotations={c.annotations} />
            </div>
          );
        })}
      </>
    );

  const content = (
    <>
      {mediaEl}
      {/* Text block */}
      <div style={{position: 'absolute', left: (square ? 60 : 80) * u, top: (square ? 50 : 90) * u, width: (square ? 860 : 840) * u}}>
        <div style={{fontFamily: HAND, fontSize: (square ? 56 : 62) * u, color: theme.accent, marginBottom: 14 * u}}>
          <Underline color={theme.accent2} strokeWidth={6 * u} iterations={2} progress={1}>{tool}</Underline>
        </div>
        <Headline lines={headline} highlight={highlight} size={headSize} color={ink} />
        {/* long subtitles shrink instead of wrapping onto a third line (aim for <= ~45 characters) */}
        <div style={{fontFamily: HAND, fontSize: (square ? 38 : 42) * Math.min(1, 46 / Math.max(sub.length, 1)) ** 0.6 * u,
          color: dark ? '#cfcfcf' : PENCIL, marginTop: 18 * u, lineHeight: 1.2}}>
          {sub}
        </div>
      </div>
      {/* Doodle character */}
      <div style={{position: 'absolute', ...(square ? {right: 50 * u, top: 40 * u} : {left: 90 * u, bottom: 60 * u})}}>
        <ExcalidrawDrawing lib={character.lib} item={character.item} height={(square ? 200 : 330) * u} color={dark ? '#fff' : undefined} />
      </div>
      {!square ? (
        <RoughLayer width={width} height={height}>
          <RoughArrow from={[430 * u, 870 * u]} to={[mx - 30 * u, 760 * u]} color={theme.accent} bend={-70} strokeWidth={5} seed={77} />
        </RoughLayer>
      ) : null}
      {/* Built-with note + name */}
      <div style={{position: 'absolute', right: (square ? 40 : 60) * u, top: (square ? 430 : 70) * u, zIndex: 2}}>
        {badge ? <StickyNote text={badge} at={-30} rotate={4} size={(square ? 36 : 40) * u} color="#ffe873" /> : null}
      </div>
      <div style={{position: 'absolute', ...(square ? {left: 60 * u, bottom: 12 * u} : {right: 60 * u, bottom: 26 * u}), fontFamily: HAND,
        fontSize: (square ? 26 : 30) * u, color: dark ? '#bdbdbd' : PENCIL}}>
        {CREATOR_NAME}
      </div>
    </>
  );

  return dark ? <AbsoluteFill style={{backgroundColor: theme.dark}}>{content}</AbsoluteFill> : <Paper tint={theme.tint}>{content}</Paper>;
};
