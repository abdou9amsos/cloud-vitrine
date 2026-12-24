// Uses every control of the EC2 lesson like a reader would. One group: node tests/ec2.mjs quiz 390 dark
import { measureContrast } from './contrast.mjs';
import { nap, run } from './helpers.mjs';

const AT = [0, 13.6, 44.1, 61.6, 84.6, 103.1, 120.5, 146.7, 163.8]; // seconds at which each chapter of the film starts

await run('ec2', ({ p, ok, txt, shot, tap, set, until }) => ({
  async details() {
    const rows = await p.$$eval('#facts tr', (a) =>
      a.map((r) => ({
        cells: r.cells.length,
        topic: r.cells[0].textContent,
        fact: r.cells[1].textContent,
        bold: !!r.querySelector('b'),
        url: r.querySelector('a').href,
      })),
    );
    ok(
      rows.length === 9 && rows.every((r) => r.cells === 3 && r.topic && r.fact.length > 20),
      'nine complete rows',
      rows.length,
    );
    ok(
      rows.every(
        (r) =>
          /^https:\/\/((docs|repost)\.)?aws\.(amazon\.com|com)?/.test(r.url) || /^https:\/\/repost\.aws\//.test(r.url),
      ),
      'every fact links to an AWS page',
      rows.map((r) => r.url),
    );
    ok(rows.filter((r) => r.bold).length === 0, '0 facts in bold');
    const words = await p.evaluate(() => document.body.innerText);
    ok(!/your sheet|the sheet|sheet page/i.test(words), 'the page stands on its own', words.match(/.{30}sheet.{30}/gi));
    await shot('#details', 'details');
  },
  async hero1() {
    const run = async () => +(await txt('#hRun'));
    ok((await run()) === 3 && (await txt('#hCpu')) === '40%', 'starts with 3 servers at 40%', [
      await run(),
      await txt('#hCpu'),
    ]);
    await set('#hV', 800);
    ok((await txt('#hVo')) === '800', 'slider reads 800', await txt('#hVo'));
    ok(/More visitors|Too many/.test(await txt('#hLog')), 'log explains more visitors', await txt('#hLog'));
    await nap(900);
    await shot('header .stage', 'hero_rising');
    let t = await until(async () => (await run()) === 8 && (await txt('#hLost')) === '0', 15000);
    ok(t >= 0, 'grows to 8 servers, nobody turned away', [t, await run(), await txt('#hCpu'), await txt('#hLost')]);
    ok(/Everyone is served again/.test(await txt('#hLog')), 'log says recovered', await txt('#hLog'));
    await nap(700);
    await shot('header .stage', 'hero_eight');
    await tap('#hBreak');
    t = await until(async () => (await run()) === 7, 1500, 30);
    ok(t >= 0 && /^Server down/.test(await txt('#hLog')), 'one server fewer after a break', [
      t,
      await run(),
      await txt('#hLog'),
    ]);
    await shot('header .stage', 'hero_broken');
    t = await until(async () => (await run()) === 8, 9000);
    ok(t >= 0, 'replacement arrives', t);
  },
  async hero2() {
    const run = async () => +(await txt('#hRun'));
    await set('#hV', 800);
    let t = await until(async () => (await run()) === 8, 15000);
    ok(t >= 0, '8 servers first', t);
    await tap('#hZone');
    t = await until(async () => (await run()) <= 5, 1500, 30);
    ok(t >= 0, 'zone A servers are gone', [t, await run()]);
    ok((await txt('#hZone')) === 'Restore Zone A', 'button now restores', await txt('#hZone'));
    await shot('header .stage', 'hero_dark');
    t = await until(async () => (await run()) === 8, 20000);
    ok(t >= 0, 'zone B rebuilds all 8', [t, await run()]);
    await shot('header .stage', 'hero_zoneB');
    await tap('#hZone');
    ok(/Power is back/.test(await txt('#hLog')), 'power back message', await txt('#hLog'));
    await nap(6000);
    await shot('header .stage', 'hero_even');
    await set('#hV', 0);
    t = await until(async () => (await run()) === 2, 20000);
    ok(t >= 0, 'shrinks to the minimum of 2', [t, await run(), await txt('#hCpu')]);
  },
  async hero3() {
    const run = async () => +(await txt('#hRun'));
    await set('#hV', 0);
    let t = await until(async () => (await run()) === 2, 9000);
    ok(t >= 0, '2 servers left', t);
    await tap('label:has(#hAuto)');
    ok(/frozen/.test(await txt('#hLog')), 'auto scaling off message', await txt('#hLog'));
    await set('#hV', 1000);
    await nap(3500);
    ok((await run()) === 2 && (await txt('#hLost')) === '500/s', 'without auto scaling visitors are lost', [
      await run(),
      await txt('#hLost'),
    ]);
    ok(/nobody adds more/.test(await txt('#hLog')), 'log says nobody adds more', await txt('#hLog'));
    await shot('header .stage', 'hero_overload');
    await tap('#hBreak');
    await tap('#hBreak');
    t = await until(async () => (await run()) === 0, 1500, 30);
    ok(t >= 0 && (await txt('#hCpu')) === 'none', 'no server left', [
      t,
      await run(),
      await txt('#hCpu'),
      await txt('#hLost'),
    ]);
    await tap('#hBreak');
    ok(/No server is running/.test(await txt('#hLog')), 'third break is refused', await txt('#hLog'));
    await shot('header .stage', 'hero_none');
    await tap('label:has(#hAuto)');
    t = await until(async () => (await run()) === 8 && (await txt('#hLost')) === '0', 20000);
    ok(t >= 0, 'auto scaling recovers from zero', [t, await run()]);
  },
  async instance() {
    await p.$eval('#anatomy', (e) => e.scrollIntoView({ block: 'center' }));
    await tap('label:has(#p22)');
    ok(/Both doors are open/.test(await txt('#aLog')), 'both open', await txt('#aLog'));
    await nap(1500);
    await shot('#instance .stage', 'inst_open');
    await tap('label:has(#p80)');
    ok(/port 80 is closed/.test(await txt('#aLog')), 'only 22 open', await txt('#aLog'));
    await tap('label:has(#p22)');
    ok(/Both doors are closed/.test(await txt('#aLog')), 'both closed', await txt('#aLog'));
    await tap('label:has(#p80)');
    await tap('#aStop');
    ok(/^Stopped/.test(await txt('#aLog')), 'stopped', await txt('#aLog'));
    const st = await p.$$eval('#stores .state', (a) => a.map((e) => e.textContent));
    ok(
      st.join() === 'Data lost,Data still there,Data still there,Data still there',
      'only the instance store loses data',
      st,
    );
    await nap(900);
    await shot('#instance .stage', 'inst_stopped');
    await shot('#stores', 'inst_stores');
    await tap('#aStop');
    ok(/^Running again/.test(await txt('#aLog')), 'running again', await txt('#aLog'));
    await tap('#udCopy');
    await nap(150);
    ok(['Copied', 'Selected'].includes(await txt('#udCopy')), 'copy button answers', await txt('#udCopy'));
    await nap(1900);
    ok((await txt('#udCopy')) === 'Copy', 'copy button resets', await txt('#udCopy'));
  },
  async types() {
    for (let i = 0; i < 7; i++) {
      await tap('#type' + i);
      const r = await p.$eval('#type' + i, (e) => ({
        n: e.querySelector('.mono').textContent,
        on: e.getAttribute('aria-pressed'),
        f: document.activeElement === e,
        bg: getComputedStyle(e).backgroundColor,
        page: getComputedStyle(document.body).backgroundColor,
      }));
      ok((await txt('#dName')) === r.n && r.on === 'true' && r.f && r.bg !== r.page, 'row ' + r.n, [
        await txt('#dName'),
        r,
      ]);
      const over = await p.evaluate(() =>
        [...document.querySelectorAll('#types *')]
          .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline')
          .map((e) => e.className || e.tagName),
      );
      ok(!over.length, 'nothing spills out for ' + r.n, over);
    }
    await shot('#types', 'types_last');
    await p.mouse.move(5, 5);
    await tap('#type1');
    await shot('#types', 'types_c5d');
  },
  async pricing() {
    for (const [h, win] of [
      [0, 'never runs'],
      [200, 'On-Demand wins'],
      [210, 'commitment wins'],
      [730, 'commitment wins'],
    ]) {
      const g = await set('#payH', h);
      const s = await txt('#paySay');
      ok(g === h && s.includes(win), `${h} hours`, [g, s]);
    }
    await shot('#pricing', 'price_730');
    await set('#payH', 100);
    await shot('#pricing', 'price_100');
    const bars = await p.$$eval('#payRows .bar', (a) => a.map((e) => e.textContent));
    ok(bars.join() === '$10.00,$20.44,$24.82,$1.00,$73.00', 'amounts at 100 hours', bars);
  },
  async ami() {
    const seen = [];
    for (let i = 0; i < 3; i++) {
      await tap('#iNext');
      await nap(700);
      await shot('#ami .stage', `ami_${i + 1}_mid`);
      await nap(2600);
      seen.push(await txt('#iLog'));
      await shot('#ami .stage', `ami_${i + 1}`);
    }
    ok(new Set(seen).size === 3, 'three different steps', seen);
    ok(await p.$eval('#iNext', (e) => e.disabled), 'last step disables the button');
    await tap('#iReset');
    ok(
      /^Server 1 is installed/.test(await txt('#iLog')) && (await p.$eval('#iReset', (e) => e.disabled)),
      'start again',
      await txt('#iLog'),
    );
  },
  async scaling() {
    await tap('#sMore');
    await nap(900);
    await shot('#scaling .duo', 'scale_1_mid');
    await nap(2200);
    await shot('#scaling .duo', 'scale_1');
    ok(/t2\.large/.test(await txt('#tLog')) && /^4 t2/.test(await txt('#wLog')), 'first step', [
      await txt('#tLog'),
      await txt('#wLog'),
    ]);
    await tap('#sMore');
    await nap(3200);
    ok(
      /t2\.2xlarge/.test(await txt('#tLog')) &&
        /^6 t2/.test(await txt('#wLog')) &&
        (await p.$eval('#sMore', (e) => e.disabled)),
      'second step and limit',
      [await txt('#tLog'), await txt('#wLog')],
    );
    await shot('#scaling .duo', 'scale_2');
    await tap('#sCut');
    await nap(900);
    await shot('#scaling .duo', 'scale_cut');
    ok(/closed/.test(await txt('#tLog')) && /stays open/.test(await txt('#wLog')), 'power cut', [
      await txt('#tLog'),
      await txt('#wLog'),
    ]);
    await tap('#sReset');
    ok(
      /^One t2/.test(await txt('#tLog')) &&
        !(await p.$eval('#sMore', (e) => e.disabled)) &&
        !(await p.$eval('#sCut', (e) => e.disabled)),
      'reset',
      await txt('#tLog'),
    );
    await tap('#sCut');
    await nap(600);
    await shot('#scaling .duo', 'scale_cut_first');
  },
  async asg() {
    const row = async (id) => [+(await txt('#slow-' + id)), +(await txt('#paid-' + id))],
      want = {
        manual: [145, 96],
        simple: [40, 72],
        step: [35, 71],
        target: [5, 94],
        scheduled: [0, 96],
        predictive: [0, 80],
      };
    for (const id in want) {
      const r = await row(id);
      ok(r.join() === want[id].join(), 'numbers for ' + id, r);
    }
    for (const id in want) {
      await tap(`label:has(#pol-${id})`);
      await nap(80);
      ok(await p.$eval('#pol-' + id, (e) => e.checked), 'chooses ' + id);
      await shot('.day', `asg_${id}`);
      const t = await p.$$eval('#dayT tbody tr', (a) => a.length);
      ok(t === 24, 'table rows', t);
    }
    await tap('label:has(#gRush)');
    await nap(80);
    const rush = {
      manual: [180, 96],
      simple: [50, 76],
      step: [50, 75],
      target: [10, 99],
      scheduled: [55, 96],
      predictive: [70, 80],
    };
    for (const id in rush) {
      const r = await row(id);
      ok(r.join() === rush[id].join(), 'numbers with the rush for ' + id, r);
    }
    await shot('.day', 'asg_rush');
    await set('#gMax', 4);
    await set('#gMin', 6);
    ok(+(await txt('#gMino')) <= +(await txt('#gMaxo')), 'min never above max', [
      await txt('#gMino'),
      await txt('#gMaxo'),
    ]);
    await shot('.day', 'asg_min6max4');
    await set('#gMin', 2);
    await set('#gMax', 12);
    await p.$eval('#dayC', (e) => e.scrollIntoView({ block: 'center' }));
    const b = await (await p.$('#dayC')).boundingBox();
    await p.mouse.move(b.x + b.width * 0.79, b.y + 150);
    await nap(60);
    ok(/^1[89]:\d\d: \d+ running/.test(await txt('#dayR')), 'pointer reads a time', await txt('#dayR'));
    await shot('.chart', 'asg_hover');
    await p.mouse.move(5, 5);
    await nap(60);
    await p.evaluate(() => document.querySelector('#dayC').focus());
    await p.keyboard.press('ArrowRight');
    const a = await txt('#dayR');
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('ArrowLeft');
    const c = await txt('#dayR');
    ok(/^12:15/.test(a) && /^11:45/.test(c), 'arrow keys', [a, c]);
    await p.keyboard.press('Escape');
    ok(/Worst moment|always ready/.test(await txt('#dayR')), 'escape clears', await txt('#dayR'));
    await tap('#asg summary');
    await nap(80);
    ok(await p.$eval('#asg details', (e) => e.open && e.scrollHeight > 400), 'table opens');
  },
  async quiz() {
    const key = [1, 2, 0, 3, 2, 0, 2, 3, 0, 1, 2, 0];
    await shot('#quiz', 'quiz_start');
    await tap('#qz [data-i="0"]');
    await nap(80);
    ok(/Not this one/.test(await txt('#qz')), 'wrong answer explained');
    await shot('#quiz', 'quiz_wrong');
    ok((await p.evaluate(() => document.activeElement.id)) === 'qNext', 'focus moves to Next');
    await p.reload({ waitUntil: 'load' });
    ok(/Not this one/.test(await txt('#qz')), 'answer survives a reload');
    await tap('#qNext');
    for (let i = 1; i < 12; i++) {
      ok((await txt('#qz .small')).startsWith(`Question ${i + 1} of`), 'question ' + (i + 1));
      await tap(`#qz [data-i="${key[i]}"]`);
      await nap(40);
      ok(/Correct\./.test(await txt('#qz')), `answer ${i + 1} is right`, await txt('#qh'));
      if (i === 8) await shot('#quiz', 'quiz_right');
      await tap('#qNext');
      await nap(40);
    }
    ok(/^11 of 12 correct/.test(await txt('#qh')), 'score', await txt('#qh'));
    ok(/Read again: Pricing/.test(await txt('#qz')), 'says what to read again', await txt('#qz'));
    await shot('#quiz', 'quiz_end');
    await tap('#qAgain');
    ok(/^A nightly job/.test(await txt('#qh')), 'starts over', await txt('#qh'));
    for (let i = 0; i < 12; i++) {
      await tap(`#qz [data-i="${key[i]}"]`);
      await tap('#qNext');
    }
    ok(
      /^12 of 12/.test(await txt('#qh')) && /Nothing to read again/.test(await txt('#qz')),
      'perfect score',
      await txt('#qz'),
    );
  },
  async film() {
    await shot('#film', 'film_poster');
    ok(
      (await p.$eval('#v', (v) => !v.controls)) && (await p.$eval('#vPlay', (b) => b.offsetHeight >= 44)),
      'play button waits on the poster',
    );
    await tap('#vPlay');
    let q = await until(() => p.$eval('#v', (v) => !v.paused && v.currentTime > 0.4 && v.controls), 9000);
    ok(
      q >= 0 && (await p.$eval('#vPlay', (b) => b.offsetHeight === 0)),
      'play button starts the film and gives way to the controls',
      q,
    );
    for (const i of [4, 7, 1]) {
      await tap(`#chap [data-i="${i}"]`);
      const at = AT[i];
      q = await until(
        () =>
          p.$eval(
            '#v',
            (v, at) => !v.paused && v.currentTime > at + 0.3 && v.currentTime < at + 6 && v.readyState > 2,
            at,
          ),
        9000,
      );
      ok(q >= 0, 'chapter ' + i + ' plays', [q, await p.$eval('#v', (v) => v.currentTime)]);
      ok(
        await p.$eval(`#chap [data-i="${i}"]`, (b) => b.getAttribute('aria-current') === 'true'),
        'chapter marked ' + i,
      );
    }
    await shot('#film', 'film_play');
  },
  async norange() {
    await nap(800);
    for (const i of [7, 2]) {
      await tap('#chap [data-i="' + i + '"]');
      const at = AT[i],
        t = await until(
          () =>
            p.$eval('#v', (v, at) => !v.paused && v.currentTime > at && v.currentTime < at + 6 && v.readyState > 2, at),
          15000,
        );
      ok(t >= 0, 'chapter ' + i + ' plays without partial downloads', [
        t,
        await p.$eval('#v', (v) => v.currentTime),
        await txt('#vMsg'),
      ]);
    }
  },
  async scroll() {
    const r = await p.evaluate(async () => {
      const G = [],
        LT = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => LT.push(Math.round(e.duration)))).observe({
        entryTypes: ['longtask'],
      });
      let b = performance.now(),
        go = true;
      const f = () => {
        const t = performance.now();
        G.push(t - b);
        b = t;
        if (go) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
      const H = document.documentElement.scrollHeight;
      for (let y = 0; y < H; y += 90) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 16));
      }
      go = false;
      G.sort((a, b) => a - b);
      return {
        frames: G.length,
        median: +G[G.length >> 1].toFixed(1),
        p99: +G[Math.floor(G.length * 0.99)].toFixed(1),
        worst: +G.at(-1).toFixed(1),
        longtasks: LT,
      };
    });
    ok(r.worst < 400, 'scrolling the whole page', r);
  },
  async contrast() {
    for (const t of ['light', 'dark']) {
      await p.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, t);
      await nap(150);
      const r = await p.evaluate(measureContrast);
      ok(!r.bad.length, t + ' contrast, ' + r.n + ' texts', r.bad.slice(0, 12));
    }
  },
  async still() {
    for (const s of ['header .stage', '#instance .stage', '#ami .stage', '#scaling .duo', '#elb .trio']) {
      await p.$eval(s, (e) => e.scrollIntoView({ block: 'center' }));
      await nap(600);
      await shot(s, 'still_' + s.replace(/\W/g, ''));
    }
    await set('#hV', 700);
    const t = await until(async () => +(await txt('#hRun')) === 7, 20000);
    ok(t >= 0, 'simulation still answers without motion', t);
    await tap('#iNext');
    await nap(500);
    await shot('#ami .stage', 'still_ami1');
    await tap('#aStop');
    await nap(500);
    await shot('#instance .stage', 'still_stopped');
  },
  async theme() {
    for (const t of ['dark', 'light']) {
      await p.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, t);
      await nap(200);
      const c = await p.evaluate(() => ({
        bg: getComputedStyle(document.body).backgroundColor,
        ink: getComputedStyle(document.body).color,
        over: document.documentElement.scrollWidth - innerWidth,
      }));
      ok(c.bg === (t === 'dark' ? 'rgb(7, 15, 38)' : 'rgb(255, 255, 255)') && c.over === 0, 'data-theme=' + t, c);
      for (const id of ['film', 'types', 'pricing', 'asg', 'details', 'quiz']) await shot('#' + id, `theme_${t}_${id}`);
    }
  },
}));
