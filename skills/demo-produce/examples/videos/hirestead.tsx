// EXAMPLE from a real project (3 AI-built tools). Paths assume it lives in studio/src/videos/ of a workspace,
// with its scripts in <workspace>/scripts/ and its clips in studio/public/footage/<tool>/.
import React from 'react';
import {Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BadgesScene, FootageScene, HeadlineScene, OutroScene, StatsScene, TitleScene, WhiteboardScene} from '../components/Scenes';
import {RoughArrow, RoughBox, RoughEllipse, RoughLayer, RoughLine} from '../doodle/Rough';
import {makeVideo} from '../engine/ScriptVideo';
import type {Script} from '../engine/timing';
import {HAND, LINKS, THEMES, makeTheme} from '../theme';
import storyScript from '../../../scripts/3-hirestead-story.json';
import featureScript from '../../../scripts/4-hirestead-features.json';

const theme = makeTheme('Hirestead', '#2f5d50', '#e0a526', '#173029', '#e6f0ec');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Messy spreadsheet + flying sticky notes + missed date — the "before" picture. */
const ExcelChaos: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const p = (a: number, b: number) => interpolate(frame, [a * fps, b * fps], [0, 1], clamp);
  const ox = (square ? 440 : 860) * u;
  const oy = (square ? 170 : 560) * u;
  const cw = (square ? 78 : 110) * u;
  const rh = (square ? 44 : 52) * u;
  const cols = 5;
  const rows = 6;
  const grid: [number, number][][] = [];
  for (let c = 0; c <= cols; c++) grid.push([[ox + c * cw, oy], [ox + c * cw, oy + rows * rh]]);
  for (let r = 0; r <= rows; r++) grid.push([[ox, oy + r * rh], [ox + cols * cw, oy + r * rh]]);
  return (
    <RoughLayer width={width} height={height}>
      {grid.map((pts, i) => (
        <RoughLine key={i} points={pts} strokeWidth={2.5} color="#2b8a3e" seed={50 + i} progress={p(0.1 + i * 0.03, 0.5 + i * 0.03)} />
      ))}
      {/* scribbled cells */}
      {[[1, 1], [3, 2], [0, 4], [2, 3], [4, 5]].map(([c, r], i) => (
        <RoughLine key={`s${i}`} points={[[ox + c * cw + 10 * u, oy + r * rh + rh * 0.7], [ox + c * cw + cw * 0.4, oy + r * rh + rh * 0.3],
          [ox + c * cw + cw * 0.6, oy + r * rh + rh * 0.75], [ox + c * cw + cw - 10 * u, oy + r * rh + rh * 0.25]]}
          strokeWidth={2.5} color="#e03131" seed={80 + i} progress={p(1.0 + i * 0.12, 1.3 + i * 0.12)} />
      ))}
      <RoughEllipse cx={ox + 2.5 * cw} cy={oy + 2.5 * rh} w={cw * 1.6} h={rh * 1.5} color="#e03131" seed={91} strokeWidth={4}
        progress={p(1.8, 2.3)} />
      {/* missed date on a calendar page */}
      <RoughBox x={ox + cols * cw + (square ? 30 : 60) * u} y={oy} w={(square ? 130 : 170) * u} h={(square ? 140 : 180) * u} color="#1e1e1e"
        seed={95} progress={p(2.2, 2.7)} />
      <RoughEllipse cx={ox + cols * cw + (square ? 100 : 145) * u} cy={oy + (square ? 90 : 105) * u} w={70 * u} h={60 * u} color="#e03131"
        seed={96} strokeWidth={4} progress={p(3.6, 4.0)} />
      <RoughArrow from={[ox + cols * cw + (square ? 40 : 90) * u, oy - 70 * u]} to={[ox + cols * cw + (square ? 80 : 120) * u, oy + 60 * u]}
        color="#e03131" bend={-30} seed={97} progress={p(3.9, 4.4)} />
      <text x={ox + cols * cw + (square ? 100 : 145) * u} y={oy + (square ? 102 : 118) * u} textAnchor="middle" fontFamily={HAND}
        fontSize={44 * u} fill="#1e1e1e" opacity={p(2.6, 2.8)}>14</text>
      <text x={ox + cols * cw + (square ? 10 : 30) * u} y={oy - 80 * u} fontFamily={HAND} fontSize={34 * u} fill="#e03131"
        opacity={p(3.9, 4.1)}>follow-up?!</text>
    </RoughLayer>
  );
};

const Logo: React.FC = () => <Img src={staticFile('logos/hirestead.png')} style={{width: 150, height: 150}} />;

export const HiresteadStory = makeVideo({
  videoId: '3-hirestead-story',
  music: {src: 'music/norm/groove-bed.mp3', startFrom: 0},
  script: storyScript as Script,
  minSeconds: {meet: 3, profile: 8.8, ai: 9, close: 3.2, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'pain':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Confused'}} Sketch={ExcelChaos} />;
      case 'meet':
        return <TitleScene scene={scene} theme={theme} title="Hirestead" tagline="your job search, finally organised" logo={<Logo />} />;
      case 'track':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/companies.mp4" trimBefore={0.4} playbackRate={1.25}
            url="hirestead · companies & jobs"
            zooms={[{at: 5.4, x: 960, y: 540, scale: 1}, {at: 6.6, x: 1000, y: 430, scale: 1.35}]}
            annotations={[{kind: 'circle', at: 6.1, x: 857, y: 202, w: 147, h: 440, color: '#e03131'}]} />
        );
      case 'profile':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/skillmatch.mp4" trimBefore={5.6}
            url="hirestead · job"
            zooms={[{at: 0.6, x: 960, y: 540, scale: 1}, {at: 1.8, x: 1620, y: 900, scale: 1.6}, {at: 5.8, x: 1620, y: 900, scale: 1.6},
              {at: 5.9, x: 1620, y: 700, scale: 1.6}]}
            annotations={[
              {kind: 'circle', at: 3.2, until: 5.85, x: 1790, y: 904, w: 66, h: 37},
              {kind: 'circle', at: 5.95, x: 1790, y: 516, w: 66, h: 37},
              {kind: 'box', at: 6.2, x: 1428, y: 807, w: 184, h: 28},
              {kind: 'label', at: 6.4, x: 1175, y: 799, text: 'missing →', size: 30},
            ]} />
        );
      case 'ai':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/ai.mp4" trimBefore={12.8} playbackRate={4} url="hirestead · write with AI (Claude)"
            annotations={[{kind: 'label', at: 6.0, x: 1180, y: 990, text: 'written only from your profile', size: 34}]} />
        );
      case 'never-miss':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/dashboard.mp4" trimBefore={8.6} playbackRate={1.2}
            url="hirestead · dashboard"
            zooms={[{at: 0, x: 860, y: 420, scale: 1.45}, {at: 2.2, x: 860, y: 420, scale: 1.45}, {at: 3.2, x: 830, y: 690, scale: 1.45}]}
            annotations={[
              {kind: 'circle', at: 0.5, until: 2.3, x: 869, y: 352, w: 157, h: 28},
              {kind: 'box', at: 4.0, x: 344, y: 593, w: 460, h: 90},
            ]} />
        );
      case 'close':
        return <BadgesScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Wave'}} />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});

/** A laptop with a padlock: "one SQLite file on your PC". */
const LocalLock: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const p = (a: number, b: number) => interpolate(frame, [a * fps, b * fps], [0, 1], clamp);
  const x = (square ? 600 : 1000) * u;
  const y = (square ? 120 : 600) * u;
  return (
    <RoughLayer width={width} height={height}>
      <RoughBox x={x} y={y} w={300 * u} h={190 * u} color="#1e1e1e" seed={200} progress={p(0.1, 0.6)} />
      <RoughLine points={[[x - 40 * u, y + 215 * u], [x + 340 * u, y + 215 * u]]} color="#1e1e1e" strokeWidth={4} seed={201} progress={p(0.5, 0.8)} />
      <RoughBox x={x + 115 * u} y={y + 80 * u} w={70 * u} h={60 * u} color={theme.accent} seed={202} fill={theme.tint} fillStyle="solid"
        progress={p(0.9, 1.2)} />
      <RoughEllipse cx={x + 150 * u} cy={y + 78 * u} w={50 * u} h={60 * u} color={theme.accent} seed={203} progress={p(1.1, 1.4)} />
      <text x={x + 150 * u} y={y + 270 * u} textAnchor="middle" fontFamily={HAND} fontSize={34 * u} fill={theme.accent} opacity={p(1.4, 1.6)}>
        app.db · on your PC
      </text>
    </RoughLayer>
  );
};

export const HiresteadFeatures = makeVideo({
  videoId: '4-hirestead-features',
  music: {src: 'music/norm/groove-bed.mp3', startFrom: 0},
  script: featureScript as Script,
  minSeconds: {hook: 3.4, title: 2.6, dashboard: 6.5, jobs: 8.8, timeline: 5.5, ai: 13, profile: 7, watch: 5.5, private: 4.2, built: 4.2, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'hook':
        return <HeadlineScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Making a point'}} />;
      case 'title':
        return <TitleScene scene={scene} theme={theme} title="Hirestead" tagline="a private job-search tracker" logo={<Logo />} />;
      case 'dashboard':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/dashboard.mp4" trimBefore={0.3} playbackRate={1.6} url="hirestead · dashboard"
            annotations={[{kind: 'box', at: 1.2, until: 4.6, x: 344, y: 190, w: 1270, h: 120, color: '#e03131'}]} />
        );
      case 'jobs':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/skillmatch.mp4" trimBefore={5.6} url="hirestead · job"
            zooms={[{at: 0.6, x: 960, y: 540, scale: 1}, {at: 1.8, x: 1620, y: 900, scale: 1.6}, {at: 5.8, x: 1620, y: 900, scale: 1.6},
              {at: 5.9, x: 1620, y: 700, scale: 1.6}]}
            annotations={[
              {kind: 'circle', at: 3.2, until: 5.85, x: 1790, y: 904, w: 66, h: 37},
              {kind: 'circle', at: 5.95, x: 1790, y: 516, w: 66, h: 37},
              {kind: 'box', at: 6.2, x: 1428, y: 807, w: 184, h: 28},
              {kind: 'label', at: 6.4, x: 1175, y: 799, text: 'missing →', size: 30},
            ]} />
        );
      case 'timeline':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/timeline.mp4" trimBefore={0.3} url="hirestead · job timeline"
            zooms={[{at: 0, x: 820, y: 640, scale: 1.4}]}
            annotations={[
              {kind: 'circle', at: 1.0, x: 387, y: 588, w: 213, h: 28},
              {kind: 'label', at: 1.4, x: 760, y: 600, text: '← interview → calendar', size: 30},
            ]} />
        );
      case 'ai':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/ai.mp4" trimBefore={12.8} playbackRate={2.6} url="hirestead · write with AI (Claude)"
            zooms={[{at: 0, x: 960, y: 540, scale: 1}, {at: 9.2, x: 960, y: 540, scale: 1}, {at: 10.2, x: 760, y: 600, scale: 1.3}]}
            annotations={[{kind: 'label', at: 3.2, until: 5.0, x: 1000, y: 470, text: 'cost shown first · "show prompt" = exactly what is sent', size: 30},
              {kind: 'label', at: 10.4, x: 1180, y: 990, text: 'written only from your profile', size: 34}]} />
        );
      case 'profile':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/hirestead/profile.mp4" trimBefore={0.5} playbackRate={1.45} url="hirestead · profile → master CV" />
        );
      case 'watch':
        return <FootageScene scene={scene} theme={theme} clip="footage/hirestead/contacts.mp4" trimBefore={0.2} url="hirestead · contacts & export"
            zooms={[{at: 0, x: 1000, y: 420, scale: 1.4}, {at: 3.4, x: 1000, y: 420, scale: 1.4}, {at: 4.6, x: 1500, y: 300, scale: 1.4}]} />;
      case 'private':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Standing Right'}} Sketch={LocalLock} />;
      case 'built':
        return <StatsScene scene={scene} theme={theme} footnote="designed, built and tested with Claude" />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});
