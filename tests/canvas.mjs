// Labels painted on the drawings of the VPC lesson: overlapping, cut by the edge, too small, or covered by a shape.
// node tests/canvas.mjs 360 390 1240
import { checker, nap, openSite } from './helpers.mjs';

/** Watches every label and shape as it is painted, before the lesson starts. */
const watch = () => {
  window.IntersectionObserver = class {
    constructor(f) {
      this.f = f;
    }
    observe(e) {
      this.f([{ isIntersecting: true, target: e }]);
    }
    unobserve() {}
    disconnect() {}
  };
  const P = CanvasRenderingContext2D.prototype,
    S = new Map(),
    bad = (window.__bad = new Map()),
    cnt = (window.__cnt = { n: 0 });
  let path = [];
  const bb = (c, x, y, w, h) => {
    const m = c.getTransform(),
      q = [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]),
      X = q.map((v) => v[0]),
      Y = q.map((v) => v[1]);
    return { x: Math.min(...X), y: Math.min(...Y), r: Math.max(...X), b: Math.max(...Y) };
  };
  const flag = (c, k, t) => {
    const key = c.canvas.id + ' | ' + k + ' | ' + t;
    bad.set(key, (bad.get(key) ?? 0) + 1);
  };
  const o1 = P.clearRect;
  P.clearRect = function (...a) {
    S.set(this.canvas, []);
    return o1.apply(this, a);
  };
  const o2 = P.fillText;
  P.fillText = function (s, x, y) {
    o2.call(this, s, x, y);
    if (this.globalAlpha < 0.35 || !this.canvas.id) return;
    const m = this.measureText(s),
      w = m.width,
      al = this.textAlign,
      px = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x,
      q = bb(this, px, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
      d = this.canvas.width / this.canvas.clientWidth || 1;
    q.t = String(s);
    cnt.n++;
    const L = S.get(this.canvas) ?? [];
    for (const a of L) {
      const ox = Math.min(a.r, q.r) - Math.max(a.x, q.x),
        oy = Math.min(a.b, q.b) - Math.max(a.y, q.y);
      if (ox > 1 && oy > 1) flag(this, 'overlap', a.t + ' × ' + q.t);
    }
    if (q.x < 2 || q.y < 2 || q.r > this.canvas.width - 2 || q.b > this.canvas.height - 2) flag(this, 'cut', q.t);
    const size = (parseFloat(this.font.match(/([\d.]+)px/)[1]) * this.getTransform().a) / d;
    if (size < 12.9 && q.t !== 'S3') flag(this, 'small ' + size.toFixed(1), q.t);
    L.push(q);
    S.set(this.canvas, L);
  };
  const o3 = P.beginPath;
  P.beginPath = function () {
    path = [];
    return o3.call(this);
  };
  const o4 = P.roundRect;
  P.roundRect = function (x, y, w, h, r) {
    path.push(bb(this, x, y, w, h));
    return o4.call(this, x, y, w, h, r);
  };
  const o5 = P.arc;
  P.arc = function (x, y, r, ...a) {
    if (r > 6) path.push(bb(this, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6));
    return o5.call(this, x, y, r, ...a);
  };
  const o6 = P.fill;
  P.fill = function (...a) {
    if (this.globalAlpha > 0.5) {
      const L = S.get(this.canvas) ?? [],
        st = String(this.fillStyle);
      if (!/rgba\(.*0?\.\d+\)/.test(st))
        for (const q of path)
          for (const t of L) {
            const ox = Math.min(t.r, q.r) - Math.max(t.x, q.x),
              oy = Math.min(t.b, q.b) - Math.max(t.y, q.y);
            if (ox > 3 && oy > 3) flag(this, 'covered', t.t);
          }
    }
    return o6.apply(this, a);
  };
};

/** Puts all the drawings in the i-th of eight different states. */
const setState = (i) => {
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
  q(`#hPick [data-v=${['shop', 'db', 'up', 'steal', 'ssh', 'up', 'up', 'shop'][i]}]`).click();
  sw('hIgw', ![6, 7].includes(i));
  sw('hNat', i !== 5);
  sl('cN', [24, 17, 18, 20, 22, 25, 27, 28][i]);
  q(`#rPick [data-v=${['igw', 'nat', 'none', 'igw', 'nat', 'none', 'igw', 'nat'][i]}]`).click();
  sw('rIp', i < 3);
  sw('s90', i !== 1);
  sw('s100', i !== 2);
  sw('sAns', i !== 3);
  sw('sIn', i !== 4);
  sw('p12', !(i & 1));
  sw('p23', !(i & 2));
  sw('p13', !!(i & 4));
  sl('mN', [2, 3, 8, 12, 13, 24, 25, 40][i]);
  sl('eGb', i * 700);
  sw('eOn', !!(i & 1));
  sw('yJam', !!(i & 1));
  sw('ySpy', !!(i & 2));
  sw('yEnc', !!(i & 4));
  if (i === 0) {
    if (!q('#kReset').disabled) q('#kReset').click();
  } else if (i < 5) q('#kNext').click();
};

const widths = process.argv.slice(2),
  site = await openSite(),
  { ok, report } = checker('canvas ' + widths.join(' '));
try {
  const page = await site.open('vpc/', +widths[0], 'light', { height: 900 });
  await page.evaluateOnNewDocument(watch);
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  for (const width of widths) {
    await page.setViewport({ width: +width, height: 900 });
    await nap(300);
    await page.evaluate(() => {
      __bad.clear();
      __cnt.n = 0;
    });
    for (let i = 0; i < 8; i++) {
      await page.evaluate(setState, i);
      await nap(1500);
    }
    const { n, bad } = await page.evaluate(() => ({
      n: __cnt.n,
      bad: [...__bad].map(([what, times]) => `${what} (${times})`),
    }));
    ok(n > 1000 && !bad.length, `${n} labels at ${width}`, bad);
  }
} catch (e) {
  ok(false, 'stopped', e.message.split('\n')[0]);
} finally {
  report(site.errors);
  await site.close();
}
