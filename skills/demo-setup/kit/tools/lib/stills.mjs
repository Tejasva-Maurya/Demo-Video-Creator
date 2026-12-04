// Renders many stills from a single bundle and a single browser (seconds per still instead of ~60 s each).
// Used by `node tools/render.mjs --stills ...` and `node tools/thumbs.mjs`. Uses the workspace's own Remotion packages
// and the installed browser only - nothing is downloaded. The temporary bundle (a copy of studio/public on Windows)
// is always deleted afterwards.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {loadConfig, detectChrome} from './config.mjs';
import {STUDIO} from './remotion.mjs';

const req = createRequire(path.join(STUDIO, 'package.json'));

/**
 * @param {{id: string, frame: number, output: string, props?: object}[]} jobs
 * @returns {Promise<{ok: string[], failed: {job: object, error: string}[]}>}
 */
export async function renderStillJobs(jobs, {quiet = false} = {}) {
  const chrome = detectChrome(loadConfig());
  if (!chrome) throw new Error('No Chrome/Edge found - set "paths.chrome" in demo.config.json (no browser is downloaded).');
  const {bundle} = req('@remotion/bundler');
  const {openBrowser, selectComposition, renderStill} = req('@remotion/renderer');
  const t0 = Date.now();
  let serveUrl;
  let browser;
  const ok = [];
  const failed = [];
  try {
    serveUrl = await bundle({
      entryPoint: path.join(STUDIO, 'src', 'index.ts'),
      rootDir: STUDIO,
      publicDir: path.join(STUDIO, 'public'),
      // macOS/Linux: link public/ instead of copying footage+music into the temp bundle (Windows always copies)
      symlinkPublicDir: process.platform !== 'win32',
    });
    for (let attempt = 1; attempt <= 3 && !browser; attempt++) {
      try {
        browser = await openBrowser('chrome', {browserExecutable: chrome, chromeMode: 'chrome-for-testing'});
      } catch (e) {
        if (attempt === 3) throw e;
      }
    }
    const comps = new Map();
    for (const job of jobs) {
      const key = `${job.id}|${JSON.stringify(job.props || {})}`;
      try {
        if (!comps.has(key)) {
          comps.set(key, await selectComposition({serveUrl, id: job.id, inputProps: job.props || {}, puppeteerInstance: browser,
            browserExecutable: chrome, chromeMode: 'chrome-for-testing'}));
        }
        const composition = comps.get(key);
        if (job.frame < 0 || job.frame >= composition.durationInFrames) {
          console.log(`… ${job.id}: frame ${job.frame} is outside 0-${composition.durationInFrames - 1} - skipped`);
          continue;
        }
        const output = path.resolve(job.output);
        fs.mkdirSync(path.dirname(output), {recursive: true});
        await renderStill({composition, serveUrl, output, frame: job.frame, inputProps: job.props || {}, puppeteerInstance: browser,
          browserExecutable: chrome, chromeMode: 'chrome-for-testing', imageFormat: 'png'});
        ok.push(output);
        if (!quiet) console.log(`✓ ${path.relative(path.dirname(STUDIO), output)} (${job.id}, frame ${job.frame})`);
      } catch (e) {
        const msg = String(e?.message || e).split('\n')[0];
        failed.push({job, error: /EPERM|EBUSY/.test(msg) ? 'output file is locked - close it in your image viewer' : msg});
        console.log(`✗ ${job.id} frame ${job.frame}: ${failed.at(-1).error}`);
      }
    }
  } finally {
    if (browser) await browser.close({silent: true}).catch(() => {});
    if (serveUrl && !/^https?:/.test(serveUrl)) {
      try {
        fs.rmSync(serveUrl, {recursive: true, force: true});
      } catch {
        /* a file may still be locked on Windows - it is in the OS temp folder */
      }
    }
  }
  if (!quiet) console.log(`${ok.length} still(s) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return {ok, failed};
}

/** One composition, several frames; outPattern contains {frame}. */
export const renderStills = ({id, frames, outPattern, props = {}}) =>
  renderStillJobs(frames.map((frame) => ({id, frame, props, output: outPattern.replace('{frame}', String(frame))})));
