import {Config} from '@remotion/cli/config';
// @ts-expect-error - plain ESM helper shared with the capture/production tools
import {loadConfig, detectChrome} from '../tools/lib/config.mjs';

// Use the installed Chrome/Edge (found automatically, or set "paths.chrome" in demo.config.json).
// If none is found, Remotion downloads its own headless browser on first render - avoid that on machines
// where newly downloaded executables are not allowed (constraints.noNewExecutables).
const chrome: string = detectChrome(loadConfig());
if (chrome) {
  Config.setBrowserExecutable(chrome);
  Config.setChromeMode('chrome-for-testing');
}
Config.setVideoImageFormat('jpeg');
