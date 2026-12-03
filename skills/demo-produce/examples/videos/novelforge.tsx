// EXAMPLE from a real project (3 AI-built tools). Paths assume it lives in studio/src/videos/ of a workspace,
// with its scripts in <workspace>/scripts/ and its clips in studio/public/footage/<tool>/.
import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {FootageScene, HeadlineScene, OutroScene, StatsScene, TitleScene, WhiteboardScene} from '../components/Scenes';
import {RoughBox, RoughLayer, RoughLine} from '../doodle/Rough';
import {makeVideo} from '../engine/ScriptVideo';
import type {Script} from '../engine/timing';
import {HAND, INK, LINKS, THEMES, makeTheme} from '../theme';
import storyScript from '../../../scripts/5-novelforge-story.json';
import featureScript from '../../../scripts/6-novelforge-features.json';

// NovelForge footage was recorded on the sandbox copy with Claude (claude-opus-5-5) as the model, through
// tools/ollama_claude_bridge.py. The app itself runs offline with Ollama; the video says so on screen.

const theme = makeTheme('NovelForge AI', '#8a4fff', '#f5c842', '#080b14', '#f1eaff');
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const GEN = 'footage/novelforge/generate.mp4';
const URL_WRITER = 'novelforge · writer model: claude-opus-5-5';

/** Stacks of light novels + a blank page with a blinking cursor. */
const NovelStack: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const p = (a: number, b: number) => interpolate(frame, [a * fps, b * fps], [0, 1], clamp);
  const ox = (square ? 560 : 880) * u;
  const oy = (square ? 120 : 600) * u;
  const colors = ['#ffd8a8', '#d0bfff', '#a5d8ff', '#ffc9c9', '#b2f2bb', '#fff3bf'];
  const books = [0, 1, 2, 3, 4, 5];
  const px = ox + (square ? 230 : 330) * u;
  return (
    <RoughLayer width={width} height={height}>
      {books.map((i) => (
        <RoughBox key={i} x={ox + ((i * 7) % 3) * 8 * u} y={oy + (5 - i) * 34 * u} w={(square ? 170 : 200) * u} h={30 * u} color={INK}
          fill={colors[i]} fillStyle="hachure" seed={300 + i} progress={p(0.1 + i * 0.12, 0.4 + i * 0.12)} />
      ))}
      <RoughBox x={px} y={oy - 10 * u} w={(square ? 170 : 210) * u} h={(square ? 220 : 240) * u} color={INK} fill="#fff" fillStyle="solid"
        seed={320} progress={p(2.4, 2.9)} />
      <RoughLine points={[[px + 28 * u, oy + 40 * u], [px + 28 * u, oy + 80 * u]]} color={theme.accent} strokeWidth={4} seed={321}
        progress={frame % 30 < 16 && frame > 2.9 * fps ? 1 : 0} />
      <text x={px + (square ? 85 : 105) * u} y={oy + (square ? 250 : 275) * u} textAnchor="middle" fontFamily={HAND} fontSize={30 * u}
        fill={theme.accent} opacity={p(3.0, 3.2)}>chapter 1…?</text>
    </RoughLayer>
  );
};

export const NovelForgeStory = makeVideo({
  videoId: '5-novelforge-story',
  music: {src: 'music/norm/presentation-calm.mp3', startFrom: 0},
  script: storyScript as Script,
  minSeconds: {meet: 2.8, plot: 5, write: 7.5, world: 7, polish: 6.5, close: 3.4, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'pain':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Not Sure'}} Sketch={NovelStack} />;
      case 'meet':
        return <TitleScene scene={scene} theme={theme} title="NovelForge AI" tagline="your light-novel co-writer" />;
      case 'plot':
        return <FootageScene scene={scene} theme={theme} clip={GEN} trimBefore={0.2} playbackRate={1.9} url="novelforge · plot writing"
          zooms={[{at: 0, x: 960, y: 330, scale: 1.45}]} />;
      case 'write':
        return <FootageScene scene={scene} theme={theme} clip={GEN} trimBefore={30} playbackRate={3.2} url={URL_WRITER} />;
      case 'world':
        return <FootageScene scene={scene} theme={theme} clip="footage/novelforge/tour.mp4" trimBefore={3.8} url="novelforge · character profile" />;
      case 'polish':
        return <FootageScene scene={scene} theme={theme} clip="footage/novelforge/review.mp4" trimBefore={2} playbackRate={2.2} url="novelforge · draft review" />;
      case 'close':
        return <HeadlineScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Wizard'}} />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});

export const NovelForgeFeatures = makeVideo({
  videoId: '6-novelforge-features',
  music: {src: 'music/norm/presentation-calm.mp3', startFrom: 0},
  script: featureScript as Script,
  minSeconds: {hook: 3.4, title: 2.6, plot: 6, pipeline: 8, stream: 6, profiles: 7, review: 7.5, history: 8.4, models: 5.5, built: 4, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'hook':
        return <HeadlineScene scene={scene} theme={theme} dark character={{lib: 'simple-characters', item: 'Wizard'}} />;
      case 'title':
        return <TitleScene scene={scene} theme={theme} title="NovelForge AI" tagline="from a one-line plot to a full chapter" />;
      case 'plot':
        return <FootageScene scene={scene} theme={theme} clip={GEN} trimBefore={0.2} playbackRate={1.7} url="novelforge · plot writing"
          zooms={[{at: 0, x: 960, y: 330, scale: 1.45}]} />;
      case 'pipeline':
        return <FootageScene scene={scene} theme={theme} clip={GEN} trimBefore={13} playbackRate={3.6} url={URL_WRITER}
          zooms={[{at: 0, x: 1020, y: 900, scale: 1.5}]} />;
      case 'stream':
        return <FootageScene scene={scene} theme={theme} clip={GEN} trimBefore={52} playbackRate={2.2} url={URL_WRITER} />;
      case 'profiles':
        return <FootageScene scene={scene} theme={theme} clip="footage/novelforge/tour.mp4" trimBefore={3.8} url="novelforge · character profile" />;
      case 'review':
        return <FootageScene scene={scene} theme={theme} clip="footage/novelforge/review.mp4" trimBefore={2} playbackRate={2} url="novelforge · draft review" />;
      case 'history':
        return <FootageScene scene={scene} theme={theme} clip="footage/novelforge/tour.mp4" trimBefore={12.5} playbackRate={2.4} url="novelforge · history & export" />;
      case 'models':
        return <FootageScene scene={scene} theme={theme} clip="footage/novelforge/settings.mp4" trimBefore={7.0} playbackRate={0.55} url="novelforge · settings"
          annotations={[{kind: 'label', at: 0.8, x: 1180, y: 690, text: '← Claude (demo) · Ollama offline', size: 28, color: '#e03131'}]} />;
      case 'built':
        return <StatsScene scene={scene} theme={theme} footnote="planned, written and tested with Claude" />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});
