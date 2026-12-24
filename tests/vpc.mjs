// Uses every control of the VPC lesson like a reader would. One group: node tests/vpc.mjs quiz 390 dark
import { measureContrast } from './contrast.mjs';
import { nap, run } from './helpers.mjs';

const AT = [0, 15.4, 30.8, 54.4, 77.9, 87.7, 110.5, 130.2, 141.1]; // seconds at which each chapter of the film starts
/** Every combination of k switches. */
const combos = (k) => Array.from({ length: 2 ** k }, (_, i) => Array.from({ length: k }, (_, b) => !!((i >> b) & 1)));

await run('vpc', ({ p, width, ok, txt, shot, tap, set, sw, until }) => ({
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
      rows.length === 12 && rows.every((r) => r.cells === 3 && r.topic && r.fact.length > 20),
      'twelve complete rows',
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
    ok(rows.filter((r) => r.bold).length === 4, '4 facts in bold');
    const words = await p.evaluate(() => document.body.innerText);
    ok(!/your sheet|the sheet|sheet page/i.test(words), 'the page stands on its own', words.match(/.{30}sheet.{30}/gi));
    await shot('#details', 'details');
  },
  async hero() {
    const want = {
      shop: (g) => (g.igw ? ['found', 'allowed', 'allowed'] : ['none', 'not asked', 'not asked']),
      db: () => ['local', 'allowed', 'allowed'],
      up: (g) =>
        !g.nat
          ? ['none', 'not asked', 'allowed']
          : g.igw
            ? ['found', 'allowed', 'allowed']
            : ['none', 'allowed', 'allowed'],
      steal: () => ['none', 'not asked', 'not asked'],
      ssh: (g) => (g.igw ? ['found', 'allowed', 'refused'] : ['none', 'not asked', 'not asked']),
    };
    for (const [igw, nat] of [
      [true, true],
      [false, true],
      [true, false],
      [false, false],
    ]) {
      await sw('hIgw', igw);
      await sw('hNat', nat);
      for (const j in want) {
        await tap(`#hPick [data-v=${j}]`);
        const got = [await txt('#hRoute'), await txt('#hAcl'), await txt('#hSg')];
        ok(got.join() === want[j]({ igw, nat }).join(), `${j}, gateway ${igw}, nat ${nat}`, got);
        ok(
          (await p.$eval(`#hPick [data-v=${j}]`, (e) => e.getAttribute('aria-pressed'))) === 'true' &&
            (await txt('#hLog')).length > 30,
          'button pressed, text there',
        );
      }
    }
  },
  async heroshots() {
    for (const [j, igw, nat, ms] of [
      ['shop', 1, 1, 2600],
      ['db', 1, 1, 1700],
      ['up', 1, 1, 3200],
      ['steal', 1, 1, 1300],
      ['ssh', 1, 1, 2300],
      ['up', 1, 0, 1500],
      ['up', 0, 1, 3600],
      ['shop', 0, 0, 1200],
    ]) {
      await sw('hIgw', !!igw);
      await sw('hNat', !!nat);
      await tap(`#hPick [data-v=${j}]`);
      await nap(ms);
      await shot('header .stage', `hero_${j}${igw}${nat}`);
    }
  },
  async cut() {
    for (let v = 17; v <= 28; v++) {
      const g = await set('#cN', v),
        got = [await txt('#cNo'), await txt('#cSub'), await txt('#cAll'), await txt('#cUse')],
        f = (x) => x.toLocaleString('en'),
        want = ['/' + v, f(2 ** (v - 16)), f(2 ** (32 - v)), f(2 ** (32 - v) - 5)];
      ok(g === v && got.join('|') === want.join('|'), 'size /' + v, got);
      if ([17, 20, 24, 25, 28].includes(v)) {
        await nap(650);
        await shot('#vpc .stage', 'cut_' + v);
      }
    }
    ok(/only 11/.test(await txt('#cLog')), 'smallest subnet text', await txt('#cLog'));
  },
  async routes() {
    const want = {
        igw1: ['public', 'yes', 'yes', '0.0.0.0/0', 'internet gateway'],
        igw0: ['public', 'no', 'no', '0.0.0.0/0', 'internet gateway'],
        nat1: ['private', 'no', 'yes', '0.0.0.0/0', 'NAT gateway'],
        nat0: ['private', 'no', 'yes', '0.0.0.0/0', 'NAT gateway'],
        none1: ['private', 'no', 'no', 'no other line', '–'],
        none0: ['private', 'no', 'no', 'no other line', '–'],
      },
      logs = new Set();
    for (const k in want) {
      const to = k.slice(0, -1);
      await tap(`#rPick [data-v=${to}]`);
      await sw('rIp', k.endsWith('1'));
      const got = [];
      for (const i of ['rIs', 'rIn', 'rOut', 'rDst', 'rTo']) got.push(await txt('#' + i));
      ok(got.join() === want[k].join(), k, got);
      logs.add(await txt('#rLog'));
      await nap(1100);
      await shot('#routes .stage', 'route_' + k);
    }
    ok(logs.size >= 5, 'different explanations', [...logs]);
  },
  async security() {
    const ids = ['s90', 's100', 'sAns', 'sIn', 'sOut'],
      want = (c) => {
        const [d, a, ans, i, ot] = c;
        return !a
          ? /No rule allows port 443/
          : !i
            ? /security group has no rule for port 443/
            : !ans
              ? /answer is stopped at the edge/
              : !d
                ? /attacker comes in like any visitor/
                : !ot
                  ? /Nothing changes for the customer/
                  : /^Rule 90 refuses the attacker/;
      };
    for (const c of combos(5)) {
      for (let i = 0; i < 5; i++) await sw(ids[i], c[i]);
      const l = await txt('#sLog');
      ok(want(c).test(l), ids.map((x, i) => x + '=' + c[i]).join(' '), l);
    }
  },
  async secshots() {
    const ids = ['s90', 's100', 'sAns', 'sIn', 'sOut'];
    for (const [name, off] of [
      ['all', []],
      ['no90', ['s90']],
      ['no100', ['s100']],
      ['noans', ['sAns']],
      ['noin', ['sIn']],
      ['noout', ['sOut']],
      ['no90in', ['s90', 'sIn']],
    ]) {
      for (const i of ids) await sw(i, !off.includes(i));
      await nap(1500);
      await shot('#security .stage', 'sec_' + name);
    }
    ok((await p.$$eval('#cmp tr', (a) => a.length)) === 6, 'comparison table has 6 rows');
    await shot('#security .stack', 'sec_table');
  },
  async logs() {
    const right = { answer: [1], db: [2], spy: [3, 4] };
    for (const c in right) {
      await tap(`#lCase [data-v=${c}]`);
      ok(/Which line/.test(await txt('#lSay')), 'asks: ' + c, await txt('#lSay'));
      for (let i = 0; i < 7; i++) {
        await tap('#log' + i);
        const s = await txt('#lSay'),
          hit = right[c].includes(i),
          rej = /REJECT/.test(await txt('#log' + i));
        ok(
          hit ? /^That’s it/.test(s) : rej ? /^Refused, but/.test(s) : /^This flow was accepted/.test(s),
          `${c}, line ${i}`,
          s,
        );
        ok(
          (await p.evaluate(() => document.activeElement.id)) === 'log' + i &&
            (await p.$eval('#log' + i, (e) => e.getAttribute('aria-pressed'))) === 'true',
          'focus stays on the line',
        );
        const raw = (await txt('#lRaw')).split(' ');
        ok(
          raw.length === 14 &&
            raw[12] === (rej ? 'REJECT' : 'ACCEPT') &&
            raw[3] === (await txt(`#log${i} .mono`)).split(' :')[0],
          'raw line has 14 fields and agrees',
          raw,
        );
      }
      await tap('#log' + right[c][0]);
      await shot('#logs .case', 'log_' + c);
    }
    await tap('#lFilter [data-v=no]');
    ok((await p.$$eval('#lRows button', (a) => a.length)) === 4, 'four rejected');
    await shot('#logs .case', 'log_rejected');
    await tap('#lFilter [data-v=ok]');
    ok((await p.$$eval('#lRows button', (a) => a.length)) === 3, 'three accepted');
    await tap('#lFilter [data-v=all]');
    ok((await p.$$eval('#lRows button', (a) => a.length)) === 7, 'seven in all');
  },
  async peer() {
    for (const [a, b, c] of combos(3)) {
      await sw('p12', a);
      await sw('p23', b);
      await sw('p13', c);
      const l = await txt('#pLog');
      ok(
        (c
          ? /peering of their own/
          : a && b
            ? /not transitive/
            : a
              ? /no peering with VPC 3 at all/
              : /no way out/
        ).test(l),
        `peerings ${a} ${b} ${c}`,
        l,
      );
      await nap(width < 500 ? 1500 : 1900);
      await shot('#connect .duo .stage', `peer_${+a}${+b}${+c}`);
    }
  },
  async mesh() {
    for (const v of [2, 3, 4, 5, 12, 13, 24, 40]) {
      const g = await set('#mN', v);
      ok(g === v && (await txt('#mNo')) === String(v), v + ' networks', await txt('#mLog'));
      if ([2, 5, 13, 40].includes(v)) await shot('#connect .duo .stage:nth-child(2)', 'mesh_' + v);
    }
  },
  async endp() {
    for (const [gb, usd] of [
      [0, '0.00'],
      [1000, '45.00'],
      [5000, '225.00'],
    ]) {
      await set('#eGb', gb);
      await sw('eOn', false);
      ok((await txt('#eLog')).includes('$' + usd + ' a month'), gb + ' GB through NAT', await txt('#eLog'));
      await nap(700);
      if (gb) await shot('#connect .in > .stage', `endp_off${gb}`);
      await sw('eOn', true);
      ok(
        (await txt('#eLog')).includes(`cost $0 instead of $${usd}`),
        gb + ' GB through the endpoint',
        await txt('#eLog'),
      );
      await nap(1200);
      await shot('#connect .in > .stage', `endp_on${gb}`);
    }
  },
  async hybrid() {
    for (const [j, s, e] of combos(3)) {
      await sw('yJam', j);
      await sw('ySpy', s);
      await sw('yEnc', e);
      const a = await txt('#tunLog'),
        b = await txt('#dxLog');
      ok(
        (s ? /^Encrypted\. Whoever/ : j ? /delay jumps around/ : /^Encrypted, and ready/).test(a),
        `tunnel ${j} ${s} ${e}`,
        a,
      );
      ok(
        (s
          ? e
            ? /private and encrypted/
            : /^Readable/
          : j
            ? /^The jam changes nothing/
            : e
              ? /^A VPN runs inside/
              : /^A steady delay/
        ).test(b),
        `cable ${j} ${s} ${e}`,
        b,
      );
      await nap(j ? 2600 : 900);
      await shot('#hybrid .duo', `hyb_${+j}${+s}${+e}`);
    }
    ok((await p.$$eval('#hyb tr', (a) => a.length)) === 6, 'comparison table has 6 rows');
    await shot('#hybrid .stack', 'hyb_table');
  },
  async client() {
    const seen = [await txt('#kLog')];
    await nap(1700);
    await shot('#client .stage', 'cl_0');
    for (let i = 1; i <= 4; i++) {
      await tap('#kNext');
      await nap(550);
      await shot('#client .stage', `cl_${i}_mid`);
      await nap(2600);
      await shot('#client .stage', 'cl_' + i);
      seen.push(await txt('#kLog'));
    }
    ok(new Set(seen).size === 5, 'five different explanations', seen);
    ok(await p.$eval('#kNext', (e) => e.disabled && e.textContent === 'Done'), 'last step says Done');
    await tap('#kReset');
    ok(
      (await txt('#kLog')) === seen[0] &&
        (await p.$eval('#kReset', (e) => e.disabled)) &&
        (await txt('#kNext')) === 'Install the client',
      'start again',
      await txt('#kLog'),
    );
  },
  async clues() {
    ok((await p.$$eval('#clue tr', (a) => a.length)) === 11, 'eleven clues');
    await shot('#clues', 'clue_open');
    await sw('cover', true);
    ok((await p.$$eval('#clue button', (a) => a.length)) === 11, 'all covered');
    await shot('#clues', 'clue_cover');
    for (let i = 0; i < 11; i++) {
      await tap(`#clue [data-i="${i}"]`);
      ok(
        (await p.evaluate(() => document.activeElement.id)) === 'clue' + i && (await txt('#clue' + i)).length > 5,
        'answer ' + (i + 1) + ' shows and takes the focus',
        await txt('#clue' + i),
      );
    }
    await sw('cover', false);
    ok((await p.$$eval('#clue button', (a) => a.length)) === 0, 'uncovered');
  },
  async quiz() {
    const key = [1, 2, 0, 1, 3, 1, 2, 1, 0, 2, 1, 3];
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
    ok(/Read again: Routes/.test(await txt('#qz')), 'says what to read again', await txt('#qz'));
    await shot('#quiz', 'quiz_end');
    await tap('#qAgain');
    ok(/^Servers in a private subnet/.test(await txt('#qh')), 'starts over', await txt('#qh'));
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
    for (const i of [4, 7, 1, 8, 2]) {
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
    ok(
      Math.abs((await p.$eval('#v', (v) => v.duration)) - 161.1) < 0.3 &&
        (await p.$eval('#v', (v) => v.videoWidth)) === 1920,
      'film length and size',
      await p.$eval('#v', (v) => [v.duration, v.videoWidth, v.videoHeight]),
    );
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
    await nap(1500);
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
    await sw('cover', true);
    await tap('#clue [data-i="0"]');
    await tap('#qz [data-i="0"]');
    await tap('#log2');
    await tap('#hPick [data-v=ssh]');
    for (const t of ['light', 'dark']) {
      await p.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, t);
      await nap(300);
      const r = await p.evaluate(measureContrast);
      ok(!r.bad.length && r.n > 400, t + ' contrast, ' + r.n + ' texts', r.bad.slice(0, 12));
    }
  },
  async still() {
    const S = [
      'header .stage',
      '#vpc .stage',
      '#routes .stage',
      '#security .stage',
      '#connect .duo',
      '#connect .in > .stage',
      '#hybrid .duo',
      '#client .stage',
    ];
    for (const s of S) {
      await p.$eval(s, (e) => e.scrollIntoView({ block: 'center' }));
      await nap(900);
      await shot(s, 'still_' + s.replace(/\W/g, ''));
    }
    for (let i = 0; i < 4; i++) await tap('#kNext');
    await nap(900);
    await shot('#client .stage', 'still_client4');
    await tap('#hPick [data-v=ssh]');
    await nap(900);
    await shot('header .stage', 'still_ssh');
    await sw('eOn', true);
    await nap(900);
    await shot('#connect .in > .stage', 'still_endp');
    ok(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'reduced motion is on');
  },
  async theme() {
    for (const t of ['dark', 'light']) {
      await p.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, t);
      await nap(200);
      const c = await p.evaluate(() => ({
        bg: getComputedStyle(document.body).backgroundColor,
        over: document.documentElement.scrollWidth - innerWidth,
      }));
      ok(c.bg === (t === 'dark' ? 'rgb(18, 10, 43)' : 'rgb(255, 255, 255)') && c.over === 0, 'data-theme=' + t, c);
      for (const id of ['film', 'vpc', 'security', 'logs', 'hybrid', 'clues', 'details', 'quiz'])
        await shot('#' + id, `theme_${t}_${id}`);
    }
  },
  async keys() {
    // every control can be reached and seen with the Tab key
    await p.evaluate(() => scrollTo(0, 0));
    const want = await p.$$eval(
      'a[href],button:not(:disabled),input,video',
      (a) => a.filter((e) => e.offsetParent).length,
    );
    const seen = [];
    for (let i = 0; i < want + 40; i++) {
      await p.keyboard.press('Tab');
      const r = await p.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        window.__s ??= new Set();
        const first = !__s.has(e);
        __s.add(e);
        const c = getComputedStyle(e),
          l = e.closest('label.sw'),
          x = l ? getComputedStyle(l) : c,
          b = e.getBoundingClientRect(),
          th = e.type === 'range';
        return {
          first,
          name: e.id || e.textContent.trim().slice(0, 24) || e.tagName,
          ring: th || (parseFloat(x.outlineWidth) >= 2 && x.outlineStyle !== 'none'),
          vis: b.bottom > 0 && b.top < innerHeight,
        };
      });
      if (!r) break;
      if (r.first) seen.push(r);
    }
    ok(seen.length >= want - 1, 'reaches every control', [seen.length, want]);
    const bad = seen.filter((s) => (!s.ring && s.name !== 'v') || !s.vis);
    ok(!bad.length, 'focus is visible everywhere', bad.slice(0, 8));
  },
}));
