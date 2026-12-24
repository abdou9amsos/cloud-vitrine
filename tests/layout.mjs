// At each width: no text on top of other text, cut off or past the screen edge, and no control too small to touch.
// node tests/layout.mjs ec2 light 360 390 1240
import { checker, nap, openSite } from './helpers.mjs';

/** Puts a lesson in its first state, or in one where long texts and extra rows are showing. */
const STATES = {
  ec2: (used) => {
    if (used)
      (() => {
        document.querySelector('#type6').click();
        document.querySelector('#asg details').open = true;
        const b = document.querySelector('#qz [data-i="0"]:not(:disabled)');
        b && b.click();
        const s = document.querySelector('#payH');
        s.value = 730;
        s.dispatchEvent(new Event('input', { bubbles: true }));
      })();
    else
      (() => {
        document.querySelector('#type2').click();
        document.querySelector('#asg details').open = false;
      })();
  },
  vpc: (used) => {
    const q = (s) => document.querySelector(s),
      sw = (id, v) => {
        const e = q('#' + id);
        if (e.checked !== v) e.click();
      },
      sl = (id, v) => {
        const e = q('#' + id);
        e.value = v;
        e.dispatchEvent(new Event('input', { bubbles: true }));
      };
    if (used) {
      q('#hPick [data-v=ssh]').click();
      sl('cN', 17);
      q('#rPick [data-v=none]').click();
      sw('s90', false);
      sw('sAns', false);
      q('#lCase [data-v=db]').click();
      q('#log2').click();
      sl('mN', 40);
      sl('eGb', 5000);
      sw('eOn', true);
      sw('yJam', true);
      sw('ySpy', true);
      q('#kNext').click();
      sw('cover', true);
      const a = q('#clue [data-i="3"]');
      a && a.click();
      const b = q('#qz [data-i="0"]:not(:disabled)');
      b && b.click();
    } else {
      q('#hPick [data-v=up]').click();
      sl('cN', 24);
      q('#rPick [data-v=nat]').click();
      sw('s90', true);
      sw('sAns', true);
      q('#lCase [data-v=answer]').click();
      sl('mN', 8);
      sl('eGb', 1000);
      sw('eOn', false);
      sw('yJam', false);
      sw('ySpy', false);
      sw('cover', false);
    }
  },
};

const measure = () => {
  const T = [],
    out = [],
    tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) {
    const n = tw.currentNode,
      e = n.parentElement;
    if (!n.textContent.trim() || e.closest('script,style,nav')) continue;
    if (!e.closest('svg') && !e.offsetParent) continue;
    if (e.closest('details:not([open])') && !e.closest('summary')) continue;
    const g = document.createRange();
    g.selectNodeContents(n);
    for (const c of g.getClientRects())
      if (c.width > 1 && c.height > 1)
        T.push({
          x: c.left,
          y: c.top + scrollY,
          r: c.right,
          b: c.bottom + scrollY,
          t: n.textContent.trim().slice(0, 28),
          e,
        });
  }
  T.sort((a, b) => a.y - b.y);
  for (let i = 0; i < T.length; i++) {
    const a = T[i];
    if (a.r > innerWidth + 1 && !a.e.closest('.scroll,pre')) out.push(['off screen', a.t]);
    let q = a.e;
    while (q && q !== document.body) {
      const s = getComputedStyle(q);
      if (s.overflowX === 'hidden' || s.overflowX === 'clip') {
        const c = q.getBoundingClientRect();
        if (a.r > c.right + 1 || a.x < c.left - 1) out.push(['cut', a.t]);
      }
      q = q.parentElement;
    }
    const bx = a.e.closest(
      'button,.btn,.sw,.trap,td,th,.row>*,.rule>*,.read dd,.slide output,.raw,.facts>div,.bar,.price,.keys div,.nums div',
    );
    if (bx && !a.e.closest('.scroll')) {
      const c = bx.getBoundingClientRect();
      if (a.r > c.right + 1.5) out.push(['past its box by ' + Math.round(a.r - c.right), a.t]);
    }
    for (let j = i + 1; j < T.length && T[j].y < a.b; j++) {
      const b = T[j];
      if (b.e === a.e) continue;
      const ox = Math.min(a.r, b.r) - Math.max(a.x, b.x),
        oy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
      if (ox > 2 && oy > 5) out.push(['overlap', a.t + ' | ' + b.t]);
    }
  }
  const small = [...document.querySelectorAll('button,.sw,label.rule,summary,.pol label,input[type=range],nav a')]
    .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5)
    .map((e) => [
      'small target ' + Math.round(e.getBoundingClientRect().height),
      e.textContent.trim().slice(0, 20) || e.id,
    ]);
  const tiny = [...new Set(T.filter((t) => parseFloat(getComputedStyle(t.e).fontSize) < 13).map((t) => t.t))].map(
    (t) => ['under 13px', t],
  );
  return {
    over: document.documentElement.scrollWidth - innerWidth,
    out: [...new Set([...out, ...small, ...tiny].map((x) => x.join(': ')))],
  };
};

const [lesson, theme, ...widths] = process.argv.slice(2),
  site = await openSite(),
  { ok, report } = checker('layout ' + [lesson, theme, ...widths].join(' '));
try {
  const page = await site.open(lesson + '/', +widths[0], theme, { height: 900 });
  for (const width of widths) {
    await page.setViewport({ width: +width, height: 900 });
    await nap(350);
    for (const used of [false, true]) {
      await page.evaluate(STATES[lesson], used);
      await nap(120);
      const { over, out } = await page.evaluate(measure);
      ok(over <= 0 && !out.length, width + (used ? ' after use' : ' at the start'), { over, out });
    }
  }
} catch (e) {
  ok(false, 'stopped', e.message.split('\n')[0]);
} finally {
  report(site.errors);
  await site.close();
}
