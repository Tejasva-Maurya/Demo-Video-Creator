import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {BadgesScene, FootageScene, OutroScene, TitleScene, WhiteboardScene} from '../components/Scenes';
import {RoughEllipse, RoughLayer, RoughLine} from '../doodle/Rough';
import {makeVideo} from '../engine/ScriptVideo';
import type {Script} from '../engine/timing';
import {HAND, INK, LINKS, THEMES, makeTheme} from '../theme';
import type {ThumbSpec} from '../thumbs/Thumbnail';
import sampleScript from '../../../scripts/0-sample-story.json';

// SAMPLE video: the minimal pattern every project video follows. One spec per video:
//   theme (tool colours) · script JSON · minSeconds · music · renderScene(scene) -> a scene component.
// Footage coordinates (x/y/w/h) are SOURCE pixels of the 1920x1080 recording - measure them with capture/measure.mjs.

const theme = makeTheme('TaskPilot', THEMES.example.accent, THEMES.example.accent2, THEMES.example.dark, THEMES.example.tint);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Scene-specific sketch: a messy to-do list with overdue items circled. */
const TodoChaos: React.FC<{u: number; square: boolean}> = ({u, square}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const p = (a: number, b: number) => interpolate(frame, [a * fps, b * fps], [0, 1], clamp);
  const ox = (square ? 560 : 900) * u;
  const oy = (square ? 120 : 600) * u;
  const rows = [0.85, 0.6, 0.75, 0.5, 0.7];
  return (
    <RoughLayer width={width} height={height}>
      {rows.map((w, i) => (
        <RoughLine key={i} points={[[ox, oy + i * 52 * u], [ox + 380 * u * w, oy + i * 52 * u]]} color={INK} strokeWidth={3} seed={10 + i}
          progress={p(0.2 + i * 0.15, 0.5 + i * 0.15)} />
      ))}
      <RoughEllipse cx={ox + 140 * u} cy={oy + 104 * u} w={320 * u} h={60 * u} color="#e03131" seed={30} strokeWidth={4} progress={p(1.4, 1.8)} />
      <text x={ox + 330 * u} y={oy + 90 * u} fontFamily={HAND} fontSize={34 * u} fill="#e03131" opacity={p(1.8, 2.0)}>overdue!</text>
    </RoughLayer>
  );
};

export const SampleStory = makeVideo({
  videoId: '0-sample-story',
  script: sampleScript as Script,
  // Scene minimums live in the script ("minSeconds" on a scene) so tools/scene_frames.mjs sees them too.
  // music: {src: 'music/norm/<track>.mp3', startFrom: 0},   // after `node tools/music.mjs normalize`
  renderScene: (scene) => {
    switch (scene.id) {
      case 'pain':
        return <WhiteboardScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Frustrated'}} Sketch={TodoChaos} />;
      case 'meet':
        return <TitleScene scene={scene} theme={theme} />; // title + tagline come from the script's on-screen lines
      case 'feature':
        return (
          <FootageScene scene={scene} theme={theme} clip="footage/sample/dashboard.mp4" trimBefore={0.3} url="taskpilot · dashboard"
            zooms={[{at: 0, x: 960, y: 540, scale: 1}, {at: 3.2, x: 960, y: 540, scale: 1}, {at: 4.2, x: 900, y: 820, scale: 1.35}]}
            annotations={[{kind: 'circle', at: 1.0, until: 3.2, x: 1132, y: 168, w: 330, h: 110}]} />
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

export const SAMPLE_THUMB: ThumbSpec = {
  theme,
  tool: 'TaskPilot',
  headline: ['Your week,', 'planned in one click'],
  highlight: 'planned',
  sub: 'Overdue at a glance · one-click weekly plan',
  media: {kind: 'footage', footage: {clip: 'footage/sample/dashboard.mp4', at: 5.5}},
  character: {lib: 'simple-characters', item: 'Idea'},
  badge: 'sample project', // say "built with Claude ✦" only when the tool really was
};
