// EXAMPLE from a real project (3 AI-built tools). Paths assume it lives in studio/src/videos/ of a workspace,
// with its scripts in <workspace>/scripts/ and its clips in studio/public/footage/<tool>/.
import {FootageScene, HeadlineScene, OutroScene} from '../components/Scenes';
import {makeVideo} from '../engine/ScriptVideo';
import type {Script} from '../engine/timing';
import {LINKS, THEMES, makeTheme} from '../theme';
import teaserScript from '../../../scripts/7-series-teaser.json';

const theme = THEMES.series;

export const SeriesTeaser = makeVideo({
  videoId: '7-series-teaser',
  music: {src: 'music/norm/creative-technology.mp3', startFrom: 0},
  script: teaserScript as Script,
  minSeconds: {hook: 3.2, codeassist: 3.4, hirestead: 3.4, novelforge: 3.4, outro: 4},
  renderScene: (scene) => {
    switch (scene.id) {
      case 'hook':
        return <HeadlineScene scene={scene} theme={theme} character={{lib: 'simple-characters', item: 'Presenting'}} />;
      case 'codeassist':
        return <FootageScene scene={scene} theme={makeTheme('CodeAssist', '#6d4aff', '#1f7ae0', '#151827', '#efeaff')} clip="footage/codeassist/architecture.mp4" trimBefore={9.0}
          playbackRate={0.7} url="CodeAssist · generated architecture" zooms={[{at: 0, x: 850, y: 410, scale: 1.45}]} />;
      case 'hirestead':
        return <FootageScene scene={scene} theme={makeTheme('Hirestead', '#2f5d50', '#e0a526', '#173029', '#e6f0ec')} clip="footage/hirestead/ai.mp4" trimBefore={2}
          url="Hirestead · skill match" zooms={[{at: 0, x: 1620, y: 880, scale: 1.6}]}
          annotations={[{kind: 'circle', at: 1.0, x: 1790, y: 871, w: 66, h: 37}]} />;
      case 'novelforge':
        return <FootageScene scene={scene} theme={makeTheme('NovelForge AI', '#8a4fff', '#f5c842', '#080b14', '#f1eaff')} clip="footage/novelforge/generate.mp4" trimBefore={55}
          playbackRate={2} url="NovelForge · writer model: claude-opus-5-5" />;
      case 'outro':
        return <OutroScene scene={scene} theme={theme} links={LINKS} />;
      default:
        return null;
    }
  },
});
