// Records a Playwright page via Chrome DevTools screencast and encodes it with the
// user's existing ffmpeg. Avoids Playwright's recordVideo, which needs a downloaded ffmpeg binary.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import {loadConfig, detectFfmpeg, requireTool} from '../../tools/lib/config.mjs';

const SCALE = 4 / 3; // keep in sync with stage.mjs (1440x810 viewport -> 1920x1080 output)

export const FFMPEG = requireTool('ffmpeg', process.env.FFMPEG || detectFfmpeg(loadConfig()).ffmpeg);

export async function startRecording(page, {quality = 92} = {}) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let clockOffset = null; // screencast timestamp minus wall clock, to timestamp the stop moment
  cdp.on('Page.screencastFrame', async ({data, metadata, sessionId}) => {
    if (clockOffset === null) clockOffset = metadata.timestamp - Date.now() / 1000;
    frames.push({buf: Buffer.from(data, 'base64'), t: metadata.timestamp});
    try {
      await cdp.send('Page.screencastFrameAck', {sessionId});
    } catch {
      /* session closed */
    }
  });
  const vp = page.viewportSize();
  // Headless Chrome's screencast always delivers frames at the CSS viewport size (1440x810), whatever the device
  // scale factor; the encoder below upscales them (lanczos) to the 4/3 output size so files are true 1920x1080.
  await cdp.send('Page.startScreencast', {format: 'jpeg', quality, maxWidth: vp.width, maxHeight: vp.height, everyNthFrame: 1});
  const outW = Math.round((vp.width * SCALE) / 2) * 2;
  const outH = Math.round((vp.height * SCALE) / 2) * 2;

  return {
    async stop(outFile, {fps = 30} = {}) {
      // Hold the last frame a moment so the tail isn't cut off.
      await page.waitForTimeout(300);
      // A still page sends no frames, so hold the last frame until this moment.
      const stopT = Date.now() / 1000 + (clockOffset ?? 0);
      await cdp.send('Page.stopScreencast');
      await cdp.detach().catch(() => {});
      if (frames.length === 0) throw new Error('No screencast frames captured');
      const tmp = fs.mkdtempSync(path.join(path.dirname(outFile), '.frames-'));
      const lines = ['ffconcat version 1.0'];
      frames.forEach((f, i) => {
        const name = `f${String(i).padStart(6, '0')}.jpg`;
        fs.writeFileSync(path.join(tmp, name), f.buf);
        const next = frames[i + 1]?.t ?? Math.max(stopT, f.t + 0.1);
        lines.push(`file '${name}'`, `duration ${Math.max(next - f.t, 0.001).toFixed(4)}`);
      });
      // ffconcat needs the last file repeated for its duration to apply.
      lines.push(`file 'f${String(frames.length - 1).padStart(6, '0')}.jpg'`);
      fs.writeFileSync(path.join(tmp, 'list.ffconcat'), lines.join('\n'));
      const r = spawnSync(
        FFMPEG,
        ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.ffconcat'),
         '-vf', `fps=${fps},scale=${outW}:${outH}:flags=lanczos,format=yuv420p`,
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-movflags', '+faststart', path.resolve(outFile)],
        {encoding: 'utf8'},
      );
      fs.rmSync(tmp, {recursive: true, force: true});
      if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr || r.error}`);
      return {frames: frames.length, seconds: Math.max(stopT, frames.at(-1).t) - frames[0].t}; // full clip length incl. held tail
    },
  };
}
