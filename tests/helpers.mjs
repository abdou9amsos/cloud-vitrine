// What every test needs: the site on a local server, a browser, and a few ways to act like a reader.
import fs from 'node:fs';
import { launch, serve } from '../tools/browser.mjs';

export const nap = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Opens pages of the site and collects the errors they report. SITE can name an address to test instead of this folder. */
export async function openSite({ ranges = true } = {}) {
  const server = process.env.SITE ? { url: process.env.SITE, close() {} } : await serve('site', { ranges });
  const browser = await launch();
  const errors = [];
  const open = async (path, width, theme, { still = false, height = width < 500 ? 844 : 900 } = {}) => {
    const page = await browser.newPage();
    await page.setViewport({ width, height, isMobile: width < 500, hasTouch: width < 500 });
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' },
    ]);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(server.url) && !r.url().endsWith('favicon.ico'))
        errors.push(`${r.status()} ${r.url()}`);
    });
    await page.goto(server.url + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const close = async () => {
    await browser.close();
    server.close();
  };
  return { url: server.url, browser, errors, open, close };
}

/** Counts checks and prints the ones that fail. */
export function checker(name) {
  const result = { passed: 0, failed: 0 };
  const ok = (good, what, got) => {
    result[good ? 'passed' : 'failed']++;
    if (!good) console.log(`FAIL ${name}: ${what}${got === undefined ? '' : ` -> ${JSON.stringify(got)}`}`);
  };
  const report = (errors) => {
    if (errors.length) result.failed++;
    console.log(
      `${name}: ${result.passed} passed, ${result.failed} failed${errors.length ? `, page errors: ${JSON.stringify(errors)}` : ''}`,
    );
    if (result.failed) process.exitCode = 1;
  };
  return { ok, report };
}

/** Runs one group of checks on a lesson, as named on the command line: <group> [width] [theme] */
export async function run(lesson, makeGroups) {
  const [group, w = '1240', theme = 'light'] = process.argv.slice(2);
  const width = +w;
  const site = await openSite({ ranges: group !== 'norange' });
  const { ok, report } = checker(`${lesson} ${group} ${width} ${theme}`);
  try {
    const p = await site.open(`${lesson}/`, width, theme, { still: group === 'still' });
    const txt = (s) => p.$eval(s, (e) => e.textContent.trim());
    const val = (s) => p.$eval(s, (e) => e.value);
    const frames = () =>
      p.evaluate(
        () =>
          new Promise((resolve) => {
            let n = 0;
            const next = () => (++n > 4 ? resolve() : requestAnimationFrame(next));
            next();
          }),
      );
    /** Saves a picture of one element, only when SHOTS=1 is set. */
    const shot = async (s, name) => {
      if (!process.env.SHOTS) return;
      fs.mkdirSync('tests/shots', { recursive: true });
      const element = await p.$(s);
      await element.screenshot({ path: `tests/shots/${lesson}_${width}_${name}.png` });
      await frames();
    };
    const tap = async (s) => {
      const element = await p.$(s);
      await element.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await frames();
      await element.click();
    };
    /** Moves a slider with the arrow keys until it shows the value. */
    const set = async (s, value) => {
      await p.focus(s);
      for (let i = 0; i < 200; i++) {
        const now = +(await val(s));
        if (now === value) break;
        await p.keyboard.press(now < value ? 'ArrowRight' : 'ArrowLeft');
        if (+(await val(s)) === now) break;
      }
      return +(await val(s));
    };
    /** Turns a switch on or off. */
    const sw = async (id, on) => {
      if ((await p.$eval(`#${id}`, (e) => e.checked)) !== on) await tap(`label:has(#${id})`);
    };
    /** Waits until something is true. Returns the time it took, or -1. */
    const until = async (test, ms, every = 100) => {
      const start = Date.now();
      while (Date.now() - start < ms) {
        if (await test()) return Date.now() - start;
        await nap(every);
      }
      return -1;
    };
    const groups = makeGroups({ p, width, ok, txt, val, shot, tap, set, sw, until });
    if (!groups[group]) throw new Error(`choose one of: ${Object.keys(groups).join(', ')}`);
    await nap(500);
    await groups[group]();
  } catch (e) {
    ok(false, 'stopped', e.message.split('\n')[0]);
  } finally {
    report(site.errors);
    await site.close();
  }
}
