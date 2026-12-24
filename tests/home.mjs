// The site as a whole: the home page, both lessons, their films and the links between them. node tests/home.mjs 390 dark
import { checker, nap, openSite } from './helpers.mjs';

const [w = '1240', theme = 'light'] = process.argv.slice(2),
  width = +w,
  site = await openSite(),
  { ok, report } = checker(`home ${width} ${theme}`);
const follow = async (page, selector) => {
  const link = await page.$(selector);
  if (!link) return 'no link';
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), link.evaluate((e) => e.click())]);
  return new URL(page.url()).pathname;
};
try {
  const page = await site.open('', width, theme);
  ok((await page.title()) === 'Cloud Vitrine', 'the home page carries the name', await page.title());
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the home page fits the screen');
  ok(
    await page.evaluate(
      () => document.images.length === 2 && [...document.images].every((i) => i.naturalWidth === 1280),
    ),
    'both pictures are there',
  );
  for (const [lesson, title, other] of [
    ['ec2', 'EC2 explained', 'vpc'],
    ['vpc', 'VPC explained', 'ec2'],
  ]) {
    await page.goto(site.url, { waitUntil: 'load' });
    let at = await follow(page, `a[href="${lesson}/"]`);
    ok(at === `/${lesson}/` && (await page.title()).startsWith(title), 'opens ' + title, at);
    await page.click('#vPlay');
    let plays = false;
    for (let i = 0; i < 120 && !plays; i++) {
      plays = await page.$eval('#v', (v) => v.currentTime > 0.5 && !v.paused);
      await nap(100);
    }
    ok(plays, `the film of ${title} plays`);
    await page.$eval('#v', (v) => v.pause());
    at = await follow(page, `a[href="../${other}/"]`);
    ok(at === `/${other}/`, title + ' leads to the other lesson', at);
    at = await follow(page, 'a[href="../"]');
    ok(at === '/', 'the footer leads home', at);
  }
  await page.goto(site.url + 'vpc', { waitUntil: 'load' });
  ok(page.url() === site.url + 'vpc/', 'an address without its last slash works', page.url());
} catch (e) {
  ok(false, 'stopped', e.message.split('\n')[0]);
} finally {
  report(site.errors);
  await site.close();
}
