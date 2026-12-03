// Shared capture helpers: launch installed Chrome, inject a visible cursor + click ripple, smooth mouse moves.
import {chromium} from '../../studio/node_modules/playwright/index.mjs';
import {loadConfig, resolveTools, requireTool} from '../../tools/lib/config.mjs';

const TOOLS = resolveTools(loadConfig());

export const VIEWPORT = {width: 1440, height: 810};
export const SCALE = 4 / 3; // => 1920x1080 frames, larger UI text for phone viewers

const CURSOR_JS = `
(() => {
  if (window.__demoCursor) return;
  const c = document.createElement('div');
  c.id = '__demo_cursor';
  c.innerHTML = '<svg width="28" height="28" viewBox="0 0 28 28"><path d="M4 2 L4 22 L9.5 17 L13 25 L16.5 23.5 L13 15.5 L20.5 15.5 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  Object.assign(c.style, {position: 'fixed', left: '0px', top: '0px', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(-3px,-2px)'});
  const style = document.createElement('style');
  style.textContent = '@keyframes __demo_ripple{from{transform:translate(-50%,-50%) scale(.2);opacity:.75}to{transform:translate(-50%,-50%) scale(1.6);opacity:0}}';
  document.documentElement.appendChild(style);
  document.documentElement.appendChild(c);
  const pos = JSON.parse(sessionStorage.getItem('__demo_pos') || '[720,405]');
  c.style.left = pos[0] + 'px'; c.style.top = pos[1] + 'px';
  window.addEventListener('mousemove', (e) => {
    c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px';
    sessionStorage.setItem('__demo_pos', JSON.stringify([e.clientX, e.clientY]));
  }, true);
  window.addEventListener('mousedown', (e) => {
    const r = document.createElement('div');
    Object.assign(r.style, {position: 'fixed', left: e.clientX + 'px', top: e.clientY + 'px', width: '46px', height: '46px', borderRadius: '50%',
      background: 'rgba(255, 196, 0, .55)', zIndex: 2147483646, pointerEvents: 'none', animation: '__demo_ripple .55s ease-out forwards'});
    document.documentElement.appendChild(r);
    setTimeout(() => r.remove(), 700);
  }, true);
  window.__demoCursor = true;
})();`;

/** hideTextPrefixes: leaf elements whose text starts with one of these are hidden (recording browser only). */
export async function launch({extraCss = '', hideTextPrefixes = []} = {}) {
  // Installed Chrome/Edge only: Playwright never downloads a browser.
  const browser = await chromium.launch({executablePath: requireTool('chrome', TOOLS.chrome), headless: true});
  const context = await browser.newContext({viewport: VIEWPORT, deviceScaleFactor: SCALE, acceptDownloads: true});
  await context.addInitScript(`document.addEventListener('DOMContentLoaded', () => {${CURSOR_JS}
    const s = document.createElement('style'); s.textContent = ${JSON.stringify(extraCss)}; document.head.appendChild(s);
    const prefixes = ${JSON.stringify(hideTextPrefixes)};
    if (prefixes.length) {
      const hide = () => document.querySelectorAll('body *').forEach((el) => {
        if (el.children.length === 0 && prefixes.some((p) => (el.textContent || '').trim().startsWith(p))) el.style.visibility = 'hidden';
      });
      hide();
      new MutationObserver(hide).observe(document.body, {childList: true, subtree: true, characterData: true});
    }
  });`);
  const page = await context.newPage();
  let mouse = [720, 405];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const api = {
    browser,
    context,
    page,
    /** Smoothly glide the cursor to (x, y) over `ms`. */
    async move(x, y, ms = 700) {
      const [sx, sy] = mouse;
      const steps = Math.max(Math.round(ms / 16), 2);
      for (let i = 1; i <= steps; i++) {
        const t = ease(i / steps);
        await page.mouse.move(sx + (x - sx) * t, sy + (y - sy) * t);
        await page.waitForTimeout(16);
      }
      mouse = [x, y];
    },
    /** Glide to the centre of a locator, then click it. */
    async click(locator, {ms = 700, pause = 250} = {}) {
      await locator.scrollIntoViewIfNeeded().catch(() => {}); // off-screen elements can't be clicked by coordinates
      const box = await locator.boundingBox();
      if (!box) throw new Error('click: element not visible');
      await api.move(box.x + box.width / 2, box.y + box.height / 2, ms);
      await page.waitForTimeout(pause);
      await page.mouse.down();
      await page.mouse.up();
    },
    async hover(locator, ms = 700) {
      await locator.scrollIntoViewIfNeeded().catch(() => {});
      const box = await locator.boundingBox();
      if (!box) throw new Error('hover: element not visible');
      await api.move(box.x + box.width / 2, box.y + box.height / 2, ms);
    },
    /** Smooth scroll by dy pixels over ms. */
    async scroll(dy, ms = 900) {
      const steps = Math.max(Math.round(ms / 16), 2);
      let done = 0;
      for (let i = 1; i <= steps; i++) {
        const target = Math.round(dy * ease(i / steps));
        await page.mouse.wheel(0, target - done);
        done = target;
        await page.waitForTimeout(16);
      }
    },
    async type(text, delay = 45) {
      await page.keyboard.type(text, {delay});
    },
    wait: (ms) => page.waitForTimeout(ms),
  };
  return api;
}
