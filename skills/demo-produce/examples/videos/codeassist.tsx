// EXAMPLE from a real project (3 AI-built tools). Paths assume it lives in studio/src/videos/ of a workspace,
// with its scripts in <workspace>/scripts/ and its clips in studio/public/footage/<tool>/.
import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  BadgesScene,
  ChatScene,
  FootageScene,
  HeadlineScene,
  OutroScene,
  StatsScene,
  TitleScene,
  WhiteboardScene,
} from '../components/Scenes';
import {ASK_ORDER, BLAST_RADIUS} from '../data/codeassist';
import {RoughArrow, RoughBox, RoughEllipse, RoughLayer, RoughLine} from '../doodle/Rough';
import {makeVideo} from '../engine/ScriptVideo';
import type {Script} from '../engine/timing';
import {HAND, INK, LINKS, THEMES, makeTheme} from '../theme';
import storyScript from '../../../scripts/1-codeassist-story.json';
import featureScript from '../../../scripts/2-codeassist-features.json';

const theme = makeTheme('CodeAssist', '#6d4aff', '#1f7ae0', '#151827', '#efeaff');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const useP = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (a: number, b: number) => interpolate(frame, [a * fps, b * fps], [0, 1], clamp);
};

/** Tower of code files + a token meter in the red + an AI speech bubble with a made-up fact crossed out. */
const CodeTower: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const p = useP();
  const {width, height} = useVideoConfig();
  const ox = (square ? 560 : 900) * u;
  const oy = (square ? 90 : 610) * u;
  const files = Array.from({length: 6}, (_, i) => i);
  const meterCx = ox + (square ? 320 : 470) * u;
  const meterCy = oy + (square ? 260 : 150) * u;
  const r = (square ? 70 : 90) * u;
  const needle = interpolate(p(0.6, 2.6), [0, 1], [-160, -25]); // degrees, sweeps into the red
  return (
    <RoughLayer width={width} height={height}>
      {files.map((i) => (
        <RoughBox key={i} x={ox + (i % 2) * 14 * u} y={oy + (5 - i) * 46 * u} w={(square ? 170 : 210) * u} h={40 * u} color={INK}
          seed={120 + i} fill="#fff" fillStyle="solid" progress={p(0.1 + i * 0.15, 0.5 + i * 0.15)} />
      ))}
      {files.map((i) => (
        <text key={`t${i}`} x={ox + (i % 2) * 14 * u + 14 * u} y={oy + (5 - i) * 46 * u + 28 * u} fontFamily="Consolas, monospace"
          fontSize={18 * u} fill="#495057" opacity={p(0.4 + i * 0.15, 0.6 + i * 0.15)}>
          {['OrderService.cs', 'legacy_util.java', 'Program.cs', 'schema.sql', 'web.config', 'BasketApi.cs'][i]}
        </text>
      ))}
      {/* token meter */}
      <RoughEllipse cx={meterCx} cy={meterCy} w={r * 2} h={r * 2} color={INK} seed={130} progress={p(0.9, 1.4)} />
      <RoughLine points={[[meterCx, meterCy], [meterCx + r * 0.85 * Math.cos((needle * Math.PI) / 180), meterCy + r * 0.85 * Math.sin((needle * Math.PI) / 180)]]}
        color="#e03131" strokeWidth={5} seed={131} progress={p(1.2, 1.4)} />
      <text x={meterCx} y={meterCy + r + 40 * u} textAnchor="middle" fontFamily={HAND} fontSize={34 * u} fill="#e03131" opacity={p(2.2, 2.4)}>
        tokens 🔥
      </text>
      {/* made-up answer, crossed out */}
      <RoughBox x={meterCx + (square ? -140 : 150) * u} y={meterCy + (square ? 160 : -160) * u} w={260 * u} h={70 * u} color={INK} seed={140}
        progress={p(4.2, 4.6)} />
      <text x={meterCx + (square ? -125 : 165) * u} y={meterCy + (square ? 205 : -115) * u} fontFamily={HAND} fontSize={30 * u} fill={INK} opacity={p(4.5, 4.7)}>
        "uses MongoDB"
      </text>
      <RoughLine points={[[meterCx + (square ? -130 : 160) * u, meterCy + (square ? 170 : -150) * u], [meterCx + (square ? 110 : 400) * u, meterCy + (square ? 220 : -100) * u]]}
        color="#e03131" strokeWidth={5} seed={141} progress={p(5.0, 5.3)} />
    </RoughLayer>
  );
};

/** Index diagram: repository files → code graph + searchable store, drawn as sketchy boxes and arrows. */
const IndexDiagram: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const p = useP();
  const {width, height} = useVideoConfig();
  const x0 = (square ? 560 : 900) * u;
  const y0 = (square ? 120 : 600) * u;
  const bw = (square ? 190 : 230) * u;
  const bh = 80 * u;
  const gap = (square ? 60 : 110) * u;
  const label = (x: number, y: number, t: string, at: number) => (
    <text x={x} y={y} textAnchor="middle" fontFamily={HAND} fontSize={32 * u} fill={INK} opacity={p(at, at + 0.2)}>{t}</text>
  );
  return (
    <RoughLayer width={width} height={height}>
      <RoughBox x={x0} y={y0} w={bw} h={bh * 2.4} color={INK} seed={150} progress={p(0.2, 0.7)} />
      {label(x0 + bw / 2, y0 + bh * 1.3, 'your repo', 0.6)}
      <RoughArrow from={[x0 + bw + 10 * u, y0 + bh * 0.7]} to={[x0 + bw + gap, y0 + bh * 0.5]} color={theme.accent} seed={151} bend={-20}
        progress={p(1.0, 1.5)} />
      <RoughArrow from={[x0 + bw + 10 * u, y0 + bh * 1.7]} to={[x0 + bw + gap, y0 + bh * 1.9]} color={theme.accent} seed={152} bend={20}
        progress={p(1.2, 1.7)} />
      <RoughBox x={x0 + bw + gap} y={y0} w={bw} h={bh} color={theme.accent} seed={153} fill={theme.tint} fillStyle="solid" progress={p(1.5, 1.9)} />
      {label(x0 + bw * 1.5 + gap, y0 + bh * 0.62, 'code graph', 1.8)}
      <RoughBox x={x0 + bw + gap} y={y0 + bh * 1.4} w={bw} h={bh} color={theme.accent2} seed={154} fill="#e7f1ff" fillStyle="solid" progress={p(1.7, 2.1)} />
      {label(x0 + bw * 1.5 + gap, y0 + bh * 2.02, 'search store', 2.0)}
    </RoughLayer>
  );
};

/** Left: "read every file" with a maxed meter. Right: "ask the graph" with a low meter. */
const TokenSplit: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const p = useP();
  const {width, height} = useVideoConfig();
  const cy = (square ? 330 : 720) * u;
  const lx = (square ? 560 : 920) * u;
  const rx = (square ? 820 : 1460) * u;
  const r = (square ? 80 : 95) * u;
  const meter = (cx: number, deg: number, seed: number, at: number, color: string) => (
    <>
      <RoughEllipse cx={cx} cy={cy} w={r * 2} h={r * 2} color={INK} seed={seed} progress={p(at, at + 0.4)} />
      <RoughLine points={[[cx, cy], [cx + r * 0.85 * Math.cos((deg * Math.PI) / 180), cy + r * 0.85 * Math.sin((deg * Math.PI) / 180)]]}
        color={color} strokeWidth={5} seed={seed + 1} progress={p(at + 0.3, at + 0.6)} />
    </>
  );
  return (
    <RoughLayer width={width} height={height}>
      {meter(lx, -20, 160, 0.3, '#e03131')}
      <text x={lx} y={cy + r + 44 * u} textAnchor="middle" fontFamily={HAND} fontSize={34 * u} fill="#e03131" opacity={p(0.7, 0.9)}>read every file</text>
      {meter(rx, -150, 170, 1.6, '#2b8a3e')}
      <text x={rx} y={cy + r + 44 * u} textAnchor="middle" fontFamily={HAND} fontSize={34 * u} fill="#2b8a3e" opacity={p(2.0, 2.2)}>ask the graph</text>
      <RoughArrow from={[lx + r + 20 * u, cy - 20 * u]} to={[rx - r - 20 * u, cy - 20 * u]} color={INK} bend={-50} seed={180} progress={p(1.1, 1.6)} />
    </RoughLayer>
  );
};

const ARCH_ZOOMS = [
  {at: 0.0, x: 860, y: 420, scale: 1.45},
  {at: 2.6, x: 860, y: 420, scale: 1.45},
];

export const CodeAssistStory = makeVideo({
  videoId: '1-codeassist-story',
  music: {src: 'music/norm/digital-horizons.mp3', startFrom: 0.8},
  script: storyScript as Script,
  minSeconds: {ask: 7.8, docs: 6, agile: 8.5, close: 3.4, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'pain':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Frustrated'}} Sketch={CodeTower} />;
      case 'meet':
        return <TitleScene scene={scene} theme={theme} title="CodeAssist" tagline="your AI's map of any codebase" />;
      case 'ask':
        return <ChatScene scene={scene} theme={theme} turn={ASK_ORDER} timing={{question: 0.3, tool: 1.7, toolDone: 2.6, answer: 2.9, perLine: 1.2, circleCite: 4.6}} />;
      case 'docs':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/codeassist/architecture.mp4" trimBefore={8.7} playbackRate={0.6} url="docs viewer · architecture"
            zooms={ARCH_ZOOMS} />
        );
      case 'agile':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/codeassist/agile.mp4" trimBefore={2.6} playbackRate={2.4}
            url="docs viewer · epics & stories" zooms={[{at: 0, x: 1100, y: 540, scale: 1.2}]} />
        );
      case 'close':
        return <BadgesScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Superhero'}} />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});

export const CodeAssistFeatures = makeVideo({
  videoId: '2-codeassist-features',
  music: {src: 'music/norm/digital-horizons.mp3', startFrom: 0.8},
  script: featureScript as Script,
  minSeconds: {hook: 3.6, title: 3.2, index: 7.0, blast: 8.2, docs: 10, agile: 9, trust: 5, built: 4.2, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'hook':
        return <HeadlineScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Thinking'}} />;
      case 'title':
        return <TitleScene scene={scene} theme={theme} title="CodeAssist" tagline="an MCP server for Claude" />;
      case 'index':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Builder'}} Sketch={IndexDiagram} />;
      case 'tokens':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Idea'}} Sketch={TokenSplit} />;
      case 'blast':
        return <ChatScene scene={scene} theme={theme} turn={BLAST_RADIUS} timing={{question: 0.3, tool: 1.8, toolDone: 2.8, answer: 3.1, perLine: 1.1, circleCite: 4.9}} />;
      case 'docs':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/codeassist/architecture.mp4" trimBefore={8.7} playbackRate={0.8} url="docs viewer · architecture"
            zooms={[{at: 0, x: 850, y: 410, scale: 1.45}, {at: 4.0, x: 850, y: 410, scale: 1.45}, {at: 4.6, x: 960, y: 540, scale: 1},
              {at: 6.6, x: 960, y: 540, scale: 1}, {at: 7.3, x: 850, y: 340, scale: 1.55}]}
            annotations={[
              {kind: 'label', at: 7.6, x: 560, y: 560, text: 'sequence diagram', size: 34},
            ]} />
        );
      case 'agile':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/codeassist/agile.mp4" trimBefore={2.6} playbackRate={2.2}
            url="docs viewer · BRS → epics → stories" zooms={[{at: 0, x: 1100, y: 540, scale: 1.2}]} />
        );
      case 'trust':
        return <ChatScene scene={scene} theme={theme} turn={ASK_ORDER} timing={{question: -5, tool: -4, toolDone: -3.5, answer: -3.2, perLine: 0.01, circleCite: 0.6}} />;
      case 'built':
        return <StatsScene scene={scene} theme={theme} footnote="planned, built and tested with Claude" />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});
